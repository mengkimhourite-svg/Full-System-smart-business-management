<?php

namespace App\Http\Middleware;

use Illuminate\Auth\Middleware\Authenticate as Middleware;
use Illuminate\Http\Request;

class Authenticate extends Middleware
{
    /**
     * This is a JSON-only API, so unauthenticated requests must never be
     * redirected (there is no 'login' web route). Returning null lets the
     * parent throw an AuthenticationException, which the exception handler
     * renders as a 401 JSON response.
     */
    protected function redirectTo(Request $request): ?string
    {
        return null;
    }
}
