<?php

namespace App\Http\Controllers\AI;

use App\Http\Controllers\Controller;
use App\Services\AIService;
use Illuminate\Http\Request;

class SalesPredictionController extends Controller
{
    protected AIService $service;

    public function __construct(AIService $service)
    {
        $this->service = $service;
    }

    public function predict(Request $request)
    {
        $days = $request->integer('days', 30);

        return response()->json([
            'success' => true,
            'message' => 'Sales prediction',
            'data' => $this->service->salesPrediction($days),
        ]);
    }
}
