<?php

namespace Tests\Feature;

use App\Models\Category;
use App\Models\Inventory;
use App\Models\Product;
use App\Models\Role;
use App\Models\User;
use Illuminate\Foundation\Testing\RefreshDatabase;
use Tests\TestCase;

class SaleTest extends TestCase
{
    use RefreshDatabase;

    protected bool $seed = true;

    protected User $admin;
    protected User $accountant;

    protected function setUp(): void
    {
        parent::setUp();
        $this->admin = User::where('email', 'admin@smartbusiness.local')->first();
        $this->accountant = User::create([
            'name' => 'Accountant User',
            'email' => 'accountant_sale@test.local',
            'password' => bcrypt('Password123'),
            'role_id' => Role::where('slug', 'accountant')->first()->id,
        ]);
        $this->actingAs($this->admin, 'sanctum');
    }

    protected function seededProduct(): Product
    {
        return Product::orderBy('id')->first();
    }

    public function test_unauthenticated_returns_401(): void
    {
        $this->app['auth']->forgetGuards();
        $this->getJson('/api/v1/sales')->assertStatus(401);
    }

    public function test_accountant_is_forbidden(): void
    {
        $this->actingAs($this->accountant, 'sanctum');
        $this->getJson('/api/v1/sales')->assertStatus(403);
    }

    public function test_store_creates_sale_and_reduces_inventory(): void
    {
        $product = $this->seededProduct();
        $before = Inventory::where('product_id', $product->id)->value('quantity');

        $response = $this->postJson('/api/v1/sales', [
            'items' => [
                ['product_id' => $product->id, 'quantity' => 2, 'unit_price' => 10],
            ],
            'tax' => 2,
            'discount' => 1,
        ]);
        $response->assertStatus(201)
            ->assertJsonPath('data.subtotal', 20)
            ->assertJsonPath('data.total', 21); // 20 + 2 - 1

        $after = Inventory::where('product_id', $product->id)->value('quantity');
        $this->assertEquals($before - 2, $after);
    }

    public function test_store_insufficient_stock_rolls_back(): void
    {
        $product = $this->makeUnsuppliedProduct();
        $response = $this->postJson('/api/v1/sales', [
            'items' => [
                ['product_id' => $product->id, 'quantity' => 5, 'unit_price' => 10],
            ],
        ]);
        $response->assertStatus(422);
        // No inventory should have been created for the unsupplied product.
        $this->assertDatabaseMissing('inventory', ['product_id' => $product->id]);
    }

    public function test_index_show_and_404(): void
    {
        $product = $this->seededProduct();
        $create = $this->postJson('/api/v1/sales', [
            'items' => [['product_id' => $product->id, 'quantity' => 1, 'unit_price' => 10]],
        ]);
        $invoice = $create->json('data.invoice');

        $this->getJson('/api/v1/sales')->assertStatus(200);
        $this->getJson('/api/v1/sales/' . $invoice)->assertStatus(200);
        $this->getJson('/api/v1/sales/NOT-A-REAL-INVOICE')->assertStatus(404);
    }

    public function test_sale_search_and_pagination(): void
    {
        $product = $this->seededProduct();
        $this->postJson('/api/v1/sales', [
            'items' => [['product_id' => $product->id, 'quantity' => 1, 'unit_price' => 10]],
        ]);
        $this->getJson('/api/v1/sales?search=SAL-')->assertStatus(200);
        $this->getJson('/api/v1/sales?per_page=3')->assertStatus(200);
    }

    public function test_cancelling_sale_reverses_inventory(): void
    {
        $product = $this->seededProduct();
        $before = Inventory::where('product_id', $product->id)->value('quantity');
        $create = $this->postJson('/api/v1/sales', [
            'items' => [['product_id' => $product->id, 'quantity' => 3, 'unit_price' => 10]],
        ]);
        $id = $create->json('data.invoice');

        $this->putJson('/api/v1/sales/' . $id, ['status' => 'cancelled'])
            ->assertStatus(200);

        $after = Inventory::where('product_id', $product->id)->value('quantity');
        $this->assertEquals($before, $after);
    }

    public function test_destroy_reverses_inventory(): void
    {
        $product = $this->seededProduct();
        $before = Inventory::where('product_id', $product->id)->value('quantity');
        $create = $this->postJson('/api/v1/sales', [
            'items' => [['product_id' => $product->id, 'quantity' => 2, 'unit_price' => 10]],
        ]);
        $id = $create->json('data.invoice');

        $this->deleteJson('/api/v1/sales/' . $id)->assertStatus(200);
        $after = Inventory::where('product_id', $product->id)->value('quantity');
        $this->assertEquals($before, $after);
    }

    protected function makeUnsuppliedProduct(): Product
    {
        $category = Category::first();
        $response = $this->postJson('/api/v1/products', [
            'name' => 'Unsupplied ' . uniqid(),
            'sku' => 'UN-' . uniqid(),
            'price' => 10,
            'category_id' => $category->id,
        ]);
        return Product::find($response->json('data.id'));
    }
}
