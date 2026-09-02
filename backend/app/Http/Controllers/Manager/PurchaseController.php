<?php

namespace App\Http\Controllers\Manager;

use App\Http\Controllers\Controller;
use App\Models\Inventory;
use App\Models\Product;
use App\Models\Purchase;
use App\Models\PurchaseItem;
use App\Models\StockMovement;
use Illuminate\Http\Request;
use Illuminate\Support\Facades\Cache;
use Illuminate\Support\Facades\DB;

class PurchaseController extends Controller
{
    public function index(Request $request)
    {
        $query = Purchase::with([
            'supplier:id,name,phone,email',
            'user:id,name',
            'items.product:id,name,sku,unit_price,cost_price',
        ]);

        if ($request->filled('status')) {
            $query->where('status', $request->status);
        }
        if ($request->filled('supplier_id')) {
            $query->where('supplier_id', $request->supplier_id);
        }
        if ($request->filled('date_from')) {
            $query->where('created_at', '>=', \Carbon\Carbon::parse($request->date_from)->startOfDay());
        }
        if ($request->filled('date_to')) {
            $query->where('created_at', '<=', \Carbon\Carbon::parse($request->date_to)->endOfDay());
        }
        if ($request->filled('search')) {
            $search = $request->search;
            $query->where(function ($q) use ($search) {
                $q->where('purchase_number', 'like', "%{$search}%")
                  ->orWhereHas('supplier', function ($sq) use ($search) {
                      $sq->where('name', 'like', "%{$search}%");
                  });
            });
        }

        $sortBy = in_array($request->sort_by, ['created_at', 'id', 'total', 'purchase_number', 'status'])
            ? $request->sort_by
            : 'created_at';
        $sortDir = $request->sort_dir === 'asc' ? 'asc' : 'desc';

        $perPage = min($request->integer('per_page', 15), 100);

        return response()->json([
            'success' => true,
            'message' => 'Purchases retrieved',
            'data' => $query->orderBy($sortBy, $sortDir)->paginate($perPage),
        ]);
    }

    public function store(Request $request)
    {
        $data = $request->validate([
            'supplier_id' => 'required|exists:suppliers,id',
            'status' => 'sometimes|in:ordered,pending,received,cancelled',
            'tax' => 'nullable|numeric|min:0',
            'discount' => 'nullable|numeric|min:0',
            'notes' => 'nullable|string|max:1000',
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
            $total = $subtotal + $tax - $discount;
            $status = $data['status'] ?? 'ordered';

            $purchase = Purchase::create([
                'purchase_number' => $this->generatePurchaseNumber(),
                'supplier_id' => $data['supplier_id'],
                'user_id' => $request->user()->id,
                'status' => $status,
                'subtotal' => $subtotal,
                'tax' => $tax,
                'discount' => $discount,
                'total' => max(0, $total),
                'notes' => $data['notes'] ?? null,
                'received_at' => $status === 'received' ? now() : null,
            ]);

            foreach ($itemRows as $row) {
                $row['purchase_id'] = $purchase->id;
                PurchaseItem::create($row);
            }

            if ($status === 'received') {
                $this->receiveStock($purchase, $request->user()->id, 'Purchase received on creation');
            }

            DB::commit();
        } catch (\Throwable $e) {
            DB::rollBack();
            report($e);
            return response()->json([
                'success' => false,
                'message' => 'Purchase creation failed: ' . $e->getMessage(),
            ], 500);
        }

        return response()->json([
            'success' => true,
            'message' => 'Purchase created successfully',
            'data' => $this->freshPurchase($purchase->id),
        ], 201);
    }

    public function show($id)
    {
        $purchase = $this->freshPurchase($id);

        if (! $purchase) {
            return response()->json(['success' => false, 'message' => 'Purchase not found'], 404);
        }

        return response()->json([
            'success' => true,
            'message' => 'Purchase retrieved',
            'data' => $purchase,
        ]);
    }

    public function update(Request $request, $id)
    {
        $purchase = Purchase::find($id);

        if (! $purchase) {
            return response()->json(['success' => false, 'message' => 'Purchase not found'], 404);
        }

        if (in_array($purchase->status, ['received', 'cancelled'])) {
            return response()->json(['success' => false, 'message' => 'Cannot edit a ' . $purchase->status . ' purchase'], 422);
        }

        $data = $request->validate([
            'supplier_id' => 'required|exists:suppliers,id',
            'tax' => 'nullable|numeric|min:0',
            'discount' => 'nullable|numeric|min:0',
            'notes' => 'nullable|string|max:1000',
            'items' => 'required|array|min:1',
            'items.*.product_id' => 'required|exists:products,id',
            'items.*.quantity' => 'required|integer|min:1',
            'items.*.unit_price' => 'required|numeric|min:0',
        ]);

        try {
            DB::beginTransaction();

            // Recalculate totals
            $subtotal = 0;
            $itemRows = [];
            foreach ($data['items'] as $item) {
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
            $total = $subtotal + $tax - $discount;

            // Replace items
            $purchase->items()->delete();
            foreach ($itemRows as $row) {
                $row['purchase_id'] = $purchase->id;
                PurchaseItem::create($row);
            }

            $purchase->update([
                'supplier_id' => $data['supplier_id'],
                'subtotal' => $subtotal,
                'tax' => $tax,
                'discount' => $discount,
                'total' => max(0, $total),
                'notes' => $data['notes'] ?? null,
            ]);

            DB::commit();
        } catch (\Throwable $e) {
            DB::rollBack();
            report($e);
            return response()->json([
                'success' => false,
                'message' => 'Purchase update failed: ' . $e->getMessage(),
            ], 500);
        }

        return response()->json([
            'success' => true,
            'message' => 'Purchase updated successfully',
            'data' => $this->freshPurchase($purchase->id),
        ]);
    }

    public function receive(Request $request, $id)
    {
        $purchase = Purchase::with('items')->find($id);

        if (! $purchase) {
            return response()->json(['success' => false, 'message' => 'Purchase not found'], 404);
        }

        if ($purchase->status === 'received') {
            return response()->json(['success' => false, 'message' => 'Purchase is already received'], 422);
        }
        if ($purchase->status === 'cancelled') {
            return response()->json(['success' => false, 'message' => 'Cannot receive a cancelled purchase'], 422);
        }

        try {
            DB::beginTransaction();
            $this->receiveStock($purchase, $request->user()->id, 'Stock received via purchase');
            $purchase->update([
                'status' => 'received',
                'received_at' => now(),
            ]);
            DB::commit();
        } catch (\Throwable $e) {
            DB::rollBack();
            report($e);
            return response()->json([
                'success' => false,
                'message' => 'Failed to receive stock: ' . $e->getMessage(),
            ], 500);
        }

        return response()->json([
            'success' => true,
            'message' => 'Stock received successfully. Inventory has been updated.',
            'data' => $this->freshPurchase($purchase->id),
        ]);
    }

    public function cancel(Request $request, $id)
    {
        $purchase = Purchase::with('items')->find($id);

        if (! $purchase) {
            return response()->json(['success' => false, 'message' => 'Purchase not found'], 404);
        }

        if ($purchase->status === 'cancelled') {
            return response()->json(['success' => false, 'message' => 'Purchase is already cancelled'], 422);
        }

        try {
            DB::beginTransaction();
            if ($purchase->status === 'received') {
                $this->reverseStock($purchase, $request->user()->id, 'Stock reversed due to purchase cancellation');
            }
            $purchase->update([
                'status' => 'cancelled',
                'received_at' => null,
            ]);
            DB::commit();
        } catch (\Throwable $e) {
            DB::rollBack();
            report($e);
            return response()->json([
                'success' => false,
                'message' => 'Failed to cancel purchase: ' . $e->getMessage(),
            ], 500);
        }

        return response()->json([
            'success' => true,
            'message' => 'Purchase cancelled successfully',
            'data' => $this->freshPurchase($purchase->id),
        ]);
    }

    public function destroy($id)
    {
        $purchase = Purchase::with('items')->find($id);

        if (! $purchase) {
            return response()->json(['success' => false, 'message' => 'Purchase not found'], 404);
        }

        if ($purchase->status === 'received') {
            return response()->json(['success' => false, 'message' => 'Cannot delete a received purchase. Cancel it first.'], 422);
        }

        try {
            DB::beginTransaction();
            $purchase->items()->delete();
            $purchase->delete();
            DB::commit();
        } catch (\Throwable $e) {
            DB::rollBack();
            report($e);
            return response()->json([
                'success' => false,
                'message' => 'Failed to delete purchase: ' . $e->getMessage(),
            ], 500);
        }

        return response()->json([
            'success' => true,
            'message' => 'Purchase deleted successfully',
            'data' => ['id' => $id],
        ]);
    }

    protected function freshPurchase($id)
    {
        return Purchase::with([
            'supplier:id,name,phone,email,address',
            'user:id,name',
            'items.product:id,name,sku,unit_price,cost_price,category_id',
        ])->find($id);
    }

    protected function receiveStock(Purchase $purchase, $userId, $note)
    {
        $productIds = $purchase->items->pluck('product_id')->unique()->toArray();
        $reorderLevels = Product::whereIn('id', $productIds)
            ->pluck('reorder_level', 'id')
            ->toArray();

        foreach ($purchase->items as $item) {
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
                'reference_type' => 'purchase',
                'reference_id' => $purchase->id,
                'notes' => "{$note} - {$purchase->purchase_number}",
            ]);
        }
    }

    protected function reverseStock(Purchase $purchase, $userId, $note)
    {
        foreach ($purchase->items as $item) {
            $inventory = Inventory::lockForUpdate()
                ->where('product_id', $item->product_id)
                ->first();

            if (! $inventory) {
                continue;
            }

            $inventory->quantity = max(0, $inventory->quantity - $item->quantity);
            $inventory->save();

            StockMovement::create([
                'product_id' => $item->product_id,
                'user_id' => $userId,
                'type' => 'out',
                'quantity' => $item->quantity,
                'reference_type' => 'purchase',
                'reference_id' => $purchase->id,
                'notes' => "{$note} - {$purchase->purchase_number}",
            ]);
        }
    }

    protected function generatePurchaseNumber()
    {
        $date = now()->format('Ymd');
        $cacheKey = "purchase_number_counter:{$date}";
        $bizId = request()->user()->business_id;
        $bizKey = "{$cacheKey}:{$bizId}";

        $sequence = Cache::remember($bizKey, now()->addDay(), fn () => 0) + 1;
        Cache::put($bizKey, $sequence, now()->addDay());

        return 'PUR-' . $date . '-' . str_pad($sequence, 4, '0', STR_PAD_LEFT);
    }
}
