<?php

namespace App\Http\Middleware;

use Closure;
use Illuminate\Http\Request;
use Illuminate\Support\Facades\DB;
use Illuminate\Support\Facades\Log;
use Symfony\Component\HttpFoundation\Response;

class LogSlowQueries
{
    protected float $threshold;

    public function __construct(float $threshold = 500.0)
    {
        $this->threshold = $threshold;
    }

    public function handle(Request $request, Closure $next): Response
    {
        $start = microtime(true);

        DB::listen(function ($query) {
            $time = $query->time;
            if ($time >= $this->threshold) {
                Log::warning('Slow query detected', [
                    'sql' => $query->sql,
                    'bindings' => $query->bindings,
                    'time' => "{$time}ms",
                    'path' => request()->path(),
                    'method' => request()->method(),
                ]);
            }
        });

        $response = $next($request);

        $totalTime = round((microtime(true) - $start) * 1000, 2);
        $response->headers->set('X-Response-Time', "{$totalTime}ms");

        if ($totalTime > $this->threshold) {
            Log::warning('Slow API response', [
                'path' => $request->path(),
                'method' => $request->method(),
                'total_time' => "{$totalTime}ms",
                'status' => $response->getStatusCode(),
            ]);
        }

        return $response;
    }
}
