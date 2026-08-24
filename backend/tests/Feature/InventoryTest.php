<?php

namespace Tests\Feature;

use App\Models\Category;
use App\Models\Inventory;
use App\Models\Product;
use App\Models\Role;
use App\Models\StockMovement;
use App\Models\User;
use Illuminate\Foundation\Testing\RefreshDatabase;
use Tests\TestCase;

class InventoryTest extends TestCase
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
            'email' => 'cashier_inv@test.local',
            'password' => bcrypt('Password123'),
            'role_id' => Role::where('slug', 'cashier')->first()->id,
        ]);
        $this->actingAs($this->admin, 'sanctum');
    }

    protected function makeProduct(): Product
    {
        $category = Category::first();
        $response = $this->postJson('/api/v1/products', [
            'name' => 'Inv Product ' . uniqid(),
            'sku' => 'INV-' . uniqid(),
            'price' => 10,
            'reorder_level' => 0,
            'category_id' => $category->id,
        ]);
        return Product::find($response->json('data.id'));
    }

    public function test_unauthenticated_returns_401(): void
    {
        $this->app['auth']->forgetGuards();
        $this->getJson('/api/v1/inventory')->assertStatus(401);
    }

    public function test_cashier_can_view_but_not_modify_inventory(): void
    {
        // Cashier has view_inventory (read-only) but not manage_inventory, so it
        // can list inventory yet cannot perform stock mutations.
        $product = $this->makeProduct(); // created as the acting admin

        $this->actingAs($this->cashier, 'sanctum');
        $this->getJson('/api/v1/inventory')->assertStatus(200);

        $this->postJson('/api/v1/inventory/stock-in', [
            'product_id' => $product->id,
            'quantity' => 50,
        ])->assertStatus(403);
    }

    public function test_stock_in_creates_inventory_and_movement(): void
    {
        $product = $this->makeProduct();

        $response = $this->postJson('/api/v1/inventory/stock-in', [
            'product_id' => $product->id,
            'quantity' => 50,
        ]);
        $response->assertStatus(201)
            ->assertJsonPath('data.current', 50);

        $this->assertDatabaseHas('inventory', [
            'product_id' => $product->id,
            'quantity' => 50,
        ]);
        $this->assertDatabaseHas('stock_movements', [
            'product_id' => $product->id,
            'type' => 'in',
            'quantity' => 50,
        ]);
    }

    public function test_stock_out_reduces_quantity(): void
    {
        $product = $this->makeProduct();
        $this->postJson('/api/v1/inventory/stock-in', [
            'product_id' => $product->id, 'quantity' => 50,
        ]);

        $response = $this->postJson('/api/v1/inventory/stock-out', [
            'product_id' => $product->id, 'quantity' => 20,
        ]);
        $response->assertStatus(200)
            ->assertJsonPath('data.current', 30);
    }

    public function test_stock_out_insufficient_returns_422(): void
    {
        $product = $this->makeProduct();
        $this->postJson('/api/v1/inventory/stock-in', [
            'product_id' => $product->id, 'quantity' => 5,
        ]);
        $this->postJson('/api/v1/inventory/stock-out', [
            'product_id' => $product->id, 'quantity' => 99,
        ])->assertStatus(422);

        // Quantity must remain unchanged after the failed out.
        $this->assertEquals(5, Inventory::where('product_id', $product->id)->first()->quantity);
    }

    public function test_adjustment_sets_absolute_quantity(): void
    {
        $product = $this->makeProduct();
        $this->postJson('/api/v1/inventory/stock-in', [
            'product_id' => $product->id, 'quantity' => 50,
        ]);
        $response = $this->postJson('/api/v1/inventory/adjustment', [
            'product_id' => $product->id, 'quantity' => 10,
        ]);
        $response->assertStatus(200)
            ->assertJsonPath('data.current', 10);
    }

    public function test_index_and_show(): void
    {
        $product = $this->makeProduct();
        $this->postJson('/api/v1/inventory/stock-in', [
            'product_id' => $product->id, 'quantity' => 10,
        ]);
        $inventoryId = Inventory::where('product_id', $product->id)->value('id');
        $this->getJson('/api/v1/inventory')->assertStatus(200);
        $this->getJson('/api/v1/inventory/' . $inventoryId)
            ->assertStatus(200)
            ->assertJsonPath('data.current', 10);
        $this->getJson('/api/v1/inventory/999999')->assertStatus(404);
    }

    public function test_movements_listing(): void
    {
        $product = $this->makeProduct();
        $this->postJson('/api/v1/inventory/stock-in', [
            'product_id' => $product->id, 'quantity' => 10,
        ]);
        $this->getJson('/api/v1/inventory/movements?product_id=' . $product->id)
            ->assertStatus(200)
            ->assertJsonStructure(['success', 'message', 'data' => ['data']]);
    }

    public function test_low_stock_filter(): void
    {
        $product = $this->makeProduct();
        $product->update(['reorder_level' => 100]);
        $this->postJson('/api/v1/inventory/stock-in', [
            'product_id' => $product->id, 'quantity' => 5,
        ]);
        $response = $this->getJson('/api/v1/inventory/low-stock');
        $response->assertStatus(200);
        $ids = collect($response->json('data'))->pluck('product_id')->all();
        $this->assertContains($product->id, $ids);
    }
}
