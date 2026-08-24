<?php

namespace Tests\Feature;

use App\Models\Role;
use App\Models\User;
use Tests\TestCase;

class AITest extends TestCase
{
    protected User $admin;
    protected User $staff;
    protected User $noReportUser;

    protected function setUp(): void
    {
        parent::setUp();

        $this->admin = User::where('email', 'admin@smartbusiness.local')->first();
        $this->staff = User::create([
            'name' => 'Staff User',
            'email' => 'staff_ai@test.local',
            'password' => bcrypt('Password123'),
            'role_id' => Role::where('slug', 'staff')->first()->id,
        ]);

        $noReportRole = Role::create([
            'name' => 'No Reports',
            'slug' => 'no-reports-'.uniqid(),
            'description' => 'No report access',
        ]);
        $this->noReportUser = User::create([
            'name' => 'No Report',
            'email' => 'noreport_ai@test.local',
            'password' => bcrypt('Password123'),
            'role_id' => $noReportRole->id,
        ]);

        $this->actingAs($this->admin, 'sanctum');
    }

    public function test_index_lists_endpoints(): void
    {
        $response = $this->getJson('/api/v1/ai');
        $response->assertStatus(200)
            ->assertJsonPath('success', true)
            ->assertJsonStructure(['success', 'message', 'data' => ['endpoints', 'note']]);
    }

    public function test_unauthenticated_returns_401(): void
    {
        $this->app['auth']->forgetGuards();
        $response = $this->getJson('/api/v1/ai/sales-prediction');
        $response->assertStatus(401);
    }

    public function test_no_report_permission_is_forbidden(): void
    {
        $this->actingAs($this->noReportUser, 'sanctum');
        $response = $this->getJson('/api/v1/ai/sales-prediction');
        $response->assertStatus(403);
    }

    public function test_staff_cannot_access(): void
    {
        // Per the RBAC spec Staff has no report permission, so AI endpoints
        // (gated by view_reports) are inaccessible to Staff.
        $this->actingAs($this->staff, 'sanctum');
        $response = $this->getJson('/api/v1/ai/sales-prediction');
        $response->assertStatus(403);
    }

    public function test_sales_prediction(): void
    {
        $response = $this->getJson('/api/v1/ai/sales-prediction?days=45');
        $response->assertStatus(200)
            ->assertJsonStructure(['success', 'message', 'data' => ['average_daily_revenue', 'predicted_revenue', 'method']]);
    }

    public function test_inventory_prediction(): void
    {
        $response = $this->getJson('/api/v1/ai/inventory-prediction?horizon=30');
        $response->assertStatus(200)
            ->assertJsonStructure(['success', 'message', 'data' => ['at_risk_count', 'items']]);
    }

    public function test_customer_analysis(): void
    {
        $response = $this->getJson('/api/v1/ai/customer-analysis');
        $response->assertStatus(200)
            ->assertJsonStructure(['success', 'message', 'data' => ['customers', 'insight']]);
    }

    public function test_empty_dataset_does_not_error(): void
    {
        \App\Models\Sale::query()->delete();
        \App\Models\Customer::query()->delete();

        $this->getJson('/api/v1/ai/sales-prediction')->assertStatus(200);
        $this->getJson('/api/v1/ai/inventory-prediction')->assertStatus(200);
        $this->getJson('/api/v1/ai/customer-analysis')->assertStatus(200);
    }
}
