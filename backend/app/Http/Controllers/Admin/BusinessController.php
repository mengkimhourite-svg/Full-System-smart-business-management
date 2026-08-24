<?php

namespace App\Http\Controllers\Admin;

use App\Http\Controllers\Controller;
use App\Models\Business;
use Illuminate\Http\Request;

class BusinessController extends Controller
{
    public function index(Request $request)
    {
        $query = Business::query();

        if ($request->filled('search')) {
            $search = $request->search;
            $query->where(function ($q) use ($search) {
                $q->where('name', 'like', '%' . $search . '%')
                  ->orWhere('email', 'like', '%' . $search . '%');
            });
        }

        if ($request->filled('is_active')) {
            $query->where('is_active', $request->boolean('is_active'));
        }

        $perPage = $request->integer('per_page', 15);
        $businesses = $query->orderBy('id')->paginate($perPage);

        return response()->json([
            'success' => true,
            'message' => 'Businesses retrieved',
            'data' => $businesses,
        ]);
    }

    public function store(Request $request)
    {
        $data = $request->validate([
            'name' => 'required|string|max:255',
            'slug' => 'nullable|string|unique:businesses,slug',
            'email' => 'nullable|email',
            'phone' => 'nullable|string|max:50',
            'address' => 'nullable|string',
            'is_active' => 'boolean',
        ]);

        $business = Business::create($data);

        return response()->json([
            'success' => true,
            'message' => 'Business created',
            'data' => $business,
        ], 201);
    }

    public function show($id)
    {
        $business = Business::with('branches')->find($id);

        if (! $business) {
            return response()->json(['success' => false, 'message' => 'Resource not found'], 404);
        }

        return response()->json([
            'success' => true,
            'message' => 'Business retrieved',
            'data' => $business,
        ]);
    }

    public function update(Request $request, $id)
    {
        $business = Business::find($id);

        if (! $business) {
            return response()->json(['success' => false, 'message' => 'Resource not found'], 404);
        }

        $data = $request->validate([
            'name' => 'sometimes|required|string|max:255',
            'slug' => 'nullable|string|unique:businesses,slug,' . $id,
            'email' => 'nullable|email',
            'phone' => 'nullable|string|max:50',
            'address' => 'nullable|string',
            'is_active' => 'boolean',
        ]);

        $business->update($data);

        return response()->json([
            'success' => true,
            'message' => 'Business updated',
            'data' => $business,
        ]);
    }

    public function destroy($id)
    {
        $business = Business::find($id);

        if (! $business) {
            return response()->json(['success' => false, 'message' => 'Resource not found'], 404);
        }

        $business->delete();

        return response()->json([
            'success' => true,
            'message' => 'Business deleted',
        ]);
    }
}
