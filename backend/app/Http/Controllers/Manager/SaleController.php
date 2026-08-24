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
use Illuminate\Support\Facades\DB;

class SaleController extends Controller
{
    public function index(Request $request)
    {
        $query = Sale::with(['customer', 'user', 'items.product']);

        if ($request->filled('status')) {
            $query->where('status', $request->status);
        }
        if ($request->filled('payment_status')) {
            $query->where('payment_status', $request->payment_status);
        }
        if ($request->filled('customer_id')) {
            $query->where('customer_id', $request->customer_id);
        }
        if ($request->filled('user_id')) {
            $query->where('user_id', $request->user_id);
        }
        if ($request->filled('date_from')) {
            $query->whereDate('created_at', '>=', $request->date_from);
        }
        if ($request->filled('date_to')) {
            $query->whereDate('created_at', '<=', $request->date_to);
        }
        if ($request->filled('search')) {
            $query->where('sale_number', 'like', '%' . $request->search . '%');
        }

        $sortBy = in_array($request->sort_by, ['created_at', 'id', 'total', 'sale_number'])
            ? $request->sort_by
            : 'created_at';
        $sortDir = $request->sort_dir === 'asc' ? 'asc' : 'desc';

        $perPage = $request->integer('per_page', 15);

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

            foreach ($data['items'] as $item) {
                $product = Product::findOrFail($item['product_id']);

                $inventory = Inventory::lockForUpdate()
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
            ]);

            foreach ($itemRows as $row) {
                $row['sale_id'] = $sale->id;
                SaleItem::create($row);

                $inventory = Inventory::lockForUpdate()
                    ->where('product_id', $row['product_id'])
                    ->first();
                $inventory->quantity -= $row['quantity'];
                $inventory->save();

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

        return (new SaleResource($sale->load(['customer', 'user', 'items.product'])))
            ->response()
            ->setStatusCode(201);
    }

    public function show(Sale $sale)
    {
        return new SaleResource($sale->load(['customer', 'user', 'items.product']));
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

        return new SaleResource($sale->load(['customer', 'user', 'items.product']));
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
        do {
            $number = 'SAL-' . now()->format('Ymd') . '-' . strtoupper(substr(md5(uniqid()), 0, 6));
        } while (Sale::where('sale_number', $number)->exists());

        return $number;
    }

    /**
     * Monthly sales totals for the chart on the Sales page.
     */
    public function overview()
    {
        $months = collect(range(7, 0))->map(fn ($i) => Carbon::now()->subMonths($i));

        $labels = $months->map(fn ($m) => $m->format('M'))->all();
        $data = $months->map(function ($m) {
            return (float) Sale::where('status', 'completed')
                ->whereYear('created_at', $m->year)
                ->whereMonth('created_at', $m->month)
                ->sum('total');
        })->all();

        return response()->json([
            'success' => true,
            'message' => 'Sales overview',
            'data' => ['labels' => $labels, 'data' => $data],
        ]);
    }
}
