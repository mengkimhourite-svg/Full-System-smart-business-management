<?php

namespace App\Http\Controllers\Manager;

use App\Http\Controllers\Controller;
use App\Models\Category;
use Illuminate\Http\Request;
use Illuminate\Support\Facades\Cache;

class CategoryController extends Controller
{
    public function index(Request $request)
    {
        $query = Category::with('parent:id,name');

        if ($request->filled('search')) {
            $search = $request->search;
            $query->where(function ($q) use ($search) {
                $q->where('name', 'like', '%' . $search . '%')
                  ->orWhere('slug', 'like', '%' . $search . '%');
            });
        }

        if ($request->filled('parent_id')) {
            $query->where('parent_id', $request->parent_id);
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
            'message' => 'Categories retrieved',
            'data' => $query->paginate($perPage),
        ]);
    }

    public function store(Request $request)
    {
        $data = $request->validate([
            'name' => 'required|string|max:255',
            'slug' => 'nullable|string|unique:categories,slug',
            'description' => 'nullable|string',
            'parent_id' => 'nullable|exists:categories,id',
        ]);

        $category = Category::create($data);
        Cache::forget('categories:all');

        return response()->json([
            'success' => true,
            'message' => 'Category created',
            'data' => $category->load('parent:id,name'),
        ], 201);
    }

    public function show($id)
    {
        $category = Cache::remember("categories:{$id}", now()->addMinutes(10), function () use ($id) {
            return Category::with(['parent:id,name', 'children:id,name,slug,parent_id'])->find($id);
        });

        if (! $category) {
            return response()->json(['success' => false, 'message' => 'Resource not found'], 404);
        }

        return response()->json([
            'success' => true,
            'message' => 'Category retrieved',
            'data' => $category,
        ]);
    }

    public function update(Request $request, $id)
    {
        $category = Category::find($id);

        if (! $category) {
            return response()->json(['success' => false, 'message' => 'Resource not found'], 404);
        }

        $data = $request->validate([
            'name' => 'sometimes|required|string|max:255',
            'slug' => 'nullable|string|unique:categories,slug,' . $id,
            'description' => 'nullable|string',
            'parent_id' => 'nullable|exists:categories,id',
        ]);

        if (isset($data['parent_id']) && $data['parent_id'] == $id) {
            return response()->json([
                'success' => false,
                'message' => 'A category cannot be its own parent',
            ], 422);
        }

        $category->update($data);
        Cache::forget("categories:{$id}");
        Cache::forget('categories:all');

        return response()->json([
            'success' => true,
            'message' => 'Category updated',
            'data' => $category->load('parent:id,name'),
        ]);
    }

    public function destroy($id)
    {
        $category = Category::find($id);

        if (! $category) {
            return response()->json(['success' => false, 'message' => 'Resource not found'], 404);
        }

        $category->delete();
        Cache::forget("categories:{$id}");
        Cache::forget('categories:all');

        return response()->json([
            'success' => true,
            'message' => 'Category deleted',
        ]);
    }
}
