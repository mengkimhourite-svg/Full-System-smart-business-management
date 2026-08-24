<?php

namespace Database\Seeders;

use App\Models\Branch;
use App\Models\Business;
use Illuminate\Database\Seeder;

class BranchSeeder extends Seeder
{
    public function run(): void
    {
        $branches = [
            'default-business' => [
                [
                    'name' => 'Main Branch',
                    'slug' => 'main-branch',
                    'location' => 'Head Office',
                    'phone' => '+255700000001',
                    'is_active' => true,
                ],
            ],
            'biz-b' => [
                [
                    'name' => 'BranchB',
                    'slug' => 'branch-b',
                    'location' => 'BizB Location',
                    'phone' => '+255711111112',
                    'is_active' => true,
                ],
            ],
            'biz-c' => [
                [
                    'name' => 'BranchC',
                    'slug' => 'branch-c',
                    'location' => 'BizC Location',
                    'phone' => '+255722222223',
                    'is_active' => true,
                ],
            ],
        ];

        foreach ($branches as $businessSlug => $branchList) {
            $business = Business::where('slug', $businessSlug)->first();

            if (! $business) {
                continue;
            }

            foreach ($branchList as $branch) {
                Branch::firstOrCreate(
                    ['slug' => $branch['slug'], 'business_id' => $business->id],
                    array_merge($branch, ['business_id' => $business->id])
                );
            }
        }
    }
}
