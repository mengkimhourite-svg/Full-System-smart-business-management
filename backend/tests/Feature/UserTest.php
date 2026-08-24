<?php

namespace Tests\Feature;

use App\Models\Role;
use App\Models\User;
use Illuminate\Foundation\Testing\RefreshDatabase;
use Tests\TestCase;

class UserTest extends TestCase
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
            'email' => 'staff_users@test.local',
            'password' => bcrypt('Password123'),
            'role_id' => Role::where('slug', 'staff')->first()->id,
        ]);
        $this->actingAs($this->admin, 'sanctum');
    }

    public function test_unauthenticated_returns_401(): void
    {
        $this->app['auth']->forgetGuards();
        $this->getJson('/api/v1/users')->assertStatus(401);
    }

    public function test_staff_is_forbidden(): void
    {
        $this->actingAs($this->staff, 'sanctum');
        $this->getJson('/api/v1/users')->assertStatus(403);
    }

    public function test_index_is_paginated(): void
    {
        $this->getJson('/api/v1/users?per_page=5')
            ->assertStatus(200)
            ->assertJsonStructure(['success', 'message', 'data' => ['data', 'total', 'links']]);
    }

    public function test_store_creates_user(): void
    {
        $roleId = Role::where('slug', 'manager')->first()->id;
        $response = $this->postJson('/api/v1/users', [
            'name' => 'Created User',
            'email' => 'created_user@test.local',
            'password' => 'Password123',
            'role_id' => $roleId,
        ]);
        $response->assertStatus(201)
            ->assertJsonPath('success', true)
            ->assertJsonPath('data.email', 'created_user@test.local');
        $this->assertDatabaseHas('users', ['email' => 'created_user@test.local']);
    }

    public function test_store_validation_fails_without_email(): void
    {
        $this->postJson('/api/v1/users', ['name' => 'No Email'])
            ->assertStatus(422)
            ->assertJsonPath('success', false);
    }

    public function test_store_rejects_duplicate_email(): void
    {
        $this->postJson('/api/v1/users', [
            'name' => 'Dup',
            'email' => 'admin@smartbusiness.local',
            'password' => 'Password123',
        ])->assertStatus(422);
    }

    public function test_show_returns_user(): void
    {
        $this->getJson('/api/v1/users/' . $this->staff->id)
            ->assertStatus(200)
            ->assertJsonPath('data.id', $this->staff->id);
    }

    public function test_show_returns_404(): void
    {
        $this->getJson('/api/v1/users/999999')->assertStatus(404);
    }

    public function test_update_user(): void
    {
        $response = $this->putJson('/api/v1/users/' . $this->staff->id, ['name' => 'Renamed Staff']);
        $response->assertStatus(200)->assertJsonPath('data.name', 'Renamed Staff');
        $this->assertDatabaseHas('users', ['id' => $this->staff->id, 'name' => 'Renamed Staff']);
    }

    public function test_status_toggle(): void
    {
        $this->patchJson('/api/v1/users/' . $this->staff->id . '/status', ['is_active' => false])
            ->assertStatus(200)
            ->assertJsonPath('data.is_active', false);
        $this->assertDatabaseHas('users', ['id' => $this->staff->id, 'is_active' => false]);
    }

    public function test_destroy_user(): void
    {
        $user = User::create([
            'name' => 'To Delete',
            'email' => 'todelete@test.local',
            'password' => bcrypt('Password123'),
            'role_id' => Role::where('slug', 'staff')->first()->id,
        ]);
        $this->deleteJson('/api/v1/users/' . $user->id)
            ->assertStatus(200)
            ->assertJsonPath('success', true);
        $this->assertDatabaseMissing('users', ['id' => $user->id]);
    }

    public function test_search_and_filter(): void
    {
        User::create([
            'name' => 'Searchable Name',
            'email' => 'searchable@test.local',
            'password' => bcrypt('Password123'),
            'role_id' => Role::where('slug', 'staff')->first()->id,
        ]);
        $this->getJson('/api/v1/users?search=Searchable')->assertStatus(200);
        $this->getJson('/api/v1/users?is_active=1')->assertStatus(200);
    }
}
