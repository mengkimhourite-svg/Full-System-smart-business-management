<?php

use App\Http\Controllers\Admin\BranchController;
use App\Http\Controllers\Admin\BusinessController;
use App\Http\Controllers\Admin\PermissionController;
use App\Http\Controllers\Admin\SettingController;
use App\Http\Controllers\Admin\RoleController;
use App\Http\Controllers\Admin\UserController;
use App\Http\Controllers\Manager\BrandController;
use App\Http\Controllers\Manager\CategoryController;
use App\Http\Controllers\Manager\CustomerController;
use App\Http\Controllers\Manager\DashboardController;
use App\Http\Controllers\Manager\ExpenseController;
use App\Http\Controllers\Manager\InventoryController;
use App\Http\Controllers\Manager\OrderController;
use App\Http\Controllers\Manager\PurchaseController;
use App\Http\Controllers\Manager\ReportController;
use App\Http\Controllers\Manager\SaleController;
use App\Http\Controllers\Manager\ProductController;
use App\Http\Controllers\Manager\SupplierController;
use App\Http\Controllers\AI\AIController;
use App\Http\Controllers\AI\CustomerAnalysisController;
use App\Http\Controllers\AI\InventoryPredictionController;
use App\Http\Controllers\AI\SalesPredictionController;
use App\Http\Controllers\Auth\ForgotPasswordController;
use App\Http\Controllers\Auth\GoogleLoginController;
use App\Http\Controllers\Auth\LoginController;
use App\Http\Controllers\Auth\ProfileController;
use App\Http\Controllers\Auth\RegisterController;
use Illuminate\Support\Facades\Route;

/*
|--------------------------------------------------------------------------
| API Index
|--------------------------------------------------------------------------
| Hitting the API root returns a complete list of all registered API routes
| so the backend "shows all APIs" when it is run / opened.
*/
Route::get('/', function () {
    $routes = collect(app('router')->getRoutes())->map(function ($route) {
        return [
            'methods' => $route->methods(),
            'uri' => $route->uri(),
            'name' => $route->getName(),
            'action' => $route->getActionName(),
            'middleware' => $route->middleware(),
        ];
    })->filter(function ($route) {
        return str_starts_with($route['uri'], 'api');
    })->values();

    return response()->json([
        'success' => true,
        'message' => 'Smart Business System API',
        'data' => [
            'total_routes' => $routes->count(),
            'routes' => $routes,
        ],
    ]);
});

Route::middleware('auth:sanctum')->get('/user', function () {
    return auth()->user()->load('role.permissions');
});

/*
|--------------------------------------------------------------------------
| Auth API (v1)
|--------------------------------------------------------------------------
*/
Route::prefix('v1/auth')->group(function () {
    Route::post('login', [LoginController::class, 'login']);
    Route::post('register', [RegisterController::class, 'register']);
    Route::post('google', [GoogleLoginController::class, 'handle']);
    Route::post('forgot-password', [ForgotPasswordController::class, 'checkEmail']);
    Route::post('reset-password', [ForgotPasswordController::class, 'resetPassword']);

    Route::middleware('auth:sanctum')->group(function () {
        Route::post('logout', [LoginController::class, 'logout']);
        Route::get('me', [LoginController::class, 'me']);
        Route::get('profile', [ProfileController::class, 'show']);
        Route::put('profile', [ProfileController::class, 'update']);
        Route::put('password', [ProfileController::class, 'changePassword']);
        Route::post('avatar', [ProfileController::class, 'uploadAvatar']);
        Route::delete('avatar', [ProfileController::class, 'removeAvatar']);
    });
});

/*
|--------------------------------------------------------------------------
| Users / Roles / Permissions API (v1)
|--------------------------------------------------------------------------
| All routes require a valid Sanctum token AND the appropriate server-side
| permission (never trust the frontend for authorization).
*/
Route::prefix('v1')->middleware('auth:sanctum')->group(function () {
    Route::apiResource('users', UserController::class)
        ->except(['create', 'edit'])
        ->middleware('permission:manage_users');

    Route::patch('users/{user}/status', [UserController::class, 'status'])
        ->middleware('permission:manage_users');

    Route::apiResource('roles', RoleController::class)
        ->except(['create', 'edit'])
        ->middleware('permission:manage_roles');

    Route::post('roles/{role}/permissions', [RoleController::class, 'assignPermissions'])
        ->middleware('permission:manage_roles');

    Route::delete('roles/{role}/permissions/{permission}', [RoleController::class, 'removePermission'])
        ->middleware('permission:manage_roles');

    Route::get('permissions', [PermissionController::class, 'index'])
        ->middleware('permission:manage_roles');

    Route::apiResource('businesses', BusinessController::class)
        ->except(['create', 'edit'])
        ->middleware('permission:manage_businesses');

    Route::apiResource('branches', BranchController::class)
        ->except(['create', 'edit'])
        ->middleware('permission:manage_branches');

    Route::apiResource('categories', CategoryController::class)
        ->except(['create', 'edit'])
        ->middleware('permission:manage_categories');

    Route::apiResource('brands', BrandController::class)
        ->except(['create', 'edit'])
        ->middleware('permission:manage_brands');

    // Products are addressed by SKU in the frontend data layer.
    // Read endpoints accept either manage_products or view_products so that
    // read-only roles (Cashier, Staff) can view without being able to mutate.
    Route::get('products', [ProductController::class, 'index'])
        ->middleware('permission:manage_products,view_products');
    Route::post('products', [ProductController::class, 'store'])
        ->middleware('permission:manage_products');
    Route::get('products/{product:sku}', [ProductController::class, 'show'])
        ->middleware('permission:manage_products,view_products');
    Route::put('products/{product:sku}', [ProductController::class, 'update'])
        ->middleware('permission:manage_products');
    Route::delete('products/{product:sku}', [ProductController::class, 'destroy'])
        ->middleware('permission:manage_products');

    // Inventory: reads accept view_inventory, mutations require manage_inventory.
    Route::prefix('inventory')->group(function () {
        Route::get('/', [InventoryController::class, 'index'])
            ->middleware('permission:manage_inventory,view_inventory');
        Route::get('low-stock', [InventoryController::class, 'lowStock'])
            ->middleware('permission:manage_inventory,view_inventory');
        Route::get('movements', [InventoryController::class, 'movements'])
            ->middleware('permission:manage_inventory,view_inventory');
        Route::get('sku/{sku}', [InventoryController::class, 'showBySku'])
            ->middleware('permission:manage_inventory,view_inventory');
        Route::get('{inventory}', [InventoryController::class, 'show'])
            ->middleware('permission:manage_inventory,view_inventory');
        Route::post('stock-in', [InventoryController::class, 'stockIn'])
            ->middleware('permission:manage_inventory');
        Route::post('stock-out', [InventoryController::class, 'stockOut'])
            ->middleware('permission:manage_inventory');
        Route::post('adjustment', [InventoryController::class, 'adjustment'])
            ->middleware('permission:manage_inventory');
        Route::post('adjust-by-name', [InventoryController::class, 'adjustByName'])
            ->middleware('permission:manage_inventory');
    });

    // Suppliers: reads accept view_suppliers, mutations require manage_suppliers.
    Route::get('suppliers', [SupplierController::class, 'index'])
        ->middleware('permission:manage_suppliers,view_suppliers');
    Route::post('suppliers', [SupplierController::class, 'store'])
        ->middleware('permission:manage_suppliers');
    Route::get('suppliers/{supplier}', [SupplierController::class, 'show'])
        ->middleware('permission:manage_suppliers,view_suppliers');
    Route::put('suppliers/{supplier}', [SupplierController::class, 'update'])
        ->middleware('permission:manage_suppliers');
    Route::delete('suppliers/{supplier}', [SupplierController::class, 'destroy'])
        ->middleware('permission:manage_suppliers');
    Route::get('suppliers/{supplier}/products', [SupplierController::class, 'products'])
        ->middleware('permission:manage_suppliers,view_suppliers');
    Route::get('suppliers/{supplier}/purchases', [SupplierController::class, 'purchases'])
        ->middleware('permission:manage_suppliers,view_suppliers');

    // Customers are addressed by email in the frontend data layer.
    // Reads accept view_customers, mutations require manage_customers.
    Route::get('customers', [CustomerController::class, 'index'])
        ->middleware('permission:manage_customers,view_customers');
    Route::post('customers', [CustomerController::class, 'store'])
        ->middleware('permission:manage_customers');
    Route::get('customers/{customer:email}', [CustomerController::class, 'show'])
        ->middleware('permission:manage_customers,view_customers');
    Route::get('customers/{customer:email}/orders', [CustomerController::class, 'orders'])
        ->middleware('permission:manage_customers,view_customers');
    Route::put('customers/{customer:email}', [CustomerController::class, 'update'])
        ->middleware('permission:manage_customers');
    Route::delete('customers/{customer:email}', [CustomerController::class, 'destroy'])
        ->middleware('permission:manage_customers');

    // Sales are addressed by sale_number in the frontend data layer.
    Route::get('sales', [SaleController::class, 'index'])
        ->middleware('permission:manage_sales');
    Route::post('sales', [SaleController::class, 'store'])
        ->middleware('permission:manage_sales');
    Route::get('sales/overview', [SaleController::class, 'overview'])
        ->middleware('permission:manage_sales');
    Route::get('sales/{sale:sale_number}', [SaleController::class, 'show'])
        ->middleware('permission:manage_sales');
    Route::put('sales/{sale:sale_number}', [SaleController::class, 'update'])
        ->middleware('permission:manage_sales');
    Route::patch('sales/{sale:sale_number}/cancel', [SaleController::class, 'cancel'])
        ->middleware('permission:manage_sales');
    Route::delete('sales/{sale:sale_number}', [SaleController::class, 'destroy'])
        ->middleware('permission:manage_sales');

    Route::apiResource('purchases', PurchaseController::class)
        ->except(['create', 'edit'])
        ->middleware('permission:manage_purchases');
    Route::post('purchases/{purchase}/receive', [PurchaseController::class, 'receive'])
        ->middleware('permission:manage_purchases');
    Route::post('purchases/{purchase}/cancel', [PurchaseController::class, 'cancel'])
        ->middleware('permission:manage_purchases');

    // Orders: reads accept view_orders, mutations require manage_orders.
    Route::get('orders', [OrderController::class, 'index'])
        ->middleware('permission:manage_orders,view_orders');
    Route::post('orders', [OrderController::class, 'store'])
        ->middleware('permission:manage_orders');
    Route::get('orders/{order}', [OrderController::class, 'show'])
        ->middleware('permission:manage_orders,view_orders');
    Route::put('orders/{order}', [OrderController::class, 'update'])
        ->middleware('permission:manage_orders');
    Route::post('orders/{order}/cancel', [OrderController::class, 'update'])
        ->middleware('permission:manage_orders');
    Route::delete('orders/{order}', [OrderController::class, 'destroy'])
        ->middleware('permission:manage_orders');

    Route::apiResource('expenses', ExpenseController::class)
        ->except(['create', 'edit'])
        ->middleware('permission:manage_expenses');

    Route::get('settings', [SettingController::class, 'index'])
        ->middleware('permission:manage_settings');
    Route::post('settings', [SettingController::class, 'store'])
        ->middleware('permission:manage_settings');
    Route::get('settings/{key}', [SettingController::class, 'show'])
        ->middleware('permission:manage_settings');
    Route::put('settings/{key}', [SettingController::class, 'update'])
        ->middleware('permission:manage_settings');
    Route::delete('settings/{key}', [SettingController::class, 'destroy'])
        ->middleware('permission:manage_settings');

    Route::prefix('dashboard')->middleware('permission:view_reports')->group(function () {
        Route::get('summary', [DashboardController::class, 'summary']);
        Route::get('top-products', [DashboardController::class, 'topProducts']);
        Route::get('recent-orders', [DashboardController::class, 'recentOrders']);
        Route::get('low-stock', [DashboardController::class, 'lowStockItems']);
        Route::get('customer-growth', [DashboardController::class, 'customerGrowth']);
        Route::get('recent-activity', [DashboardController::class, 'recentActivity']);
    });

    Route::prefix('reports')->middleware('permission:view_reports')->group(function () {
        Route::get('dashboard', [ReportController::class, 'dashboard']);
        Route::get('sales', [ReportController::class, 'sales']);
        Route::get('purchases', [ReportController::class, 'purchases']);
        Route::get('inventory', [ReportController::class, 'inventory']);
        Route::get('expenses', [ReportController::class, 'expenses']);
        Route::get('profit-loss', [ReportController::class, 'profitLoss']);
    });

    Route::prefix('ai')->middleware('permission:view_reports')->group(function () {
        Route::get('/', [AIController::class, 'index']);
        Route::get('sales-prediction', [SalesPredictionController::class, 'predict']);
        Route::get('inventory-prediction', [InventoryPredictionController::class, 'predict']);
        Route::get('sales-forecast', [AIController::class, 'salesForecast']);
        Route::get('sales-forecast-full', [AIController::class, 'salesForecastFull']);
        Route::get('inventory-forecast', [AIController::class, 'inventoryForecast']);
        Route::get('inventory-forecast-full', [AIController::class, 'inventoryForecastFull']);
        Route::get('customer-analysis', [AIController::class, 'customerAnalysis']);
        Route::get('recommendations', [AIController::class, 'recommendations']);
        Route::post('chat', [AIController::class, 'chat']);
    });
});
