<?php

namespace Database\Seeders;

use App\Models\Brand;
use App\Models\Category;
use App\Models\Product;
use App\Models\Supplier;
use Illuminate\Database\Seeder;

class ProductSeeder extends Seeder
{
    public function run(): void
    {
        $business = \App\Models\Business::orderBy('id')->first();
        $branch = $business ? \App\Models\Branch::where('business_id', $business->id)->orderBy('id')->first() : null;
        $tenant = $business ? ['business_id' => $business->id, 'branch_id' => $branch?->id] : [];

        $electronics = Category::where('slug', 'electronics')->first();
        $beverages = Category::where('slug', 'beverages')->first();
        $snacks = Category::where('slug', 'snacks')->first();
        $clothing = Category::where('slug', 'clothing')->first();
        $household = Category::where('slug', 'household')->first();

        $samsung = Brand::where('name', 'Samsung')->first();
        $apple = Brand::where('name', 'Apple')->first();
        $nestle = Brand::where('name', 'Nestle')->first();
        $unilever = Brand::where('name', 'Unilever')->first();
        $cocacola = Brand::where('name', 'Coca-Cola')->first();
        $generic = Brand::where('name', 'Generic')->first();

        $tech = Supplier::where('name', 'Tech Distributors Ltd.')->first();
        $fresh = Supplier::where('name', 'Fresh Foods Ltd.')->first();
        $global = Supplier::where('name', 'Global Supplies Co.')->first();

        $products = [
            [
                'name' => 'Samsung 43" Smart TV',
                'sku' => 'TV-SAM-43',
                'slug' => 'samsung-43-smart-tv',
                'description' => '43 inch 4K UHD Smart LED TV',
                'brand_id' => $samsung?->id,
                'category_id' => $electronics?->id,
                'supplier_id' => $tech?->id,
                'unit_price' => 45000.00,
                'cost_price' => 39000.00,
                'unit' => 'piece',
                'barcode' => '100000000001',
                'reorder_level' => 5,
                'is_active' => true,
            ],
            [
                'name' => 'Apple iPhone 15',
                'sku' => 'PH-APP-15',
                'slug' => 'apple-iphone-15',
                'description' => 'Apple iPhone 15 128GB',
                'brand_id' => $apple?->id,
                'category_id' => $electronics?->id,
                'supplier_id' => $tech?->id,
                'unit_price' => 125000.00,
                'cost_price' => 115000.00,
                'unit' => 'piece',
                'barcode' => '100000000002',
                'reorder_level' => 3,
                'is_active' => true,
            ],
            [
                'name' => 'Coca-Cola 500ml',
                'sku' => 'BV-CC-500',
                'slug' => 'coca-cola-500ml',
                'description' => 'Coca-Cola soft drink 500ml bottle',
                'brand_id' => $cocacola?->id,
                'category_id' => $beverages?->id,
                'supplier_id' => $fresh?->id,
                'unit_price' => 80.00,
                'cost_price' => 55.00,
                'unit' => 'bottle',
                'barcode' => '100000000003',
                'reorder_level' => 50,
                'is_active' => true,
            ],
            [
                'name' => 'Nestle Pure Water 1L',
                'sku' => 'BV-NS-1L',
                'slug' => 'nestle-pure-water-1l',
                'description' => 'Nestle bottled pure drinking water 1 litre',
                'brand_id' => $nestle?->id,
                'category_id' => $beverages?->id,
                'supplier_id' => $fresh?->id,
                'unit_price' => 50.00,
                'cost_price' => 30.00,
                'unit' => 'bottle',
                'barcode' => '100000000004',
                'reorder_level' => 60,
                'is_active' => true,
            ],
            [
                'name' => 'Unilever Soap Bar',
                'sku' => 'HH-UL-SP',
                'slug' => 'unilever-soap-bar',
                'description' => 'Unilever moisturizing soap bar 100g',
                'brand_id' => $unilever?->id,
                'category_id' => $household?->id,
                'supplier_id' => $global?->id,
                'unit_price' => 45.00,
                'cost_price' => 25.00,
                'unit' => 'piece',
                'barcode' => '100000000005',
                'reorder_level' => 40,
                'is_active' => true,
            ],
            [
                'name' => 'Generic Notebook A5',
                'sku' => 'GN-NB-A5',
                'slug' => 'generic-notebook-a5',
                'description' => 'A5 spiral bound notebook',
                'brand_id' => $generic?->id,
                'category_id' => $household?->id,
                'supplier_id' => $global?->id,
                'unit_price' => 120.00,
                'cost_price' => 70.00,
                'unit' => 'piece',
                'barcode' => '100000000006',
                'reorder_level' => 30,
                'is_active' => true,
            ],
        ];

        foreach ($products as $product) {
            Product::updateOrCreate(['sku' => $product['sku']], array_merge($product, $tenant));
        }
    }
}
