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
            $response = Http::timeout(5)->post("{$this->baseUrl}{$endpoint}", $payload);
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
            $response = Http::timeout(5)->get("{$this->baseUrl}{$endpoint}");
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
        return $this->localChatReply($message);
    }

    protected function localChatReply(string $message): string
    {
        $text = strtolower(trim($message));

        if (preg_match('/today.?s?\s*(sale|revenue|income|order)/i', $text) || $text === 'today' || preg_match('/ថ្ងៃនេះ|ការលក់ថ្ងៃនេះ|ចំណូលថ្ងៃនេះ/', $text)) {
            $cacheKey = 'ai:chat:today_sales:' . \Carbon\Carbon::today()->toDateString();
            return Cache::remember($cacheKey, now()->addMinutes(2), function () {
                $today = \Carbon\Carbon::today();
                $sales = \App\Models\Sale::where('status', 'completed')
                    ->whereDate('created_at', $today)
                    ->selectRaw('COUNT(*) as orders, COALESCE(SUM(total), 0) as revenue')
                    ->first();

                if (!$sales) {
                    return "**Today's Sales (" . $today->toDateString() . ")**\n\nUnable to fetch sales data. Please try again.";
                }

                $topProducts = \App\Models\SaleItem::query()
                    ->join('sales', 'sales.id', '=', 'sale_items.sale_id')
                    ->join('products', 'products.id', '=', 'sale_items.product_id')
                    ->where('sales.status', 'completed')
                    ->whereDate('sales.created_at', $today)
                    ->select('products.name', \Illuminate\Support\Facades\DB::raw('SUM(sale_items.quantity) as qty'), \Illuminate\Support\Facades\DB::raw('SUM(sale_items.total) as line_total'))
                    ->groupBy('products.id', 'products.name')
                    ->orderByDesc('line_total')
                    ->limit(5)
                    ->get();

                $reply = "**Today's Sales (" . $today->toDateString() . ")**\n\n";
                $reply .= "- **Total Revenue:** $" . number_format((float) $sales->revenue, 2) . "\n";
                $reply .= "- **Orders:** " . (int) $sales->orders . "\n";

                if ($topProducts->isNotEmpty()) {
                    $reply .= "\n**Top products today:**\n";
                    foreach ($topProducts as $i => $p) {
                        $reply .= ($i + 1) . ". {$p->name} — " . (int) $p->qty . " sold ($" . number_format((float) $p->line_total, 2) . ")\n";
                    }
                } else {
                    $reply .= "\nNo completed sales yet today.";
                }
                return $reply;
            });
        }

        if (preg_match('/low\s*stock|reorder|running\s*out|below\s*reorder|out\s*of\s*stock|ទំនិញតិច|ស្តុកទាប|ត្រូវបញ្ជាទិញ|អស់ស្តុក/i', $text)) {
            return Cache::remember('ai:chat:low_stock', now()->addMinutes(2), function () {
                $items = \App\Models\Inventory::query()
                    ->join('products', 'products.id', '=', 'inventory.product_id')
                    ->whereColumn('inventory.quantity', '<=', 'inventory.reorder_level')
                    ->select('products.name', 'products.sku', 'inventory.quantity', 'inventory.reorder_level')
                    ->orderByRaw('(inventory.quantity - inventory.reorder_level) ASC')
                    ->limit(15)
                    ->get();

                $reply = "**Low Stock Products**\n\n";
                if ($items->isEmpty()) {
                    $reply .= "All products are above reorder level.";
                } else {
                    $reply .= $items->count() . " product(s) below or at reorder level:\n\n";
                    foreach ($items as $item) {
                        $status = $item->quantity == 0 ? "OUT" : "{$item->quantity} left";
                        $sku = $item->sku ?? 'N/A';
                        $reply .= "- **{$item->name}** ({$sku}) — {$status} (reorder at {$item->reorder_level})\n";
                    }
                }
                return $reply;
            });
        }

        if (preg_match('/top\s*customer|best\s*customer|vip|loyal|who\s*(are|buy|spend)|អតិថិជនកំពូល|អតិថិជនល្អបំផុត/i', $text)) {
            return Cache::remember('ai:chat:top_customers', now()->addMinutes(2), function () {
                $customers = \App\Models\Sale::where('status', 'completed')
                    ->whereNotNull('customer_id')
                    ->join('customers', 'customers.id', '=', 'sales.customer_id')
                    ->select('customers.name', \Illuminate\Support\Facades\DB::raw('SUM(sales.total) as total_spent'), \Illuminate\Support\Facades\DB::raw('COUNT(*) as order_count'))
                    ->groupBy('customers.id', 'customers.name')
                    ->orderByDesc('total_spent')
                    ->limit(10)
                    ->get();

                $reply = "**Top Customers by Revenue**\n\n";
                if ($customers->isEmpty()) {
                    $reply .= "No customer sales data available.";
                } else {
                    foreach ($customers as $i => $c) {
                        $reply .= ($i + 1) . ". **{$c->name}** — $" . number_format((float) $c->total_spent, 2) . " (" . (int) $c->order_count . " orders)\n";
                    }
                }
                return $reply;
            });
        }

        if (preg_match('/kpi|key\s*performance|weekly\s*report|monthly\s*report|generate\s*report|generate\s*kpi|របាយការណ៍|របាយការណ៍ប្រចាំសប្តាហ៍|របាយការណ៍ប្រចាំខែ/i', $text)) {
            return Cache::remember('ai:chat:kpi', now()->addMinutes(2), function () {
                $now = \Carbon\Carbon::now();
                $thirtyAgo = $now->copy()->subDays(30);
                $sixtyAgo = $now->copy()->subDays(60);

                $current = \App\Models\Sale::where('status', 'completed')
                    ->where('created_at', '>=', $thirtyAgo)
                    ->selectRaw('COUNT(*) as orders, COALESCE(SUM(total), 0) as revenue')
                    ->first();
                $previous = \App\Models\Sale::where('status', 'completed')
                    ->where('created_at', '>=', $sixtyAgo)
                    ->where('created_at', '<', $thirtyAgo)
                    ->selectRaw('COUNT(*) as orders, COALESCE(SUM(total), 0) as revenue')
                    ->first();
                $newCust = \App\Models\Customer::where('created_at', '>=', $thirtyAgo)->count();
                $lowStock = \App\Models\Inventory::whereColumn('quantity', '<=', 'reorder_level')->count();

                if (!$current) {
                    return "**Monthly KPI Report (Last 30 Days)**\n\nUnable to fetch sales data.";
                }

                $curRev = (float) $current->revenue;
                $prevRev = $previous ? (float) $previous->revenue : 0;
                $curOrders = (int) $current->orders;
                $prevOrders = $previous ? (int) $previous->orders : 0;
                $revChange = $prevRev > 0 ? (($curRev - $prevRev) / $prevRev) * 100 : 0;
                $ordChange = $prevOrders > 0 ? (($curOrders - $prevOrders) / $prevOrders) * 100 : 0;

                $reply = "**Monthly KPI Report (Last 30 Days)**\n\n";
                $reply .= "- **Revenue:** $" . number_format($curRev, 2) . " (" . ($revChange >= 0 ? '+' : '') . round($revChange, 1) . "% vs prev)\n";
                $reply .= "- **Orders:** {$curOrders} (" . ($ordChange >= 0 ? '+' : '') . round($ordChange, 1) . "% vs prev)\n";
                $reply .= "- **New Customers:** {$newCust}\n";
                $reply .= "- **Low Stock Items:** {$lowStock}\n";
                return $reply;
            });
        }

        if (preg_match('/revenue|total\s*sale|how\s*much|income|ចំណូល|សរុបចំណូល|ប្រាក់ចំណូល/i', $text)) {
            return Cache::remember('ai:chat:revenue', now()->addMinutes(2), function () {
                $now = \Carbon\Carbon::now();
                $todayRev = \App\Models\Sale::where('status', 'completed')->whereDate('created_at', $now)->sum('total');
                $weekRev = \App\Models\Sale::where('status', 'completed')->where('created_at', '>=', $now->copy()->subDays(7))->sum('total');
                $monthRev = \App\Models\Sale::where('status', 'completed')->where('created_at', '>=', $now->copy()->subDays(30))->sum('total');

                $reply = "**Revenue Summary**\n\n";
                $reply .= "- **Today:** $" . number_format((float) $todayRev, 2) . "\n";
                $reply .= "- **Last 7 Days:** $" . number_format((float) $weekRev, 2) . "\n";
                $reply .= "- **Last 30 Days:** $" . number_format((float) $monthRev, 2) . "\n";
                return $reply;
            });
        }

        if (preg_match('/inventory|stock\s*status|what.*have|product\s*list|ស្តុក|ផលិតផល|ឃ្លាំង/i', $text)) {
            return Cache::remember('ai:chat:inventory_status', now()->addMinutes(2), function () {
                $total = \App\Models\Inventory::selectRaw('COUNT(*) as cnt, COALESCE(SUM(quantity), 0) as qty')->first();
                $low = \App\Models\Inventory::whereColumn('quantity', '<=', 'reorder_level')->count();
                $out = \App\Models\Inventory::where('quantity', 0)->count();

                if (!$total) {
                    return "**Inventory Status**\n\nUnable to fetch inventory data.";
                }

                $reply = "**Inventory Status**\n\n";
                $reply .= "- **Total Products:** " . (int) $total->cnt . "\n";
                $reply .= "- **Total Units in Stock:** " . (int) $total->qty . "\n";
                $reply .= "- **Low Stock Items:** {$low}\n";
                $reply .= "- **Out of Stock:** {$out}\n";
                return $reply;
            });
        }

        if (preg_match('/top\s*product|best\s*selling|most\s*sold|popular|ផលិតផលកំពូល|ផលិតផលលក់ដាច់បំផុត/i', $text)) {
            return Cache::remember('ai:chat:top_products', now()->addMinutes(2), function () {
                $products = \App\Models\SaleItem::query()
                    ->join('sales', 'sales.id', '=', 'sale_items.sale_id')
                    ->join('products', 'products.id', '=', 'sale_items.product_id')
                    ->where('sales.status', 'completed')
                    ->where('sales.created_at', '>=', \Carbon\Carbon::now()->subDays(30))
                    ->select('products.name', \Illuminate\Support\Facades\DB::raw('SUM(sale_items.quantity) as total_sold'), \Illuminate\Support\Facades\DB::raw('SUM(sale_items.total) as total_revenue'))
                    ->groupBy('products.id', 'products.name')
                    ->orderByDesc('total_revenue')
                    ->limit(10)
                    ->get();

                $reply = "**Top Products (Last 30 Days)**\n\n";
                if ($products->isEmpty()) {
                    $reply .= "No sales data available.";
                } else {
                    foreach ($products as $i => $p) {
                        $reply .= ($i + 1) . ". **{$p->name}** — " . (int) $p->total_sold . " sold ($" . number_format((float) $p->total_revenue, 2) . ")\n";
                    }
                }
                return $reply;
            });
        }

        if (preg_match('/recommend|suggestion|advice|what\s*should|improve|optimize|អនុសាសន៍|យោបល់/i', $text)) {
            return Cache::remember('ai:chat:recommendations', now()->addMinutes(2), function () {
                $lowStock = \App\Models\Inventory::query()
                    ->join('products', 'products.id', '=', 'inventory.product_id')
                    ->whereColumn('inventory.quantity', '<=', 'inventory.reorder_level')
                    ->select('products.name', 'inventory.quantity', 'inventory.reorder_level')
                    ->orderBy('inventory.quantity')
                    ->limit(5)
                    ->get();

                $topProducts = \App\Models\SaleItem::query()
                    ->join('sales', 'sales.id', '=', 'sale_items.sale_id')
                    ->join('products', 'products.id', '=', 'sale_items.product_id')
                    ->where('sales.status', 'completed')
                    ->where('sales.created_at', '>=', \Carbon\Carbon::now()->subDays(30))
                    ->select('products.name', \Illuminate\Support\Facades\DB::raw('SUM(sale_items.quantity) as qty'))
                    ->groupBy('products.id', 'products.name')
                    ->orderByDesc('qty')
                    ->limit(3)
                    ->get();

                $inactiveCount = \App\Models\Customer::whereDoesntHave('sales', function ($q) {
                    $q->where('created_at', '>=', \Carbon\Carbon::now()->subDays(90));
                })->count();

                $reply = "**Business Recommendations**\n\n";
                if ($lowStock->isNotEmpty()) {
                    $reply .= "**Restock urgently:**\n";
                    foreach ($lowStock as $item) {
                        $reply .= "- {$item->name} — only {$item->quantity} left (reorder at {$item->reorder_level})\n";
                    }
                    $reply .= "\n";
                }
                if ($topProducts->isNotEmpty()) {
                    $reply .= "**Promote best sellers:**\n";
                    foreach ($topProducts as $item) {
                        $reply .= "- {$item->name} — {$item->qty} sold last month\n";
                    }
                    $reply .= "\n";
                }
                if ($inactiveCount > 0) {
                    $reply .= "- **Re-engage {$inactiveCount} inactive customer(s)** who haven't purchased in 90 days.\n";
                }
                if ($lowStock->isEmpty() && $topProducts->isEmpty() && $inactiveCount === 0) {
                    $reply .= "Your business is running smoothly. Keep up the good work!";
                }
                return $reply;
            });
        }

        if (preg_match('/expense|spending|cost|how\s*much\s*spent|ចំណាយ|របាយការណ៍ចំណាយ/i', $text)) {
            return Cache::remember('ai:chat:expenses', now()->addMinutes(2), function () {
                $total = \App\Models\Expense::where('expense_date', '>=', \Carbon\Carbon::now()->subDays(30))->sum('amount');
                $byCat = \App\Models\Expense::where('expense_date', '>=', \Carbon\Carbon::now()->subDays(30))
                    ->select('category', \Illuminate\Support\Facades\DB::raw('SUM(amount) as total'))
                    ->groupBy('category')
                    ->orderByDesc('total')
                    ->limit(5)
                    ->get();

                $reply = "**Expense Summary (Last 30 Days)**\n\n";
                $reply .= "- **Total Expenses:** $" . number_format((float) $total, 2) . "\n\n";
                if ($byCat->isNotEmpty()) {
                    $reply .= "**By Category:**\n";
                    foreach ($byCat as $cat) {
                        $reply .= "- {$cat->category}: $" . number_format((float) $cat->total, 2) . "\n";
                    }
                }
                return $reply;
            });
        }

        if (preg_match('/purchase|procurement|supplier\s*order|ការទិញ|បញ្ជាទិញ/i', $text)) {
            return Cache::remember('ai:chat:purchases', now()->addMinutes(2), function () {
                $purchases = \App\Models\Purchase::where('created_at', '>=', \Carbon\Carbon::now()->subDays(30))
                    ->where('status', '!=', 'cancelled')
                    ->selectRaw('COUNT(*) as cnt, COALESCE(SUM(total), 0) as total')
                    ->first();
                $pending = \App\Models\Purchase::where('status', 'pending')->count();

                if (!$purchases) {
                    return "**Purchase Summary (Last 30 Days)**\n\nUnable to fetch purchase data.";
                }

                $reply = "**Purchase Summary (Last 30 Days)**\n\n";
                $reply .= "- **Total Purchases:** " . (int) $purchases->cnt . "\n";
                $reply .= "- **Total Spent:** $" . number_format((float) $purchases->total, 2) . "\n";
                $reply .= "- **Pending Orders:** {$pending}\n";
                return $reply;
            });
        }

        if (preg_match('/predict|forecast|next\s*month|future\s*sale|trend|ព្យាករណ៍|ការព្យាករណ៍ការលក់/i', $text)) {
            return Cache::remember('ai:chat:forecast', now()->addMinutes(2), function () {
                $now = \Carbon\Carbon::now();
                $monthRev = \App\Models\Sale::where('status', 'completed')
                    ->where('created_at', '>=', $now->copy()->subDays(30))
                    ->selectRaw('COUNT(*) as orders, COALESCE(SUM(total), 0) as revenue')
                    ->first();

                if (!$monthRev || (int) $monthRev->orders === 0) {
                    return "**Sales Forecast (Next 30 Days)**\n\nNot enough sales data to generate a forecast. Start recording sales to enable predictions.";
                }

                $dailyAvg = (float) $monthRev->revenue / 30;
                $predicted = $dailyAvg * 30;

                $reply = "**Sales Forecast (Next 30 Days)**\n\n";
                $reply .= "- **Average Daily Revenue:** $" . number_format($dailyAvg, 2) . "\n";
                $reply .= "- **Predicted Monthly Revenue:** $" . number_format($predicted, 2) . "\n";
                $reply .= "- **Based on:** Last 30 days actual data\n\n";
                $reply .= "*For detailed ML-powered forecasts, check the Sales Forecast page.*";
                return $reply;
            });
        }

        if (preg_match('/customer\s*analysis|customer\s*insight|customer\s*segment|អតិថិជនកំពូល|ការវិភាគអតិថិជន/i', $text)) {
            return Cache::remember('ai:chat:customer_analysis', now()->addMinutes(2), function () {
                $customers = \App\Models\Sale::where('status', 'completed')
                    ->whereNotNull('customer_id')
                    ->join('customers', 'customers.id', '=', 'sales.customer_id')
                    ->select('customers.name', \Illuminate\Support\Facades\DB::raw('SUM(sales.total) as total_spent'), \Illuminate\Support\Facades\DB::raw('COUNT(*) as order_count'))
                    ->groupBy('customers.id', 'customers.name')
                    ->orderByDesc('total_spent')
                    ->limit(10)
                    ->get();

                $reply = "**Top Customers by Revenue**\n\n";
                if ($customers->isEmpty()) {
                    $reply .= "No customer sales data available.";
                } else {
                    foreach ($customers as $i => $c) {
                        $spent = (float) $c->total_spent;
                        $segment = $spent > 1500 ? 'VIP' : ($spent > 500 ? 'Loyal' : 'Standard');
                        $reply .= ($i + 1) . ". **{$c->name}** — $" . number_format($spent, 2) . " (" . (int) $c->order_count . " orders) [{$segment}]\n";
                    }
                }
                $reply .= "\n*For full customer segmentation, check the Customer Insights page.*";
                return $reply;
            });
        }

        if (preg_match('/^(hi|hello|hey|good\s*(morning|afternoon|evening)|how\s*are\s*you|what\s*can\s*you\s*do|help|សួស្តី|ជំរាបសួរ)/i', $text)) {
            $todayOrders = \App\Models\Sale::where('status', 'completed')->whereDate('created_at', \Carbon\Carbon::today())->count();
            return "Hello! I'm your AI Business Assistant. You have **{$todayOrders}** completed order(s) today.\n\n" .
                "I can help you with:\n" .
                "- **Sales** — today's sales, revenue summary\n" .
                "- **Inventory** — low stock, stock status\n" .
                "- **Customers** — top customers, analysis\n" .
                "- **Reports** — KPI reports, expenses, purchases\n" .
                "- **Predictions** — sales forecast\n" .
                "- **Recommendations** — business improvement tips\n\n" .
                "Just ask me anything about your business!\n\n" .
                "---\n" .
                "សួស្តី! ខ្ញុំជា AI ជំនួយការអាជីវកម្មរបស់អ្នក។ ថ្ងៃនេះអ្នកមាន **{$todayOrders}** ការបញ្ជាទិញ។\n" .
                "សួរអ្នកអំពីការលក់ ស្តុក អតិថិជន ឬរបាយការណ៍បាន។";
        }

        $totalSales = \App\Models\Sale::where('status', 'completed')->count();
        return "I can help you analyze your business data. Here are some things you can ask:\n\n" .
            "- \"Show today's sales\"\n" .
            "- \"Which products are low in stock?\"\n" .
            "- \"Who are my top customers?\"\n" .
            "- \"Generate weekly KPI report\"\n" .
            "- \"Show revenue summary\"\n" .
            "- \"What should I restock?\"\n\n" .
            "Your database currently has **{$totalSales}** completed sales.\n\n" .
            "---\n" .
            "ខ្ញុំអាចជួយអ្នកវិភាគទិន្នន័យអាជីវកម្ម។ សួរអំពី៖\n" .
            "- \"ការលក់ថ្ងៃនេះ\"\n" .
            "- \"ផលិតផលណាខ្វះស្តុក?\"\n" .
            "- \"អតិថិជនកំពូលរបស់ខ្ញុំ?\"\n" .
            "- \"របាយការណ៍ KPI\"";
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

    public function fullSalesForecast(int $months = 6): array
    {
        return Cache::remember('ai:full_sales_forecast:' . $months, now()->addMinutes(30), function () use ($months) {
            $now = \Carbon\Carbon::now();

            // --- Monthly actuals for last 12 months ---
            $monthlyActuals = \App\Models\Sale::where('status', 'completed')
                ->where('created_at', '>=', $now->copy()->subMonths(11)->startOfMonth())
                ->select(
                    \Illuminate\Support\Facades\DB::raw('YEAR(created_at) as year'),
                    \Illuminate\Support\Facades\DB::raw('MONTH(created_at) as month'),
                    \Illuminate\Support\Facades\DB::raw('SUM(total) as revenue'),
                    \Illuminate\Support\Facades\DB::raw('COUNT(*) as orders')
                )
                ->groupBy(\Illuminate\Support\Facades\DB::raw('YEAR(created_at)'), \Illuminate\Support\Facades\DB::raw('MONTH(created_at)'))
                ->orderBy(\Illuminate\Support\Facades\DB::raw('YEAR(created_at)'))
                ->orderBy(\Illuminate\Support\Facades\DB::raw('MONTH(created_at)'))
                ->get();

            $actualLabels = [];
            $actualRevenue = [];
            $actualOrders = [];
            $monthlyActuals->each(function ($row) use (&$actualLabels, &$actualRevenue, &$actualOrders) {
                $dt = \Carbon\Carbon::create($row->year, $row->month, 1);
                $actualLabels[] = $dt->format('M Y');
                $actualRevenue[] = (float) $row->revenue;
                $actualOrders[] = (int) $row->orders;
            });

            // --- Forecast for next N months using exponential moving average ---
            $recentRevenues = collect($actualRevenue)->take(-3);
            $recentOrders = collect($actualOrders)->take(-3);
            $avgMonthlyRevenue = $recentRevenues->count() > 0 ? $recentRevenues->avg() : 0;
            $avgMonthlyOrders = $recentOrders->count() > 0 ? $recentOrders->avg() : 0;

            // Growth rate from last 3 months vs previous 3 months
            $prev3 = collect($actualRevenue)->take(-6)->take(3);
            $curr3 = collect($actualRevenue)->take(-3);
            $growthRate = $prev3->sum() > 0 ? round((($curr3->sum() - $prev3->sum()) / $prev3->sum()) * 100, 1) : 0;

            $forecastLabels = [];
            $forecastRevenue = [];
            $forecastOrders = [];
            $confidenceScores = [];

            for ($i = 1; $i <= $months; $i++) {
                $futureMonth = $now->copy()->addMonths($i);
                $forecastLabels[] = $futureMonth->format('M Y');

                // Apply seasonal adjustment (simple: months with historically higher sales get boost)
                $monthNum = $futureMonth->month;
                $seasonalFactor = 1.0;
                $sameMonthHistorical = $monthlyActuals->filter(fn ($r) => $r->month === $monthNum);
                if ($sameMonthHistorical->count() > 0 && $avgMonthlyRevenue > 0) {
                    $seasonalFactor = $sameMonthHistorical->avg('revenue') / $avgMonthlyRevenue;
                }

                $projectedRevenue = round($avgMonthlyRevenue * (1 + ($growthRate / 100) * $i / $months) * $seasonalFactor, 2);
                $projectedOrders = (int) round($avgMonthlyOrders * (1 + ($growthRate / 100) * $i / $months) * $seasonalFactor);

                $forecastRevenue[] = $projectedRevenue;
                $forecastOrders[] = $projectedOrders;

                // Confidence decreases further into the future
                $baseConfidence = 92;
                $confidenceScores[] = max(60, round($baseConfidence - ($i * 4)));
            }

            // --- Product demand forecast (top 10 products by recent sales velocity) ---
            $since30 = $now->copy()->subDays(30);
            $productSales = \App\Models\SaleItem::query()
                ->join('sales', 'sales.id', '=', 'sale_items.sale_id')
                ->where('sales.status', 'completed')
                ->where('sales.created_at', '>=', $since30)
                ->select('sale_items.product_id', \Illuminate\Support\Facades\DB::raw('SUM(sale_items.quantity) as qty'), \Illuminate\Support\Facades\DB::raw('SUM(sale_items.total) as revenue'))
                ->groupBy('sale_items.product_id')
                ->orderByDesc('revenue')
                ->limit(10)
                ->get();

            $productIds = $productSales->pluck('product_id')->toArray();
            $productMap = \App\Models\Product::select('id', 'name', 'sku')
                ->whereIn('id', $productIds)->get()->keyBy('id');

            $productDemand = $productSales->map(function ($ps) use ($productMap, $avgMonthlyRevenue) {
                $product = $productMap->get($ps->product_id);
                return [
                    'product' => $product?->name ?? 'Unknown',
                    'sku' => $product?->sku ?? 'N/A',
                    'monthlySales' => (int) $ps->qty,
                    'monthlyRevenue' => (float) $ps->revenue,
                    'demandScore' => $avgMonthlyRevenue > 0 ? min(100, round(($ps->revenue / $avgMonthlyRevenue) * 100)) : 0,
                ];
            })->all();

            // --- Inventory forecast ---
            $inventoryForecast = $this->localInventoryPrediction(30);
            $reorderCount = collect($inventoryForecast['items'] ?? [])->where('at_risk', true)->count();

            // --- Overall confidence ---
            $overallConfidence = $confidenceScores ? round(array_sum($confidenceScores) / count($confidenceScores)) : 0;

            // --- Total predicted ---
            $totalPredictedRevenue = array_sum($forecastRevenue);
            $totalPredictedOrders = array_sum($forecastOrders);

            return [
                'kpis' => [
                    'predictedRevenue' => round($totalPredictedRevenue, 2),
                    'predictedOrders' => $totalPredictedOrders,
                    'growthRate' => $growthRate,
                    'forecastAccuracy' => $overallConfidence,
                    'avgMonthlyRevenue' => round($avgMonthlyRevenue, 2),
                    'avgMonthlyOrders' => (int) round($avgMonthlyOrders),
                ],
                'historical' => [
                    'labels' => $actualLabels,
                    'revenue' => $actualRevenue,
                    'orders' => $actualOrders,
                ],
                'forecast' => [
                    'labels' => $forecastLabels,
                    'revenue' => $forecastRevenue,
                    'orders' => $forecastOrders,
                    'confidence' => $confidenceScores,
                ],
                'productDemand' => $productDemand,
                'inventory' => [
                    'reorderCount' => $reorderCount,
                    'items' => $inventoryForecast['items'] ?? [],
                ],
                'seasonalTrends' => $this->getSeasonalTrends(),
                'insight' => "Based on {$months}-month forecast: Revenue is projected to grow by {$growthRate}%. " .
                    "Expected total revenue: $" . number_format($totalPredictedRevenue, 2) . " with {$totalPredictedOrders} orders.",
            ];
        });
    }

    protected function getSeasonalTrends(): array
    {
        $monthlyData = \App\Models\Sale::where('status', 'completed')
            ->where('created_at', '>=', \Carbon\Carbon::now()->subMonths(12)->startOfMonth())
            ->select(
                \Illuminate\Support\Facades\DB::raw('MONTH(created_at) as month'),
                \Illuminate\Support\Facades\DB::raw('SUM(total) as revenue')
            )
            ->groupBy(\Illuminate\Support\Facades\DB::raw('MONTH(created_at)'))
            ->get()
            ->keyBy('month');

        $months = ['Jan', 'Feb', 'Mar', 'Apr', 'May', 'Jun', 'Jul', 'Aug', 'Sep', 'Oct', 'Nov', 'Dec'];
        $values = [];
        for ($i = 1; $i <= 12; $i++) {
            $values[] = (float) ($monthlyData[$i]->revenue ?? 0);
        }
        $max = max($values) ?: 1;

        return collect($months)->map(fn ($m, $i) => [
            'month' => $m,
            'revenue' => $values[$i],
            'intensity' => round(($values[$i] / $max) * 100),
        ])->all();
    }

    public function fullInventoryForecast(int $horizonDays = 30): array
    {
        return Cache::remember('ai:full_inventory_forecast:' . $horizonDays, now()->addMinutes(20), function () use ($horizonDays) {
            $now = \Carbon\Carbon::now();
            $since30 = $now->copy()->subDays(30);
            $since90 = $now->copy()->subDays(90);

            // --- All inventory items with product info ---
            $inventoryItems = \App\Models\Inventory::select('id', 'product_id', 'quantity', 'reserved_quantity', 'reorder_level', 'location')
                ->with('product:id,name,sku,unit_price,cost_price,reorder_level,category_id,brand_id')
                ->get();

            $totalInventory = $inventoryItems->sum('quantity');
            $totalValue = $inventoryItems->sum(fn ($i) => $i->quantity * ((float) optional($i->product)->cost_price ?: 0));

            // --- Sales velocity (last 30 days) ---
            $sold30 = \App\Models\SaleItem::query()
                ->join('sales', 'sales.id', '=', 'sale_items.sale_id')
                ->where('sales.status', 'completed')
                ->where('sales.created_at', '>=', $since30)
                ->select('sale_items.product_id', \Illuminate\Support\Facades\DB::raw('SUM(sale_items.quantity) as qty'), \Illuminate\Support\Facades\DB::raw('SUM(sale_items.total) as revenue'))
                ->groupBy('sale_items.product_id')
                ->pluck('qty', 'product_id')
                ->toArray();

            // --- Sales velocity (last 90 days for trend) ---
            $sold90 = \App\Models\SaleItem::query()
                ->join('sales', 'sales.id', '=', 'sale_items.sale_id')
                ->where('sales.status', 'completed')
                ->where('sales.created_at', '>=', $since90)
                ->select('sale_items.product_id', \Illuminate\Support\Facades\DB::raw('SUM(sale_items.quantity) as qty'))
                ->groupBy('sale_items.product_id')
                ->pluck('qty', 'product_id')
                ->toArray();

            // --- Purchase history (last 30 days) ---
            $purchased30 = \App\Models\PurchaseItem::query()
                ->join('purchases', 'purchases.id', '=', 'purchase_items.purchase_id')
                ->where('purchases.status', '!=', 'cancelled')
                ->where('purchases.created_at', '>=', $since30)
                ->select('purchase_items.product_id', \Illuminate\Support\Facades\DB::raw('SUM(purchase_items.quantity) as qty'))
                ->groupBy('purchase_items.product_id')
                ->pluck('qty', 'product_id')
                ->toArray();

            // --- Stock movements (last 30 days for trend) ---
            $movements30 = \App\Models\StockMovement::where('created_at', '>=', $since30)
                ->select('type', \Illuminate\Support\Facades\DB::raw('SUM(quantity) as total_qty'), \Illuminate\Support\Facades\DB::raw('DATE(created_at) as date'))
                ->groupBy('type', \Illuminate\Support\Facades\DB::raw('DATE(created_at)'))
                ->orderBy('date')
                ->get();

            // --- Build per-item forecast ---
            $productIds = $inventoryItems->pluck('product_id')->unique()->toArray();
            $productMap = \App\Models\Product::select('id', 'name', 'sku', 'unit_price', 'cost_price', 'reorder_level', 'category_id')
                ->whereIn('id', $productIds)->get()->keyBy('id');

            $categoryIds = $productMap->pluck('category_id')->filter()->unique()->toArray();
            $categoryMap = \App\Models\Category::select('id', 'name')->whereIn('id', $categoryIds)->get()->keyBy('id');

            $forecastItems = $inventoryItems->map(function ($inv) use ($sold30, $sold90, $purchased30, $productMap, $categoryMap, $horizonDays, $now) {
                $product = $productMap->get($inv->product_id);
                $qty30 = $sold30[$inv->product_id] ?? 0;
                $qty90 = $sold90[$inv->product_id] ?? 0;
                $purchased = $purchased30[$inv->product_id] ?? 0;

                $velocity30 = $qty30 / 30;
                $velocity90 = $qty90 / 90;
                $velocity = $velocity30; // use 30-day as primary

                // Trend: compare 30-day velocity vs 90-day average
                $trend = $velocity90 > 0 ? round((($velocity30 - $velocity90) / $velocity90) * 100, 1) : 0;

                $reorderLvl = $inv->reorder_level ?: optional($product)->reorder_level ?: 0;
                $available = $inv->quantity - $inv->reserved_quantity;
                $predictedStock = max(0, $available - ($velocity * $horizonDays));
                $daysRemaining = $velocity > 0 ? (int) ceil($available / $velocity) : 999;
                $daysUntilReorder = $velocity > 0 && $reorderLvl > 0 ? max(0, (int) ceil(($available - $reorderLvl) / $velocity)) : null;

                // Risk level
                if ($daysRemaining <= 7) {
                    $riskLevel = 'critical';
                } elseif ($daysRemaining <= 14) {
                    $riskLevel = 'high';
                } elseif ($daysRemaining <= 30 || $available <= $reorderLvl) {
                    $riskLevel = 'medium';
                } else {
                    $riskLevel = 'low';
                }

                // Recommended reorder: maintain safety stock (7 days of velocity)
                $safetyStock = (int) ceil($velocity * 7);
                $recommendedReorder = max(0, ($reorderLvl + $safetyStock) - $available);

                // Confidence based on sales data volume
                if ($qty30 > 60) {
                    $confidence = 92;
                } elseif ($qty30 > 30) {
                    $confidence = 85;
                } elseif ($qty30 > 10) {
                    $confidence = 75;
                } elseif ($qty30 > 0) {
                    $confidence = 60;
                } else {
                    $confidence = 40;
                }

                // Status
                if ($available <= 0) {
                    $status = 'out_of_stock';
                } elseif ($riskLevel === 'critical') {
                    $status = 'critical';
                } elseif ($riskLevel === 'high' || $available <= $reorderLvl) {
                    $status = 'reorder';
                } else {
                    $status = 'healthy';
                }

                $category = $categoryMap->get(optional($product)->category_id);

                return [
                    'product_id' => $inv->product_id,
                    'product' => optional($product)->name ?? 'Unknown',
                    'sku' => optional($product)->sku ?? 'N/A',
                    'category' => $category?->name ?? 'Uncategorized',
                    'currentStock' => $inv->quantity,
                    'reservedQuantity' => $inv->reserved_quantity,
                    'availableStock' => $available,
                    'reorderLevel' => $reorderLvl,
                    'predictedDemand' => (int) ceil($velocity * $horizonDays),
                    'daysRemaining' => $daysRemaining,
                    'recommendedReorder' => $recommendedReorder,
                    'riskLevel' => $riskLevel,
                    'status' => $status,
                    'confidence' => $confidence,
                    'avgDailyOutflow' => round($velocity, 2),
                    'trend' => $trend,
                    'purchasedLast30' => $purchased,
                    'soldLast30' => $qty30,
                    'unitPrice' => (float) optional($product)->unit_price,
                    'costPrice' => (float) optional($product)->cost_price,
                    'location' => $inv->location,
                ];
            })->all();

            // Sort: critical first, then by days remaining
            usort($forecastItems, function ($a, $b) {
                $riskOrder = ['critical' => 0, 'high' => 1, 'medium' => 2, 'low' => 3];
                $ra = $riskOrder[$a['riskLevel']] ?? 4;
                $rb = $riskOrder[$b['riskLevel']] ?? 4;
                if ($ra !== $rb) return $ra - $rb;
                return $a['daysRemaining'] - $b['daysRemaining'];
            });

            // --- KPIs ---
            $lowStockCount = collect($forecastItems)->filter(fn ($i) => $i['status'] === 'reorder' || $i['status'] === 'critical')->count();
            $stockOutCount = collect($forecastItems)->filter(fn ($i) => $i['status'] === 'out_of_stock')->count();
            $reorderCount = collect($forecastItems)->filter(fn ($i) => $i['recommendedReorder'] > 0)->count();

            // --- Inventory levels trend (monthly stock in/out for last 6 months) ---
            $sixMonthsAgo = $now->copy()->subMonths(5)->startOfMonth();
            $nowEnd = $now->copy()->endOfMonth();

            $monthlyMovements = \App\Models\StockMovement::where('created_at', '>=', $sixMonthsAgo)
                ->where('created_at', '<=', $nowEnd)
                ->select(
                    \Illuminate\Support\Facades\DB::raw("DATE_FORMAT(created_at, '%Y-%m') as month_key"),
                    'type',
                    \Illuminate\Support\Facades\DB::raw('SUM(quantity) as total_qty')
                )
                ->groupBy('month_key', 'type')
                ->get()
                ->keyBy(fn ($r) => $r->month_key . '_' . $r->type);

            $trendLabels = [];
            $trendIn = [];
            $trendOut = [];
            for ($m = 5; $m >= 0; $m--) {
                $monthStart = $now->copy()->subMonths($m)->startOfMonth();
                $monthKey = $monthStart->format('Y-m');
                $trendLabels[] = $monthStart->format('M Y');
                $trendIn[] = (int) ($monthlyMovements[$monthKey . '_in']->total_qty ?? 0);
                $trendOut[] = (int) ($monthlyMovements[$monthKey . '_out']->total_qty ?? 0);
            }

            // --- Product consumption trend (top 10 products by consumption) ---
            $consumptionData = collect($forecastItems)
                ->sortByDesc('soldLast30')
                ->take(10)
                ->map(fn ($i) => [
                    'product' => $i['product'],
                    'consumed' => $i['soldLast30'],
                    'purchased' => $i['purchasedLast30'],
                ])->all();

            // --- Reorder forecast (items that need reorder in next 30 days) ---
            $reorderForecast = collect($forecastItems)
                ->filter(fn ($i) => $i['recommendedReorder'] > 0)
                ->take(10)
                ->map(fn ($i) => [
                    'product' => $i['product'],
                    'sku' => $i['sku'],
                    'currentStock' => $i['currentStock'],
                    'reorderLevel' => $i['reorderLevel'],
                    'recommendedQty' => $i['recommendedReorder'],
                    'daysRemaining' => $i['daysRemaining'],
                ])->all();

            // --- Risk distribution ---
            $riskDistribution = [
                ['name' => 'Critical', 'value' => collect($forecastItems)->filter(fn ($i) => $i['riskLevel'] === 'critical')->count(), 'color' => '#ef4444'],
                ['name' => 'High', 'value' => collect($forecastItems)->filter(fn ($i) => $i['riskLevel'] === 'high')->count(), 'color' => '#f59e0b'],
                ['name' => 'Medium', 'value' => collect($forecastItems)->filter(fn ($i) => $i['riskLevel'] === 'medium')->count(), 'color' => '#06b6d4'],
                ['name' => 'Low', 'value' => collect($forecastItems)->filter(fn ($i) => $i['riskLevel'] === 'low')->count(), 'color' => '#22c55e'],
            ];

            // --- Category distribution ---
            $categoryDistribution = collect($forecastItems)
                ->groupBy('category')
                ->map(fn ($items, $cat) => [
                    'category' => $cat,
                    'totalItems' => $items->count(),
                    'totalStock' => $items->sum('currentStock'),
                    'totalValue' => $items->sum(fn ($i) => $i['currentStock'] * $i['costPrice']),
                    'atRisk' => $items->filter(fn ($i) => in_array($i['riskLevel'], ['critical', 'high']))->count(),
                ])->values()->all();

            // --- Safety stock analysis ---
            $safetyStockAnalysis = collect($forecastItems)->filter(fn ($i) => $i['avgDailyOutflow'] > 0)->take(10)->map(function ($i) {
                $safety7 = (int) ceil($i['avgDailyOutflow'] * 7);
                $safety14 = (int) ceil($i['avgDailyOutflow'] * 14);
                $safety30 = (int) ceil($i['avgDailyOutflow'] * 30);
                return [
                    'product' => $i['product'],
                    'sku' => $i['sku'],
                    'currentStock' => $i['currentStock'],
                    'avgDailyOutflow' => $i['avgDailyOutflow'],
                    'safety7Days' => $safety7,
                    'safety14Days' => $safety14,
                    'safety30Days' => $safety30,
                    'isBelowSafety' => $i['currentStock'] < $safety7,
                ];
            })->all();

            // --- Overall confidence ---
            $confidenceValues = collect($forecastItems)->pluck('confidence')->filter();
            $overallConfidence = $confidenceValues->count() > 0 ? round($confidenceValues->avg()) : 0;

            $insight = $stockOutCount > 0
                ? "{$stockOutCount} products are out of stock and {$reorderCount} need immediate reorder. Average confidence: {$overallConfidence}%."
                : ($reorderCount > 0
                    ? "{$reorderCount} products need reorder. {$lowStockCount} items are below safety stock levels. Average confidence: {$overallConfidence}%."
                    : "All inventory levels are healthy. Average forecast confidence: {$overallConfidence}%.");

            return [
                'kpis' => [
                    'totalInventory' => $totalInventory,
                    'totalValue' => round($totalValue, 2),
                    'lowStockItems' => $lowStockCount,
                    'predictedStockOuts' => $stockOutCount,
                    'reorderRecommendations' => $reorderCount,
                    'forecastAccuracy' => $overallConfidence,
                    'totalProducts' => $inventoryItems->count(),
                ],
                'items' => $forecastItems,
                'trends' => [
                    'labels' => $trendLabels,
                    'stockIn' => $trendIn,
                    'stockOut' => $trendOut,
                ],
                'consumption' => $consumptionData,
                'reorderForecast' => $reorderForecast,
                'riskDistribution' => $riskDistribution,
                'categoryDistribution' => $categoryDistribution,
                'safetyStock' => $safetyStockAnalysis,
                'horizonDays' => $horizonDays,
                'insight' => $insight,
            ];
        });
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
