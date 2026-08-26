<?php

namespace App\Http\Controllers\Manager;

use App\Http\Controllers\Controller;
use App\Models\Brand;
use Illuminate\Http\Request;
use Illuminate\Support\Facades\Cache;

class BrandController extends Controller
{
    public function index(Request $request)
    {
        $query = Brand::query();

        if ($request->filled('search')) {
            $search = $request->search;
            $query->where(function ($q) use ($search) {
                $q->where('name', 'like', '%' . $search . '%')
                  ->orWhere('description', 'like', '%' . $search . '%');
            });
        }

        if ($request->filled('is_active')) {
            $query->where('is_active', $request->boolean('is_active'));
        }

        $sort = $request->input('sort_by', 'id');
        $dir = strtolower($request->input('sort_dir', 'asc'));
        $allowed = ['id', 'name', 'created_at'];
        if (! in_array($sort, $allowed)) {
            $sort = 'id';
        }
        if (! in_array($dir, ['asc', 'desc'])) {
            $dir = 'asc';
        }
        $query->orderBy($sort, $dir);

        $perPage = min($request->integer('per_page', 15), 100);

        return response()->json([
            'success' => true,
            'message' => 'Brands retrieved',
            'data' => $query->paginate($perPage),
        ]);
    }

    public function store(Request $request)
    {
        $data = $request->validate([
            'name' => 'required|string|max:255',
            'description' => 'nullable|string',
            'logo' => 'nullable|string',
            'is_active' => 'boolean',
        ]);

        $brand = Brand::create($data);
        Cache::forget('brands:all');

        return response()->json([
            'success' => true,
            'message' => 'Brand created',
            'data' => $brand,
        ], 201);
    }

    public function show($id)
    {
        $brand = Cache::remember("brands:{$id}", now()->addMinutes(10), function () use ($id) {
            return Brand::find($id);
        });

        if (! $brand) {
            return response()->json(['success' => false, 'message' => 'Resource not found'], 404);
        }

        return response()->json([
            'success' => true,
            'message' => 'Brand retrieved',
            'data' => $brand,
        ]);
    }

    public function update(Request $request, $id)
    {
        $brand = Brand::find($id);

        if (! $brand) {
            return response()->json(['success' => false, 'message' => 'Resource not found'], 404);
        }

        $data = $request->validate([
            'name' => 'sometimes|required|string|max:255',
            'description' => 'nullable|string',
            'logo' => 'nullable|string',
            'is_active' => 'boolean',
        ]);

        $brand->update($data);
        Cache::forget("brands:{$id}");
        Cache::forget('brands:all');

        return response()->json([
            'success' => true,
            'message' => 'Brand updated',
            'data' => $brand,
        ]);
    }

    public function destroy($id)
    {
        $brand = Brand::find($id);

        if (! $brand) {
            return response()->json(['success' => false, 'message' => 'Resource not found'], 404);
        }

        $brand->delete();
        Cache::forget("brands:{$id}");
        Cache::forget('brands:all');

        return response()->json([
            'success' => true,
            'message' => 'Brand deleted',
        ]);
    }
}
