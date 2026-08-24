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
use Illuminate\Support\Facades\DB;

class ReportService
{
    protected function applyDateRange($query, $from, $to, string $column = 'created_at')
    {
        if ($from) {
            $query->whereDate($column, '>=', $from);
        }
        if ($to) {
            $query->whereDate($column, '<=', $to);
        }

        return $query;
    }

    public function dashboard(): array
    {
        $today = Carbon::today();
        $monthStart = Carbon::now()->startOfMonth();

        $completedSales = Sale::where('status', 'completed');
        $receivedPurchases = Purchase::where('status', 'received');

        return [
            'total_products' => Product::count(),
            'total_customers' => Customer::count(),
            'total_suppliers' => Supplier::count(),
            'total_sales' => Sale::count(),
            'total_purchases' => Purchase::count(),
            'total_expenses' => (float) Expense::sum('amount'),
            'today_sales' => (float) (clone $completedSales)->whereDate('created_at', $today)->sum('total'),
            'today_purchases' => (float) (clone $receivedPurchases)->whereDate('created_at', $today)->sum('total'),
            'monthly_sales' => (float) (clone $completedSales)->where('created_at', '>=', $monthStart)->sum('total'),
            'monthly_purchases' => (float) (clone $receivedPurchases)->where('created_at', '>=', $monthStart)->sum('total'),
            'low_stock_products' => (int) Inventory::whereColumn('quantity', '<=', 'reorder_level')->count(),
            'pending_orders' => (int) Order::where('status', 'pending')->count(),
        ];
    }

    public function sales($from = null, $to = null): array
    {
        $query = Sale::where('status', 'completed');
        $this->applyDateRange($query, $from, $to, 'created_at');

        $totalRevenue = (float) (clone $query)->sum('total');
        $count = (clone $query)->count();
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
    }

    public function purchases($from = null, $to = null): array
    {
        $query = Purchase::where('status', 'received');
        $this->applyDateRange($query, $from, $to, 'created_at');

        $totalCost = (float) (clone $query)->sum('total');
        $count = (clone $query)->count();

        $daily = (clone $query)
            ->select(DB::raw('DATE(created_at) as date'), DB::raw('SUM(total) as cost'), DB::raw('COUNT(*) as count'))
            ->groupBy(DB::raw('DATE(created_at)'))
            ->orderBy('date')
            ->get();

        return [
            'total_cost' => $totalCost,
            'total_purchases' => $count,
            'from' => $from,
            'to' => $to,
            'daily' => $daily,
        ];
    }

    public function inventory(): array
    {
        $stockValue = (float) DB::table('inventory')
            ->join('products', 'products.id', '=', 'inventory.product_id')
            ->sum(DB::raw('inventory.quantity * products.cost_price'));

        $lowStock = Inventory::with('product')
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
    }

    public function expenses($from = null, $to = null): array
    {
        $query = Expense::query();
        $this->applyDateRange($query, $from, $to, 'expense_date');

        $total = (float) (clone $query)->sum('amount');
        $count = (clone $query)->count();

        $byCategory = (clone $query)
            ->select('category', DB::raw('SUM(amount) as total'), DB::raw('COUNT(*) as count'))
            ->groupBy('category')
            ->get();

        return [
            'total_expenses' => $total,
            'total_count' => $count,
            'from' => $from,
            'to' => $to,
            'by_category' => $byCategory,
        ];
    }

    public function profitLoss($from = null, $to = null): array
    {
        $saleQuery = Sale::where('status', 'completed');
        $this->applyDateRange($saleQuery, $from, $to, 'created_at');

        $revenue = (float) (clone $saleQuery)->sum('total');
        $saleIds = (clone $saleQuery)->pluck('id');

        $cogs = (float) SaleItem::whereIn('sale_id', $saleIds)
            ->join('products', 'products.id', '=', 'sale_items.product_id')
            ->sum(DB::raw('sale_items.quantity * products.cost_price'));

        $grossProfit = $revenue - $cogs;

        $expenseQuery = Expense::query();
        $this->applyDateRange($expenseQuery, $from, $to, 'expense_date');
        $expenses = (float) (clone $expenseQuery)->sum('amount');

        $netProfit = $grossProfit - $expenses;

        return [
            'from' => $from,
            'to' => $to,
            'revenue' => $revenue,
            'cogs' => $cogs,
            'gross_profit' => $grossProfit,
            'expenses' => $expenses,
            'net_profit' => $netProfit,
            'cogs_note' => 'COGS is calculated using each product\'s current cost_price, not the historical cost at the time of sale.',
        ];
    }
}
