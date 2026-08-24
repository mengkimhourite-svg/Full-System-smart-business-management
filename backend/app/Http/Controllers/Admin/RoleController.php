<?php

namespace App\Http\Controllers\Admin;

use App\Http\Controllers\Controller;
use App\Models\Permission;
use App\Models\Role;
use Illuminate\Http\Request;

class RoleController extends Controller
{
    public function index()
    {
        $roles = Role::with('permissions')->orderBy('id')->paginate(15);

        return response()->json([
            'success' => true,
            'message' => 'Roles retrieved',
            'data' => $roles,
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

        return response()->json([
            'success' => true,
            'message' => 'Role created',
            'data' => $role,
        ], 201);
    }

    public function show($id)
    {
        $role = Role::with('permissions')->find($id);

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

        return response()->json([
            'success' => true,
            'message' => 'Permission removed',
            'data' => $role->load('permissions'),
        ]);
    }
}
