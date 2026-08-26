<?php

use Illuminate\Database\Migrations\Migration;
use Illuminate\Database\Schema\Blueprint;
use Illuminate\Support\Facades\Schema;

return new class extends Migration
{
    public function up(): void
    {
        Schema::table('products', function (Blueprint $table) {
            $table->index('barcode', 'idx_products_barcode');
            $table->index(['unit_price', 'cost_price'], 'idx_products_prices');
        });

        Schema::table('categories', function (Blueprint $table) {
            $table->index('slug', 'idx_categories_slug');
            $table->index('parent_id', 'idx_categories_parent_id');
        });

        Schema::table('brands', function (Blueprint $table) {
            $table->index('name', 'idx_brands_name');
        });

        Schema::table('suppliers', function (Blueprint $table) {
            $table->index('name', 'idx_suppliers_name');
            $table->index('contact_name', 'idx_suppliers_contact_name');
            $table->index('email', 'idx_suppliers_email');
        });

        Schema::table('orders', function (Blueprint $table) {
            $table->index('order_number', 'idx_orders_order_number');
        });

        Schema::table('sales', function (Blueprint $table) {
            $table->index('sale_number', 'idx_sales_sale_number');
        });

        Schema::table('purchases', function (Blueprint $table) {
            $table->index('purchase_number', 'idx_purchases_purchase_number');
        });

        Schema::table('settings', function (Blueprint $table) {
            $table->index('key', 'idx_settings_key');
            $table->index('group', 'idx_settings_group');
        });

        Schema::table('users', function (Blueprint $table) {
            $table->index('google_id', 'idx_users_google_id');
        });

        Schema::table('inventory', function (Blueprint $table) {
            $table->index('product_id', 'idx_inventory_product_id');
        });

        Schema::table('expense_items', function (Blueprint $table) {
            $table->index('expense_id', 'idx_expense_items_expense_id');
        });
    }

    public function down(): void
    {
        Schema::table('products', function (Blueprint $table) {
            $table->dropIndex('idx_products_barcode');
            $table->dropIndex('idx_products_prices');
        });

        Schema::table('categories', function (Blueprint $table) {
            $table->dropIndex('idx_categories_slug');
            $table->dropIndex('idx_categories_parent_id');
        });

        Schema::table('brands', function (Blueprint $table) {
            $table->dropIndex('idx_brands_name');
        });

        Schema::table('suppliers', function (Blueprint $table) {
            $table->dropIndex('idx_suppliers_name');
            $table->dropIndex('idx_suppliers_contact_name');
            $table->dropIndex('idx_suppliers_email');
        });

        Schema::table('orders', function (Blueprint $table) {
            $table->dropIndex('idx_orders_order_number');
        });

        Schema::table('sales', function (Blueprint $table) {
            $table->dropIndex('idx_sales_sale_number');
        });

        Schema::table('purchases', function (Blueprint $table) {
            $table->dropIndex('idx_purchases_purchase_number');
        });

        Schema::table('settings', function (Blueprint $table) {
            $table->dropIndex('idx_settings_key');
            $table->dropIndex('idx_settings_group');
        });

        Schema::table('users', function (Blueprint $table) {
            $table->dropIndex('idx_users_google_id');
        });

        Schema::table('inventory', function (Blueprint $table) {
            $table->dropIndex('idx_inventory_product_id');
        });

        Schema::table('expense_items', function (Blueprint $table) {
            $table->dropIndex('idx_expense_items_expense_id');
        });
    }
};
