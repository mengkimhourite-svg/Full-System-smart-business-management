<?php

namespace App\Http\Controllers\Manager;

use App\Http\Controllers\Controller;
use App\Http\Resources\ProductResource;
use App\Models\Category;
use App\Models\Inventory;
use App\Models\Product;
use Illuminate\Http\Request;
use Illuminate\Support\Facades\Cache;
use Illuminate\Support\Facades\Storage;

class ProductController extends Controller
{
    /**
     * Eager-load relations with only the columns the API actually needs.
     *
     * BEFORE: Product::with(['category', 'brand', 'supplier', 'inventory']) loaded ALL columns
     *         from each related table (name, slug, description, logo, created_at, updated_at, etc.)
     * AFTER:  Only select columns used by ProductResource: id, name for lookups; id,product_id,quantity,reorder_level for inventory
     */
    protected array $relations = ['category:id,name', 'brand:id,name', 'supplier:id,name', 'inventory:id,product_id,quantity,reorder_level'];

    public function index(Request $request)
    {
        $query = Product::with($this->relations);

        if ($request->filled('search')) {
            $search = $request->search;
            $query->where(function ($q) use ($search) {
                $q->where('name', 'like', '%' . $search . '%')
                  ->orWhere('sku', 'like', '%' . $search . '%')
                  ->orWhere('barcode', 'like', '%' . $search . '%');
            });
        }

        if ($request->filled('category')) {
            $query->whereHas('category', fn ($q) => $q->where('name', $request->category));
        }

        if ($request->filled('status')) {
            if ($request->status === 'Inactive') {
                $query->where('is_active', false);
            } else {
                $query->where('is_active', true);
            }
        }

        if ($request->filled('is_active')) {
            $query->where('is_active', $request->boolean('is_active'));
        }

        $sort = $request->input('sort_by', 'id');
        $dir = strtolower($request->input('sort_dir', 'asc'));
        $allowed = ['id', 'name', 'unit_price', 'cost_price', 'reorder_level', 'created_at'];
        if (! in_array($sort, $allowed)) {
            $sort = 'id';
        }
        if (! in_array($dir, ['asc', 'desc'])) {
            $dir = 'asc';
        }
        $query->orderBy($sort, $dir);

        $perPage = min($request->integer('per_page', 15), 100);

        return ProductResource::collection(
            $query->paginate($perPage)
        );
    }

    public function store(Request $request)
    {
        $data = $request->validate([
            'name' => 'required|string|max:255',
            'sku' => 'nullable|string|unique:products,sku',
            'description' => 'nullable|string',
            'category' => 'nullable|string',
            'brand' => 'nullable|string',
            'supplier' => 'nullable|string',
            'price' => 'required|numeric|min:0',
            'cost' => 'nullable|numeric|min:0',
            'stock' => 'nullable|integer|min:0',
            'min' => 'nullable|integer|min:0',
            'status' => 'nullable|string',
            'image_url' => 'nullable|file|image|mimes:jpeg,jpg,png,webp|max:5120',
        ]);

        $payload = $this->mapInput($data);

        if ($request->hasFile('image_url')) {
            $payload['image_url'] = $this->storeProductImage($request->file('image_url'));
        }

        $product = Product::create($payload);

        if (array_key_exists('stock', $data)) {
            Inventory::updateOrCreate(
                ['product_id' => $product->id],
                [
                    'quantity' => $data['stock'],
                    'reorder_level' => $data['min'] ?? 0,
                    'reserved_quantity' => 0,
                ]
            );
        }

        return (new ProductResource($product->load($this->relations)))
            ->response()
            ->setStatusCode(201);
    }

    public function show(Product $product)
    {
        return new ProductResource($product->load($this->relations));
    }

    public function update(Request $request, Product $product)
    {
        $data = $request->validate([
            'name' => 'sometimes|required|string|max:255',
            'sku' => 'nullable|string|unique:products,sku,' . $product->id,
            'description' => 'nullable|string',
            'category' => 'nullable|string',
            'brand' => 'nullable|string',
            'supplier' => 'nullable|string',
            'price' => 'sometimes|required|numeric|min:0',
            'cost' => 'nullable|numeric|min:0',
            'stock' => 'nullable|integer|min:0',
            'min' => 'nullable|integer|min:0',
            'status' => 'nullable|string',
            'image_url' => 'nullable|file|image|mimes:jpeg,jpg,png,webp|max:5120',
        ]);

        $payload = $this->mapInput($data, $product);

        if ($request->hasFile('image_url')) {
            if ($product->image_url) {
                $this->deleteProductImage($product->image_url);
            }
            $payload['image_url'] = $this->storeProductImage($request->file('image_url'));
        }

        $product->update($payload);

        if (array_key_exists('stock', $data)) {
            Inventory::updateOrCreate(
                ['product_id' => $product->id],
                [
                    'quantity' => $data['stock'],
                    'reorder_level' => $data['min'] ?? $product->reorder_level ?? 0,
                    'reserved_quantity' => 0,
                ]
            );
        }

        return new ProductResource($product->load($this->relations));
    }

    public function destroy(Product $product)
    {
        // Clean up associated image file
        if ($product->image_url) {
            $this->deleteProductImage($product->image_url);
        }

        // Clean up associated inventory record
        Inventory::where('product_id', $product->id)->delete();

        $product->delete();

        return response()->json([
            'success' => true,
            'message' => 'Product deleted',
            'data' => ['id' => $product->id],
        ]);
    }

    protected function mapInput(array $data, ?Product $product = null): array
    {
        $mapped = [];

        if (isset($data['name'])) {
            $mapped['name'] = $data['name'];
        }
        if (array_key_exists('sku', $data)) {
            $mapped['sku'] = $data['sku'];
        }
        if (array_key_exists('description', $data)) {
            $mapped['description'] = $data['description'];
        }
        if (! empty($data['category'])) {
            $categoryId = Cache::remember("categories:name:{$data['category']}", now()->addMinutes(10), function () use ($data) {
                return optional(Category::where('name', $data['category'])->first())->id;
            });
            $mapped['category_id'] = $categoryId;
        }
        if (! empty($data['brand'])) {
            $brandId = Cache::remember("brands:name:{$data['brand']}", now()->addMinutes(10), function () use ($data) {
                return optional(\App\Models\Brand::where('name', $data['brand'])->first())->id;
            });
            $mapped['brand_id'] = $brandId;
        }
        if (! empty($data['supplier'])) {
            $supplierId = Cache::remember("suppliers:name:{$data['supplier']}", now()->addMinutes(10), function () use ($data) {
                return optional(\App\Models\Supplier::where('name', $data['supplier'])->first())->id;
            });
            $mapped['supplier_id'] = $supplierId;
        }
        if (isset($data['price'])) {
            $mapped['unit_price'] = $data['price'];
        }
        if (array_key_exists('cost', $data)) {
            $mapped['cost_price'] = $data['cost'];
        }
        if (array_key_exists('min', $data)) {
            $mapped['reorder_level'] = $data['min'];
        }
        if (isset($data['status'])) {
            $mapped['is_active'] = $data['status'] !== 'Inactive';
        }

        return $mapped;
    }

    protected function storeProductImage($file): string
    {
        $path = $file->store('products', 'public');
        return Storage::disk('public')->url($path);
    }

    protected function deleteProductImage(string $url): void
    {
        $path = str_replace(Storage::disk('public')->url('/'), '', $url);
        if ($path && Storage::disk('public')->exists($path)) {
            Storage::disk('public')->delete($path);
        }
    }
}
