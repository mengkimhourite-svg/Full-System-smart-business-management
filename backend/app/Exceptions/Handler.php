<?php

namespace App\Exceptions;

use Illuminate\Auth\AuthenticationException;
use Illuminate\Foundation\Exceptions\Handler as ExceptionHandler;
use Illuminate\Validation\ValidationException;
use Throwable;

class Handler extends ExceptionHandler
{
    /**
     * The list of the inputs that are never flashed to the session on validation exceptions.
     *
     * @var array<int, string>
     */
    protected $dontFlash = [
        'current_password',
        'password',
        'password_confirmation',
    ];

    /**
     * Register the exception handling callbacks for the application.
     */
    public function register(): void
    {
        $this->reportable(function (Throwable $e) {
            //
        });
    }

    /**
     * Convert an authentication exception into a standardized JSON response.
     * This API is JSON-only, so we never attempt an HTML redirect.
     */
    protected function unauthenticated($request, AuthenticationException $exception)
    {
        return response()->json([
            'success' => false,
            'message' => 'Unauthenticated',
        ], 401);
    }

    /**
     * Render validation errors as standardized JSON for both JSON and
     * non-JSON requests (this is a pure REST API).
     */
    protected function invalidJson($request, ValidationException $exception)
    {
        return response()->json([
            'success' => false,
            'message' => 'Validation failed',
            'errors' => $exception->errors(),
        ], $exception->status);
    }

    protected function invalid($request, ValidationException $exception)
    {
        return $this->invalidJson($request, $exception);
    }

    /**
     * Render uncaught exceptions. For API requests we always return a clean,
     * structured JSON error and never leak a raw stack trace to the client
     * (even when APP_DEBUG is enabled).
     */
    public function render($request, Throwable $e)
    {
        if ($e instanceof AuthenticationException) {
            return $this->unauthenticated($request, $e);
        }

        // Delegate to the base handler so framework exceptions (ModelNotFound ->
        // 404, Authorization -> 403, Validation -> 422, etc.) keep their correct
        // HTTP status. We only sanitize genuine 500s for API clients so internal
        // details are never leaked, even when APP_DEBUG is enabled.
        $response = parent::render($request, $e);

        if ($request->is('api/*') && $response->getStatusCode() === 500) {
            return response()->json([
                'success' => false,
                'message' => 'An unexpected error occurred. Please try again later.',
            ], 500);
        }

        return $response;
    }
}
