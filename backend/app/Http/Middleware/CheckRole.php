<?php

namespace App\Http\Middleware;

use Closure;
use Illuminate\Http\Request;
use Illuminate\Support\Facades\Cache;
use Symfony\Component\HttpFoundation\Response;

class CheckRole
{
    /**
     * Allow the request if the authenticated user has ANY of the given role slugs.
     */
    public function handle(Request $request, Closure $next, string ...$roles): Response
    {
        $user = $request->user();

        if (! $user) {
            return response()->json([
                'success' => false,
                'message' => 'Forbidden',
            ], 403);
        }

        $roleSlug = Cache::remember(
            "user:{$user->id}:role",
            now()->addMinutes(30),
            fn () => $user->role?->slug
        );

        if (! $roleSlug || ! in_array($roleSlug, $roles, true)) {
            return response()->json([
                'success' => false,
                'message' => 'Forbidden',
            ], 403);
        }

        return $next($request);
    }
}
