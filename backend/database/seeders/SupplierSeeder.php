<?php

namespace Database\Seeders;

use App\Models\Supplier;
use Illuminate\Database\Seeder;

class SupplierSeeder extends Seeder
{
    public function run(): void
    {
        $business = \App\Models\Business::orderBy('id')->first();
        $branch = $business ? \App\Models\Branch::where('business_id', $business->id)->orderBy('id')->first() : null;
        $tenant = $business ? ['business_id' => $business->id, 'branch_id' => $branch?->id] : [];

        $suppliers = [
            [
                'name' => 'Global Supplies Co.',
                'contact_name' => 'John Mwangi',
                'email' => 'sales@globalsupplies.example',
                'phone' => '+254700000001',
                'address' => '123 Industrial Area, Nairobi',
                'is_active' => true,
            ],
            [
                'name' => 'Tech Distributors Ltd.',
                'contact_name' => 'Asha Khan',
                'email' => 'orders@techdist.example',
                'phone' => '+254700000002',
                'address' => '45 Mombasa Road, Nairobi',
                'is_active' => true,
            ],
            [
                'name' => 'Fresh Foods Ltd.',
                'contact_name' => 'Peter Otieno',
                'email' => 'procurement@freshfoods.example',
                'phone' => '+254700000003',
                'address' => '9 Market Street, Nairobi',
                'is_active' => true,
            ],
        ];

        foreach ($suppliers as $supplier) {
            Supplier::updateOrCreate(['name' => $supplier['name']], array_merge($supplier, $tenant));
        }
    }
}
