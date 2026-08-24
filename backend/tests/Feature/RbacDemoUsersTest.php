<?php

namespace Tests\Feature;

use Illuminate\Foundation\Testing\RefreshDatabase;
use Tests\TestCase;

/**
 * End-to-end RBAC verification for every real role's demo account.
 *
 * For each role we: login through POST /api/v1/auth/login, capture the token,
 * then assert a permitted endpoint returns 200 and a forbidden endpoint
 * returns 403. This proves the backend (not the frontend) is the real
 * security boundary.
 */
class RbacDemoUsersTest extends TestCase
{
    use RefreshDatabase;

    protected bool $seed = true;

    private function tokenFor(string $email, string $password): string
    {
        $response = $this->postJson('/api/v1/auth/login', [
            'email' => $email,
            'password' => $password,
        ]);

        $response->assertStatus(200)
            ->assertJsonPath('success', true)
            ->assertJsonStructure(['data' => ['token', 'user']]);

        return $response->json('data.token');
    }

    private function actingRole(string $email, string $password)
    {
        $token = $this->tokenFor($email, $password);

        return $this->withHeader('Authorization', 'Bearer ' . $token);
    }

    public function test_super_admin_full_access(): void
    {
        $this->actingRole('superadmin@smartbusiness.com', 'Superadmin@12345')
            ->getJson('/api/v1/roles')->assertStatus(200);
        $this->actingRole('superadmin@smartbusiness.com', 'Superadmin@12345')
            ->getJson('/api/v1/businesses')->assertStatus(200);
        $this->actingRole('superadmin@smartbusiness.com', 'Superadmin@12345')
            ->getJson('/api/v1/products')->assertStatus(200);
    }

    public function test_admin_no_system_config(): void
    {
        $t = fn () => $this->actingRole('administrator@smartbusiness.com', 'Admin@12345');
        $t()->getJson('/api/v1/products')->assertStatus(200);
        $t()->getJson('/api/v1/users')->assertStatus(200);
        // Admin must NOT manage roles, businesses, branches or settings.
        $t()->getJson('/api/v1/roles')->assertStatus(403);
        $t()->getJson('/api/v1/businesses')->assertStatus(403);
        $t()->getJson('/api/v1/branches')->assertStatus(403);
        $t()->getJson('/api/v1/settings')->assertStatus(403);
    }

    public function test_manager_no_system_config(): void
    {
        $t = fn () => $this->actingRole('manager@smartbusiness.com', 'Manager@12345');
        $t()->getJson('/api/v1/products')->assertStatus(200);
        $t()->getJson('/api/v1/orders')->assertStatus(200);
        $t()->getJson('/api/v1/roles')->assertStatus(403);
        $t()->getJson('/api/v1/businesses')->assertStatus(403);
        $t()->getJson('/api/v1/branches')->assertStatus(403);
    }

    public function test_cashier_pos_only(): void
    {
        $t = fn () => $this->actingRole('cashier@smartbusiness.com', 'Cashier@12345');
        // Permitted: sales, customers, orders, read-only products/inventory.
        $t()->getJson('/api/v1/sales')->assertStatus(200);
        $t()->getJson('/api/v1/customers')->assertStatus(200);
        $t()->getJson('/api/v1/orders')->assertStatus(200);
        $t()->getJson('/api/v1/products')->assertStatus(200);
        $t()->getJson('/api/v1/inventory')->assertStatus(200);
        // Forbidden: create product, manage users, reports.
        $t()->postJson('/api/v1/products', ['name' => 'x'])->assertStatus(403);
        $t()->getJson('/api/v1/users')->assertStatus(403);
        $t()->getJson('/api/v1/reports/dashboard')->assertStatus(403);
    }

    public function test_accountant_financial_only(): void
    {
        $t = fn () => $this->actingRole('accountant@smartbusiness.com', 'Accountant@12345');
        $t()->getJson('/api/v1/reports/dashboard')->assertStatus(200);
        $t()->getJson('/api/v1/purchases')->assertStatus(200);
        $t()->getJson('/api/v1/expenses')->assertStatus(200);
        // Read-only customers/suppliers.
        $t()->getJson('/api/v1/customers')->assertStatus(200);
        $t()->getJson('/api/v1/suppliers')->assertStatus(200);
        // Forbidden: create supplier, manage users, manage inventory.
        $t()->postJson('/api/v1/suppliers', ['name' => 'x'])->assertStatus(403);
        $t()->getJson('/api/v1/users')->assertStatus(403);
        $t()->postJson('/api/v1/inventory/stock-in', ['product_id' => 1, 'quantity' => 1])
            ->assertStatus(403);
    }

    public function test_staff_read_only(): void
    {
        $t = fn () => $this->actingRole('staff@smartbusiness.com', 'Staff@12345');
        // Read-only modules.
        $t()->getJson('/api/v1/products')->assertStatus(200);
        $t()->getJson('/api/v1/customers')->assertStatus(200);
        $t()->getJson('/api/v1/orders')->assertStatus(200);
        $t()->getJson('/api/v1/inventory')->assertStatus(200);
        // Forbidden: any mutation or reports/users.
        $t()->postJson('/api/v1/products', ['name' => 'x'])->assertStatus(403);
        $t()->getJson('/api/v1/reports/dashboard')->assertStatus(403);
        $t()->getJson('/api/v1/users')->assertStatus(403);
    }

    public function test_unauthenticated_is_401(): void
    {
        $this->app['auth']->forgetGuards();
        $this->getJson('/api/v1/products')->assertStatus(401);
    }
}
