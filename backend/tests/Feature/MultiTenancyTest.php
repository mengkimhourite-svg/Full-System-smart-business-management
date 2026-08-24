<?php

namespace Tests\Feature;

use App\Models\Branch;
use App\Models\Business;
use App\Models\Brand;
use App\Models\Category;
use App\Models\Product;
use App\Models\Role;
use App\Models\User;
use Tests\TestCase;

class MultiTenancyTest extends TestCase
{
    protected Business $businessA;
    protected Business $businessB;
    protected Branch $branchA;
    protected Branch $branchB;
    protected User $userA;
    protected User $userB;
    protected User $userABranchB;
    protected User $admin;
    protected Category $category;
    protected Brand $brand;

    protected function setUp(): void
    {
        parent::setUp();

        $managerRole = Role::where('slug', 'manager')->first();

        $this->businessA = Business::create(['name' => 'Business A', 'slug' => 'biz-a', 'is_active' => true]);
        $this->businessB = Business::create(['name' => 'Business B', 'slug' => 'biz-b', 'is_active' => true]);
        $this->branchA = Branch::create(['business_id' => $this->businessA->id, 'name' => 'Branch A', 'slug' => 'branch-a', 'is_active' => true]);
        $this->branchB = Branch::create(['business_id' => $this->businessA->id, 'name' => 'Branch B', 'slug' => 'branch-b', 'is_active' => true]);

        $this->userA = User::create([
            'name' => 'User A',
            'email' => 'user_a@tenant.test',
            'password' => bcrypt('Password123'),
            'role_id' => $managerRole->id,
            'business_id' => $this->businessA->id,
            'branch_id' => $this->branchA->id,
        ]);
        $this->userB = User::create([
            'name' => 'User B',
            'email' => 'user_b@tenant.test',
            'password' => bcrypt('Password123'),
            'role_id' => $managerRole->id,
            'business_id' => $this->businessB->id,
        ]);
        $this->userABranchB = User::create([
            'name' => 'User A Branch B',
            'email' => 'user_ab@tenant.test',
            'password' => bcrypt('Password123'),
            'role_id' => $managerRole->id,
            'business_id' => $this->businessA->id,
            'branch_id' => $this->branchB->id,
        ]);

        $this->admin = User::where('email', 'admin@smartbusiness.local')->first();
        $this->category = Category::first();
        $this->brand = Brand::first();
    }

    private function productPayload(string $suffix): array
    {
        return [
            'name' => 'Tenant Product ' . $suffix,
            'sku' => 'TP-' . $suffix . '-' . uniqid(),
            'slug' => 'tenant-product-' . $suffix . '-' . uniqid(),
            'description' => 'Isolation test product',
            'brand_id' => $this->brand->id,
            'category_id' => $this->category->id,
            'price' => 10.00,
            'cost' => 5.00,
            'stock' => 10,
            'min' => 1,
            'unit' => 'piece',
            'reorder_level' => 1,
            'is_active' => true,
        ];
    }

    public function test_business_a_data_is_invisible_to_business_b(): void
    {
        $create = $this->actingAs($this->userA, 'sanctum')
            ->postJson('/api/v1/products', $this->productPayload('A'));

        $create->assertStatus(201);
        $productId = $create->json('data.id');
        $sku = $create->json('data.sku');

        // Record was stamped with the acting user's business.
        $this->assertEquals($this->businessA->id, Product::find($productId)->business_id);

        // Business B user cannot see it (404 via global scope).
        $this->actingAs($this->userB, 'sanctum')
            ->getJson('/api/v1/products/' . $sku)
            ->assertStatus(404);

        // Business B listing excludes it.
        $list = $this->actingAs($this->userB, 'sanctum')->getJson('/api/v1/products');
        $ids = collect($list->json('data.data'))->pluck('id')->all();
        $this->assertNotContains($productId, $ids);

        // The owning business A user can see it.
        $this->actingAs($this->userA, 'sanctum')
            ->getJson('/api/v1/products/' . $sku)
            ->assertStatus(200);

        // Super Admin (no business) sees everything.
        $this->actingAs($this->admin, 'sanctum')
            ->getJson('/api/v1/products/' . $sku)
            ->assertStatus(200);
    }

    public function test_branch_scoping_within_same_business(): void
    {
        $create = $this->actingAs($this->userA, 'sanctum')
            ->postJson('/api/v1/products', $this->productPayload('BranchA'));

        $create->assertStatus(201);
        $productId = $create->json('data.id');
        $sku = $create->json('data.sku');

        // Stamped with both business and branch of the acting user.
        $product = Product::find($productId);
        $this->assertEquals($this->businessA->id, $product->business_id);
        $this->assertEquals($this->branchA->id, $product->branch_id);

        // Same business, different branch -> hidden.
        $this->actingAs($this->userABranchB, 'sanctum')
            ->getJson('/api/v1/products/' . $sku)
            ->assertStatus(404);

        // Same branch -> visible.
        $this->actingAs($this->userA, 'sanctum')
            ->getJson('/api/v1/products/' . $sku)
            ->assertStatus(200);
    }

    public function test_super_admin_create_is_global_visible_only_to_super_admin(): void
    {
        $create = $this->actingAs($this->admin, 'sanctum')
            ->postJson('/api/v1/products', $this->productPayload('Global'));

        $create->assertStatus(201);
        $productId = $create->json('data.id');
        $sku = $create->json('data.sku');

        // Super Admin has no business, so the record is global (null business).
        $this->assertNull(Product::find($productId)->business_id);

        // Global (unassigned) records are visible to Super Admin only; they are
        // NOT leaked to business-scoped users (strict per-business isolation).
        $this->actingAs($this->admin, 'sanctum')
            ->getJson('/api/v1/products/' . $sku)
            ->assertStatus(200);
        $this->actingAs($this->userA, 'sanctum')
            ->getJson('/api/v1/products/' . $sku)
            ->assertStatus(404);
        $this->actingAs($this->userB, 'sanctum')
            ->getJson('/api/v1/products/' . $sku)
            ->assertStatus(404);
    }
}
