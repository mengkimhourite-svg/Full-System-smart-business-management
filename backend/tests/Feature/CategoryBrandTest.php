<?php

namespace Tests\Feature;

use App\Models\Role;
use App\Models\User;
use Illuminate\Foundation\Testing\RefreshDatabase;
use Tests\TestCase;

class CategoryBrandTest extends TestCase
{
    use RefreshDatabase;

    protected bool $seed = true;

    protected User $admin;
    protected User $staff;

    protected function setUp(): void
    {
        parent::setUp();
        $this->admin = User::where('email', 'admin@smartbusiness.local')->first();
        $this->staff = User::create([
            'name' => 'Staff User',
            'email' => 'staff_cb@test.local',
            'password' => bcrypt('Password123'),
            'role_id' => Role::where('slug', 'staff')->first()->id,
        ]);
        $this->actingAs($this->admin, 'sanctum');
    }

    public function test_unauthenticated_returns_401(): void
    {
        $this->app['auth']->forgetGuards();
        $this->getJson('/api/v1/categories')->assertStatus(401);
        $this->getJson('/api/v1/brands')->assertStatus(401);
    }

    public function test_staff_is_forbidden_on_categories(): void
    {
        $this->actingAs($this->staff, 'sanctum');
        $this->getJson('/api/v1/categories')->assertStatus(403);
    }

    public function test_category_crud(): void
    {
        $create = $this->postJson('/api/v1/categories', [
            'name' => 'Electronics',
            'description' => 'Gadgets',
        ]);
        $create->assertStatus(201)->assertJsonPath('data.name', 'Electronics');
        $id = $create->json('data.id');

        $this->getJson('/api/v1/categories/' . $id)->assertStatus(200);
        $this->putJson('/api/v1/categories/' . $id, ['name' => 'Electronics 2'])
            ->assertStatus(200)->assertJsonPath('data.name', 'Electronics 2');
        $this->getJson('/api/v1/categories/' . $id)->assertStatus(200);
        $this->deleteJson('/api/v1/categories/' . $id)->assertStatus(200);
        $this->getJson('/api/v1/categories/' . $id)->assertStatus(404);
    }

    public function test_category_parent_relationship(): void
    {
        $parent = $this->postJson('/api/v1/categories', ['name' => 'Parent'])->json('data.id');
        $child = $this->postJson('/api/v1/categories', [
            'name' => 'Child',
            'parent_id' => $parent,
        ])->assertStatus(201);
        $this->assertEquals($parent, $child->json('data.parent_id'));
    }

    public function test_category_cannot_be_own_parent(): void
    {
        $cat = $this->postJson('/api/v1/categories', ['name' => 'SelfRef'])->json('data.id');
        $this->putJson('/api/v1/categories/' . $cat, ['parent_id' => $cat])
            ->assertStatus(422);
    }

    public function test_category_validation_fails(): void
    {
        $this->postJson('/api/v1/categories', [])->assertStatus(422);
    }

    public function test_category_search_and_filter(): void
    {
        $this->postJson('/api/v1/categories', ['name' => 'SearchableCat']);
        $this->getJson('/api/v1/categories?search=SearchableCat')->assertStatus(200);
        $this->getJson('/api/v1/categories?per_page=3')->assertStatus(200);
    }

    public function test_brand_crud(): void
    {
        $create = $this->postJson('/api/v1/brands', [
            'name' => 'Acme',
            'description' => 'Brand',
        ]);
        $create->assertStatus(201)->assertJsonPath('data.name', 'Acme');
        $id = $create->json('data.id');

        $this->getJson('/api/v1/brands/' . $id)->assertStatus(200);
        $this->putJson('/api/v1/brands/' . $id, ['name' => 'Acme 2'])
            ->assertStatus(200)->assertJsonPath('data.name', 'Acme 2');
        $this->deleteJson('/api/v1/brands/' . $id)->assertStatus(200);
        $this->getJson('/api/v1/brands/' . $id)->assertStatus(404);
    }

    public function test_brand_search(): void
    {
        $this->postJson('/api/v1/brands', ['name' => 'FindableBrand']);
        $this->getJson('/api/v1/brands?search=FindableBrand')->assertStatus(200);
    }

    public function test_brand_validation_fails(): void
    {
        $this->postJson('/api/v1/brands', [])->assertStatus(422);
    }
}
