<?php

use Illuminate\Database\Migrations\Migration;
use Illuminate\Database\Schema\Blueprint;
use Illuminate\Support\Facades\Schema;

/**
 * Adds missing indexes on FK columns and commonly filtered columns
 * that were not covered by the initial index migration (000002).
 *
 * WHY each index matters:
 * - order_items.order_id: Every order detail query JOINs on this. Without index, full table scan.
 * - order_items.product_id: Product-related order queries (e.g. "show me all orders for product X").
 * - sale_items.sale_id: Every sale detail query JOINs on this. Without index, full table scan.
 * - sale_items.product_id: Used in COGS calculations (ReportService::profitLoss) and AI inventory prediction.
 * - purchase_items.purchase_id: Every purchase detail query JOINs on this.
 * - purchase_items.product_id: Product-related purchase queries.
 * - orders.customer_id: Customer order history (CustomerController::orders).
 * - orders.user_id: Staff order history filtering.
 * - sales.customer_id: Customer sales history.
 * - sales.user_id: Staff sales history filtering.
 * - purchases.supplier_id: Supplier purchase history (SupplierController::products).
 * - purchases.user_id: Staff purchase history filtering.
 * - expenses.user_id: User expense history.
 * - inventory.quantity + reorder_level: Low-stock alert queries (WHERE quantity <= reorder_level).
 * - users.role_id: User role filtering (UserController::index filter by role_id).
 * - products.category_id, products.brand_id, products.supplier_id: Product filtering by these FKs.
 */
return new class extends Migration
{
    public function up(): void
    {
        // === CRITICAL: Item table FK indexes (biggest performance impact) ===
        Schema::table('order_items', function (Blueprint $table) {
            $table->index('order_id', 'idx_order_items_order_id');
            $table->index('product_id', 'idx_order_items_product_id');
        });

        Schema::table('sale_items', function (Blueprint $table) {
            $table->index('sale_id', 'idx_sale_items_sale_id');
            $table->index('product_id', 'idx_sale_items_product_id');
        });

        Schema::table('purchase_items', function (Blueprint $table) {
            $table->index('purchase_id', 'idx_purchase_items_purchase_id');
            $table->index('product_id', 'idx_purchase_items_product_id');
        });

        // === HIGH: FK indexes for filtering/joining ===
        Schema::table('orders', function (Blueprint $table) {
            $table->index('customer_id', 'idx_orders_customer_id');
            $table->index('user_id', 'idx_orders_user_id');
        });

        Schema::table('sales', function (Blueprint $table) {
            $table->index('customer_id', 'idx_sales_customer_id');
            $table->index('user_id', 'idx_sales_user_id');
        });

        Schema::table('purchases', function (Blueprint $table) {
            $table->index('supplier_id', 'idx_purchases_supplier_id');
            $table->index('user_id', 'idx_purchases_user_id');
        });

        Schema::table('expenses', function (Blueprint $table) {
            $table->index('user_id', 'idx_expenses_user_id');
        });

        // === MEDIUM: Product filtering FKs ===
        Schema::table('products', function (Blueprint $table) {
            $table->index('category_id', 'idx_products_category_id');
            $table->index('brand_id', 'idx_products_brand_id');
            $table->index('supplier_id', 'idx_products_supplier_id');
        });

        // === MEDIUM: User role filtering ===
        Schema::table('users', function (Blueprint $table) {
            $table->index('role_id', 'idx_users_role_id');
        });

        // === MEDIUM: Low-stock composite index (covers WHERE quantity <= reorder_level) ===
        Schema::table('inventory', function (Blueprint $table) {
            $table->index(['quantity', 'reorder_level'], 'idx_inventory_qty_reorder');
        });

        // === LOW: Stock movements product filter ===
        Schema::table('stock_movements', function (Blueprint $table) {
            $table->index('product_id', 'idx_stock_movements_product_id');
            $table->index('user_id', 'idx_stock_movements_user_id');
        });
    }

    public function down(): void
    {
        Schema::table('order_items', function (Blueprint $table) {
            $table->dropIndex('idx_order_items_order_id');
            $table->dropIndex('idx_order_items_product_id');
        });

        Schema::table('sale_items', function (Blueprint $table) {
            $table->dropIndex('idx_sale_items_sale_id');
            $table->dropIndex('idx_sale_items_product_id');
        });

        Schema::table('purchase_items', function (Blueprint $table) {
            $table->dropIndex('idx_purchase_items_purchase_id');
            $table->dropIndex('idx_purchase_items_product_id');
        });

        Schema::table('orders', function (Blueprint $table) {
            $table->dropIndex('idx_orders_customer_id');
            $table->dropIndex('idx_orders_user_id');
        });

        Schema::table('sales', function (Blueprint $table) {
            $table->dropIndex('idx_sales_customer_id');
            $table->dropIndex('idx_sales_user_id');
        });

        Schema::table('purchases', function (Blueprint $table) {
            $table->dropIndex('idx_purchases_supplier_id');
            $table->dropIndex('idx_purchases_user_id');
        });

        Schema::table('expenses', function (Blueprint $table) {
            $table->dropIndex('idx_expenses_user_id');
        });

        Schema::table('products', function (Blueprint $table) {
            $table->dropIndex('idx_products_category_id');
            $table->dropIndex('idx_products_brand_id');
            $table->dropIndex('idx_products_supplier_id');
        });

        Schema::table('users', function (Blueprint $table) {
            $table->dropIndex('idx_users_role_id');
        });

        Schema::table('inventory', function (Blueprint $table) {
            $table->dropIndex('idx_inventory_qty_reorder');
        });

        Schema::table('stock_movements', function (Blueprint $table) {
            $table->dropIndex('idx_stock_movements_product_id');
            $table->dropIndex('idx_stock_movements_user_id');
        });
    }
};
