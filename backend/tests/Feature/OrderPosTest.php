<?php

namespace Tests\Feature;

use App\Models\Category;
use App\Models\Inventory;
use App\Models\Product;
use App\Models\Role;
use App\Models\User;
use Illuminate\Foundation\Testing\RefreshDatabase;
use Tests\TestCase;

class OrderPosTest extends TestCase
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
            'email' => 'cashier_ord@test.local',
            'password' => bcrypt('Password123'),
            'role_id' => Role::where('slug', 'cashier')->first()->id,
        ]);
        $this->actingAs($this->admin, 'sanctum');
    }

    protected function makeProductWithStock(int $qty): array
    {
        $category = Category::first();
        $response = $this->postJson('/api/v1/products', [
            'name' => 'Order Product ' . uniqid(),
            'sku' => 'OP-' . uniqid(),
            'price' => 10,
            'reorder_level' => 0,
            'category_id' => $category->id,
        ]);
        $product = Product::find($response->json('data.id'));
        $this->postJson('/api/v1/inventory/stock-in', [
            'product_id' => $product->id, 'quantity' => $qty,
        ]);
        return [$product, Inventory::where('product_id', $product->id)->first()];
    }

    public function test_unauthenticated_returns_401(): void
    {
        $this->app['auth']->forgetGuards();
        $this->getJson('/api/v1/orders')->assertStatus(401);
    }

    public function test_cashier_can_access_orders(): void
    {
        // Per the RBAC spec Cashier is permitted to work with Orders (POS).
        $this->actingAs($this->cashier, 'sanctum');
        $this->getJson('/api/v1/orders')->assertStatus(200);
    }

    public function test_pending_order_reserves_stock(): void
    {
        [$product, $inv] = $this->makeProductWithStock(20);
        $before = $inv->quantity;

        $create = $this->postJson('/api/v1/orders', [
            'status' => 'pending',
            'items' => [['product_id' => $product->id, 'quantity' => 5, 'unit_price' => 10]],
        ]);
        $create->assertStatus(201)->assertJsonPath('data.status', 'Pending');

        $inv->refresh();
        $this->assertEquals($before, $inv->quantity);
        $this->assertEquals(5, $inv->reserved_quantity);
    }

    public function test_completed_order_consumes_stock(): void
    {
        [$product, $inv] = $this->makeProductWithStock(20);
        $before = $inv->quantity;

        $create = $this->postJson('/api/v1/orders', [
            'status' => 'completed',
            'items' => [['product_id' => $product->id, 'quantity' => 5, 'unit_price' => 10]],
        ]);
        $create->assertStatus(201)->assertJsonPath('data.status', 'Completed');

        $inv->refresh();
        $this->assertEquals($before - 5, $inv->quantity);
        $this->assertEquals(0, $inv->reserved_quantity);
    }

    public function test_completing_a_pending_order_consumes_reserved_stock(): void
    {
        [$product, $inv] = $this->makeProductWithStock(10);
        $before = $inv->quantity;

        $create = $this->postJson('/api/v1/orders', [
            'status' => 'pending',
            'items' => [['product_id' => $product->id, 'quantity' => 10, 'unit_price' => 10]],
        ]);
        $id = $create->json('data.id');

        $this->putJson('/api/v1/orders/' . $id, ['status' => 'completed'])
            ->assertStatus(200);

        $inv->refresh();
        $this->assertEquals($before - 10, $inv->quantity);
        $this->assertEquals(0, $inv->reserved_quantity);
    }

    public function test_cancelling_pending_order_releases_reservation(): void
    {
        [$product, $inv] = $this->makeProductWithStock(20);
        $before = $inv->quantity;

        $create = $this->postJson('/api/v1/orders', [
            'status' => 'pending',
            'items' => [['product_id' => $product->id, 'quantity' => 5, 'unit_price' => 10]],
        ]);
        $id = $create->json('data.id');

        $this->putJson('/api/v1/orders/' . $id, ['status' => 'cancelled'])->assertStatus(200);

        $inv->refresh();
        $this->assertEquals($before, $inv->quantity);
        $this->assertEquals(0, $inv->reserved_quantity);
    }

    public function test_cancelling_completed_order_returns_stock(): void
    {
        [$product, $inv] = $this->makeProductWithStock(20);
        $before = $inv->quantity;

        $create = $this->postJson('/api/v1/orders', [
            'status' => 'completed',
            'items' => [['product_id' => $product->id, 'quantity' => 6, 'unit_price' => 10]],
        ]);
        $id = $create->json('data.id');

        $this->putJson('/api/v1/orders/' . $id, ['status' => 'cancelled'])->assertStatus(200);

        $inv->refresh();
        $this->assertEquals($before, $inv->quantity);
    }

    public function test_index_show_and_404(): void
    {
        [$product] = $this->makeProductWithStock(20);
        $create = $this->postJson('/api/v1/orders', [
            'status' => 'pending',
            'items' => [['product_id' => $product->id, 'quantity' => 1, 'unit_price' => 10]],
        ]);
        $id = $create->json('data.id');
        $this->getJson('/api/v1/orders')->assertStatus(200);
        $this->getJson('/api/v1/orders/' . $id)->assertStatus(200);
        $this->getJson('/api/v1/orders/999999')->assertStatus(404);
    }

    public function test_order_search(): void
    {
        [$product] = $this->makeProductWithStock(20);
        $this->postJson('/api/v1/orders', [
            'status' => 'pending',
            'items' => [['product_id' => $product->id, 'quantity' => 1, 'unit_price' => 10]],
        ]);
        $this->getJson('/api/v1/orders?search=ORD-')->assertStatus(200);
    }
}
