<?php

namespace Tests\Feature;

use App\Models\Role;
use App\Models\User;
use Illuminate\Foundation\Testing\RefreshDatabase;
use Tests\TestCase;

class AuthTest extends TestCase
{
    use RefreshDatabase;

    protected bool $seed = true;

    public function test_login_requires_valid_credentials(): void
    {
        $response = $this->postJson('/api/v1/auth/login', [
            'email' => 'admin@smartbusiness.local',
            'password' => 'wrong-password',
        ]);
        $response->assertStatus(401)->assertJsonPath('success', false);
    }

    public function test_login_succeeds_with_valid_credentials(): void
    {
        $response = $this->postJson('/api/v1/auth/login', [
            'email' => 'admin@smartbusiness.local',
            'password' => 'Admin@12345',
        ]);
        $response->assertStatus(200)
            ->assertJsonPath('success', true)
            ->assertJsonStructure(['success', 'message', 'data' => ['user', 'token']]);
        $this->assertNotEmpty($response->json('data.token'));
    }

    public function test_me_returns_authenticated_user(): void
    {
        $login = $this->postJson('/api/v1/auth/login', [
            'email' => 'admin@smartbusiness.local',
            'password' => 'Admin@12345',
        ]);
        $token = $login->json('data.token');

        $this->withHeader('Authorization', 'Bearer ' . $token)
            ->getJson('/api/v1/auth/me')
            ->assertStatus(200)
            ->assertJsonPath('data.user.email', 'admin@smartbusiness.local');
    }

    public function test_me_returns_401_without_token(): void
    {
        $this->app['auth']->forgetGuards();
        $this->getJson('/api/v1/auth/me')->assertStatus(401);
    }

    public function test_logout_succeeds(): void
    {
        $login = $this->postJson('/api/v1/auth/login', [
            'email' => 'admin@smartbusiness.local',
            'password' => 'Admin@12345',
        ]);
        $token = $login->json('data.token');

        $this->withHeader('Authorization', 'Bearer ' . $token)
            ->postJson('/api/v1/auth/logout')
            ->assertStatus(200)
            ->assertJsonPath('success', true);
    }

    public function test_register_creates_user_and_returns_token(): void
    {
        $response = $this->postJson('/api/v1/auth/register', [
            'name' => 'New Person',
            'email' => 'newperson@auth.test',
            'password' => 'Password123',
            'password_confirmation' => 'Password123',
        ]);
        $response->assertStatus(201)
            ->assertJsonPath('success', true)
            ->assertJsonStructure(['success', 'message', 'data' => ['user', 'token']]);

        $this->assertDatabaseHas('users', ['email' => 'newperson@auth.test']);
    }

    public function test_register_validation_fails_without_confirmation(): void
    {
        $response = $this->postJson('/api/v1/auth/register', [
            'name' => 'Bad Person',
            'email' => 'badperson@auth.test',
            'password' => 'Password123',
        ]);
        $response->assertStatus(422)->assertJsonPath('success', false);
    }

    public function test_register_rejects_duplicate_email(): void
    {
        $this->postJson('/api/v1/auth/register', [
            'name' => 'Dup Person',
            'email' => 'admin@smartbusiness.local',
            'password' => 'Password123',
            'password_confirmation' => 'Password123',
        ])->assertStatus(422);
    }
}
