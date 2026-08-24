<?php

namespace App\Http\Controllers;

use Illuminate\Routing\Controller;
use Illuminate\Support\Facades\Route as RouteFacade;

class ApiDocsController extends Controller
{
    /**
     * Preferred display order for the documented groups.
     */
    protected const GROUP_ORDER = [
        'Authentication',
        'Users',
        'Roles & Permissions',
        'Categories & Brands',
        'Products',
        'Inventory',
        'Suppliers & Customers',
        'Sales',
        'Purchases',
        'Orders / POS / Transactions',
        'Expenses / Reports / Dashboard',
        'Settings',
        'AI',
        'Business / Branch',
        'System',
    ];

    public function index()
    {
        $raw = collect(RouteFacade::getRoutes())
            ->map(function ($route) {
                $methods = array_values(array_diff($route->methods(), ['HEAD']));
                $middleware = $route->middleware();
                $action = $route->getActionName();
                $uri = $route->uri();

                $auth = collect($middleware)->contains(function ($m) {
                    return str_contains($m, 'Authenticate') || str_starts_with($m, 'auth');
                });

                $permission = collect($middleware)
                    ->first(fn ($m) => str_starts_with($m, 'App\\Http\\Middleware\\CheckPermission'));

                if ($permission !== null) {
                    $permission = substr(strrchr($permission, ':'), 1) ?: $permission;
                }

                $controller = $action === 'Closure' ? null : $action;

                return [
                    'methods'     => $methods,
                    'method'      => $methods[0] ?? 'GET',
                    'uri'         => $uri,
                    'name'        => $route->getName(),
                    'action'      => $action,
                    'controller'  => $controller,
                    'middleware'  => $middleware,
                    'auth'        => $auth,
                    'permission'  => $permission,
                    'group'       => $this->groupForRoute($uri, $action),
                    'description' => $this->describe($uri, $action, $route->getName()),
                ];
            })
            ->filter(fn ($route) => str_starts_with($route['uri'], 'api'))
            ->values();

        $groups = [];
        foreach ($raw as $route) {
            $groups[$route['group']][] = $route;
        }

        // Order groups by the preferred list, then any remaining alphabetically.
        $ordered = [];
        foreach (self::GROUP_ORDER as $g) {
            if (isset($groups[$g])) {
                $ordered[$g] = $groups[$g];
                unset($groups[$g]);
            }
        }
        ksort($groups);
        $ordered = array_merge($ordered, $groups);

        $stats = [
            'total_endpoints' => $raw->count(),
            'total_groups'    => count($ordered),
            'authenticated'   => $raw->where('auth', true)->count(),
            'public'          => $raw->where('auth', false)->count(),
        ];

        return view('api.docs', [
            'stats'  => $stats,
            'groups' => $ordered,
        ]);
    }

    protected function shortClass(string $action): string
    {
        $class = strtok($action, '@') ?: $action;

        return substr(strrchr($class, '\\'), 1);
    }

    protected function groupForRoute(string $uri, string $action): string
    {
        if ($action === 'Closure') {
            if ($uri === 'api/user') {
                return 'Authentication';
            }

            return 'System';
        }

        if (str_starts_with($action, 'App\\Http\\Controllers\\Auth\\')) {
            return 'Authentication';
        }

        if (str_starts_with($action, 'App\\Http\\Controllers\\AI\\')) {
            return 'AI';
        }

        if (str_starts_with($action, 'App\\Http\\Controllers\\Admin\\')) {
            return match ($this->shortClass($action)) {
                'UserController'            => 'Users',
                'RoleController',
                'PermissionController'      => 'Roles & Permissions',
                'BusinessController',
                'BranchController'          => 'Business / Branch',
                'SettingController'         => 'Settings',
                default                     => 'System',
            };
        }

        if (str_starts_with($action, 'App\\Http\\Controllers\\Manager\\')) {
            return match ($this->shortClass($action)) {
                'CategoryController',
                'BrandController'           => 'Categories & Brands',
                'ProductController'         => 'Products',
                'InventoryController'       => 'Inventory',
                'SupplierController',
                'CustomerController'        => 'Suppliers & Customers',
                'SaleController'            => 'Sales',
                'PurchaseController'        => 'Purchases',
                'OrderController'           => 'Orders / POS / Transactions',
                'ExpenseController',
                'ReportController'          => 'Expenses / Reports / Dashboard',
                default                     => 'System',
            };
        }

        // Fallback: derive a sensible group from the URI segment.
        $segments = explode('/', trim($uri, '/'));
        $seg = $segments[1] ?? ($segments[0] ?? 'Other');

        return ucfirst(str_replace(['-', '_'], ' ', $seg));
    }

    protected function describe(string $uri, string $action, ?string $name): string
    {
        if ($action === 'Closure') {
            if ($uri === 'api') {
                return 'Returns the full list of registered API routes (API index).';
            }
            if ($uri === 'api/user') {
                return 'Returns the currently authenticated user.';
            }
        }

        $method = $name ?? ($action === 'Closure' ? null : substr(strrchr($action, '@'), 1));

        $resourceVerbs = [
            'index'   => 'List / retrieve a collection of resources.',
            'store'   => 'Create a new resource.',
            'show'    => 'Retrieve a single resource.',
            'update'  => 'Update an existing resource.',
            'destroy' => 'Delete a resource.',
            'create'  => 'Return the form to create a resource.',
            'edit'    => 'Return the form to edit a resource.',
        ];

        if ($method && isset($resourceVerbs[$method])) {
            return $resourceVerbs[$method];
        }

        if ($method) {
            return ucfirst(preg_replace('/[A-Z]/', ' $0', $method)).' operation.';
        }

        return 'API endpoint.';
    }
}
