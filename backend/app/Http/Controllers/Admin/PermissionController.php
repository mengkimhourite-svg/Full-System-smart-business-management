<?php

namespace App\Http\Controllers\Admin;

use App\Http\Controllers\Controller;
use App\Models\Permission;
use Illuminate\Http\Request;
use Illuminate\Support\Facades\Cache;

class PermissionController extends Controller
{
    public function index()
    {
        $permissions = Cache::remember('permissions:all', now()->addMinutes(60), function () {
            return Permission::orderBy('id')->get();
        });

        return response()->json([
            'success' => true,
            'message' => 'Permissions retrieved',
            'data' => $permissions,
        ]);
    }
}
