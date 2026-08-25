<?php

namespace App\Http\Controllers\Manager;

use App\Http\Controllers\Controller;
use App\Models\Supplier;
use Illuminate\Http\Request;

class SupplierController extends Controller
{
    public function index(Request $request)
    {
        $query = Supplier::query();

        if ($request->filled('search')) {
            $search = $request->search;
            $query->where(function ($q) use ($search) {
                $q->where('name', 'like', '%' . $search . '%')
                  ->orWhere('contact_name', 'like', '%' . $search . '%')
                  ->orWhere('email', 'like', '%' . $search . '%');
            });
        }

        if ($request->filled('is_active')) {
            $query->where('is_active', $request->boolean('is_active'));
        }

        $sortBy = in_array($request->sort_by, ['name', 'created_at', 'email']) ? $request->sort_by : 'name';
        $sortDir = $request->sort_dir === 'desc' ? 'desc' : 'asc';

        $perPage = $request->integer('per_page', 15);

        return response()->json([
            'success' => true,
            'message' => 'Suppliers retrieved',
            'data' => $query->orderBy($sortBy, $sortDir)->paginate($perPage),
        ]);
    }

    public function store(Request $request)
    {
        $data = $request->validate([
            'name' => 'required|string|max:255',
            'contact_name' => 'nullable|string|max:255',
            'email' => 'nullable|email|max:255',
            'phone' => 'nullable|string|max:50',
            'address' => 'nullable|string',
            'is_active' => 'boolean',
        ]);

        $supplier = Supplier::create($data);

        return response()->json([
            'success' => true,
            'message' => 'Supplier created',
            'data' => $supplier,
        ], 201);
    }

    public function show($id)
    {
        $supplier = Supplier::with('products')->find($id);

        if (! $supplier) {
            return response()->json(['success' => false, 'message' => 'Resource not found'], 404);
        }

        return response()->json([
            'success' => true,
            'message' => 'Supplier retrieved',
            'data' => $supplier,
        ]);
    }

    public function update(Request $request, $id)
    {
        $supplier = Supplier::find($id);

        if (! $supplier) {
            return response()->json(['success' => false, 'message' => 'Resource not found'], 404);
        }

        $data = $request->validate([
            'name' => 'sometimes|required|string|max:255',
            'contact_name' => 'nullable|string|max:255',
            'email' => 'nullable|email|max:255',
            'phone' => 'nullable|string|max:50',
            'address' => 'nullable|string',
            'is_active' => 'boolean',
        ]);

        $supplier->update($data);

        return response()->json([
            'success' => true,
            'message' => 'Supplier updated',
            'data' => $supplier,
        ]);
    }

    public function destroy($id)
    {
        $supplier = Supplier::find($id);

        if (! $supplier) {
            return response()->json(['success' => false, 'message' => 'Resource not found'], 404);
        }

        $supplier->delete();

        return response()->json([
            'success' => true,
            'message' => 'Supplier deleted',
            'data' => ['id' => $id],
        ]);
    }

    /**
     * List products supplied by a given supplier (supplier -> product linkage).
     */
    public function products($id)
    {
        $supplier = Supplier::find($id);

        if (! $supplier) {
            return response()->json(['success' => false, 'message' => 'Resource not found'], 404);
        }

        $perPage = request()->integer('per_page', 15);

        return response()->json([
            'success' => true,
            'message' => 'Supplier products retrieved',
            'data' => $supplier->products()->orderBy('name')->paginate($perPage),
        ]);
    }

    /**
     * List purchases made from a given supplier.
     */
    public function purchases($id)
    {
        $supplier = Supplier::find($id);

        if (! $supplier) {
            return response()->json(['success' => false, 'message' => 'Resource not found'], 404);
        }

        $perPage = request()->integer('per_page', 15);

        return response()->json([
            'success' => true,
            'message' => 'Supplier purchases retrieved',
            'data' => $supplier->purchases()->with('user')->orderByDesc('created_at')->paginate($perPage),
        ]);
    }
}
