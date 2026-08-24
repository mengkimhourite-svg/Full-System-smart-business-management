<?php

namespace App\Http\Controllers\AI;

use App\Http\Controllers\Controller;
use App\Services\AIService;
use Illuminate\Http\Request;

class InventoryPredictionController extends Controller
{
    protected AIService $service;

    public function __construct(AIService $service)
    {
        $this->service = $service;
    }

    public function predict(Request $request)
    {
        $horizon = $request->integer('horizon', 30);

        return response()->json([
            'success' => true,
            'message' => 'Inventory prediction',
            'data' => $this->service->inventoryPrediction($horizon),
        ]);
    }
}
