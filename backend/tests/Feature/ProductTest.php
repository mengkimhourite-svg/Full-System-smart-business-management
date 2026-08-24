<?php

namespace Tests\Feature;

use App\Models\Brand;
use App\Models\Category;
use App\Models\Product;
use App\Models\Role;
use App\Models\User;
use Illuminate\Foundation\Testing\RefreshDatabase;
use Tests\TestCase;

class ProductTest extends TestCase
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
            'email' => 'cashier_prod@test.local',
            'password' => bcrypt('Password123'),
            'role_id' => Role::where('slug', 'cashier')->first()->id,
        ]);
        $this->actingAs($this->admin, 'sanctum');
    }

    public function test_unauthenticated_returns_401(): void
    {
        $this->app['auth']->forgetGuards();
        $this->getJson('/api/v1/products')->assertStatus(401);
    }

    public function test_cashier_can_view_but_not_create_products(): void
    {
        // Cashier has view_products (read-only) so it can list products but
        // cannot create them (no manage_products).
        $this->actingAs($this->cashier, 'sanctum');
        $this->getJson('/api/v1/products')->assertStatus(200);

        $category = Category::first();
        $this->postJson('/api/v1/products', [
            'name' => 'Cashier Product',
            'sku' => 'CASH-' . uniqid(),
            'price' => 10,
            'category_id' => $category->id,
        ])->assertStatus(403);
    }

    public function test_index_is_paginated(): void
    {
        $this->getJson('/api/v1/products?per_page=5')
            ->assertStatus(200)
            ->assertJsonStructure(['data', 'meta' => ['total']]);
    }

    public function test_store_creates_product(): void
    {
        $category = Category::first();
        $brand = Brand::first();
        $response = $this->postJson('/api/v1/products', [
            'name' => 'Test Product',
            'sku' => 'TP-' . uniqid(),
            'price' => 19.99,
            'cost' => 10.00,
            'category_id' => $category->id,
            'brand_id' => $brand->id,
            'reorder_level' => 5,
        ]);
        $response->assertStatus(201)
            ->assertJsonPath('data.name', 'Test Product')
            ->assertJsonPath('data.price', 19.99);
        $this->assertDatabaseHas('products', ['name' => 'Test Product']);
    }

    public function test_store_validation_fails_without_price(): void
    {
        $this->postJson('/api/v1/products', ['name' => 'No Price'])
            ->assertStatus(422);
    }

    public function test_store_rejects_duplicate_sku(): void
    {
        $sku = 'DUP-' . uniqid();
        $this->postJson('/api/v1/products', ['name' => 'A', 'sku' => $sku, 'price' => 1]);
        $this->postJson('/api/v1/products', ['name' => 'B', 'sku' => $sku, 'price' => 1])
            ->assertStatus(422);
    }

    public function test_show_returns_product(): void
    {
        $product = Product::first();
        $this->getJson('/api/v1/products/' . $product->sku)
            ->assertStatus(200)
            ->assertJsonPath('data.id', $product->id);
    }

    public function test_show_returns_404(): void
    {
        $this->getJson('/api/v1/products/999999')->assertStatus(404);
    }

    public function test_update_product(): void
    {
        $product = Product::first();
        $this->putJson('/api/v1/products/' . $product->sku, ['price' => 29.99])
            ->assertStatus(200)
            ->assertJsonPath('data.price', 29.99);
    }

    public function test_destroy_product(): void
    {
        $category = Category::first();
        $create = $this->postJson('/api/v1/products', [
            'name' => 'To Delete',
            'sku' => 'DEL-' . uniqid(),
            'price' => 5,
            'category_id' => $category->id,
        ]);
        $sku = $create->json('data.sku');
        $this->deleteJson('/api/v1/products/' . $sku)->assertStatus(200);
        $this->getJson('/api/v1/products/' . $sku)->assertStatus(404);
    }

    public function test_search_and_filter(): void
    {
        $category = Category::first();
        $this->postJson('/api/v1/products', [
            'name' => 'Searchable Product',
            'sku' => 'SP-' . uniqid(),
            'price' => 9,
            'category_id' => $category->id,
        ]);
        $this->getJson('/api/v1/products?search=Searchable')->assertStatus(200);
        $this->getJson('/api/v1/products?category_id=' . $category->id)->assertStatus(200);
        $this->getJson('/api/v1/products?per_page=3')->assertStatus(200);
    }
}
