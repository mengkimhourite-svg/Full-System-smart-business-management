<?php

namespace Tests\Feature;

use App\Models\Expense;
use App\Models\Role;
use App\Models\User;
use Illuminate\Foundation\Testing\RefreshDatabase;
use Tests\TestCase;

class ExpenseTest extends TestCase
{
    protected User $admin;
    protected User $staff;

    protected function setUp(): void
    {
        parent::setUp();

        $this->admin = User::where('email', 'admin@smartbusiness.local')->first();
        $this->staff = User::create([
            'name' => 'Staff User',
            'email' => 'staff_expense@test.local',
            'password' => bcrypt('Password123'),
            'role_id' => Role::where('slug', 'staff')->first()->id,
        ]);

        $this->actingAs($this->admin, 'sanctum');
    }

    public function test_unauthenticated_returns_401(): void
    {
        $this->app['auth']->forgetGuards();
        $response = $this->getJson('/api/v1/expenses');
        $response->assertStatus(401);
    }

    public function test_staff_is_forbidden(): void
    {
        $this->actingAs($this->staff, 'sanctum');
        $response = $this->getJson('/api/v1/expenses');
        $response->assertStatus(403);
    }

    public function test_index_returns_paginated_list(): void
    {
        Expense::create([
            'category' => 'Utilities',
            'amount' => 100,
            'expense_date' => '2026-08-01',
            'user_id' => $this->admin->id,
        ]);

        $response = $this->getJson('/api/v1/expenses?per_page=5');
        $response->assertStatus(200)
            ->assertJsonPath('success', true)
            ->assertJsonStructure(['success', 'message', 'data' => ['data', 'links', 'total']]);
        $this->assertGreaterThanOrEqual(1, $response->json('data')['total'] ?? 0);
    }

    public function test_empty_dataset(): void
    {
        Expense::query()->delete();
        $response = $this->getJson('/api/v1/expenses');
        $response->assertStatus(200)->assertJsonPath('success', true);
        $this->assertEquals(0, $response->json('data')['total'] ?? 0);
    }

    public function test_store_creates_expense(): void
    {
        $payload = [
            'category' => 'Rent',
            'description' => 'Office rent',
            'amount' => 1200.50,
            'expense_date' => '2026-08-20',
        ];

        $response = $this->postJson('/api/v1/expenses', $payload);
        $response->assertStatus(201)
            ->assertJsonPath('success', true)
            ->assertJsonPath('data.category', 'Rent')
            ->assertJsonPath('data.amount', '1200.50');

        $this->assertDatabaseHas('expenses', [
            'category' => 'Rent',
            'user_id' => $this->admin->id,
        ]);
    }

    public function test_store_validation_fails(): void
    {
        $response = $this->postJson('/api/v1/expenses', ['category' => 'No amount']);
        $response->assertStatus(422)
            ->assertJsonPath('success', false)
            ->assertJsonStructure(['success', 'message', 'errors']);
    }

    public function test_update_expense(): void
    {
        $expense = Expense::create([
            'category' => 'Travel',
            'amount' => 50,
            'user_id' => $this->admin->id,
        ]);

        $response = $this->putJson('/api/v1/expenses/'.$expense->id, ['amount' => 75]);
        $response->assertStatus(200)->assertJsonPath('data.amount', '75.00');
        $this->assertDatabaseHas('expenses', ['id' => $expense->id, 'amount' => 75]);
    }

    public function test_delete_expense(): void
    {
        $expense = Expense::create([
            'category' => 'Misc',
            'amount' => 10,
            'user_id' => $this->admin->id,
        ]);

        $response = $this->deleteJson('/api/v1/expenses/'.$expense->id);
        $response->assertStatus(200)->assertJsonPath('success', true);
        $this->assertDatabaseMissing('expenses', ['id' => $expense->id]);
    }

    public function test_not_found(): void
    {
        $response = $this->getJson('/api/v1/expenses/999999');
        $response->assertStatus(404)->assertJsonPath('success', false);
    }

    public function test_search_and_date_filter(): void
    {
        Expense::create(['category' => 'Marketing', 'amount' => 200, 'expense_date' => '2026-03-10', 'user_id' => $this->admin->id]);
        Expense::create(['category' => 'Office', 'amount' => 80, 'expense_date' => '2025-01-10', 'user_id' => $this->admin->id]);

        $this->getJson('/api/v1/expenses?search=Market')->assertStatus(200);
        $this->getJson('/api/v1/expenses?from=2026-01-01&to=2026-12-31')->assertStatus(200);
    }

    public function test_large_dataset_pagination(): void
    {
        for ($i = 0; $i < 50; $i++) {
            Expense::create(['category' => 'Bulk', 'amount' => $i + 1, 'user_id' => $this->admin->id]);
        }

        $response = $this->getJson('/api/v1/expenses?per_page=10');
        $response->assertStatus(200);
        $this->assertCount(10, $response->json('data')['data'] ?? []);
    }
}
