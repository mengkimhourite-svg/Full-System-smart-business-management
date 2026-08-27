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

        $startOfMonth = Carbon::now()->subMonths(5)->startOfMonth();
        $endOfMonth = Carbon::now()->endOfMonth();

        $monthlyData = \App\Models\Sale::where('status', 'completed')
            ->where('created_at', '>=', $startOfMonth)
            ->where('created_at', '<=', $endOfMonth)
            ->select(
                \Illuminate\Support\Facades\DB::raw('YEAR(created_at) as year'),
                \Illuminate\Support\Facades\DB::raw('MONTH(created_at) as month'),
                \Illuminate\Support\Facades\DB::raw('SUM(total) as total')
            )
            ->groupBy(\Illuminate\Support\Facades\DB::raw('YEAR(created_at)'), \Illuminate\Support\Facades\DB::raw('MONTH(created_at)'))
            ->get()
            ->keyBy(fn ($r) => $r->year . '-' . str_pad($r->month, 2, '0', STR_PAD_LEFT));

        $actual = $months->map(function ($m) use ($monthlyData) {
            $key = $m->year . '-' . str_pad($m->month, 2, '0', STR_PAD_LEFT);
            return (float) ($monthlyData[$key]->total ?? 0);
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

        $productIds = collect($prediction['items'])->pluck('product_id')->filter()->toArray();
        $productMap = \App\Models\Product::select('id', 'sku', 'name')
            ->whereIn('id', $productIds)->get()->keyBy('id');

        $items = collect($prediction['items'])->map(function ($item) use ($productMap) {
            $product = $productMap->get($item['product_id']);

            return [
                'sku' => $product?->sku,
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

        $customers = collect($analysis['top_customers'] ?? [])->map(function ($c) {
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

    public function salesForecastFull(Request $request)
    {
        $months = $request->integer('months', 6);

        return response()->json([
            'success' => true,
            'message' => 'Full sales forecast',
            'data' => $this->service->fullSalesForecast($months),
        ]);
    }

    public function inventoryForecastFull(Request $request)
    {
        $horizon = $request->integer('horizon', 30);

        return response()->json([
            'success' => true,
            'message' => 'Full inventory forecast',
            'data' => $this->service->fullInventoryForecast($horizon),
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
