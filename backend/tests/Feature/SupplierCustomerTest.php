<?php

namespace Tests\Feature;

use App\Models\Category;
use App\Models\Role;
use App\Models\Supplier;
use App\Models\User;
use Illuminate\Foundation\Testing\RefreshDatabase;
use Tests\TestCase;

class SupplierCustomerTest extends TestCase
{
    use RefreshDatabase;

    protected bool $seed = true;

    protected User $admin;
    protected User $cashier;
    protected User $accountant;

    protected function setUp(): void
    {
        parent::setUp();
        $this->admin = User::where('email', 'admin@smartbusiness.local')->first();
        $this->cashier = User::create([
            'name' => 'Cashier User',
            'email' => 'cashier_sc@test.local',
            'password' => bcrypt('Password123'),
            'role_id' => Role::where('slug', 'cashier')->first()->id,
        ]);
        $this->accountant = User::create([
            'name' => 'Accountant User',
            'email' => 'accountant_sc@test.local',
            'password' => bcrypt('Password123'),
            'role_id' => Role::where('slug', 'accountant')->first()->id,
        ]);
        $this->actingAs($this->admin, 'sanctum');
    }

    public function test_unauthenticated_returns_401(): void
    {
        $this->app['auth']->forgetGuards();
        $this->getJson('/api/v1/suppliers')->assertStatus(401);
        $this->getJson('/api/v1/customers')->assertStatus(401);
    }

    public function test_accountant_can_view_but_not_manage(): void
    {
        // Accountant has read-only (view_customers / view_suppliers) access but
        // cannot create or modify suppliers/customers.
        $this->actingAs($this->accountant, 'sanctum');
        $this->getJson('/api/v1/suppliers')->assertStatus(200);
        $this->getJson('/api/v1/customers')->assertStatus(200);

        $this->postJson('/api/v1/suppliers', ['name' => 'X'])->assertStatus(403);
        $this->postJson('/api/v1/customers', ['name' => 'X', 'email' => 'x@y.z'])
            ->assertStatus(403);
    }

    public function test_cashier_suppliers_forbidden_customers_allowed(): void
    {
        // Cashier has manage_customers but not manage_suppliers.
        $this->actingAs($this->cashier, 'sanctum');
        $this->getJson('/api/v1/suppliers')->assertStatus(403);
        $this->getJson('/api/v1/customers')->assertStatus(200);
    }

    public function test_supplier_crud(): void
    {
        $create = $this->postJson('/api/v1/suppliers', [
            'name' => 'Supplier Inc',
            'email' => 'supplier@test.local',
        ]);
        $create->assertStatus(201)->assertJsonPath('data.name', 'Supplier Inc');
        $id = $create->json('data.id');

        $this->getJson('/api/v1/suppliers/' . $id)->assertStatus(200);
        $this->putJson('/api/v1/suppliers/' . $id, ['name' => 'Supplier Renamed'])
            ->assertStatus(200)->assertJsonPath('data.name', 'Supplier Renamed');
        $this->deleteJson('/api/v1/suppliers/' . $id)->assertStatus(200);
        $this->getJson('/api/v1/suppliers/' . $id)->assertStatus(404);
    }

    public function test_supplier_validation_fails(): void
    {
        $this->postJson('/api/v1/suppliers', [])->assertStatus(422);
    }

    public function test_supplier_search(): void
    {
        $this->postJson('/api/v1/suppliers', ['name' => 'Findable Supplier', 'email' => 'fs@test.local']);
        $this->getJson('/api/v1/suppliers?search=Findable')->assertStatus(200);
        $this->getJson('/api/v1/suppliers?per_page=3')->assertStatus(200);
    }

    public function test_supplier_products_endpoint(): void
    {
        $supplier = Supplier::create(['name' => 'Linked Supplier']);
        $category = Category::first();
        $this->postJson('/api/v1/products', [
            'name' => 'Linked Product',
            'sku' => 'LP-' . uniqid(),
            'price' => 5,
            'category_id' => $category->id,
            'supplier_id' => $supplier->id,
        ]);
        $this->getJson('/api/v1/suppliers/' . $supplier->id . '/products')
            ->assertStatus(200)
            ->assertJsonStructure(['success', 'message', 'data' => ['data']]);
    }

    public function test_customer_crud(): void
    {
        $create = $this->postJson('/api/v1/customers', [
            'name' => 'Customer One',
            'email' => 'customer@test.local',
        ]);
        $create->assertStatus(201)->assertJsonPath('data.name', 'Customer One');
        $email = $create->json('data.email');

        $this->getJson('/api/v1/customers/' . $email)->assertStatus(200);
        $this->putJson('/api/v1/customers/' . $email, ['name' => 'Customer Renamed'])
            ->assertStatus(200)->assertJsonPath('data.name', 'Customer Renamed');
        $this->deleteJson('/api/v1/customers/' . $email)->assertStatus(200);
        $this->getJson('/api/v1/customers/' . $email)->assertStatus(404);
    }

    public function test_customer_validation_fails(): void
    {
        $this->postJson('/api/v1/customers', [])->assertStatus(422);
    }

    public function test_customer_search(): void
    {
        $this->postJson('/api/v1/customers', ['name' => 'Searchable Customer', 'email' => 'scust@test.local']);
        $this->getJson('/api/v1/customers?search=Searchable')->assertStatus(200);
    }
}
