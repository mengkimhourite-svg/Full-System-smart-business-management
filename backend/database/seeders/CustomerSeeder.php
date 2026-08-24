<?php

namespace Database\Seeders;

use App\Models\Business;
use App\Models\Customer;
use Illuminate\Database\Seeder;

class CustomerSeeder extends Seeder
{
    public function run(): void
    {
        $business = Business::orderBy('id')->first();

        if (! $business) {
            return;
        }

        $branch = \App\Models\Branch::where('business_id', $business->id)->orderBy('id')->first();

        $tenant = ['business_id' => $business->id, 'branch_id' => $branch?->id];

        $customers = [
            [
                'name' => 'John Mwangi',
                'email' => 'john.mwangi@example.com',
                'phone' => '+255712345678',
                'address' => '12 Kimweri Ave, Dar es Salaam',
                'credit_limit' => 500000.00,
                'is_active' => true,
            ],
            [
                'name' => 'Amina Said',
                'email' => 'amina.said@example.com',
                'phone' => '+255723456789',
                'address' => '8 Mlimani Street, Dar es Salaam',
                'credit_limit' => 250000.00,
                'is_active' => true,
            ],
            [
                'name' => 'Tech Solutions Ltd.',
                'email' => 'billing@techsolutions.example.com',
                'phone' => '+255734567890',
                'address' => '45 Msasani Road, Dar es Salaam',
                'credit_limit' => 2000000.00,
                'is_active' => true,
            ],
            [
                'name' => 'Grace Kimaro',
                'email' => 'grace.kimaro@example.com',
                'phone' => '+255745678901',
                'address' => '3 Morogoro Road, Dar es Salaam',
                'credit_limit' => 100000.00,
                'is_active' => true,
            ],
            [
                'name' => 'Retail Hub Co.',
                'email' => 'orders@retailhub.example.com',
                'phone' => '+255756789012',
                'address' => '17 Makunganya St, Dar es Salaam',
                'credit_limit' => 1500000.00,
                'is_active' => true,
            ],
        ];

        foreach ($customers as $customer) {
            Customer::updateOrCreate(
                ['email' => $customer['email'], 'business_id' => $business->id],
                array_merge($customer, $tenant)
            );
        }
    }
}
