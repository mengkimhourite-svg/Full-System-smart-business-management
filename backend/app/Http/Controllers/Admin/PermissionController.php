<?php

namespace App\Http\Controllers\Admin;

use App\Http\Controllers\Controller;
use App\Models\Permission;
use Illuminate\Http\Request;

class PermissionController extends Controller
{
    public function index()
    {
        $permissions = Permission::orderBy('id')->get();

        return response()->json([
            'success' => true,
            'message' => 'Permissions retrieved',
            'data' => $permissions,
        ]);
    }
}
