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
use Illuminate\Support\Facades\DB;

class DashboardController extends Controller
{
    public function summary()
    {
        return response()->json([
            'success' => true,
            'message' => 'Dashboard summary',
            'data' => [
                'totalSales' => (float) Sale::sum('total'),
                'totalOrders' => (int) Order::count(),
                'totalCustomers' => (int) Customer::count(),
                'totalProducts' => (int) Product::count(),
                'lowStock' => (int) Inventory::whereColumn('quantity', '<=', 'reorder_level')->count(),
            ],
        ]);
    }

    public function topProducts()
    {
        $top = SaleItem::query()
            ->join('sales', 'sales.id', '=', 'sale_items.sale_id')
            ->join('products', 'products.id', '=', 'sale_items.product_id')
            ->select(
                'products.name',
                'products.sku',
                DB::raw('SUM(sale_items.quantity) as sold'),
                DB::raw('SUM(sale_items.total) as revenue')
            )
            ->groupBy('products.id', 'products.name', 'products.sku')
            ->orderByDesc('revenue')
            ->limit(5)
            ->get();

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
        $orders = Order::with(['customer', 'user', 'items.product'])
            ->orderByDesc('created_at')
            ->limit(5)
            ->get();

        return OrderResource::collection($orders);
    }

    public function lowStockItems()
    {
        $items = Inventory::with(['product', 'product.category'])
            ->whereColumn('quantity', '<=', 'reorder_level')
            ->orderBy('quantity')
            ->get();

        return InventoryResource::collection($items);
    }
}
