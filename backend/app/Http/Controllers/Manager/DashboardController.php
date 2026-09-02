<?php

namespace App\Http\Controllers\Manager;

use App\Http\Controllers\Controller;
use App\Http\Resources\InventoryResource;
use App\Http\Resources\OrderResource;
use App\Models\ActivityLog;
use App\Models\Customer;
use App\Models\Inventory;
use App\Models\Order;
use App\Models\Product;
use App\Models\Sale;
use App\Models\SaleItem;
use Carbon\Carbon;
use Illuminate\Http\Request;
use Illuminate\Support\Facades\Cache;
use Illuminate\Support\Facades\DB;

class DashboardController extends Controller
{
    protected function bizId(): int
    {
        return request()->user()->business_id;
    }

    public function summary()
    {
        $bizId = $this->bizId();
        $cacheKey = "dashboard:summary:{$bizId}";

        $data = Cache::remember($cacheKey, now()->addMinutes(5), function () {
            return [
                'totalSales' => (float) Sale::sum('total'),
                'totalOrders' => (int) Order::count(),
                'totalCustomers' => (int) Customer::count(),
                'totalProducts' => (int) Product::count(),
                'lowStock' => (int) Inventory::whereColumn('quantity', '<=', 'reorder_level')->count(),
            ];
        });

        return response()->json([
            'success' => true,
            'message' => 'Dashboard summary',
            'data' => $data,
        ]);
    }

    public function topProducts()
    {
        $bizId = $this->bizId();
        $cacheKey = "dashboard:top_products:{$bizId}";

        $top = Cache::remember($cacheKey, now()->addMinutes(5), function () {
            return SaleItem::query()
                ->join('sales', 'sales.id', '=', 'sale_items.sale_id')
                ->join('products', 'products.id', '=', 'sale_items.product_id')
                ->select(
                    'products.name',
                    'products.sku',
                    DB::raw('SUM(sale_items.quantity) as sold'),
                    DB::raw('SUM(sale_items.total) as revenue')
                )
                ->where('sales.status', 'completed')
                ->groupBy('products.id', 'products.name', 'products.sku')
                ->orderByDesc('revenue')
                ->limit(5)
                ->get();
        });

        return response()->json([
            'success' => true,
            'message' => 'Top products',
            'data' => $top->map(fn ($row) => [
                'name' => $row->name,
                'sku' => $row->sku,
                'sold' => (int) $row->sold,
                'revenue' => (float) $row->revenue,
            ])->all(),
        ]);
    }

    public function recentOrders()
    {
        $bizId = $this->bizId();
        $cacheKey = "dashboard:recent_orders:{$bizId}";

        $orders = Cache::remember($cacheKey, now()->addMinutes(3), function () {
            return Order::with(['customer:id,name', 'user:id,name', 'items.product:id,name'])
                ->orderByDesc('created_at')
                ->limit(5)
                ->get();
        });

        return OrderResource::collection($orders);
    }

    public function lowStockItems()
    {
        $bizId = $this->bizId();
        $cacheKey = "dashboard:low_stock:{$bizId}";

        $items = Cache::remember($cacheKey, now()->addMinutes(3), function () {
            return Inventory::with(['product:id,name,sku,category_id', 'product.category:id,name'])
                ->select('id', 'product_id', 'quantity', 'reorder_level')
                ->whereColumn('quantity', '<=', 'reorder_level')
                ->orderBy('quantity')
                ->limit(20)
                ->get();
        });

        return InventoryResource::collection($items);
    }

    public function customerGrowth()
    {
        $bizId = $this->bizId();
        $cacheKey = "dashboard:customer_growth:{$bizId}";

        $data = Cache::remember($cacheKey, now()->addMinutes(5), function () {
            $months = collect(range(11, 0))->map(fn ($i) => Carbon::now()->subMonths($i));
            $labels = $months->map(fn ($m) => $m->format('M'))->all();

            $monthlyCustomers = Customer::where('created_at', '>=', Carbon::now()->subMonths(11)->startOfMonth())
                ->select(
                    DB::raw("DATE_FORMAT(created_at, '%Y-%m') as month_key"),
                    DB::raw('COUNT(*) as count')
                )
                ->groupBy(DB::raw("DATE_FORMAT(created_at, '%Y-%m')"))
                ->pluck('count', 'month_key')
                ->toArray();

            $cumulative = 0;
            $customers = [];
            $newCustomers = [];

            foreach ($months as $m) {
                $key = $m->year . '-' . str_pad($m->month, 2, '0', STR_PAD_LEFT);
                $new = (int) ($monthlyCustomers[$key] ?? 0);
                $cumulative += $new;
                $customers[] = $cumulative;
                $newCustomers[] = $new;
            }

            return [
                'labels' => $labels,
                'customers' => $customers,
                'newCustomers' => $newCustomers,
            ];
        });

        return response()->json([
            'success' => true,
            'message' => 'Customer growth',
            'data' => $data,
        ]);
    }

    public function recentActivity()
    {
        $bizId = $this->bizId();
        $cacheKey = "dashboard:recent_activity:{$bizId}";

        $activities = Cache::remember($cacheKey, now()->addMinutes(3), function () {
            $recentSales = Sale::with('user:id,name')
                ->latest()
                ->limit(3)
                ->get()
                ->map(fn ($sale) => [
                    'type' => 'sale',
                    'message' => 'New sale completed — ' . $sale->sale_number . ' — $' . number_format($sale->total, 2),
                    'time' => $sale->created_at->diffForHumans(),
                    'sort_time' => $sale->created_at->timestamp,
                    'user' => optional($sale->user)->name ?? 'System',
                ]);

            $recentOrders = Order::with('customer:id,name')
                ->latest()
                ->limit(3)
                ->get()
                ->map(fn ($order) => [
                    'type' => 'order',
                    'message' => 'Order ' . $order->order_number . ' — ' . $order->status,
                    'time' => $order->created_at->diffForHumans(),
                    'sort_time' => $order->created_at->timestamp,
                    'user' => 'System',
                ]);

            $recentProducts = Product::latest()
                ->limit(2)
                ->get()
                ->map(fn ($product) => [
                    'type' => 'product',
                    'message' => 'Product "' . $product->name . '" updated',
                    'time' => $product->created_at->diffForHumans(),
                    'sort_time' => $product->created_at->timestamp,
                    'user' => 'System',
                ]);

            return collect()
                ->merge($recentSales->values())
                ->merge($recentOrders->values())
                ->merge($recentProducts->values())
                ->sortByDesc('sort_time')
                ->values()
                ->take(10)
                ->all();
        });

        return response()->json([
            'success' => true,
            'message' => 'Recent activity',
            'data' => $activities,
        ]);
    }
}
