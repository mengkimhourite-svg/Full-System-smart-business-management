<?php

namespace Database\Seeders;

use App\Models\Branch;
use App\Models\Business;
use App\Models\Role;
use App\Models\User;
use Illuminate\Database\Seeder;
use Illuminate\Support\Facades\Hash;

class UserSeeder extends Seeder
{
    /**
     * Deterministic demo users for every real role.
     *
     * Super Admin accounts are intentionally left WITHOUT a business_id so they
     * retain global visibility (the multi-tenancy global scope excludes them).
     * Every business-scoped role is assigned to the default development
     * business and its main branch so business isolation is exercised.
     *
     * Passwords are always hashed (never stored in plain text) and the seeder
     * is idempotent: re-running it never creates duplicate users.
     */
    public function run(): void
    {
        // Remove any previously seeded demo accounts that used the old
        // @smartbusiness.local domain so re-running the seeder never leaves
        // stale or duplicate accounts behind. The super-admin account
        // admin@smartbusiness.local is intentionally preserved (it is used by
        // the test suite for backward compatibility).
        User::whereIn('email', [
            'superadmin@smartbusiness.local',
            'administrator@smartbusiness.local',
            'manager@smartbusiness.local',
            'cashier@smartbusiness.local',
            'accountant@smartbusiness.local',
            'staff@smartbusiness.local',
        ])->delete();

        $business = Business::where('slug', 'default-business')->first();
        $branch = $business
            ? Branch::where('business_id', $business->id)->orderBy('id')->first()
            : null;

        $tenancy = [
            'business_id' => $business?->id,
            'branch_id' => $branch?->id,
        ];

        $superAdminRole = Role::where('slug', 'super-admin')->first();
        $adminRole = Role::where('slug', 'admin')->first();
        $managerRole = Role::where('slug', 'manager')->first();
        $cashierRole = Role::where('slug', 'cashier')->first();
        $accountantRole = Role::where('slug', 'accountant')->first();
        $staffRole = Role::where('slug', 'staff')->first();

        // Super Admin (global, no business scope). admin@ is kept for backward
        // compatibility with the existing test suite; superadmin@ is the
        // canonical super-admin demo account.
        User::updateOrCreate(
            ['email' => 'admin@smartbusiness.local'],
            [
                'name' => 'System Administrator',
                'password' => Hash::make('Admin@12345'),
                'role_id' => $superAdminRole?->id,
                'email_verified_at' => now(),
                'is_active' => true,
                'business_id' => null,
                'branch_id' => null,
            ]
        );

        User::updateOrCreate(
            ['email' => 'superadmin@smartbusiness.com'],
            [
                'name' => 'Super Admin',
                'password' => Hash::make('Superadmin@12345'),
                'role_id' => $superAdminRole?->id,
                'email_verified_at' => now(),
                'is_active' => true,
                'business_id' => null,
                'branch_id' => null,
            ]
        );

        // Admin (operational admin — no system configuration access).
        User::updateOrCreate(
            ['email' => 'administrator@smartbusiness.com'],
            [
                'name' => 'Administrator',
                'password' => Hash::make('Admin@12345'),
                'role_id' => $adminRole?->id,
                'email_verified_at' => now(),
                'is_active' => true,
                'business_id' => $tenancy['business_id'],
                'branch_id' => $tenancy['branch_id'],
            ]
        );

        // Manager.
        User::updateOrCreate(
            ['email' => 'manager@smartbusiness.com'],
            [
                'name' => 'Demo Manager',
                'password' => Hash::make('Manager@12345'),
                'role_id' => $managerRole?->id,
                'email_verified_at' => now(),
                'is_active' => true,
                'business_id' => $tenancy['business_id'],
                'branch_id' => $tenancy['branch_id'],
            ]
        );

        // Cashier.
        User::updateOrCreate(
            ['email' => 'cashier@smartbusiness.com'],
            [
                'name' => 'Demo Cashier',
                'password' => Hash::make('Cashier@12345'),
                'role_id' => $cashierRole?->id,
                'email_verified_at' => now(),
                'is_active' => true,
                'business_id' => $tenancy['business_id'],
                'branch_id' => $tenancy['branch_id'],
            ]
        );

        // Accountant.
        User::updateOrCreate(
            ['email' => 'accountant@smartbusiness.com'],
            [
                'name' => 'Demo Accountant',
                'password' => Hash::make('Accountant@12345'),
                'role_id' => $accountantRole?->id,
                'email_verified_at' => now(),
                'is_active' => true,
                'business_id' => $tenancy['business_id'],
                'branch_id' => $tenancy['branch_id'],
            ]
        );

        // Staff.
        User::updateOrCreate(
            ['email' => 'staff@smartbusiness.com'],
            [
                'name' => 'Demo Staff',
                'password' => Hash::make('Staff@12345'),
                'role_id' => $staffRole?->id,
                'email_verified_at' => now(),
                'is_active' => true,
                'business_id' => $tenancy['business_id'],
                'branch_id' => $tenancy['branch_id'],
            ]
        );
    }
}
