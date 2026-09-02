<?php

namespace App\Http\Controllers\Manager;

use App\Http\Controllers\Controller;
use App\Http\Resources\OrderResource;
use App\Models\Customer;
use App\Models\Inventory;
use App\Models\Order;
use App\Models\OrderItem;
use App\Models\Product;
use App\Models\StockMovement;
use Illuminate\Http\Request;
use Illuminate\Support\Facades\Cache;
use Illuminate\Support\Facades\DB;

class OrderController extends Controller
{
    public function index(Request $request)
    {
        $query = Order::with(['customer:id,name', 'user:id,name', 'items.product:id,name,sku,image_url']);

        if ($request->filled('status')) {
            $query->where('status', $request->status);
        }
        if ($request->filled('customer_id')) {
            $query->where('customer_id', $request->customer_id);
        }
        if ($request->filled('user_id')) {
            $query->where('user_id', $request->user_id);
        }
        if ($request->filled('date_from')) {
            $query->where('created_at', '>=', \Carbon\Carbon::parse($request->date_from)->startOfDay());
        }
        if ($request->filled('date_to')) {
            $query->where('created_at', '<=', \Carbon\Carbon::parse($request->date_to)->endOfDay());
        }
        if ($request->filled('search')) {
            $query->where('order_number', 'like', '%' . $request->search . '%');
        }

        $sortBy = in_array($request->sort_by, ['created_at', 'id', 'total', 'order_number'])
            ? $request->sort_by
            : 'created_at';
        $sortDir = $request->sort_dir === 'asc' ? 'asc' : 'desc';

        $perPage = min($request->integer('per_page', 15), 100);

        return OrderResource::collection(
            $query->orderBy($sortBy, $sortDir)->paginate($perPage)
        );
    }

    public function store(Request $request)
    {
        $data = $request->validate([
            'customer' => 'nullable|string',
            'customer_id' => 'nullable|exists:customers,id',
            'status' => 'sometimes|string',
            'payment_status' => 'nullable|string',
            'payment' => 'nullable|string',
            'tax' => 'nullable|numeric|min:0',
            'taxRate' => 'nullable|numeric|min:0',
            'discount' => 'nullable|numeric|min:0',
            'notes' => 'nullable|string',
            'items' => 'required|array|min:1',
            'items.*.product' => 'nullable|string',
            'items.*.product_id' => 'nullable|exists:products,id',
            'items.*.qty' => 'nullable|integer|min:1',
            'items.*.quantity' => 'nullable|integer|min:1',
            'items.*.unitPrice' => 'nullable|numeric|min:0',
            'items.*.unit_price' => 'nullable|numeric|min:0',
        ]);

        // Resolve customer by name/email when an id is not supplied.
        $customerId = $data['customer_id'] ?? null;
        if ($customerId === null && !empty($data['customer'])) {
            $customer = Customer::where('name', $data['customer'])
                ->orWhere('email', $data['customer'])
                ->first();
            $customerId = $customer ? $customer->id : null;
        }

        $allowedStatuses = ['pending', 'processing', 'completed', 'cancelled'];
        $status = strtolower($data['status'] ?? 'pending');
        if (!in_array($status, $allowedStatuses, true)) {
            $status = 'pending';
        }

        try {
            DB::beginTransaction();

            $subtotal = 0;
            $itemRows = [];
            $productNames = array_filter(array_column($data['items'], 'product'));
            $nameToId = [];
            if (!empty($productNames)) {
                $nameToId = Product::whereIn('name', $productNames)
                    ->pluck('id', 'name')
                    ->toArray();
            }
            foreach ($data['items'] as $item) {
                $productId = $item['product_id'] ?? null;
                if ($productId === null && !empty($item['product'])) {
                    $productId = $nameToId[$item['product']] ?? null;
                }
                if ($productId === null) {
                    throw new \InvalidArgumentException('Could not resolve product: ' . ($item['product'] ?? 'unknown'));
                }

                $quantity = (int) ($item['qty'] ?? $item['quantity'] ?? 1);
                $unitPrice = (float) ($item['unitPrice'] ?? $item['unit_price'] ?? 0);
                $lineTotal = $quantity * $unitPrice;
                $subtotal += $lineTotal;
                $itemRows[] = [
                    'product_id' => $productId,
                    'quantity' => $quantity,
                    'unit_price' => $unitPrice,
                    'total' => $lineTotal,
                ];
            }

            $discount = (float) ($data['discount'] ?? 0);
            $taxRate = (float) ($data['taxRate'] ?? 0);
            $tax = $taxRate > 0 ? $subtotal * ($taxRate / 100) : (float) ($data['tax'] ?? 0);
            $total = max(0, $subtotal + $tax - $discount);

            $order = Order::create([
                'order_number' => $this->generateOrderNumber(),
                'customer_id' => $customerId,
                'user_id' => $request->user()->id,
                'status' => $status,
                'payment_status' => $this->normalizePaymentStatus($data['payment_status'] ?? $data['payment'] ?? null),
                'subtotal' => $subtotal,
                'tax' => $tax,
                'discount' => $discount,
                'total' => $total,
                'notes' => $data['notes'] ?? null,
            ]);

            foreach ($itemRows as $row) {
                $row['order_id'] = $order->id;
                OrderItem::create($row);
            }

            if ($status === 'completed') {
                $this->consumeStock($order, $request->user()->id, 'Order completed');
            } elseif ($status !== 'cancelled') {
                $this->reserveStock($order, $request->user()->id);
            }

            DB::commit();
        } catch (\Throwable $e) {
            DB::rollBack();
            report($e);
            $code = str_contains($e->getMessage(), 'Insufficient') ? 422 : 500;
            return response()->json([
                'success' => false,
                'message' => 'Order creation failed. Please try again or contact support.',
            ], $code);
        }

        return (new OrderResource($order->load(['customer:id,name', 'user:id,name', 'items.product:id,name,sku,image_url'])))
            ->response()
            ->setStatusCode(201);
    }

    public function show($id)
    {
        $order = Order::with(['customer:id,name', 'user:id,name', 'items.product:id,name,sku,image_url'])->find($id);

        if (! $order) {
            return response()->json(['success' => false, 'message' => 'Resource not found'], 404);
        }

        return new OrderResource($order);
    }

    public function update(Request $request, $id)
    {
        $order = Order::with('items')->find($id);

        if (! $order) {
            return response()->json(['success' => false, 'message' => 'Resource not found'], 404);
        }

        $data = $request->validate([
            'status' => 'sometimes|in:pending,processing,completed,cancelled',
            'payment_status' => 'nullable|string',
            'payment' => 'nullable|string',
            'tax' => 'nullable|numeric|min:0',
            'discount' => 'nullable|numeric|min:0',
            'notes' => 'nullable|string',
        ]);

        $oldStatus = $order->status;
        $newStatus = $data['status'] ?? $oldStatus;

        try {
            DB::beginTransaction();

            if ($oldStatus !== $newStatus) {
                $this->applyTransition($order, $oldStatus, $newStatus, $request->user()->id);
            }

            if (isset($data['tax']) || isset($data['discount'])) {
                $order->total = max(0, $order->subtotal + ($data['tax'] ?? $order->tax) - ($data['discount'] ?? $order->discount));
            }

            $rawPayment = $data['payment_status'] ?? $data['payment'] ?? null;
            if ($rawPayment !== null) {
                $order->payment_status = $this->normalizePaymentStatus($rawPayment);
            }

            $order->fill($data);
            $order->save();

            DB::commit();
        } catch (\Throwable $e) {
            DB::rollBack();
            report($e);
            $code = str_contains($e->getMessage(), 'Insufficient') ? 422 : 500;
            return response()->json([
                'success' => false,
                'message' => 'Order update failed. Please try again or contact support.',
            ], $code);
        }

        return new OrderResource($order->load(['customer:id,name', 'user:id,name', 'items.product:id,name,sku,image_url']));
    }

    public function destroy($id)
    {
        $order = Order::with('items')->find($id);

        if (! $order) {
            return response()->json(['success' => false, 'message' => 'Resource not found'], 404);
        }

        try {
            DB::beginTransaction();

            if (in_array($order->status, ['pending', 'processing'])) {
                $this->releaseReservation($order, request()->user()->id);
            } elseif ($order->status === 'completed') {
                $this->returnStock($order, request()->user()->id, 'Order deleted');
            }

            $order->delete();
            DB::commit();
        } catch (\Throwable $e) {
            DB::rollBack();
            report($e);
            $code = str_contains($e->getMessage(), 'Insufficient') ? 422 : 500;
            return response()->json([
                'success' => false,
                'message' => 'Order deletion failed. Please try again or contact support.',
            ], $code);
        }

        return response()->json([
            'success' => true,
            'message' => 'Order deleted',
            'data' => ['id' => $id],
        ]);
    }

    protected function applyTransition(Order $order, $old, $new, $userId)
    {
        if ($old === $new) {
            return;
        }

        if (in_array($new, ['pending', 'processing'])) {
            if ($old === 'completed') {
                $this->returnStock($order, $userId, 'Order reverted to ' . $new);
                $this->reserveStock($order, $userId);
            } elseif ($old === 'cancelled') {
                $this->reserveStock($order, $userId);
            }
        } elseif ($new === 'completed') {
            $this->consumeStock($order, $userId, 'Order completed');
        } elseif ($new === 'cancelled') {
            if ($old === 'completed') {
                $this->returnStock($order, $userId, 'Order cancelled');
            } else {
                $this->releaseReservation($order, $userId);
            }
        }
    }

    protected function reserveStock(Order $order, $userId)
    {
        $productIds = $order->items->pluck('product_id')->unique()->toArray();
        $reorderLevels = Product::whereIn('id', $productIds)
            ->pluck('reorder_level', 'id')
            ->toArray();

        foreach ($order->items as $item) {
            $inventory = Inventory::lockForUpdate()
                ->firstOrNew(
                    ['product_id' => $item->product_id],
                    ['quantity' => 0, 'reserved_quantity' => 0, 'reorder_level' => $reorderLevels[$item->product_id] ?? 0]
                );

            $available = $inventory->quantity - $inventory->reserved_quantity;
            if ($available < $item->quantity) {
                throw new \Exception('Insufficient stock to reserve for product #' . $item->product_id);
            }

            $inventory->reserved_quantity += $item->quantity;
            $inventory->save();
        }
    }

    protected function consumeStock(Order $order, $userId, $note)
    {
        $productIds = $order->items->pluck('product_id')->unique()->toArray();
        $reorderLevels = Product::whereIn('id', $productIds)
            ->pluck('reorder_level', 'id')
            ->toArray();

        foreach ($order->items as $item) {
            $inventory = Inventory::lockForUpdate()
                ->where('product_id', $item->product_id)
                ->first();

            if (! $inventory) {
                $inventory = Inventory::create([
                    'product_id' => $item->product_id,
                    'quantity' => 0,
                    'reserved_quantity' => 0,
                    'reorder_level' => $reorderLevels[$item->product_id] ?? 0,
                ]);
            }

            // The reserved quantity belongs to this order, so it is available to
            // be consumed. Guard against a genuine shortage (quantity dropping
            // below the ordered amount), not against the order's own reservation.
            if ($inventory->quantity < $item->quantity) {
                throw new \Exception('Insufficient stock for product #' . $item->product_id);
            }

            $inventory->quantity -= $item->quantity;
            $inventory->reserved_quantity = max(0, $inventory->reserved_quantity - $item->quantity);
            $inventory->save();

            StockMovement::create([
                'product_id' => $item->product_id,
                'user_id' => $userId,
                'type' => 'out',
                'quantity' => $item->quantity,
                'reference_type' => 'order',
                'reference_id' => $order->id,
                'notes' => $note . ' ' . $order->order_number,
            ]);
        }
    }

    protected function releaseReservation(Order $order, $userId)
    {
        foreach ($order->items as $item) {
            $inventory = Inventory::lockForUpdate()
                ->where('product_id', $item->product_id)
                ->first();

            if (! $inventory) {
                continue;
            }

            $inventory->reserved_quantity = max(0, $inventory->reserved_quantity - $item->quantity);
            $inventory->save();
        }
    }

    protected function returnStock(Order $order, $userId, $note)
    {
        $productIds = $order->items->pluck('product_id')->unique()->toArray();
        $reorderLevels = Product::whereIn('id', $productIds)
            ->pluck('reorder_level', 'id')
            ->toArray();

        foreach ($order->items as $item) {
            $inventory = Inventory::lockForUpdate()
                ->firstOrNew(
                    ['product_id' => $item->product_id],
                    ['quantity' => 0, 'reserved_quantity' => 0, 'reorder_level' => $reorderLevels[$item->product_id] ?? 0]
                );
            $inventory->quantity += $item->quantity;
            $inventory->save();

            StockMovement::create([
                'product_id' => $item->product_id,
                'user_id' => $userId,
                'type' => 'in',
                'quantity' => $item->quantity,
                'reference_type' => 'order',
                'reference_id' => $order->id,
                'notes' => $note . ' ' . $order->order_number,
            ]);
        }
    }

    /**
     * Normalize a payment status value that may arrive as a slug ('paid') or as
     * a display label ('Paid') into the canonical lowercase slug stored on the
     * order. Unknown values fall back to 'pending'.
     */
    protected function normalizePaymentStatus($value): string
    {
        if ($value === null) {
            return 'pending';
        }

        $map = [
            'paid' => 'paid',
            'partial' => 'partial',
            'unpaid' => 'unpaid',
            'pending' => 'pending',
            'refunded' => 'refunded',
            'Paid' => 'paid',
            'Partial' => 'partial',
            'Pending' => 'pending',
            'Refunded' => 'refunded',
        ];

        return $map[$value] ?? strtolower(trim($value)) ?: 'pending';
    }

    protected function generateOrderNumber()
    {
        $date = now()->format('Ymd');
        $cacheKey = "order_number_counter:{$date}";
        $bizId = request()->user()->business_id;
        $bizKey = "{$cacheKey}:{$bizId}";

        $sequence = Cache::remember($bizKey, now()->addDay(), fn () => 0) + 1;
        Cache::put($bizKey, $sequence, now()->addDay());

        return 'ORD-' . $date . '-' . str_pad($sequence, 4, '0', STR_PAD_LEFT);
    }
}
