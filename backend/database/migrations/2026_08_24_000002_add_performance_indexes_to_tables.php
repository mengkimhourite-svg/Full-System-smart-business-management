<?php

use Illuminate\Database\Migrations\Migration;
use Illuminate\Database\Schema\Blueprint;
use Illuminate\Support\Facades\Schema;

return new class extends Migration
{
    public function up(): void
    {
        // Composite index for BelongsToBusiness global scope (business_id + branch_id)
        // This is the most critical index - every query on tenant tables filters by these two columns.
        $tenantTables = [
            'users', 'categories', 'brands', 'products', 'suppliers',
            'customers', 'sales', 'sale_items', 'purchases', 'purchase_items',
            'orders', 'order_items', 'inventory', 'expenses', 'settings',
            'stock_movements',
        ];

        foreach ($tenantTables as $tableName) {
            Schema::table($tableName, function (Blueprint $table) use ($tableName) {
                $table->index(['business_id', 'branch_id'], 'idx_' . $tableName . '_biz_branch');
            });
        }

        // sales table: status, payment_status, created_at used in WHERE and date range filters
        Schema::table('sales', function (Blueprint $table) {
            $table->index('status', 'idx_sales_status');
            $table->index('payment_status', 'idx_sales_payment_status');
            $table->index('created_at', 'idx_sales_created_at');
            $table->index(['status', 'created_at'], 'idx_sales_status_created');
        });

        // orders table: status, payment_status, created_at
        Schema::table('orders', function (Blueprint $table) {
            $table->index('status', 'idx_orders_status');
            $table->index('payment_status', 'idx_orders_payment_status');
            $table->index('created_at', 'idx_orders_created_at');
            $table->index(['status', 'created_at'], 'idx_orders_status_created');
        });

        // purchases table: status, created_at
        Schema::table('purchases', function (Blueprint $table) {
            $table->index('status', 'idx_purchases_status');
            $table->index('created_at', 'idx_purchases_created_at');
            $table->index(['status', 'created_at'], 'idx_purchases_status_created');
        });

        // expenses table: category, expense_date, created_at
        Schema::table('expenses', function (Blueprint $table) {
            $table->index('category', 'idx_expenses_category');
            $table->index('expense_date', 'idx_expenses_expense_date');
            $table->index('created_at', 'idx_expenses_created_at');
        });

        // stock_movements table: type, created_at
        Schema::table('stock_movements', function (Blueprint $table) {
            $table->index('type', 'idx_stock_movements_type');
            $table->index('created_at', 'idx_stock_movements_created_at');
        });

        // products table: name, is_active
        Schema::table('products', function (Blueprint $table) {
            $table->index('name', 'idx_products_name');
            $table->index('is_active', 'idx_products_is_active');
        });

        // customers table: name, email, phone, is_active
        Schema::table('customers', function (Blueprint $table) {
            $table->index('name', 'idx_customers_name');
            $table->index('email', 'idx_customers_email');
            $table->index('phone', 'idx_customers_phone');
            $table->index('is_active', 'idx_customers_is_active');
        });

        // users table: is_active
        Schema::table('users', function (Blueprint $table) {
            $table->index('is_active', 'idx_users_is_active');
        });
    }

    public function down(): void
    {
        $tenantTables = [
            'users', 'categories', 'brands', 'products', 'suppliers',
            'customers', 'sales', 'sale_items', 'purchases', 'purchase_items',
            'orders', 'order_items', 'inventory', 'expenses', 'settings',
            'stock_movements',
        ];

        foreach ($tenantTables as $tableName) {
            Schema::table($tableName, function (Blueprint $table) use ($tableName) {
                $table->dropIndex('idx_' . $tableName . '_biz_branch');
            });
        }

        Schema::table('sales', function (Blueprint $table) {
            $table->dropIndex('idx_sales_status');
            $table->dropIndex('idx_sales_payment_status');
            $table->dropIndex('idx_sales_created_at');
            $table->dropIndex('idx_sales_status_created');
        });

        Schema::table('orders', function (Blueprint $table) {
            $table->dropIndex('idx_orders_status');
            $table->dropIndex('idx_orders_payment_status');
            $table->dropIndex('idx_orders_created_at');
            $table->dropIndex('idx_orders_status_created');
        });

        Schema::table('purchases', function (Blueprint $table) {
            $table->dropIndex('idx_purchases_status');
            $table->dropIndex('idx_purchases_created_at');
            $table->dropIndex('idx_purchases_status_created');
        });

        Schema::table('expenses', function (Blueprint $table) {
            $table->dropIndex('idx_expenses_category');
            $table->dropIndex('idx_expenses_expense_date');
            $table->dropIndex('idx_expenses_created_at');
        });

        Schema::table('stock_movements', function (Blueprint $table) {
            $table->dropIndex('idx_stock_movements_type');
            $table->dropIndex('idx_stock_movements_created_at');
        });

        Schema::table('products', function (Blueprint $table) {
            $table->dropIndex('idx_products_name');
            $table->dropIndex('idx_products_is_active');
        });

        Schema::table('customers', function (Blueprint $table) {
            $table->dropIndex('idx_customers_name');
            $table->dropIndex('idx_customers_email');
            $table->dropIndex('idx_customers_phone');
            $table->dropIndex('idx_customers_is_active');
        });

        Schema::table('users', function (Blueprint $table) {
            $table->dropIndex('idx_users_is_active');
        });
    }
};
