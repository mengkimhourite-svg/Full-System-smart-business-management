<?php

namespace App\Http\Controllers\Admin;

use App\Http\Controllers\Controller;
use App\Models\Branch;
use App\Models\Role;
use App\Models\User;
use Illuminate\Http\Request;
use Illuminate\Support\Facades\Hash;

class UserController extends Controller
{
    public function index(Request $request)
    {
        $query = User::select('id', 'name', 'email', 'role_id', 'is_active', 'business_id', 'branch_id', 'created_at')
            ->with('role:id,name,slug');

        if ($request->filled('search')) {
            $search = $request->search;
            $query->where(function ($q) use ($search) {
                $q->where('name', 'like', '%' . $search . '%')
                  ->orWhere('email', 'like', '%' . $search . '%');
            });
        }

        if ($request->filled('role_id')) {
            $query->where('role_id', $request->role_id);
        }

        if ($request->filled('is_active')) {
            $query->where('is_active', $request->boolean('is_active'));
        }

        $perPage = $request->integer('per_page', 15);
        $users = $query->orderBy('id')->paginate($perPage);

        return response()->json([
            'success' => true,
            'message' => 'Users retrieved',
            'data' => $users,
        ]);
    }

    public function store(Request $request)
    {
        $data = $request->validate([
            'name' => 'required|string|max:255',
            'email' => 'required|email|unique:users,email',
            'password' => 'required|string|min:8',
            'role_id' => 'nullable|exists:roles,id',
            'is_active' => 'boolean',
            'business_id' => 'nullable|exists:businesses,id',
            'branch_id' => 'nullable|exists:branches,id',
        ]);

        $defaultRole = \Illuminate\Support\Facades\Cache::remember('roles:default:staff', now()->addMinutes(60), fn () => Role::where('slug', 'staff')->first());
        $roleId = $data['role_id'] ?? optional($defaultRole)->id;

        // Enforce tenancy: a business-scoped user can only create users inside
        // their own business (and a branch belonging to it). A global/super
        // admin may assign any business, but never one that does not exist.
        [$businessId, $branchId] = $this->resolveTenancy($request);

        $user = User::create([
            'name' => $data['name'],
            'email' => $data['email'],
            'password' => $data['password'],
            'role_id' => $roleId,
            'is_active' => $data['is_active'] ?? true,
            'business_id' => $businessId,
            'branch_id' => $branchId,
            'email_verified_at' => now(),
        ]);

        return response()->json([
            'success' => true,
            'message' => 'User created',
            'data' => $user->load('role'),
        ], 201);
    }

    public function show($id)
    {
        $user = User::with('role')->find($id);

        if (! $user) {
            return response()->json(['success' => false, 'message' => 'Resource not found'], 404);
        }

        return response()->json([
            'success' => true,
            'message' => 'User retrieved',
            'data' => $user,
        ]);
    }

    public function update(Request $request, $id)
    {
        $user = User::find($id);

        if (! $user) {
            return response()->json(['success' => false, 'message' => 'Resource not found'], 404);
        }

        $data = $request->validate([
            'name' => 'sometimes|required|string|max:255',
            'email' => 'sometimes|required|email|unique:users,email,' . $id,
            'password' => 'nullable|string|min:8',
            'role_id' => 'nullable|exists:roles,id',
            'is_active' => 'boolean',
            'business_id' => 'nullable|exists:businesses,id',
            'branch_id' => 'nullable|exists:branches,id',
        ]);

        if (! empty($data['password'])) {
            // Password will be auto-hashed by the User model's 'hashed' cast.
        } else {
            unset($data['password']);
        }

        // Re-apply tenancy rules on update. Non-global users cannot move a
        // record out of their own business; only the business/branch may be
        // kept or cleared within that business.
        [$businessId, $branchId] = $this->resolveTenancy($request, $user);
        $data['business_id'] = $businessId;
        $data['branch_id'] = $branchId;

        $user->update($data);

        return response()->json([
            'success' => true,
            'message' => 'User updated',
            'data' => $user->load('role'),
        ]);
    }

    public function destroy($id)
    {
        $user = User::find($id);

        if (! $user) {
            return response()->json(['success' => false, 'message' => 'Resource not found'], 404);
        }

        $user->delete();

        return response()->json([
            'success' => true,
            'message' => 'User deleted',
        ]);
    }

    /**
     * Resolve the (business_id, branch_id) a user is allowed to be assigned.
     *
     * Global users (super-admin, or any user without a business) may place a
     * user in any existing business (or leave them global with null). A
     * business-scoped user can ONLY create/keep users inside their own
     * business and a branch that belongs to it — an attempted cross-business
     * assignment from the frontend is ignored, preventing privilege escalation
     * and accidental cross-tenant data exposure.
     */
    protected function resolveTenancy(Request $request, ?User $existing = null): array
    {
        $authUser = $request->user();
        $isGlobal = $authUser->business_id === null
            || ($authUser->role && $authUser->role->slug === 'super-admin');

        if ($isGlobal) {
            $businessId = $request->input('business_id');
        } else {
            // Non-global users are locked to their own business.
            $businessId = $authUser->business_id;
        }

        // Determine the requested branch, defaulting to the existing value
        // (on update) when the caller did not supply one.
        $branchId = $request->input('branch_id');
        if ($branchId === null && $existing) {
            $branchId = $existing->branch_id;
        }
        if ($branchId === null && ! $isGlobal && $authUser->branch_id) {
            $branchId = $authUser->branch_id;
        }

        // A branch must belong to the resolved business; otherwise drop it.
        if ($branchId && $businessId) {
            $branchBelongs = Branch::where('id', $branchId)
                ->where('business_id', $businessId)
                ->exists();
            if (! $branchBelongs) {
                $branchId = null;
            }
        } elseif ($branchId && ! $businessId) {
            // Branch without a business is invalid.
            $branchId = null;
        }

        return [$businessId, $branchId];
    }

    public function status(Request $request, $id)
    {
        $user = User::find($id);

        if (! $user) {
            return response()->json(['success' => false, 'message' => 'Resource not found'], 404);
        }

        $data = $request->validate([
            'is_active' => 'required|boolean',
        ]);

        $user->update(['is_active' => $data['is_active']]);

        return response()->json([
            'success' => true,
            'message' => 'User status updated',
            'data' => $user->load('role'),
        ]);
    }
}
