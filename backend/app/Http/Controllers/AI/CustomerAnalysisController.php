<?php

namespace App\Http\Controllers\AI;

use App\Http\Controllers\Controller;
use App\Services\AIService;

class CustomerAnalysisController extends Controller
{
    protected AIService $service;

    public function __construct(AIService $service)
    {
        $this->service = $service;
    }

    public function analyze()
    {
        return response()->json([
            'success' => true,
            'message' => 'Customer analysis',
            'data' => $this->service->customerAnalysis(),
        ]);
    }
}
