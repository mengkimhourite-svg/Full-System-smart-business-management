<?php

namespace Database\Seeders;

use App\Models\Category;
use Illuminate\Database\Seeder;

class CategorySeeder extends Seeder
{
    public function run(): void
    {
        $business = \App\Models\Business::orderBy('id')->first();
        $branch = $business ? \App\Models\Branch::where('business_id', $business->id)->orderBy('id')->first() : null;
        $tenant = $business ? ['business_id' => $business->id, 'branch_id' => $branch?->id] : [];

        $categories = [
            ['name' => 'Electronics', 'slug' => 'electronics', 'description' => 'Electronic devices and accessories', 'parent_id' => null],
            ['name' => 'Groceries', 'slug' => 'groceries', 'description' => 'Food and grocery items', 'parent_id' => null],
            ['name' => 'Beverages', 'slug' => 'beverages', 'description' => 'Drinks and beverages', 'parent_id' => null],
            ['name' => 'Snacks', 'slug' => 'snacks', 'description' => 'Snacks and confectionery', 'parent_id' => null],
            ['name' => 'Clothing', 'slug' => 'clothing', 'description' => 'Apparel and clothing', 'parent_id' => null],
            ['name' => 'Household', 'slug' => 'household', 'description' => 'Household and cleaning items', 'parent_id' => null],
        ];

        foreach ($categories as $category) {
            Category::updateOrCreate(['slug' => $category['slug']], array_merge($category, $tenant));
        }
    }
}
