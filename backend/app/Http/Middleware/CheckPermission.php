<?php

namespace App\Http\Middleware;

use Closure;
use Illuminate\Http\Request;
use Illuminate\Support\Facades\Cache;
use Symfony\Component\HttpFoundation\Response;

class CheckPermission
{
    /**
     * Allow the request if the authenticated user has ANY of the given permissions.
     * Authorization is always enforced server-side (never trust the frontend).
     */
    public function handle(Request $request, Closure $next, string ...$permissions): Response
    {
        $user = $request->user();

        if (! $user || ! $user->role) {
            return response()->json([
                'success' => false,
                'message' => 'Forbidden',
            ], 403);
        }

        $userPermissions = Cache::remember(
            "user:{$user->id}:permissions",
            now()->addMinutes(30),
            fn () => $user->role->permissions->pluck('slug')->toArray()
        );

        foreach ($permissions as $permission) {
            if (in_array($permission, $userPermissions, true)) {
                return $next($request);
            }
        }

        return response()->json([
            'success' => false,
            'message' => 'Forbidden',
        ], 403);
    }
}
