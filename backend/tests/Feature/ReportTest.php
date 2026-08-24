<?php

namespace Tests\Feature;

use App\Models\Expense;
use App\Models\Role;
use App\Models\User;
use Illuminate\Foundation\Testing\RefreshDatabase;
use Tests\TestCase;

class ReportTest extends TestCase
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
            'email' => 'staff_report@test.local',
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
            'email' => 'noreport@test.local',
            'password' => bcrypt('Password123'),
            'role_id' => $noReportRole->id,
        ]);

        $this->actingAs($this->admin, 'sanctum');
    }

    public function test_unauthenticated_returns_401(): void
    {
        $this->app['auth']->forgetGuards();
        $response = $this->getJson('/api/v1/reports/dashboard');
        $response->assertStatus(401);
    }

    public function test_no_report_permission_is_forbidden(): void
    {
        $this->actingAs($this->noReportUser, 'sanctum');
        $response = $this->getJson('/api/v1/reports/dashboard');
        $response->assertStatus(403);
    }

    public function test_staff_cannot_view_reports(): void
    {
        // Per the RBAC spec Staff has no report permission, so reports are
        // inaccessible even though other roles may view them.
        $this->actingAs($this->staff, 'sanctum');
        $response = $this->getJson('/api/v1/reports/dashboard');
        $response->assertStatus(403);
    }

    public function test_dashboard(): void
    {
        $response = $this->getJson('/api/v1/reports/dashboard');
        $response->assertStatus(200)
            ->assertJsonPath('success', true)
            ->assertJsonStructure([
                'success', 'message', 'data' => [
                    'total_products', 'total_customers', 'total_suppliers',
                    'total_sales', 'total_purchases', 'total_expenses',
                    'today_sales', 'today_purchases', 'monthly_sales',
                    'monthly_purchases', 'low_stock_products', 'pending_orders',
                ],
            ]);
    }

    public function test_sales_report(): void
    {
        $response = $this->getJson('/api/v1/reports/sales?from=2020-01-01&to=2030-12-31');
        $response->assertStatus(200)
            ->assertJsonStructure(['success', 'message', 'data' => ['total_revenue', 'total_sales', 'average_order_value', 'daily']]);
    }

    public function test_purchases_report(): void
    {
        $response = $this->getJson('/api/v1/reports/purchases');
        $response->assertStatus(200)
            ->assertJsonStructure(['success', 'message', 'data' => ['total_cost', 'total_purchases', 'daily']]);
    }

    public function test_inventory_report(): void
    {
        $response = $this->getJson('/api/v1/reports/inventory');
        $response->assertStatus(200)
            ->assertJsonStructure(['success', 'message', 'data' => ['total_products', 'total_stock_value', 'low_stock_count', 'out_of_stock_count']]);
    }

    public function test_expenses_report(): void
    {
        Expense::create(['category' => 'Utilities', 'amount' => 100, 'expense_date' => '2026-08-01', 'user_id' => $this->admin->id]);
        $response = $this->getJson('/api/v1/reports/expenses?from=2026-01-01&to=2026-12-31');
        $response->assertStatus(200)
            ->assertJsonStructure(['success', 'message', 'data' => ['total_expenses', 'total_count', 'by_category']]);
    }

    public function test_profit_loss(): void
    {
        $response = $this->getJson('/api/v1/reports/profit-loss');
        $response->assertStatus(200)
            ->assertJsonStructure(['success', 'message', 'data' => ['revenue', 'cogs', 'gross_profit', 'expenses', 'net_profit']]);
    }

    public function test_invalid_date_range(): void
    {
        $response = $this->getJson('/api/v1/reports/sales?from=2026-13-99');
        $response->assertStatus(422)->assertJsonPath('success', false);
    }

    public function test_empty_dataset(): void
    {
        \App\Models\Sale::query()->delete();
        \App\Models\Expense::query()->delete();
        $response = $this->getJson('/api/v1/reports/dashboard');
        $response->assertStatus(200)->assertJsonPath('success', true);
    }
}
