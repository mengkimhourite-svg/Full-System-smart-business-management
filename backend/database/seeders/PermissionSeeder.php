<?php

namespace Database\Seeders;

use App\Models\Permission;
use Illuminate\Database\Seeder;

class PermissionSeeder extends Seeder
{
    public function run(): void
    {
        $permissions = [
            ['name' => 'Manage Users', 'slug' => 'manage_users', 'description' => 'Create, update and delete users'],
            ['name' => 'Manage Roles', 'slug' => 'manage_roles', 'description' => 'Assign and manage roles'],
            ['name' => 'Manage Products', 'slug' => 'manage_products', 'description' => 'Create and manage products'],
            ['name' => 'Manage Categories', 'slug' => 'manage_categories', 'description' => 'Create and manage categories'],
            ['name' => 'Manage Brands', 'slug' => 'manage_brands', 'description' => 'Create and manage brands'],
            ['name' => 'Manage Suppliers', 'slug' => 'manage_suppliers', 'description' => 'Create and manage suppliers'],
            ['name' => 'Manage Customers', 'slug' => 'manage_customers', 'description' => 'Create and manage customers'],
            ['name' => 'Manage Sales', 'slug' => 'manage_sales', 'description' => 'Record and manage sales'],
            ['name' => 'Manage Purchases', 'slug' => 'manage_purchases', 'description' => 'Record and manage purchases'],
            ['name' => 'Manage Orders', 'slug' => 'manage_orders', 'description' => 'Create and manage orders'],
            ['name' => 'Manage Inventory', 'slug' => 'manage_inventory', 'description' => 'Manage stock and inventory'],
            ['name' => 'Manage Expenses', 'slug' => 'manage_expenses', 'description' => 'Record and manage expenses'],
            ['name' => 'View Reports', 'slug' => 'view_reports', 'description' => 'View business reports'],
            ['name' => 'Manage Settings', 'slug' => 'manage_settings', 'description' => 'Manage system settings'],
            ['name' => 'Manage Businesses', 'slug' => 'manage_businesses', 'description' => 'Create and manage businesses'],
            ['name' => 'Manage Branches', 'slug' => 'manage_branches', 'description' => 'Create and manage branches'],
            ['name' => 'View Products', 'slug' => 'view_products', 'description' => 'View products without modification'],
            ['name' => 'View Inventory', 'slug' => 'view_inventory', 'description' => 'View inventory without modification'],
            ['name' => 'View Customers', 'slug' => 'view_customers', 'description' => 'View customers without modification'],
            ['name' => 'View Suppliers', 'slug' => 'view_suppliers', 'description' => 'View suppliers without modification'],
            ['name' => 'View Orders', 'slug' => 'view_orders', 'description' => 'View orders without modification'],
        ];

        foreach ($permissions as $permission) {
            Permission::updateOrCreate(['slug' => $permission['slug']], $permission);
        }
    }
}
