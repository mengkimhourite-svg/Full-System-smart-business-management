<?php

namespace Database\Seeders;

use Illuminate\Database\Seeder;

class DatabaseSeeder extends Seeder
{
    /**
     * Seeders are executed in dependency order:
     *   Permissions -> Roles -> Brands -> Categories -> Suppliers
     *   -> Users -> Products -> Inventory
     */
    public function run(): void
    {
        $this->call([
            PermissionSeeder::class,
            RoleSeeder::class,
            BusinessSeeder::class,
            BranchSeeder::class,
            BrandSeeder::class,
            CategorySeeder::class,
            SupplierSeeder::class,
            UserSeeder::class,
            CustomerSeeder::class,
            ProductSeeder::class,
            InventorySeeder::class,
        ]);
    }
}
