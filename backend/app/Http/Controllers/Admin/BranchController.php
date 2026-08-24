<?php

namespace App\Http\Controllers\Admin;

use App\Http\Controllers\Controller;
use App\Models\Branch;
use Illuminate\Http\Request;

class BranchController extends Controller
{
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
