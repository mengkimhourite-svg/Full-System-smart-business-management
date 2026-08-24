<?php

namespace Database\Seeders;

use App\Models\Permission;
use App\Models\Role;
use Illuminate\Database\Seeder;

class RoleSeeder extends Seeder
{
    public function run(): void
    {
        $roles = [
            [
                'name' => 'Super Admin',
                'slug' => 'super-admin',
                'description' => 'Full access to all features and settings',
                'permissions' => Permission::all()->pluck('slug')->toArray(),
            ],
            [
                'name' => 'Admin',
                'slug' => 'admin',
                'description' => 'Administrative access excluding system configuration and role management',
                'permissions' => [
                    'manage_users', 'manage_products', 'manage_categories', 'manage_brands',
                    'manage_suppliers', 'manage_customers', 'manage_sales', 'manage_purchases',
                    'manage_orders', 'manage_inventory', 'view_reports',
                ],
            ],
            [
                'name' => 'Manager',
                'slug' => 'manager',
                'description' => 'Manages daily operations and operational staff (no system-level access)',
                'permissions' => [
                    'manage_users', 'manage_products', 'manage_categories', 'manage_brands',
                    'manage_suppliers', 'manage_customers', 'manage_sales', 'manage_purchases',
                    'manage_orders', 'manage_inventory', 'view_reports',
                ],
            ],
            [
                'name' => 'Cashier',
                'slug' => 'cashier',
                'description' => 'Handles point of sale, customers and orders; read-only on products/inventory',
                'permissions' => [
                    'manage_sales', 'manage_customers', 'manage_orders',
                    'view_products', 'view_inventory',
                ],
            ],
            [
                'name' => 'Accountant',
                'slug' => 'accountant',
                'description' => 'Manages finances, expenses, purchases and reports; read-only on customers/suppliers',
                'permissions' => [
                    'manage_expenses', 'manage_purchases', 'view_reports',
                    'view_customers', 'view_suppliers',
                ],
            ],
            [
                'name' => 'Staff',
                'slug' => 'staff',
                'description' => 'General staff with limited read-only operational access',
                'permissions' => [
                    'view_products', 'view_customers', 'view_orders', 'view_inventory',
                ],
            ],
        ];

        foreach ($roles as $roleData) {
            $permissions = $roleData['permissions'];
            unset($roleData['permissions']);

            $role = Role::updateOrCreate(['slug' => $roleData['slug']], $roleData);

            $permissionIds = Permission::whereIn('slug', $permissions)->pluck('id')->toArray();
            $role->permissions()->sync($permissionIds);
        }
    }
}
