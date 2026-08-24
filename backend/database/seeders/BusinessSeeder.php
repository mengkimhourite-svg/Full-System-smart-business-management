<?php

namespace Database\Seeders;

use App\Models\Branch;
use App\Models\Business;
use Illuminate\Database\Seeder;

class BusinessSeeder extends Seeder
{
    public function run(): void
    {
        $businesses = [
            [
                'name' => 'Default Business',
                'slug' => 'default-business',
                'email' => 'info@defaultbusiness.local',
                'phone' => '+255700000000',
                'address' => '123 Business Avenue, Dar es Salaam',
                'is_active' => true,
            ],
        ];

        foreach ($businesses as $business) {
            Business::firstOrCreate(['slug' => $business['slug']], $business);
        }
    }
}
