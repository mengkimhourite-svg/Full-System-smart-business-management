<?php

namespace App\Services;

use Illuminate\Support\Facades\Cache;
use Illuminate\Support\Facades\Http;
use Illuminate\Support\Facades\Log;

class AIService
{
    protected string $baseUrl;

    public function __construct()
    {
        $this->baseUrl = rtrim(config('services.ai.url', env('AI_SERVICE_URL', 'http://localhost:8001')), '/');
    }

    protected function post(string $endpoint, array $payload = []): ?array
    {
        try {
            $response = Http::timeout(30)->post("{$this->baseUrl}{$endpoint}", $payload);
            if ($response->successful()) {
                return $response->json('data');
            }
            Log::warning("AI service {$endpoint} returned {$response->status()}");
        } catch (\Exception $e) {
            Log::error("AI service {$endpoint} error: {$e->getMessage()}");
        }
        return null;
    }

    protected function get(string $endpoint): ?array
    {
        try {
            $response = Http::timeout(30)->get("{$this->baseUrl}{$endpoint}");
            if ($response->successful()) {
                return $response->json('data');
            }
            Log::warning("AI service {$endpoint} returned {$response->status()}");
        } catch (\Exception $e) {
            Log::error("AI service {$endpoint} error: {$e->getMessage()}");
        }
        return null;
    }

    public function salesPrediction(int $days = 30): array
    {
        $data = $this->post('/predict/sales', ['days' => $days]);
        if ($data && !isset($data['error'])) {
            return $data;
        }
        return $this->localSalesPrediction($days);
    }

    public function inventoryPrediction(int $horizonDays = 30): array
    {
        $data = $this->post('/predict/inventory', ['horizon_days' => $horizonDays]);
        if ($data) {
            return $data;
        }
        return $this->localInventoryPrediction($horizonDays);
    }

    public function customerAnalysis(): array
    {
        $data = $this->get('/recommendations');
        if ($data) {
            return $data;
        }
        return $this->localCustomerAnalysis();
    }

    public function chatReply(string $message): string
    {
        $data = $this->post('/chat', ['message' => $message, 'history' => []]);
        if ($data && isset($data['reply'])) {
            return $data['reply'];
        }
        return "I'm currently unable to process your request. Please try again later.";
    }

    public function recommendations(): array
    {
        $data = $this->get('/recommendations');
        if ($data && isset($data['recommendations'])) {
            return $data['recommendations'];
        }
        return $this->localRecommendations();
    }

    public function getAnalytics(): ?array
    {
        return $this->get('/reports/kpi');
    }

    public function getTopProducts(int $limit = 10): ?array
    {
        return $this->get("/reports/top-products?limit={$limit}");
    }

    public function getRevenueTrends(int $months = 12): ?array
    {
        return $this->get("/reports/revenue-trends?months={$months}");
    }

    public function getMonthlyReport(?int $year = null, ?int $month = null): ?array
    {
        $params = http_build_query(array_filter([
            'year' => $year,
            'month' => $month,
        ]));
        return $this->get("/reports/monthly?{$params}");
    }

    public function getProfitLoss(int $months = 6): ?array
    {
        return $this->get("/reports/profit-loss?months={$months}");
    }

    public function getSalesReport(int $days = 30): ?array
    {
        return $this->get("/reports/sales?days={$days}");
    }

    public function getInventoryReport(): ?array
    {
        return $this->get('/reports/inventory');
    }

    public function getExpensesReport(int $months = 6): ?array
    {
        return $this->get("/reports/expenses?months={$months}");
    }

    protected function localSalesPrediction(int $days): array
    {
        return Cache::remember('ai:sales_prediction:' . $days, now()->addMinutes(30), function () use ($days) {
            $since = now()->subDays(30);
            $recentRevenue = (float) \App\Models\Sale::where('status', 'completed')
                ->where('created_at', '>=', $since)
                ->sum('total');
            $avgDaily = $recentRevenue / 30;
            $predicted = $avgDaily * $days;

            return [
                'method' => 'Local fallback: average daily revenue over 30 days',
                'average_daily_revenue' => round($avgDaily, 2),
                'predicted_revenue' => round($predicted, 2),
                'predictions' => [],
            ];
        });
    }

    protected function localInventoryPrediction(int $horizonDays): array
    {
        return Cache::remember('ai:inventory_prediction:' . $horizonDays, now()->addMinutes(15), function () use ($horizonDays) {
            $since = now()->subDays(30);
            $sold = \App\Models\SaleItem::query()
                ->join('sales', 'sales.id', '=', 'sale_items.sale_id')
                ->where('sales.status', 'completed')
                ->where('sales.created_at', '>=', $since)
                ->select('sale_items.product_id', \Illuminate\Support\Facades\DB::raw('SUM(sale_items.quantity) as qty'))
                ->groupBy('sale_items.product_id')
                ->pluck('qty', 'product_id')
                ->toArray();

            $items = \App\Models\Inventory::select('id', 'product_id', 'quantity', 'reorder_level')
                ->with('product:id,name')
                ->get()
                ->map(function ($inv) use ($sold, $horizonDays) {
                    $velocity = ($sold[$inv->product_id] ?? 0) / 30;
                    return [
                        'product_id' => $inv->product_id,
                        'name' => optional($inv->product)->name,
                        'quantity' => $inv->quantity,
                        'reorder_level' => $inv->reorder_level,
                        'avg_daily_outflow' => round($velocity, 3),
                        'at_risk' => $velocity > 0 && ($inv->quantity - $inv->reorder_level) / $velocity <= $horizonDays,
                    ];
                });

            return [
                'method' => 'Local fallback: velocity-based prediction',
                'at_risk_count' => $items->where('at_risk', true)->count(),
                'items' => $items->values()->all(),
            ];
        });
    }

    protected function localCustomerAnalysis(): array
    {
        return Cache::remember('ai:customer_analysis', now()->addMinutes(30), function () {
            $topCustomers = \App\Models\Sale::where('status', 'completed')
                ->whereNotNull('customer_id')
                ->select('customer_id', \Illuminate\Support\Facades\DB::raw('SUM(total) as total_spent'), \Illuminate\Support\Facades\DB::raw('COUNT(*) as order_count'))
                ->groupBy('customer_id')
                ->orderByDesc('total_spent')
                ->limit(10)
                ->get();

            $customerIds = $topCustomers->pluck('customer_id')->toArray();
            $customerMap = \App\Models\Customer::select('id', 'name')
                ->whereIn('id', $customerIds)->get()->keyBy('id');

            return [
                'method' => 'Local fallback: aggregated from completed sales',
                'top_customers' => $topCustomers->map(function ($row) use ($customerMap) {
                    return [
                        'customer_id' => $row->customer_id,
                        'name' => $customerMap->get($row->customer_id)?->name,
                        'total_spent' => (float) $row->total_spent,
                        'order_count' => (int) $row->order_count,
                    ];
                })->all(),
            ];
        });
    }

    protected function localRecommendations(): array
    {
        return Cache::remember('ai:recommendations', now()->addMinutes(15), function () {
            $lowStock = \App\Models\Inventory::with('product:id,name')
                ->select('id', 'product_id', 'quantity', 'reorder_level')
                ->whereColumn('quantity', '<=', 'reorder_level')
                ->get();

            $recs = $lowStock->map(
                fn ($i) => 'Restock "' . optional($i->product)->name . '" — only ' . $i->quantity . ' left.'
            )->all();

            if (empty($recs)) {
                $recs = [
                    'Promote best-selling products to increase average order value.',
                    'Re-engage inactive customers with a targeted discount campaign.',
                ];
            }

            return $recs;
        });
    }
}
