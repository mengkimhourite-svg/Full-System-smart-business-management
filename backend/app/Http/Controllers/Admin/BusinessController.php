<?php

namespace App\Http\Controllers\Admin;

use App\Http\Controllers\Controller;
use App\Models\Business;
use Illuminate\Http\Request;

class BusinessController extends Controller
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

        $data['phone'] = $this->normalizePhone($data['phone'] ?? null);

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

        if (array_key_exists('phone', $data)) {
            $data['phone'] = $this->normalizePhone($data['phone']);
        }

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
