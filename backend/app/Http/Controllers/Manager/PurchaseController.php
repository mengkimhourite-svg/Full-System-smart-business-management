<?php

namespace App\Http\Controllers\Manager;

use App\Http\Controllers\Controller;
use App\Models\Inventory;
use App\Models\Product;
use App\Models\Purchase;
use App\Models\PurchaseItem;
use App\Models\StockMovement;
use Illuminate\Http\Request;
use Illuminate\Support\Facades\DB;

class PurchaseController extends Controller
{
    public function index(Request $request)
    {
        $query = Purchase::with(['supplier:id,name', 'user:id,name', 'items.product:id,name,sku']);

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
            $query->where('purchase_number', 'like', '%' . $request->search . '%');
        }

        $sortBy = in_array($request->sort_by, ['created_at', 'id', 'total', 'purchase_number'])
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
            'supplier_id' => 'nullable|exists:suppliers,id',
            'status' => 'sometimes|in:ordered,received,cancelled',
            'tax' => 'nullable|numeric|min:0',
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
            $total = $subtotal + $tax;
            $status = $data['status'] ?? 'ordered';

            $purchase = Purchase::create([
                'purchase_number' => $this->generatePurchaseNumber(),
                'supplier_id' => $data['supplier_id'] ?? null,
                'user_id' => $request->user()->id,
                'status' => $status,
                'subtotal' => $subtotal,
                'tax' => $tax,
                'total' => $total,
                'received_at' => $status === 'received' ? now() : null,
            ]);

            foreach ($itemRows as $row) {
                $row['purchase_id'] = $purchase->id;
                PurchaseItem::create($row);
            }

            if ($status === 'received') {
                $this->receiveStock($purchase, $request->user()->id, 'Purchase received');
            }

            DB::commit();
        } catch (\Throwable $e) {
            DB::rollBack();
            report($e);
            return response()->json([
                'success' => false,
                'message' => 'Purchase creation failed. Please try again or contact support.',
            ], 500);
        }

        return response()->json([
            'success' => true,
            'message' => 'Purchase created',
            'data' => $purchase->load(['supplier:id,name', 'user:id,name', 'items.product:id,name,sku']),
        ], 201);
    }

    public function show($id)
    {
        $purchase = Purchase::with(['supplier:id,name', 'user:id,name', 'items.product:id,name,sku'])->find($id);

        if (! $purchase) {
            return response()->json(['success' => false, 'message' => 'Resource not found'], 404);
        }

        return response()->json([
            'success' => true,
            'message' => 'Purchase retrieved',
            'data' => $purchase,
        ]);
    }

    public function receive(Request $request, $id)
    {
        $purchase = Purchase::with('items')->find($id);

        if (! $purchase) {
            return response()->json(['success' => false, 'message' => 'Resource not found'], 404);
        }

        if ($purchase->status === 'received') {
            return response()->json(['success' => false, 'message' => 'Purchase already received'], 422);
        }
        if ($purchase->status === 'cancelled') {
            return response()->json(['success' => false, 'message' => 'Cannot receive a cancelled purchase'], 422);
        }

        try {
            DB::beginTransaction();
            $this->receiveStock($purchase, $request->user()->id, 'Purchase received');
            $purchase->status = 'received';
            $purchase->received_at = now();
            $purchase->save();
            DB::commit();
        } catch (\Throwable $e) {
            DB::rollBack();
            report($e);
            return response()->json([
                'success' => false,
                'message' => 'Receive failed. Please try again or contact support.',
            ], 500);
        }

        return response()->json([
            'success' => true,
            'message' => 'Purchase received',
            'data' => $purchase->load(['supplier:id,name', 'user:id,name', 'items.product:id,name,sku']),
        ]);
    }

    public function cancel(Request $request, $id)
    {
        $purchase = Purchase::with('items')->find($id);

        if (! $purchase) {
            return response()->json(['success' => false, 'message' => 'Resource not found'], 404);
        }

        if ($purchase->status === 'cancelled') {
            return response()->json(['success' => false, 'message' => 'Purchase already cancelled'], 422);
        }

        try {
            DB::beginTransaction();
            if ($purchase->status === 'received') {
                $this->reverseStock($purchase, $request->user()->id, 'Purchase cancelled');
            }
            $purchase->status = 'cancelled';
            $purchase->received_at = null;
            $purchase->save();
            DB::commit();
        } catch (\Throwable $e) {
            DB::rollBack();
            report($e);
            return response()->json([
                'success' => false,
                'message' => 'Cancel failed. Please try again or contact support.',
            ], 500);
        }

        return response()->json([
            'success' => true,
            'message' => 'Purchase cancelled',
            'data' => $purchase->load(['supplier:id,name', 'user:id,name', 'items.product:id,name,sku']),
        ]);
    }

    public function update(Request $request, $id)
    {
        $purchase = Purchase::find($id);

        if (! $purchase) {
            return response()->json(['success' => false, 'message' => 'Resource not found'], 404);
        }

        $data = $request->validate([
            'supplier_id' => 'nullable|exists:suppliers,id',
            'tax' => 'nullable|numeric|min:0',
        ]);

        if (isset($data['tax'])) {
            $purchase->total = $purchase->subtotal + $data['tax'];
        }
        $purchase->fill($data);
        $purchase->save();

        return response()->json([
            'success' => true,
            'message' => 'Purchase updated',
            'data' => $purchase->load(['supplier:id,name', 'user:id,name', 'items.product:id,name,sku']),
        ]);
    }

    public function destroy($id)
    {
        $purchase = Purchase::with('items')->find($id);

        if (! $purchase) {
            return response()->json(['success' => false, 'message' => 'Resource not found'], 404);
        }

        try {
            DB::beginTransaction();
            if ($purchase->status === 'received') {
                $this->reverseStock($purchase, request()->user()->id, 'Purchase deleted');
            }
            $purchase->delete();
            DB::commit();
        } catch (\Throwable $e) {
            DB::rollBack();
            return response()->json([
                'success' => false,
                'message' => 'Purchase deletion failed: ' . $e->getMessage(),
            ], 500);
        }

        return response()->json([
            'success' => true,
            'message' => 'Purchase deleted',
            'data' => ['id' => $id],
        ]);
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
                'notes' => $note . ' ' . $purchase->purchase_number,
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
                'notes' => $note . ' ' . $purchase->purchase_number,
            ]);
        }
    }

    protected function generatePurchaseNumber()
    {
        do {
            $number = 'PUR-' . now()->format('Ymd') . '-' . strtoupper(substr(md5(uniqid()), 0, 6));
        } while (Purchase::where('purchase_number', $number)->exists());

        return $number;
    }
}
