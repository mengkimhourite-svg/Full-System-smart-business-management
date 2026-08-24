<?php

namespace Tests\Feature;

use App\Models\Permission;
use App\Models\Role;
use App\Models\User;
use Illuminate\Foundation\Testing\RefreshDatabase;
use Tests\TestCase;

class RolePermissionTest extends TestCase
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
            'email' => 'staff_roles@test.local',
            'password' => bcrypt('Password123'),
            'role_id' => Role::where('slug', 'staff')->first()->id,
        ]);
        $this->actingAs($this->admin, 'sanctum');
    }

    public function test_unauthenticated_returns_401(): void
    {
        $this->app['auth']->forgetGuards();
        $this->getJson('/api/v1/roles')->assertStatus(401);
    }

    public function test_staff_is_forbidden(): void
    {
        $this->actingAs($this->staff, 'sanctum');
        $this->getJson('/api/v1/roles')->assertStatus(403);
    }

    public function test_index_lists_roles_with_permissions(): void
    {
        $this->getJson('/api/v1/roles')
            ->assertStatus(200)
            ->assertJsonStructure(['success', 'message', 'data' => ['data']]);
    }

    public function test_permissions_endpoint(): void
    {
        $this->getJson('/api/v1/permissions')
            ->assertStatus(200)
            ->assertJsonPath('success', true);
    }

    public function test_store_creates_role(): void
    {
        $response = $this->postJson('/api/v1/roles', [
            'name' => 'Custom Role',
            'slug' => 'custom-role-' . uniqid(),
            'description' => 'Test role',
        ]);
        $response->assertStatus(201)
            ->assertJsonPath('data.name', 'Custom Role');
        $this->assertDatabaseHas('roles', ['name' => 'Custom Role']);
    }

    public function test_store_rejects_invalid_slug(): void
    {
        $this->postJson('/api/v1/roles', [
            'name' => 'Bad Slug',
            'slug' => 'Invalid Slug!',
        ])->assertStatus(422);
    }

    public function test_show_returns_role(): void
    {
        $role = Role::where('slug', 'manager')->first();
        $this->getJson('/api/v1/roles/' . $role->id)
            ->assertStatus(200)
            ->assertJsonPath('data.id', $role->id);
    }

    public function test_show_returns_404(): void
    {
        $this->getJson('/api/v1/roles/999999')->assertStatus(404);
    }

    public function test_update_role(): void
    {
        $role = Role::create(['name' => 'Temp', 'slug' => 'temp-' . uniqid()]);
        $this->putJson('/api/v1/roles/' . $role->id, ['name' => 'Temp Renamed'])
            ->assertStatus(200)
            ->assertJsonPath('data.name', 'Temp Renamed');
    }

    public function test_super_admin_role_cannot_be_deleted(): void
    {
        $role = Role::where('slug', 'super-admin')->first();
        $this->deleteJson('/api/v1/roles/' . $role->id)
            ->assertStatus(403)
            ->assertJsonPath('success', false);
    }

    public function test_destroy_role(): void
    {
        $role = Role::create(['name' => 'ToDelete', 'slug' => 'todelete-' . uniqid()]);
        $this->deleteJson('/api/v1/roles/' . $role->id)
            ->assertStatus(200)
            ->assertJsonPath('success', true);
        $this->assertDatabaseMissing('roles', ['id' => $role->id]);
    }

    public function test_assign_permissions(): void
    {
        $role = Role::create(['name' => 'PermRole', 'slug' => 'permrole-' . uniqid()]);
        $perm = Permission::where('slug', 'manage_expenses')->first();

        $this->postJson('/api/v1/roles/' . $role->id . '/permissions', [
            'permissions' => [$perm->id],
        ])->assertStatus(200);

        $this->assertDatabaseHas('permission_role', [
            'role_id' => $role->id,
            'permission_id' => $perm->id,
        ]);
    }

    public function test_remove_permission(): void
    {
        $role = Role::create(['name' => 'PermRole2', 'slug' => 'permrole2-' . uniqid()]);
        $perm = Permission::where('slug', 'manage_expenses')->first();
        $role->permissions()->attach($perm->id);

        $this->deleteJson('/api/v1/roles/' . $role->id . '/permissions/' . $perm->id)
            ->assertStatus(200);

        $this->assertDatabaseMissing('permission_role', [
            'role_id' => $role->id,
            'permission_id' => $perm->id,
        ]);
    }
}
