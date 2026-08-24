<?php

namespace Tests\Feature;

use App\Models\Category;
use App\Models\Inventory;
use App\Models\Product;
use App\Models\Role;
use App\Models\User;
use Illuminate\Foundation\Testing\RefreshDatabase;
use Tests\TestCase;

class PurchaseTest extends TestCase
{
    use RefreshDatabase;

    protected bool $seed = true;

    protected User $admin;
    protected User $cashier;

    protected function setUp(): void
    {
        parent::setUp();
        $this->admin = User::where('email', 'admin@smartbusiness.local')->first();
        $this->cashier = User::create([
            'name' => 'Cashier User',
            'email' => 'cashier_pur@test.local',
            'password' => bcrypt('Password123'),
            'role_id' => Role::where('slug', 'cashier')->first()->id,
        ]);
        $this->actingAs($this->admin, 'sanctum');
    }

    protected function makeProduct(): Product
    {
        $category = Category::first();
        $response = $this->postJson('/api/v1/products', [
            'name' => 'Purchase Product ' . uniqid(),
            'sku' => 'PP-' . uniqid(),
            'price' => 10,
            'reorder_level' => 0,
            'category_id' => $category->id,
        ]);
        return Product::find($response->json('data.id'));
    }

    public function test_unauthenticated_returns_401(): void
    {
        $this->app['auth']->forgetGuards();
        $this->getJson('/api/v1/purchases')->assertStatus(401);
    }

    public function test_cashier_is_forbidden(): void
    {
        $this->actingAs($this->cashier, 'sanctum');
        $this->getJson('/api/v1/purchases')->assertStatus(403);
    }

    public function test_store_ordered_does_not_increase_inventory(): void
    {
        $product = $this->makeProduct();
        $create = $this->postJson('/api/v1/purchases', [
            'status' => 'ordered',
            'items' => [['product_id' => $product->id, 'quantity' => 10, 'unit_price' => 5]],
        ]);
        $create->assertStatus(201)->assertJsonPath('data.status', 'ordered');
        $this->assertDatabaseMissing('inventory', ['product_id' => $product->id]);
    }

    public function test_store_received_increases_inventory(): void
    {
        $product = $this->makeProduct();
        $create = $this->postJson('/api/v1/purchases', [
            'status' => 'received',
            'items' => [['product_id' => $product->id, 'quantity' => 10, 'unit_price' => 5]],
        ]);
        $create->assertStatus(201)->assertJsonPath('data.status', 'received');
        $this->assertEquals(10, Inventory::where('product_id', $product->id)->value('quantity'));
    }

    public function test_receive_endpoint_increases_inventory(): void
    {
        $product = $this->makeProduct();
        $create = $this->postJson('/api/v1/purchases', [
            'status' => 'ordered',
            'items' => [['product_id' => $product->id, 'quantity' => 7, 'unit_price' => 5]],
        ]);
        $id = $create->json('data.id');

        $this->postJson('/api/v1/purchases/' . $id . '/receive')
            ->assertStatus(200)
            ->assertJsonPath('data.status', 'received');
        $this->assertEquals(7, Inventory::where('product_id', $product->id)->value('quantity'));
    }

    public function test_cancel_received_reverses_stock(): void
    {
        $product = $this->makeProduct();
        $create = $this->postJson('/api/v1/purchases', [
            'status' => 'received',
            'items' => [['product_id' => $product->id, 'quantity' => 8, 'unit_price' => 5]],
        ]);
        $id = $create->json('data.id');

        $this->postJson('/api/v1/purchases/' . $id . '/cancel')
            ->assertStatus(200)
            ->assertJsonPath('data.status', 'cancelled');
        $this->assertEquals(0, Inventory::where('product_id', $product->id)->value('quantity'));
    }

    public function test_index_show_and_404(): void
    {
        $product = $this->makeProduct();
        $create = $this->postJson('/api/v1/purchases', [
            'status' => 'ordered',
            'items' => [['product_id' => $product->id, 'quantity' => 3, 'unit_price' => 5]],
        ]);
        $id = $create->json('data.id');
        $this->getJson('/api/v1/purchases')->assertStatus(200);
        $this->getJson('/api/v1/purchases/' . $id)->assertStatus(200);
        $this->getJson('/api/v1/purchases/999999')->assertStatus(404);
    }

    public function test_receive_already_received_returns_422(): void
    {
        $product = $this->makeProduct();
        $create = $this->postJson('/api/v1/purchases', [
            'status' => 'received',
            'items' => [['product_id' => $product->id, 'quantity' => 4, 'unit_price' => 5]],
        ]);
        $id = $create->json('data.id');
        $this->postJson('/api/v1/purchases/' . $id . '/receive')->assertStatus(422);
    }
}
