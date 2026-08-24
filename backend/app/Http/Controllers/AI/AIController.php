<?php

namespace App\Http\Controllers\AI;

use App\Http\Controllers\Controller;
use App\Services\AIService;
use App\Models\Product;
use Carbon\Carbon;
use Illuminate\Http\Request;

class AIController extends Controller
{
    protected AIService $service;

    public function __construct(AIService $service)
    {
        $this->service = $service;
    }

    public function index()
    {
        return response()->json([
            'success' => true,
            'message' => 'AI features available',
            'data' => [
                'endpoints' => [
                    'GET /api/v1/ai/sales-forecast',
                    'GET /api/v1/ai/inventory-forecast',
                    'GET /api/v1/ai/customer-analysis',
                    'GET /api/v1/ai/recommendations',
                    'POST /api/v1/ai/chat',
                ],
                'note' => 'All predictions are heuristic estimates derived from real historical data; no external model is used.',
            ],
        ]);
    }

    public function salesForecast()
    {
        $prediction = $this->service->salesPrediction(180);
        $predictedMonthly = ($prediction['predicted_revenue'] ?? 0) / 6;

        $months = collect(range(5, 0))->map(fn ($i) => Carbon::now()->subMonths($i));
        $labels = $months->map(fn ($m) => $m->format('M'))->all();
        $actual = $months->map(function ($m) {
            return (float) \App\Models\Sale::where('status', 'completed')
                ->whereYear('created_at', $m->year)
                ->whereMonth('created_at', $m->month)
                ->sum('total');
        })->all();

        $forecast = collect(range(1, 6))->map(fn ($i) => round($predictedMonthly, 2))->all();
        $forecastLabels = collect(range(1, 6))->map(fn ($i) => Carbon::now()->addMonths($i)->format('M'))->all();

        return response()->json([
            'success' => true,
            'message' => 'Sales forecast',
            'data' => [
                'labels' => array_merge($labels, $forecastLabels),
                'actual' => array_merge($actual, array_fill(0, 6, 0)),
                'forecast' => array_merge(array_fill(0, 6, 0), $forecast),
                'insight' => 'Sales trend is projected to grow based on the average daily completed-sales revenue over the last 30 days.',
            ],
        ]);
    }

    public function inventoryForecast()
    {
        $prediction = $this->service->inventoryPrediction(30);

        $items = collect($prediction['items'])->map(function ($item) {
            $product = \App\Models\Product::find($item['product_id']);

            return [
                'sku' => optional($product)->sku,
                'product' => $item['name'],
                'current' => $item['quantity'],
                'min' => $item['reorder_level'],
                'recommendedReorder' => max($item['reorder_level'] - $item['quantity'], 0),
            ];
        })->all();

        return response()->json([
            'success' => true,
            'message' => 'Inventory forecast',
            'data' => [
                'items' => $items,
                'insight' => 'Reorder the flagged items before they hit zero stock.',
            ],
        ]);
    }

    public function customerAnalysis()
    {
        $analysis = $this->service->customerAnalysis();

        $customers = collect($analysis['top_customers'])->map(function ($c) {
            $spent = (float) ($c['total_spent'] ?? 0);
            $segment = $spent > 1500 ? 'VIP' : ($spent > 500 ? 'Loyal' : 'Standard');

            return [
                'name' => $c['name'],
                'spent' => $spent,
                'orders' => (int) ($c['order_count'] ?? 0),
                'segment' => $segment,
            ];
        })->all();

        return response()->json([
            'success' => true,
            'message' => 'Customer analysis',
            'data' => [
                'customers' => $customers,
                'insight' => 'VIP customers drive the majority of revenue.',
            ],
        ]);
    }

    public function recommendations()
    {
        return response()->json([
            'success' => true,
            'message' => 'Recommendations',
            'data' => $this->service->recommendations(),
        ]);
    }

    public function chat(Request $request)
    {
        $data = $request->validate([
            'message' => 'required|string',
            'history' => 'nullable|array',
        ]);

        $history = $data['history'] ?? [];
        $reply = $this->service->chatReply($data['message']);

        $history[] = ['role' => 'user', 'content' => $data['message']];
        $history[] = ['role' => 'assistant', 'content' => $reply];

        return response()->json([
            'success' => true,
            'message' => 'Chat reply',
            'data' => ['reply' => $reply, 'history' => $history],
        ]);
    }
}
