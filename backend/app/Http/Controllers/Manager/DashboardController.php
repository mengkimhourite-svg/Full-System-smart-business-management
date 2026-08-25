<?php

namespace App\Http\Controllers\Manager;

use App\Http\Controllers\Controller;
use App\Http\Resources\InventoryResource;
use App\Http\Resources\OrderResource;
use App\Models\Customer;
use App\Models\Inventory;
use App\Models\Order;
use App\Models\Product;
use App\Models\Sale;
use App\Models\SaleItem;
use Illuminate\Http\Request;
use Illuminate\Support\Facades\Cache;
use Illuminate\Support\Facades\DB;

class DashboardController extends Controller
{
    public function summary()
    {
        $userId = request()->user()->id;
        $cacheKey = "dashboard:summary:{$userId}";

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
        $userId = request()->user()->id;
        $cacheKey = "dashboard:top_products:{$userId}";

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
        $userId = request()->user()->id;
        $cacheKey = "dashboard:recent_orders:{$userId}";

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
        $userId = request()->user()->id;
        $cacheKey = "dashboard:low_stock:{$userId}";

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
}
