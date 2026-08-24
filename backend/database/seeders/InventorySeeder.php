<?php

namespace Database\Seeders;

use App\Models\Inventory;
use App\Models\Product;
use Illuminate\Database\Seeder;

class InventorySeeder extends Seeder
{
    public function run(): void
    {
        $business = \App\Models\Business::orderBy('id')->first();
        $branch = $business ? \App\Models\Branch::where('business_id', $business->id)->orderBy('id')->first() : null;
        $tenant = $business ? ['business_id' => $business->id, 'branch_id' => $branch?->id] : [];

        // Create (or update) an inventory record for every existing product.
        // Uses product_id as the unique key so re-running is idempotent.
        foreach (Product::all() as $product) {
            Inventory::updateOrCreate(
                ['product_id' => $product->id],
                array_merge([
                    'quantity' => 100,
                    'reserved_quantity' => 0,
                    'reorder_level' => $product->reorder_level ?? 0,
                    'location' => 'Main Warehouse',
                    'last_counted_at' => now(),
                ], $tenant)
            );
        }
    }
}
