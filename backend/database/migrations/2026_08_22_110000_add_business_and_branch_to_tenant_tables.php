<?php

use Illuminate\Database\Migrations\Migration;
use Illuminate\Database\Schema\Blueprint;
use Illuminate\Support\Facades\DB;
use Illuminate\Support\Facades\Schema;

return new class extends Migration
{
    /**
     * Tables that participate in multi-tenancy. Each gets a nullable
     * business_id + branch_id so data can be scoped per business (and branch).
     * `businesses`, `branches`, `roles`, `permissions` and `users` themselves
     * are intentionally excluded from the data backfill (users get a business
     * assignment only).
     */
    private array $tenantTables = [
        'users',
        'categories',
        'brands',
        'products',
        'suppliers',
        'customers',
        'sales',
        'sale_items',
        'purchases',
        'purchase_items',
        'orders',
        'order_items',
        'inventory',
        'expenses',
        'settings',
        'stock_movements',
    ];

    public function up(): void
    {
        foreach ($this->tenantTables as $table) {
            Schema::table($table, function (Blueprint $table) {
                $table->unsignedBigInteger('business_id')->nullable()->index();
                $table->unsignedBigInteger('branch_id')->nullable()->index();

                $table->foreign('business_id')
                    ->references('id')
                    ->on('businesses')
                    ->nullOnDelete();

                $table->foreign('branch_id')
                    ->references('id')
                    ->on('branches')
                    ->nullOnDelete();
            });
        }

        $this->backfill();
    }

    public function down(): void
    {
        foreach ($this->tenantTables as $table) {
            Schema::table($table, function (Blueprint $table) {
                $table->dropForeign(['business_id']);
                $table->dropForeign(['branch_id']);
                $table->dropColumn(['business_id', 'branch_id']);
            });
        }
    }

    /**
     * Assign existing rows to the first business (and its first branch).
     * This is idempotent and only runs when businesses already exist, so it
     * is safe to re-run migrations. Super Admin users are intentionally left
     * without a business so they retain global visibility.
     */
    private function backfill(): void
    {
        $business = DB::table('businesses')->orderBy('id')->first();

        if (! $business) {
            return;
        }

        $branch = DB::table('branches')
            ->where('business_id', $business->id)
            ->orderBy('id')
            ->first();

        $businessId = $business->id;
        $branchId = $branch?->id;

        $dataTables = array_diff($this->tenantTables, ['users']);

        foreach ($dataTables as $table) {
            DB::table($table)
                ->whereNull('business_id')
                ->update([
                    'business_id' => $businessId,
                    'branch_id' => $branchId,
                ]);
        }

        $superAdmin = DB::table('roles')->where('slug', 'super-admin')->first();

        if ($superAdmin) {
            DB::table('users')
                ->where('role_id', '!=', $superAdmin->id)
                ->whereNull('business_id')
                ->update([
                    'business_id' => $businessId,
                    'branch_id' => $branchId,
                ]);
        } else {
            DB::table('users')
                ->whereNull('business_id')
                ->update([
                    'business_id' => $businessId,
                    'branch_id' => $branchId,
                ]);
        }
    }
};
