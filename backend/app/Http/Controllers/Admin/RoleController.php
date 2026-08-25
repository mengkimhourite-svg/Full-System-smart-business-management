<?php

namespace App\Http\Controllers\Admin;

use App\Http\Controllers\Controller;
use App\Models\Permission;
use App\Models\Role;
use App\Models\User;
use Illuminate\Http\Request;
use Illuminate\Pagination\LengthAwarePaginator;
use Illuminate\Support\Facades\Cache;

class RoleController extends Controller
{
    public function index(Request $request)
    {
        $perPage = $request->integer('per_page', 15);

        $roles = Cache::remember('roles:all', now()->addMinutes(60), function () {
            return Role::with('permissions')->orderBy('id')->get();
        });

        $paginator = new LengthAwarePaginator(
            $roles->forPage(1, $perPage),
            $roles->count(),
            $perPage,
            1,
            ['path' => url('api/v1/roles')]
        );

        return response()->json([
            'success' => true,
            'message' => 'Roles retrieved',
            'data' => $paginator,
        ]);
    }

    public function store(Request $request)
    {
        $data = $request->validate([
            'name' => 'required|string|max:255',
            'slug' => 'required|string|unique:roles,slug|regex:/^[a-z0-9-]+$/',
            'description' => 'nullable|string',
        ]);

        $role = Role::create($data);

        $this->clearRoleCaches();

        return response()->json([
            'success' => true,
            'message' => 'Role created',
            'data' => $role,
        ], 201);
    }

    public function show($id)
    {
        $role = Cache::remember("roles:{$id}", now()->addMinutes(60), function () use ($id) {
            return Role::with('permissions')->find($id);
        });

        if (! $role) {
            return response()->json(['success' => false, 'message' => 'Resource not found'], 404);
        }

        return response()->json([
            'success' => true,
            'message' => 'Role retrieved',
            'data' => $role,
        ]);
    }

    public function update(Request $request, $id)
    {
        $role = Role::find($id);

        if (! $role) {
            return response()->json(['success' => false, 'message' => 'Resource not found'], 404);
        }

        $data = $request->validate([
            'name' => 'sometimes|required|string|max:255',
            'slug' => 'sometimes|required|string|unique:roles,slug,' . $id . '|regex:/^[a-z0-9-]+$/',
            'description' => 'nullable|string',
        ]);

        $role->update($data);

        $this->clearRoleCaches();

        return response()->json([
            'success' => true,
            'message' => 'Role updated',
            'data' => $role,
        ]);
    }

    public function destroy($id)
    {
        $role = Role::find($id);

        if (! $role) {
            return response()->json(['success' => false, 'message' => 'Resource not found'], 404);
        }

        if ($role->slug === 'super-admin') {
            return response()->json(['success' => false, 'message' => 'The super-admin role cannot be deleted'], 403);
        }

        $role->delete();

        $this->clearRoleCaches();

        return response()->json([
            'success' => true,
            'message' => 'Role deleted',
        ]);
    }

    public function assignPermissions(Request $request, $id)
    {
        $role = Role::find($id);

        if (! $role) {
            return response()->json(['success' => false, 'message' => 'Resource not found'], 404);
        }

        $data = $request->validate([
            'permissions' => 'required|array',
            'permissions.*' => 'exists:permissions,id',
        ]);

        $role->permissions()->syncWithoutDetaching($data['permissions']);

        $this->clearRoleCaches();
        $this->clearUserPermissionCaches($role);

        return response()->json([
            'success' => true,
            'message' => 'Permissions assigned',
            'data' => $role->load('permissions'),
        ]);
    }

    public function removePermission($id, $permissionId)
    {
        $role = Role::find($id);

        if (! $role) {
            return response()->json(['success' => false, 'message' => 'Resource not found'], 404);
        }

        $role->permissions()->detach($permissionId);

        $this->clearRoleCaches();
        $this->clearUserPermissionCaches($role);

        return response()->json([
            'success' => true,
            'message' => 'Permission removed',
            'data' => $role->load('permissions'),
        ]);
    }

    private function clearRoleCaches(): void
    {
        Cache::forget('roles:all');
        Cache::forget("roles:{$this->getRouteRoleId()}");
    }

    private function clearUserPermissionCaches(Role $role): void
    {
        $userIds = $role->users()->pluck('users.id')->toArray();

        foreach ($userIds as $userId) {
            Cache::forget("user:{$userId}:permissions");
        }
    }

    private function getRouteRoleId(): int
    {
        return request()->route('role')
            ? (is_object(request()->route('role')) ? request()->route('role')->id : request()->route('role'))
            : 0;
    }
}
