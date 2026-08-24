<?php

namespace Database\Seeders;

use App\Models\Brand;
use Illuminate\Database\Seeder;

class BrandSeeder extends Seeder
{
    public function run(): void
    {
        $business = \App\Models\Business::orderBy('id')->first();
        $branch = $business ? \App\Models\Branch::where('business_id', $business->id)->orderBy('id')->first() : null;
        $tenant = $business ? ['business_id' => $business->id, 'branch_id' => $branch?->id] : [];

        $brands = [
            ['name' => 'Generic', 'description' => 'Unbranded generic products', 'is_active' => true],
            ['name' => 'Samsung', 'description' => 'Samsung electronics', 'is_active' => true],
            ['name' => 'Apple', 'description' => 'Apple devices', 'is_active' => true],
            ['name' => 'Nestle', 'description' => 'Nestle food and beverage products', 'is_active' => true],
            ['name' => 'Unilever', 'description' => 'Unilever household products', 'is_active' => true],
            ['name' => 'Coca-Cola', 'description' => 'Coca-Cola beverages', 'is_active' => true],
        ];

        foreach ($brands as $brand) {
            Brand::updateOrCreate(['name' => $brand['name']], array_merge($brand, $tenant));
        }
    }
}
