<?php

namespace App\Http\Controllers\Admin;

use App\Http\Controllers\Controller;
use App\Models\Branch;
use Illuminate\Http\Request;

class BranchController extends Controller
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
        $query = Branch::with('business');

        if ($request->filled('business_id')) {
            $query->where('business_id', $request->business_id);
        }

        if ($request->filled('search')) {
            $search = $request->search;
            $query->where(function ($q) use ($search) {
                $q->where('name', 'like', '%' . $search . '%')
                  ->orWhere('location', 'like', '%' . $search . '%');
            });
        }

        if ($request->filled('is_active')) {
            $query->where('is_active', $request->boolean('is_active'));
        }

        $perPage = $request->integer('per_page', 15);
        $branches = $query->orderBy('id')->paginate($perPage);

        return response()->json([
            'success' => true,
            'message' => 'Branches retrieved',
            'data' => $branches,
        ]);
    }

    public function store(Request $request)
    {
        $data = $request->validate([
            'business_id' => 'nullable|exists:businesses,id',
            'name' => 'required|string|max:255',
            'slug' => 'nullable|string|unique:branches,slug',
            'location' => 'nullable|string',
            'phone' => 'nullable|string|max:50',
            'is_active' => 'boolean',
        ]);

        $data['phone'] = $this->normalizePhone($data['phone'] ?? null);

        $branch = Branch::create($data);

        return response()->json([
            'success' => true,
            'message' => 'Branch created',
            'data' => $branch->load('business'),
        ], 201);
    }

    public function show($id)
    {
        $branch = Branch::with('business')->find($id);

        if (! $branch) {
            return response()->json(['success' => false, 'message' => 'Resource not found'], 404);
        }

        return response()->json([
            'success' => true,
            'message' => 'Branch retrieved',
            'data' => $branch,
        ]);
    }

    public function update(Request $request, $id)
    {
        $branch = Branch::find($id);

        if (! $branch) {
            return response()->json(['success' => false, 'message' => 'Resource not found'], 404);
        }

        $data = $request->validate([
            'business_id' => 'nullable|exists:businesses,id',
            'name' => 'sometimes|required|string|max:255',
            'slug' => 'nullable|string|unique:branches,slug,' . $id,
            'location' => 'nullable|string',
            'phone' => 'nullable|string|max:50',
            'is_active' => 'boolean',
        ]);

        if (array_key_exists('phone', $data)) {
            $data['phone'] = $this->normalizePhone($data['phone']);
        }

        $branch->update($data);

        return response()->json([
            'success' => true,
            'message' => 'Branch updated',
            'data' => $branch->load('business'),
        ]);
    }

    public function destroy($id)
    {
        $branch = Branch::find($id);

        if (! $branch) {
            return response()->json(['success' => false, 'message' => 'Resource not found'], 404);
        }

        $branch->delete();

        return response()->json([
            'success' => true,
            'message' => 'Branch deleted',
        ]);
    }
}
