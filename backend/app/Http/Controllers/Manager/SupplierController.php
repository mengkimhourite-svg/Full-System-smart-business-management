<?php

namespace App\Http\Controllers\Manager;

use App\Http\Controllers\Controller;
use App\Models\Supplier;
use Illuminate\Http\Request;
use Illuminate\Support\Facades\Cache;

class SupplierController extends Controller
{
    /**
     * Normalize a phone number to Cambodia format: +855XXXXXXXXX.
     */
    protected function normalizePhone(?string $phone): ?string
    {
        if (empty($phone)) return null;
        $digits = preg_replace('/\D/', '', $phone);
        if (str_starts_with($digits, '0')) $digits = substr($digits, 1);
        if (str_starts_with($digits, '855')) $digits = substr($digits, 3);
        if (strlen($digits) < 8 || strlen($digits) > 9) return $phone;
        return '+855' . $digits;
    }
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

        $perPage = min($request->integer('per_page', 15), 100);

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

        $data['phone'] = $this->normalizePhone($data['phone'] ?? null);

        $supplier = Supplier::create($data);

        return response()->json([
            'success' => true,
            'message' => 'Supplier created',
            'data' => $supplier,
        ], 201);
    }

    public function show($id)
    {
        $supplier = Cache::remember("suppliers:{$id}", now()->addMinutes(10), function () use ($id) {
            return Supplier::with('products:id,name,sku,unit_price,is_active')->find($id);
        });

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

        if (array_key_exists('phone', $data)) {
            $data['phone'] = $this->normalizePhone($data['phone']);
        }

        $supplier->update($data);
        Cache::forget("suppliers:{$id}");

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
        Cache::forget("suppliers:{$id}");

        return response()->json([
            'success' => true,
            'message' => 'Supplier deleted',
            'data' => ['id' => $id],
        ]);
    }

    public function products($id)
    {
        $supplier = Supplier::find($id);

        if (! $supplier) {
            return response()->json(['success' => false, 'message' => 'Resource not found'], 404);
        }

        $perPage = min(request()->integer('per_page', 15), 100);

        return response()->json([
            'success' => true,
            'message' => 'Supplier products retrieved',
            'data' => $supplier->products()->select('id', 'name', 'sku', 'unit_price', 'is_active')->orderBy('name')->paginate($perPage),
        ]);
    }

    public function purchases($id)
    {
        $supplier = Supplier::find($id);

        if (! $supplier) {
            return response()->json(['success' => false, 'message' => 'Resource not found'], 404);
        }

        $perPage = min(request()->integer('per_page', 15), 100);

        return response()->json([
            'success' => true,
            'message' => 'Supplier purchases retrieved',
            'data' => $supplier->purchases()->with('user:id,name')->orderByDesc('created_at')->paginate($perPage),
        ]);
    }
}
