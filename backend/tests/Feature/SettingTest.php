<?php

namespace Tests\Feature;

use App\Models\Role;
use App\Models\Setting;
use App\Models\User;
use Tests\TestCase;

class SettingTest extends TestCase
{
    protected User $admin;
    protected User $staff;

    protected function setUp(): void
    {
        parent::setUp();

        $this->admin = User::where('email', 'admin@smartbusiness.local')->first();
        $this->staff = User::create([
            'name' => 'Staff User',
            'email' => 'staff_setting@test.local',
            'password' => bcrypt('Password123'),
            'role_id' => Role::where('slug', 'staff')->first()->id,
        ]);

        $this->actingAs($this->admin, 'sanctum');
    }

    public function test_unauthenticated_returns_401(): void
    {
        $this->app['auth']->forgetGuards();
        $response = $this->getJson('/api/v1/settings');
        $response->assertStatus(401);
    }

    public function test_staff_is_forbidden(): void
    {
        $this->actingAs($this->staff, 'sanctum');
        $response = $this->getJson('/api/v1/settings');
        $response->assertStatus(403);
    }

    public function test_index_returns_list(): void
    {
        Setting::create(['key' => 'currency', 'value' => 'USD', 'group' => 'general']);
        $response = $this->getJson('/api/v1/settings');
        $response->assertStatus(200)
            ->assertJsonPath('success', true)
            ->assertJsonStructure(['success', 'message', 'data' => ['data', 'links', 'total']]);
    }

    public function test_filter_by_group(): void
    {
        Setting::create(['key' => 'tax_rate', 'value' => 15, 'group' => 'tax']);
        Setting::create(['key' => 'currency', 'value' => 'USD', 'group' => 'general']);

        $response = $this->getJson('/api/v1/settings?group=tax');
        $response->assertStatus(200);
        $this->assertCount(1, $response->json('data')['data']);
    }

    public function test_store_creates_setting(): void
    {
        $response = $this->postJson('/api/v1/settings', [
            'key' => 'business_name',
            'value' => 'Smart Business Ltd',
            'group' => 'general',
        ]);
        $response->assertStatus(201)
            ->assertJsonPath('success', true)
            ->assertJsonPath('data.key', 'business_name')
            ->assertJsonPath('data.value', 'Smart Business Ltd');

        $this->assertDatabaseHas('settings', ['key' => 'business_name']);
    }

    public function test_store_array_value_is_json_encoded(): void
    {
        $response = $this->postJson('/api/v1/settings', [
            'key' => 'hours',
            'value' => ['mon' => '09:00', 'fri' => '17:00'],
        ]);
        $response->assertStatus(201)->assertJsonPath('data.value.mon', '09:00');
    }

    public function test_store_validation_fails_without_key(): void
    {
        $response = $this->postJson('/api/v1/settings', ['value' => 'x']);
        $response->assertStatus(422)->assertJsonPath('success', false);
    }

    public function test_duplicate_key_returns_422(): void
    {
        Setting::create(['key' => 'dup', 'value' => '1']);
        $response = $this->postJson('/api/v1/settings', ['key' => 'dup', 'value' => '2']);
        $response->assertStatus(422)->assertJsonPath('success', false);
    }

    public function test_show_returns_setting(): void
    {
        Setting::create(['key' => 'tax_rate', 'value' => 15]);
        $response = $this->getJson('/api/v1/settings/tax_rate');
        $response->assertStatus(200)
            ->assertJsonPath('success', true)
            ->assertJsonPath('data.key', 'tax_rate')
            ->assertJsonPath('data.value', 15);
    }

    public function test_update_setting(): void
    {
        Setting::create(['key' => 'tax_rate', 'value' => 15]);
        $response = $this->putJson('/api/v1/settings/tax_rate', ['value' => 18]);
        $response->assertStatus(200)->assertJsonPath('data.value', 18);
    }

    public function test_delete_setting(): void
    {
        Setting::create(['key' => 'temp', 'value' => '1']);
        $response = $this->deleteJson('/api/v1/settings/temp');
        $response->assertStatus(200)->assertJsonPath('success', true);
        $this->assertDatabaseMissing('settings', ['key' => 'temp']);
    }

    public function test_not_found(): void
    {
        $response = $this->getJson('/api/v1/settings/nonexistent');
        $response->assertStatus(404)->assertJsonPath('success', false);
    }
}
