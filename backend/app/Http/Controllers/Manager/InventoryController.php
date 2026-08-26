<?php

namespace App\Http\Controllers\Manager;

use App\Http\Controllers\Controller;
use App\Http\Resources\InventoryResource;
use App\Models\Inventory;
use App\Models\Product;
use App\Models\StockMovement;
use Illuminate\Http\Request;
use Illuminate\Support\Facades\DB;

class InventoryController extends Controller
{
    /**
     * Eager-load with only columns needed by InventoryResource.
     * InventoryResource needs: product.name, product.sku, product.category.name
     */
    protected array $relations = ['product:id,name,sku,category_id,image_url', 'product.category:id,name'];

    public function index(Request $request)
    {
        $query = Inventory::with($this->relations)
            ->select('id', 'product_id', 'quantity', 'reorder_level', 'reserved_quantity', 'last_counted_at');

        if ($request->filled('product_id')) {
            $query->where('product_id', $request->product_id);
        }

        if ($request->filled('low_stock') && $request->boolean('low_stock')) {
            $query->whereColumn('quantity', '<=', 'reorder_level');
        }

        if ($request->filled('search')) {
            $search = $request->search;
            $query->whereHas('product', function ($q) use ($search) {
                $q->where('name', 'like', '%' . $search . '%')
                  ->orWhere('sku', 'like', '%' . $search . '%');
            });
        }

        if ($request->filled('status')) {
            $query->whereHas('product', function ($q) {
                $q->where('is_active', true);
            });
        }

        $perPage = min($request->integer('per_page', 15), 100);

        return InventoryResource::collection(
            $query->orderBy('product_id')->paginate($perPage)
        );
    }

    public function showBySku($sku)
    {
        $inventory = Inventory::with($this->relations)
            ->whereHas('product', fn ($q) => $q->where('sku', $sku))
            ->first();

        if (! $inventory) {
            return response()->json(['success' => false, 'message' => 'Resource not found'], 404);
        }

        return new InventoryResource($inventory);
    }

    public function show(Inventory $inventory)
    {
        return new InventoryResource($inventory->load($this->relations));
    }

    public function stockIn(Request $request)
    {
        $data = $request->validate([
            'product_id' => 'required|exists:products,id',
            'quantity' => 'required|integer|min:1',
            'notes' => 'nullable|string',
            'reference_type' => 'nullable|string',
            'reference_id' => 'nullable|integer',
        ]);

        try {
            DB::beginTransaction();

            $product = Product::select('id', 'reorder_level')->find($data['product_id']);
            $inventory = Inventory::lockForUpdate()->firstOrNew(
                ['product_id' => $data['product_id']],
                [
                    'quantity' => 0,
                    'reserved_quantity' => 0,
                    'reorder_level' => $product->reorder_level ?? 0,
                ]
            );

            $inventory->quantity += $data['quantity'];
            $inventory->last_counted_at = now();
            $inventory->save();

            $movement = StockMovement::create([
                'product_id' => $data['product_id'],
                'user_id' => $request->user()->id,
                'type' => 'in',
                'quantity' => $data['quantity'],
                'reference_type' => $data['reference_type'] ?? null,
                'reference_id' => $data['reference_id'] ?? null,
                'notes' => $data['notes'] ?? null,
            ]);

            DB::commit();
        } catch (\Throwable $e) {
            DB::rollBack();
            return response()->json([
                'success' => false,
                'message' => 'Stock adjustment failed. Please try again or contact support.',
            ], 500);
        }

        return (new InventoryResource($inventory->load($this->relations)))
            ->response()
            ->setStatusCode(201);
    }

    public function stockOut(Request $request)
    {
        $data = $request->validate([
            'product_id' => 'required|exists:products,id',
            'quantity' => 'required|integer|min:1',
            'notes' => 'nullable|string',
            'reference_type' => 'nullable|string',
            'reference_id' => 'nullable|integer',
        ]);

        try {
            DB::beginTransaction();

            $inventory = Inventory::lockForUpdate()
                ->where('product_id', $data['product_id'])
                ->first();

            if (! $inventory) {
                DB::rollBack();
                return response()->json([
                    'success' => false,
                    'message' => 'No inventory record found for this product',
                ], 404);
            }

            $available = $inventory->quantity - $inventory->reserved_quantity;

            if ($available < $data['quantity']) {
                DB::rollBack();
                return response()->json([
                    'success' => false,
                    'message' => 'Insufficient stock',
                    'data' => [
                        'available' => max($available, 0),
                        'requested' => $data['quantity'],
                    ],
                ], 422);
            }

            $inventory->quantity -= $data['quantity'];
            $inventory->save();

            $movement = StockMovement::create([
                'product_id' => $data['product_id'],
                'user_id' => $request->user()->id,
                'type' => 'out',
                'quantity' => $data['quantity'],
                'reference_type' => $data['reference_type'] ?? null,
                'reference_id' => $data['reference_id'] ?? null,
                'notes' => $data['notes'] ?? null,
            ]);

            DB::commit();
        } catch (\Throwable $e) {
            DB::rollBack();
            return response()->json([
                'success' => false,
                'message' => 'Stock adjustment failed. Please try again or contact support.',
            ], 500);
        }

        return new InventoryResource($inventory->load($this->relations));
    }

    public function adjustment(Request $request)
    {
        $data = $request->validate([
            'product_id' => 'required|exists:products,id',
            'quantity' => 'required|integer|min:0',
            'notes' => 'nullable|string',
        ]);

        try {
            DB::beginTransaction();

            $product = Product::select('id', 'reorder_level')->find($data['product_id']);
            $inventory = Inventory::lockForUpdate()->firstOrNew(
                ['product_id' => $data['product_id']],
                [
                    'quantity' => 0,
                    'reserved_quantity' => 0,
                    'reorder_level' => $product->reorder_level ?? 0,
                ]
            );

            $previous = $inventory->quantity;
            $inventory->quantity = $data['quantity'];
            $inventory->last_counted_at = now();
            $inventory->save();

            $movement = StockMovement::create([
                'product_id' => $data['product_id'],
                'user_id' => $request->user()->id,
                'type' => 'adjustment',
                'quantity' => $data['quantity'] - $previous,
                'notes' => ($data['notes'] ?? '') . ' | previous: ' . $previous . ', new: ' . $data['quantity'],
            ]);

            DB::commit();
        } catch (\Throwable $e) {
            DB::rollBack();
            return response()->json([
                'success' => false,
                'message' => 'Stock adjustment failed. Please try again or contact support.',
            ], 500);
        }

        return new InventoryResource($inventory->load($this->relations));
    }

    /**
     * Frontend-compatible adjustment: accepts a product NAME plus a movement
     * type (Stock In / Stock Out / Adjustment) and applies the delta.
     */
    public function adjustByName(Request $request)
    {
        $data = $request->validate([
            'product' => 'required|string',
            'type' => 'required|in:Stock In,Stock Out,Adjustment',
            'quantity' => 'required|integer|min:1',
            'reason' => 'nullable|string',
            'reference' => 'nullable|string',
        ]);

        $product = Product::where('name', $data['product'])->first();

        if (! $product) {
            return response()->json([
                'success' => false,
                'message' => 'Product not found: ' . $data['product'],
            ], 404);
        }

        try {
            DB::beginTransaction();

            $inventory = Inventory::lockForUpdate()->firstOrNew(
                ['product_id' => $product->id],
                [
                    'quantity' => 0,
                    'reserved_quantity' => 0,
                    'reorder_level' => optional($product)->reorder_level ?? 0,
                ]
            );

            $previous = $inventory->quantity;

            if ($data['type'] === 'Stock In') {
                $inventory->quantity += $data['quantity'];
            } elseif ($data['type'] === 'Stock Out') {
                $inventory->quantity = max(0, $inventory->quantity - $data['quantity']);
            } else {
                $inventory->quantity = $data['quantity'];
            }

            $inventory->last_counted_at = now();
            $inventory->save();

            $movementType = $data['type'] === 'Stock In' ? 'in' : ($data['type'] === 'Stock Out' ? 'out' : 'adjustment');

            StockMovement::create([
                'product_id' => $product->id,
                'user_id' => $request->user()->id,
                'type' => $movementType,
                'quantity' => $inventory->quantity - $previous,
                'reference_type' => 'adjustment',
                'reference_id' => null,
                'notes' => ($data['reason'] ?? '') . ' | previous: ' . $previous . ', new: ' . $inventory->quantity,
            ]);

            DB::commit();
        } catch (\Throwable $e) {
            DB::rollBack();
            return response()->json([
                'success' => false,
                'message' => 'Stock adjustment failed. Please try again or contact support.',
            ], 500);
        }

        return new InventoryResource($inventory->load($this->relations));
    }

    public function movements(Request $request)
    {
        $query = StockMovement::with(['product:id,name,sku', 'user:id,name']);

        if ($request->filled('product_id')) {
            $query->where('product_id', $request->product_id);
        }

        if ($request->filled('type')) {
            $query->where('type', $request->type);
        }

        $perPage = min($request->integer('per_page', 15), 100);

        return response()->json([
            'success' => true,
            'message' => 'Stock movements retrieved',
            'data' => $query->orderByDesc('created_at')->paginate($perPage),
        ]);
    }

    public function lowStock(Request $request)
    {
        $query = Inventory::with($this->relations)
            ->select('id', 'product_id', 'quantity', 'reorder_level', 'reserved_quantity')
            ->whereColumn('quantity', '<=', 'reorder_level');

        if ($request->filled('search')) {
            $search = $request->search;
            $query->whereHas('product', function ($q) use ($search) {
                $q->where('name', 'like', '%' . $search . '%')
                  ->orWhere('sku', 'like', '%' . $search . '%');
            });
        }

        $perPage = min($request->integer('per_page', 15), 100);

        return InventoryResource::collection(
            $query->orderBy('product_id')->paginate($perPage)
        );
    }
}
