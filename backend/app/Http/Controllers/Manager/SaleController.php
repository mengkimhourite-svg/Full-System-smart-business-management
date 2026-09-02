<?php

namespace App\Http\Controllers\Manager;

use App\Http\Controllers\Controller;
use App\Http\Resources\SaleResource;
use App\Models\Inventory;
use App\Models\Product;
use App\Models\Sale;
use App\Models\SaleItem;
use App\Models\StockMovement;
use Carbon\Carbon;
use Illuminate\Http\Request;
use Illuminate\Support\Facades\Cache;
use Illuminate\Support\Facades\DB;

class SaleController extends Controller
{
    public function index(Request $request)
    {
        $query = Sale::with(['customer:id,name,email', 'user:id,name', 'items.product:id,name,sku,image_url']);

        if ($request->filled('status')) {
            $query->where('status', $request->status);
        }
        if ($request->filled('payment_status')) {
            $query->where('payment_status', $request->payment_status);
        }
        if ($request->filled('payment_method')) {
            $query->where('payment_method', $request->payment_method);
        }
        if ($request->filled('customer_id')) {
            $query->where('customer_id', $request->customer_id);
        }
        if ($request->filled('user_id')) {
            $query->where('user_id', $request->user_id);
        }
        if ($request->filled('date_from')) {
            $query->where('created_at', '>=', Carbon::parse($request->date_from)->startOfDay());
        }
        if ($request->filled('date_to')) {
            $query->where('created_at', '<=', Carbon::parse($request->date_to)->endOfDay());
        }
        if ($request->filled('search')) {
            $search = $request->search;
            $query->where(function ($q) use ($search) {
                $q->where('sale_number', 'like', '%' . $search . '%')
                  ->orWhereHas('customer', function ($cq) use ($search) {
                      $cq->where('name', 'like', '%' . $search . '%');
                  });
            });
        }

        $sortBy = in_array($request->sort_by, ['created_at', 'id', 'total', 'sale_number', 'status'])
            ? $request->sort_by
            : 'created_at';
        $sortDir = $request->sort_dir === 'asc' ? 'asc' : 'desc';

        $perPage = min($request->integer('per_page', 15), 100);

        return SaleResource::collection(
            $query->orderBy($sortBy, $sortDir)->paginate($perPage)
        );
    }

    public function store(Request $request)
    {
        $data = $request->validate([
            'customer_id' => 'nullable|exists:customers,id',
            'status' => 'sometimes|in:completed,refunded,cancelled',
            'payment_status' => 'sometimes|in:paid,partial,unpaid',
            'payment_method' => 'sometimes|in:cash,card,credit,bank_transfer,mobile_payment',
            'tax' => 'nullable|numeric|min:0',
            'discount' => 'nullable|numeric|min:0',
            'items' => 'required|array|min:1',
            'items.*.product_id' => 'required|exists:products,id',
            'items.*.quantity' => 'required|integer|min:1',
            'items.*.unit_price' => 'required|numeric|min:0',
        ]);

        try {
            DB::beginTransaction();

            $subtotal = 0;
            $itemRows = [];
            $inventoryUpdates = [];

            $productIds = array_column($data['items'], 'product_id');
            $products = Product::whereIn('id', $productIds)->select('id', 'name')->get()->keyBy('id');

            foreach ($data['items'] as $item) {
                $product = $products[$item['product_id']] ?? null;
                if (! $product) {
                    DB::rollBack();
                    return response()->json([
                        'success' => false,
                        'message' => 'Product not found: ' . $item['product_id'],
                    ], 422);
                }

                $inventory = Inventory::lockForUpdate()
                    ->select('id', 'product_id', 'quantity', 'reserved_quantity')
                    ->where('product_id', $item['product_id'])
                    ->first();

                $available = $inventory ? $inventory->quantity - $inventory->reserved_quantity : 0;

                if ($available < $item['quantity']) {
                    DB::rollBack();
                    return response()->json([
                        'success' => false,
                        'message' => 'Insufficient stock for product: ' . $product->name,
                        'data' => [
                            'product_id' => $item['product_id'],
                            'available' => max($available, 0),
                            'requested' => $item['quantity'],
                        ],
                    ], 422);
                }

                $lineTotal = $item['quantity'] * $item['unit_price'];
                $subtotal += $lineTotal;
                $itemRows[] = [
                    'product_id' => $item['product_id'],
                    'quantity' => $item['quantity'],
                    'unit_price' => $item['unit_price'],
                    'total' => $lineTotal,
                ];
                $inventoryUpdates[] = [
                    'inventory' => $inventory,
                    'quantity' => $item['quantity'],
                ];
            }

            $tax = $data['tax'] ?? 0;
            $discount = $data['discount'] ?? 0;
            $total = max(0, $subtotal + $tax - $discount);

            $sale = Sale::create([
                'sale_number' => $this->generateSaleNumber(),
                'customer_id' => $data['customer_id'] ?? null,
                'user_id' => $request->user()->id,
                'status' => $data['status'] ?? 'completed',
                'subtotal' => $subtotal,
                'tax' => $tax,
                'discount' => $discount,
                'total' => $total,
                'payment_status' => $data['payment_status'] ?? 'paid',
                'payment_method' => $data['payment_method'] ?? 'cash',
            ]);

            foreach ($itemRows as $index => $row) {
                $row['sale_id'] = $sale->id;
                SaleItem::create($row);

                $update = $inventoryUpdates[$index];
                $update['inventory']->quantity -= $update['quantity'];
                $update['inventory']->save();

                StockMovement::create([
                    'product_id' => $row['product_id'],
                    'user_id' => $request->user()->id,
                    'type' => 'out',
                    'quantity' => $row['quantity'],
                    'reference_type' => 'sale',
                    'reference_id' => $sale->id,
                    'notes' => 'Sale ' . $sale->sale_number,
                ]);
            }

            DB::commit();
        } catch (\Throwable $e) {
            DB::rollBack();
            report($e);
            return response()->json([
                'success' => false,
                'message' => 'Sale creation failed. Please try again or contact support.',
            ], 500);
        }

        return (new SaleResource($sale->load(['customer:id,name,email', 'user:id,name', 'items.product:id,name,sku,image_url'])))
            ->response()
            ->setStatusCode(201);
    }

    public function show(Sale $sale)
    {
        return new SaleResource($sale->load(['customer:id,name,email', 'user:id,name', 'items.product:id,name,sku,image_url']));
    }

    public function update(Request $request, Sale $sale)
    {
        $sale->load('items');

        $data = $request->validate([
            'status' => 'sometimes|in:completed,refunded,cancelled',
            'payment_status' => 'sometimes|in:paid,partial,unpaid',
            'tax' => 'nullable|numeric|min:0',
            'discount' => 'nullable|numeric|min:0',
        ]);

        $wasCancelled = $sale->status === 'cancelled';
        $willCancel = ($data['status'] ?? $sale->status) === 'cancelled';

        try {
            DB::beginTransaction();

            if (! $wasCancelled && $willCancel) {
                $this->reverseStock($sale, $request->user()->id, 'Sale cancelled');
            } elseif ($wasCancelled && ! $willCancel) {
                $this->reapplyStock($sale, $request->user()->id, 'Sale restored');
            }

            if (isset($data['tax']) || isset($data['discount'])) {
                $tax = $data['tax'] ?? $sale->tax;
                $discount = $data['discount'] ?? $sale->discount;
                $sale->total = max(0, $sale->subtotal + $tax - $discount);
            }

            $sale->fill($data);
            $sale->save();

            DB::commit();
        } catch (\Throwable $e) {
            DB::rollBack();
            report($e);
            return response()->json([
                'success' => false,
                'message' => 'Sale update failed. Please try again or contact support.',
            ], 500);
        }

        return new SaleResource($sale->load(['customer:id,name,email', 'user:id,name', 'items.product:id,name,sku,image_url']));
    }

    public function cancel(Sale $sale)
    {
        if ($sale->status === 'cancelled') {
            return response()->json([
                'success' => false,
                'message' => 'Sale is already cancelled.',
            ], 422);
        }

        try {
            DB::beginTransaction();

            $this->reverseStock($sale, request()->user()->id, 'Sale cancelled');

            $sale->status = 'cancelled';
            $sale->payment_status = 'unpaid';
            $sale->save();

            DB::commit();
        } catch (\Throwable $e) {
            DB::rollBack();
            report($e);
            return response()->json([
                'success' => false,
                'message' => 'Sale cancellation failed. Please try again or contact support.',
            ], 500);
        }

        return new SaleResource($sale->load(['customer:id,name,email', 'user:id,name', 'items.product:id,name,sku,image_url']));
    }

    public function destroy(Sale $sale)
    {
        $sale->load('items');

        try {
            DB::beginTransaction();

            if ($sale->status !== 'cancelled') {
                $this->reverseStock($sale, request()->user()->id, 'Sale deleted');
            }

            $sale->delete();
            DB::commit();
        } catch (\Throwable $e) {
            DB::rollBack();
            report($e);
            return response()->json([
                'success' => false,
                'message' => 'Sale deletion failed. Please try again or contact support.',
            ], 500);
        }

        return response()->json([
            'success' => true,
            'message' => 'Sale deleted',
            'data' => ['id' => $sale->id],
        ]);
    }

    protected function reverseStock(Sale $sale, $userId, $note)
    {
        foreach ($sale->items as $item) {
            $inventory = Inventory::lockForUpdate()
                ->firstOrNew(['product_id' => $item->product_id], ['quantity' => 0, 'reserved_quantity' => 0]);
            $inventory->quantity += $item->quantity;
            $inventory->save();

            StockMovement::create([
                'product_id' => $item->product_id,
                'user_id' => $userId,
                'type' => 'in',
                'quantity' => $item->quantity,
                'reference_type' => 'sale',
                'reference_id' => $sale->id,
                'notes' => $note,
            ]);
        }
    }

    protected function reapplyStock(Sale $sale, $userId, $note)
    {
        foreach ($sale->items as $item) {
            $inventory = Inventory::lockForUpdate()
                ->where('product_id', $item->product_id)
                ->first();

            if (! $inventory) {
                continue;
            }

            $available = $inventory->quantity - $inventory->reserved_quantity;
            if ($available < $item->quantity) {
                throw new \Exception('Insufficient stock to restore sale for product #' . $item->product_id);
            }

            $inventory->quantity -= $item->quantity;
            $inventory->save();

            StockMovement::create([
                'product_id' => $item->product_id,
                'user_id' => $userId,
                'type' => 'out',
                'quantity' => $item->quantity,
                'reference_type' => 'sale',
                'reference_id' => $sale->id,
                'notes' => $note,
            ]);
        }
    }

    protected function generateSaleNumber()
    {
        $date = now()->format('Ymd');
        $cacheKey = "sale_number_counter:{$date}";
        $bizId = request()->user()->business_id;
        $bizKey = "{$cacheKey}:{$bizId}";

        $sequence = Cache::remember($bizKey, now()->addDay(), fn () => 0) + 1;
        Cache::put($bizKey, $sequence, now()->addDay());

        return 'SAL-' . $date . '-' . str_pad($sequence, 4, '0', STR_PAD_LEFT);
    }

    /**
     * Monthly sales totals for the chart on the Sales page.
     */
    public function overview()
    {
        $userId = request()->user()->id;
        $cacheKey = "sales:overview:{$userId}";

        $data = Cache::remember($cacheKey, now()->addMinutes(5), function () {
            $months = collect(range(7, 0))->map(fn ($i) => Carbon::now()->subMonths($i));
            $labels = $months->map(fn ($m) => $m->format('M'))->all();

            $startOfMonth = Carbon::now()->subMonths(7)->startOfMonth();
            $endOfMonth = Carbon::now()->endOfMonth();

            $monthlyData = Sale::where('status', 'completed')
                ->where('created_at', '>=', $startOfMonth)
                ->where('created_at', '<=', $endOfMonth)
                ->select(
                    DB::raw('YEAR(created_at) as year'),
                    DB::raw('MONTH(created_at) as month'),
                    DB::raw('SUM(total) as total')
                )
                ->groupBy(DB::raw('YEAR(created_at)'), DB::raw('MONTH(created_at)'))
                ->get()
                ->keyBy(fn ($r) => $r->year . '-' . str_pad($r->month, 2, '0', STR_PAD_LEFT));

            $chartData = $months->map(function ($m) use ($monthlyData) {
                $key = $m->year . '-' . str_pad($m->month, 2, '0', STR_PAD_LEFT);
                return (float) ($monthlyData[$key]->total ?? 0);
            })->all();

            // Dashboard stats
            $totalSales = Sale::where('status', 'completed')->sum('total');
            $todayRevenue = Sale::where('status', 'completed')
                ->whereDate('created_at', Carbon::today())
                ->sum('total');
            $totalOrders = Sale::count();
            $avgOrderValue = $totalOrders > 0 ? $totalSales / $totalOrders : 0;

            return [
                'labels' => $labels,
                'data' => $chartData,
                'stats' => [
                    'total_sales' => (float) $totalSales,
                    'today_revenue' => (float) $todayRevenue,
                    'total_orders' => $totalOrders,
                    'avg_order_value' => (float) $avgOrderValue,
                ],
            ];
        });

        return response()->json([
            'success' => true,
            'message' => 'Sales overview',
            'data' => $data,
        ]);
    }
}
