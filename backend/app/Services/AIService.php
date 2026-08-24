<?php

namespace App\Services;

use App\Models\Customer;
use App\Models\Inventory;
use App\Models\Sale;
use App\Models\SaleItem;
use Carbon\Carbon;
use Illuminate\Support\Facades\DB;

class AIService
{
    protected int $velocityWindowDays = 30;

    public function salesPrediction(int $days = 30): array
    {
        $days = max(1, $days);
        $since = Carbon::now()->subDays($this->velocityWindowDays);

        $recentRevenue = (float) Sale::where('status', 'completed')
            ->where('created_at', '>=', $since)
            ->sum('total');

        $avgDailyRevenue = $recentRevenue / $this->velocityWindowDays;
        $predictedRevenue = $avgDailyRevenue * $days;

        return [
            'method' => 'Heuristic: average daily completed-sales revenue over the last '
                . $this->velocityWindowDays . ' days, extrapolated linearly.',
            'window_days' => $this->velocityWindowDays,
            'average_daily_revenue' => round($avgDailyRevenue, 2),
            'predicted_period_days' => $days,
            'predicted_revenue' => round($predictedRevenue, 2),
            'note' => 'Estimate only; does not account for seasonality, promotions, or stock constraints.',
        ];
    }

    public function inventoryPrediction(int $horizonDays = 30): array
    {
        $since = Carbon::now()->subDays($this->velocityWindowDays);

        $sold = SaleItem::query()
            ->join('sales', 'sales.id', '=', 'sale_items.sale_id')
            ->where('sales.status', 'completed')
            ->where('sales.created_at', '>=', $since)
            ->select('sale_items.product_id', DB::raw('SUM(sale_items.quantity) as qty'))
            ->groupBy('sale_items.product_id')
            ->pluck('qty', 'product_id')
            ->toArray();

        $items = Inventory::with('product')->get()->map(function ($inv) use ($sold, $horizonDays) {
            $velocity = ($sold[$inv->product_id] ?? 0) / $this->velocityWindowDays;
            $daysUntilReorder = $velocity > 0
                ? max(0, ($inv->quantity - $inv->reorder_level) / $velocity)
                : null;
            $daysUntilStockout = $velocity > 0
                ? max(0, $inv->quantity / $velocity)
                : null;

            return [
                'product_id' => $inv->product_id,
                'name' => optional($inv->product)->name,
                'quantity' => $inv->quantity,
                'reorder_level' => $inv->reorder_level,
                'avg_daily_outflow' => round($velocity, 3),
                'days_until_reorder' => $daysUntilReorder === null ? null : (int) ceil($daysUntilReorder),
                'days_until_stockout' => $daysUntilStockout === null ? null : (int) ceil($daysUntilStockout),
                'at_risk' => $daysUntilReorder !== null && $daysUntilReorder <= $horizonDays,
            ];
        });

        return [
            'method' => 'Heuristic: average daily outbound quantity (completed sales) over the last '
                . $this->velocityWindowDays . ' days per product.',
            'velocity_window_days' => $this->velocityWindowDays,
            'horizon_days' => $horizonDays,
            'at_risk_count' => $items->where('at_risk', true)->count(),
            'items' => $items->sortBy('days_until_reorder')->values()->all(),
        ];
    }

    public function customerAnalysis(): array
    {
        $since = Carbon::now()->subDays($this->velocityWindowDays);

        $topCustomers = Sale::where('status', 'completed')
            ->whereNotNull('customer_id')
            ->select('customer_id', DB::raw('SUM(total) as total_spent'), DB::raw('COUNT(*) as order_count'))
            ->groupBy('customer_id')
            ->orderByDesc('total_spent')
            ->limit(10)
            ->get()
            ->map(function ($row) {
                return [
                    'customer_id' => $row->customer_id,
                    'name' => optional(Customer::find($row->customer_id))->name,
                    'total_spent' => (float) $row->total_spent,
                    'order_count' => (int) $row->order_count,
                ];
            });

        return [
            'method' => 'Aggregated from completed sales linked to customers.',
            'total_customers' => Customer::count(),
            'new_customers_last_30_days' => Customer::where('created_at', '>=', $since)->count(),
            'customers_with_orders' => Sale::where('status', 'completed')
                ->whereNotNull('customer_id')->distinct('customer_id')->count('customer_id'),
            'top_customers' => $topCustomers->all(),
        ];
    }

    /**
     * Data-aware, heuristic chatbot reply. It inspects the user's message for
     * common business intents and answers using the authenticated business's
     * real, live metrics (sales, inventory, customers). No external model is
     * used, so it works fully offline and never leaks data outside tenancy.
     */
    public function chatReply(string $message): string
    {
        $text = strtolower(trim($message));

        $since = Carbon::now()->subDays($this->velocityWindowDays);
        $revenue30 = (float) Sale::where('status', 'completed')
            ->where('created_at', '>=', $since)
            ->sum('total');

        $lowStock = Inventory::with('product')
            ->whereColumn('quantity', '<=', 'reorder_level')
            ->get();

        $topCustomers = Sale::where('status', 'completed')
            ->whereNotNull('customer_id')
            ->select('customer_id', DB::raw('SUM(total) as total_spent'))
            ->groupBy('customer_id')
            ->orderByDesc('total_spent')
            ->limit(3)
            ->get()
            ->map(fn ($r) => optional(Customer::find($r->customer_id))->name ?? 'a customer')
            ->all();

        if (preg_match('/\b(hi|hello|hey|good (morning|afternoon|evening))\b/', $text)) {
            return "Hello! I'm your AI business assistant. I can help with sales forecasts, "
                . "inventory levels, customer insights, and recommendations. What would you like to know?";
        }

        if (preg_match('/\b(sales?|revenue|forecast|predict|earn|income|trend)\b/', $text)) {
            $pred = $this->salesPrediction(30);
            $top = $topCustomers ? ' Your top customer is ' . $topCustomers[0] . '.' : '';
            return "Over the last 30 days you generated " . number_format($revenue30, 2)
                . " in completed sales. Based on that trend I project about "
                . number_format($pred['predicted_revenue'], 2) . " over the next 30 days ("
                . number_format($pred['average_daily_revenue'], 2) . " per day)."
                . $top;
        }

        if (preg_match('/\b(inventory|stock|reorder|low stock|out of stock|supplies?)\b/', $text)) {
            if ($lowStock->isEmpty()) {
                return "Good news — you currently have no items at or below their reorder level.";
            }
            $sample = $lowStock->take(3)->map(
                fn ($i) => optional($i->product)->name . ' (' . $i->quantity . ' left)'
            )->all();
            return "You have " . $lowStock->count() . " item(s) at or below reorder level. "
                . "Examples: " . implode(', ', $sample)
                . ". Consider restocking these soon to avoid stockouts.";
        }

        if (preg_match('/\b(customer|vip|loyal|client|buyer)\b/', $text)) {
            if (empty($topCustomers)) {
                return "You don't have any customer-linked sales yet. Encourage repeat purchases "
                    . "to build a loyal customer base.";
            }
            return "Your top customers by spend are: " . implode(', ', $topCustomers)
                . ". Consider a loyalty or re-engagement campaign for your highest-value customers.";
        }

        if (preg_match('/\b(recommend|suggest|advice|improve|what should|tips?)\b/', $text)) {
            $recs = $this->recommendations();
            return "Here are my recommendations:\n- " . implode("\n- ", $recs);
        }

        $snapshot = "Quick snapshot: " . number_format($revenue30, 2)
            . " in sales over the last 30 days, with " . $lowStock->count()
            . " item(s) at or below reorder level.";
        return $snapshot . " I can help with sales forecasts, inventory status, customer insights, "
            . "and recommendations — just ask!";
    }

    /**
     * Builds concrete, data-driven business recommendations. Extracted so both
     * the recommendations endpoint and the chatbot can reuse the same logic.
     */
    public function recommendations(): array
    {
        $lowStock = Inventory::with('product')
            ->whereColumn('quantity', '<=', 'reorder_level')
            ->get();

        $recs = $lowStock->map(
            fn ($i) => 'Restock "' . optional($i->product)->name
                . '" — only ' . $i->quantity . ' left (min ' . $i->reorder_level . ').'
        )->all();

        if (empty($recs)) {
            $recs = [
                'Promote best-selling products to increase average order value.',
                'Re-engage inactive customers with a targeted discount campaign.',
            ];
        }

        return $recs;
    }
}
