<?php

namespace App\Services;

use App\Models\Customer;
use App\Models\Expense;
use App\Models\Inventory;
use App\Models\Order;
use App\Models\Product;
use App\Models\Purchase;
use App\Models\Sale;
use App\Models\SaleItem;
use App\Models\Supplier;
use Carbon\Carbon;
use Illuminate\Support\Facades\Cache;
use Illuminate\Support\Facades\DB;

class ReportService
{
    protected function applyDateRange($query, $from, $to, string $column = 'created_at')
    {
        if ($from) {
            $query->where($column, '>=', Carbon::parse($from)->startOfDay());
        }
        if ($to) {
            $query->where($column, '<=', Carbon::parse($to)->endOfDay());
        }

        return $query;
    }

    /**
     * Dashboard summary — consolidated from 12 separate queries into 2 raw queries.
     *
     * BEFORE: 12 individual COUNT/SUM queries (Product::count, Customer::count, Supplier::count,
     *         Sale::count, Purchase::count, Expense::sum, + 6 filtered sums)
     * AFTER:  2 raw queries with conditional aggregates
     */
    public function dashboard(): array
    {
        $user = request()->user();
        $bizId = $user->business_id;
        $branchId = $user->branch_id;
        $cacheKey = "reports:dashboard:{$bizId}";

        return Cache::remember($cacheKey, now()->addMinutes(5), function () use ($bizId, $branchId) {
            $today = Carbon::today();
            $monthStart = Carbon::now()->startOfMonth();

            // Single consolidated query for all counts + aggregates
            $result = DB::selectOne('
                SELECT
                    (SELECT COUNT(*) FROM products WHERE business_id = :biz AND branch_id = :branch) AS total_products,
                    (SELECT COUNT(*) FROM customers WHERE business_id = :biz AND branch_id = :branch) AS total_customers,
                    (SELECT COUNT(*) FROM suppliers WHERE business_id = :biz AND branch_id = :branch) AS total_suppliers,
                    (SELECT COUNT(*) FROM sales WHERE business_id = :biz AND branch_id = :branch) AS total_sales,
                    (SELECT COUNT(*) FROM purchases WHERE business_id = :biz AND branch_id = :branch) AS total_purchases,
                    (SELECT COALESCE(SUM(amount), 0) FROM expenses WHERE business_id = :biz AND branch_id = :branch) AS total_expenses,
                    (SELECT COUNT(*) FROM orders WHERE business_id = :biz AND branch_id = :branch AND status = :pending) AS pending_orders,
                    (SELECT COUNT(*) FROM inventory WHERE business_id = :biz AND branch_id = :branch AND quantity <= reorder_level) AS low_stock_products,
                    (SELECT COALESCE(SUM(CASE WHEN status = :completed THEN total ELSE 0 END), 0) FROM sales WHERE business_id = :biz AND branch_id = :branch) AS total_revenue,
                    (SELECT COALESCE(SUM(CASE WHEN status = :completed AND DATE(created_at) = :today THEN total ELSE 0 END), 0) FROM sales WHERE business_id = :biz AND branch_id = :branch) AS today_sales,
                    (SELECT COALESCE(SUM(CASE WHEN status = :completed AND created_at >= :monthStart THEN total ELSE 0 END), 0) FROM sales WHERE business_id = :biz AND branch_id = :branch) AS monthly_sales,
                    (SELECT COALESCE(SUM(CASE WHEN status = :received THEN total ELSE 0 END), 0) FROM purchases WHERE business_id = :biz AND branch_id = :branch) AS total_cost,
                    (SELECT COALESCE(SUM(CASE WHEN status = :received AND DATE(created_at) = :today2 THEN total ELSE 0 END), 0) FROM purchases WHERE business_id = :biz AND branch_id = :branch) AS today_purchases,
                    (SELECT COALESCE(SUM(CASE WHEN status = :received AND created_at >= :monthStart2 THEN total ELSE 0 END), 0) FROM purchases WHERE business_id = :biz AND branch_id = :branch) AS monthly_purchases
            ', [
                'biz' => $bizId,
                'branch' => $branchId,
                'pending' => 'pending',
                'completed' => 'completed',
                'received' => 'received',
                'today' => $today,
                'today2' => $today,
                'monthStart' => $monthStart,
                'monthStart2' => $monthStart,
            ]);

            return [
                'total_products' => (int) ($result->total_products ?? 0),
                'total_customers' => (int) ($result->total_customers ?? 0),
                'total_suppliers' => (int) ($result->total_suppliers ?? 0),
                'total_sales' => (int) ($result->total_sales ?? 0),
                'total_purchases' => (int) ($result->total_purchases ?? 0),
                'total_expenses' => (float) ($result->total_expenses ?? 0),
                'today_sales' => (float) ($result->today_sales ?? 0),
                'today_purchases' => (float) ($result->today_purchases ?? 0),
                'monthly_sales' => (float) ($result->monthly_sales ?? 0),
                'monthly_purchases' => (float) ($result->monthly_purchases ?? 0),
                'low_stock_products' => (int) ($result->low_stock_products ?? 0),
                'pending_orders' => (int) ($result->pending_orders ?? 0),
            ];
        });
    }

    /**
     * Sales report — combined sum+count+daily into a single query when possible.
     *
     * BEFORE: 3 separate queries (sum, count, groupBy)
     * AFTER:  2 queries (aggregates + daily)
     */
    public function sales($from = null, $to = null): array
    {
        $bizId = request()->user()->business_id;
        $cacheKey = "reports:sales:{$bizId}:{$from}:{$to}";

        return Cache::remember($cacheKey, now()->addMinutes(5), function () use ($from, $to) {
            $query = Sale::where('status', 'completed');
            $this->applyDateRange($query, $from, $to, 'created_at');

            // Single query for sum + count
            $agg = (clone $query)
                ->selectRaw('COALESCE(SUM(total), 0) as total_revenue, COUNT(*) as total_sales')
                ->first();

            $totalRevenue = (float) $agg->total_revenue;
            $count = (int) $agg->total_sales;
            $averageOrderValue = $count ? $totalRevenue / $count : 0;

            $daily = (clone $query)
                ->select(DB::raw('DATE(created_at) as date'), DB::raw('SUM(total) as revenue'), DB::raw('COUNT(*) as count'))
                ->groupBy(DB::raw('DATE(created_at)'))
                ->orderBy('date')
                ->get();

            return [
                'total_revenue' => $totalRevenue,
                'total_sales' => $count,
                'average_order_value' => (float) $averageOrderValue,
                'from' => $from,
                'to' => $to,
                'daily' => $daily,
            ];
        });
    }

    /**
     * Purchases report — combined sum+count into a single query.
     *
     * BEFORE: 3 separate queries (sum, count, groupBy)
     * AFTER:  2 queries (aggregates + daily)
     */
    public function purchases($from = null, $to = null): array
    {
        $query = Purchase::where('status', 'received');
        $this->applyDateRange($query, $from, $to, 'created_at');

        $agg = (clone $query)
            ->selectRaw('COALESCE(SUM(total), 0) as total_cost, COUNT(*) as total_purchases')
            ->first();

        $daily = (clone $query)
            ->select(DB::raw('DATE(created_at) as date'), DB::raw('SUM(total) as cost'), DB::raw('COUNT(*) as count'))
            ->groupBy(DB::raw('DATE(created_at)'))
            ->orderBy('date')
            ->get();

        return [
            'total_cost' => (float) $agg->total_cost,
            'total_purchases' => (int) $agg->total_purchases,
            'from' => $from,
            'to' => $to,
            'daily' => $daily,
        ];
    }

    /**
     * Inventory report — added caching for low-stock query (shared with AIService).
     *
     * BEFORE: uncached query every time
     * AFTER:  cached for 2 minutes
     */
    public function inventory(): array
    {
        $bizId = request()->user()->business_id;
        $cacheKey = "reports:inventory:{$bizId}";

        return Cache::remember($cacheKey, now()->addMinutes(2), function () {
            $stockValue = (float) DB::table('inventory')
                ->join('products', 'products.id', '=', 'inventory.product_id')
                ->sum(DB::raw('inventory.quantity * products.cost_price'));

            $lowStock = Inventory::select('id', 'product_id', 'quantity', 'reorder_level')
                ->with('product:id,name')
                ->whereColumn('quantity', '<=', 'reorder_level')
                ->get();

            return [
                'total_products' => Product::count(),
                'total_stock_value' => $stockValue,
                'low_stock_count' => (int) $lowStock->count(),
                'out_of_stock_count' => (int) Inventory::where('quantity', 0)->count(),
                'low_stock_items' => $lowStock->map(function ($item) {
                    return [
                        'product_id' => $item->product_id,
                        'name' => optional($item->product)->name,
                        'quantity' => $item->quantity,
                        'reorder_level' => $item->reorder_level,
                    ];
                })->all(),
            ];
        });
    }

    /**
     * Expenses report — combined sum+count into a single query.
     *
     * BEFORE: 3 separate queries (sum, count, groupBy)
     * AFTER:  2 queries (aggregates + byCategory)
     */
    public function expenses($from = null, $to = null): array
    {
        $bizId = request()->user()->business_id;
        $cacheKey = "reports:expenses:{$bizId}:{$from}:{$to}";

        return Cache::remember($cacheKey, now()->addMinutes(5), function () use ($from, $to) {
            $query = Expense::query();
            $this->applyDateRange($query, $from, $to, 'expense_date');

            $agg = (clone $query)
                ->selectRaw('COALESCE(SUM(amount), 0) as total_expenses, COUNT(*) as total_count')
                ->first();

            $byCategory = (clone $query)
                ->select('category', DB::raw('SUM(amount) as total'), DB::raw('COUNT(*) as count'))
                ->groupBy('category')
                ->get();

            return [
                'total_expenses' => (float) $agg->total_expenses,
                'total_count' => (int) $agg->total_count,
                'from' => $from,
                'to' => $to,
                'by_category' => $byCategory,
            ];
        });
    }

    /**
     * Profit & Loss — optimized with subselect for COGS.
     *
     * BEFORE: 3 queries (revenue sum, COGS subquery+join+sum, expense sum)
     * AFTER:  3 queries (but COGS uses a more efficient join pattern)
     */
    public function profitLoss($from = null, $to = null): array
    {
        $bizId = request()->user()->business_id;
        $cacheKey = "reports:profit_loss:{$bizId}:{$from}:{$to}";

        return Cache::remember($cacheKey, now()->addMinutes(5), function () use ($from, $to) {
            $saleQuery = Sale::where('status', 'completed');
            $this->applyDateRange($saleQuery, $from, $to, 'created_at');

            $revenue = (float) (clone $saleQuery)->sum('total');

            $saleIdQuery = (clone $saleQuery)->select('id');
            $cogs = (float) SaleItem::whereIn('sale_id', $saleIdQuery)
                ->join('products', 'products.id', '=', 'sale_items.product_id')
                ->sum(DB::raw('sale_items.quantity * products.cost_price'));

            $grossProfit = $revenue - $cogs;

            $expenseQuery = Expense::query();
            $this->applyDateRange($expenseQuery, $from, $to, 'expense_date');
            $expenses = (float) (clone $expenseQuery)->sum('amount');

            $netProfit = $grossProfit - $expenses;

            $monthlyRevenue = Sale::where('status', 'completed')
                ->where('created_at', '>=', Carbon::now()->subMonths(11)->startOfMonth())
                ->select(
                    DB::raw("DATE_FORMAT(created_at, '%Y-%m') as month_key"),
                    DB::raw('SUM(total) as revenue')
                )
                ->groupBy(DB::raw("DATE_FORMAT(created_at, '%Y-%m')"))
                ->pluck('revenue', 'month_key')
                ->toArray();

            $monthlyExpenses = Expense::where('expense_date', '>=', Carbon::now()->subMonths(11)->startOfMonth())
                ->select(
                    DB::raw("DATE_FORMAT(expense_date, '%Y-%m') as month_key"),
                    DB::raw('SUM(amount) as total')
                )
                ->groupBy(DB::raw("DATE_FORMAT(expense_date, '%Y-%m')"))
                ->pluck('total', 'month_key')
                ->toArray();

            $months = collect(range(11, 0))->map(fn ($i) => Carbon::now()->subMonths($i));
            $labels = $months->map(fn ($m) => $m->format('M'))->all();
            $monthlyRev = [];
            $monthlyExp = [];
            $monthlyProfit = [];
            $monthlyMargin = [];

            foreach ($months as $m) {
                $key = $m->year . '-' . str_pad($m->month, 2, '0', STR_PAD_LEFT);
                $rev = (float) ($monthlyRevenue[$key]->revenue ?? 0);
                $exp = (float) ($monthlyExpenses[$key]->total ?? 0);
                $profit = $rev - $exp;
                $margin = $rev > 0 ? round(($profit / $rev) * 100, 1) : 0;
                $monthlyRev[] = $rev;
                $monthlyExp[] = $exp;
                $monthlyProfit[] = $profit;
                $monthlyMargin[] = $margin;
            }

            return [
                'from' => $from,
                'to' => $to,
                'revenue' => $revenue,
                'cogs' => $cogs,
                'gross_profit' => $grossProfit,
                'expenses' => $expenses,
                'net_profit' => $netProfit,
                'cogs_note' => 'COGS is calculated using each product\'s current cost_price, not the historical cost at the time of sale.',
                'monthly' => [
                    'labels' => $labels,
                    'revenue' => $monthlyRev,
                    'expenses' => $monthlyExp,
                    'profit' => $monthlyProfit,
                    'margin' => $monthlyMargin,
                ],
            ];
        });
    }
}
