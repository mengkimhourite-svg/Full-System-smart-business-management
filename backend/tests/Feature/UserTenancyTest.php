<?php

namespace Tests\Feature;

use App\Models\Branch;
use App\Models\Business;
use App\Models\Permission;
use App\Models\Role;
use App\Models\User;
use Illuminate\Foundation\Testing\RefreshDatabase;
use Illuminate\Support\Facades\Hash;
use Tests\TestCase;

class UserTenancyTest extends TestCase
{
    use RefreshDatabase;

    private function admin(): User
    {
        return User::where('email', 'admin@smartbusiness.local')->first();
    }

    public function test_store_persists_business_id_for_global_admin(): void
    {
        $admin = $this->admin();
        $business = Business::create(['name' => 'BizX', 'slug' => 'biz-x', 'is_active' => true]);

        $response = $this->actingAs($admin, 'sanctum')->postJson('/api/v1/users', [
            'name' => 'Tenant User',
            'email' => 'tenant_user@test.local',
            'password' => 'Password123',
            'business_id' => $business->id,
        ]);

        $response->assertStatus(201)->assertJsonPath('data.business_id', $business->id);
    }

    public function test_store_leaves_global_user_when_no_business_supplied(): void
    {
        $admin = $this->admin();

        $response = $this->actingAs($admin, 'sanctum')->postJson('/api/v1/users', [
            'name' => 'Global User',
            'email' => 'global_user@test.local',
            'password' => 'Password123',
        ]);

        $response->assertStatus(201)->assertJsonPath('data.business_id', null);
    }

    public function test_business_scoped_user_cannot_escalate_business(): void
    {
        $businessA = Business::create(['name' => 'BA', 'slug' => 'ba', 'is_active' => true]);
        $businessB = Business::create(['name' => 'BB', 'slug' => 'bb', 'is_active' => true]);
        $branchA = Branch::create(['business_id' => $businessA->id, 'name' => 'BRA', 'slug' => 'bra', 'is_active' => true]);

        $role = Role::create(['name' => 'BizAdmin', 'slug' => 'biz-admin-'.uniqid(), 'description' => 'x']);
        $perm = Permission::firstOrCreate(
            ['slug' => 'manage_users'],
            ['name' => 'Manage Users', 'description' => 'users']
        );
        $role->permissions()->attach($perm->id);

        $creator = User::create([
            'name' => 'Creator',
            'email' => 'creator@test.local',
            'password' => Hash::make('Password123'),
            'role_id' => $role->id,
            'business_id' => $businessA->id,
            'branch_id' => $branchA->id,
            'is_active' => true,
        ]);

        $response = $this->actingAs($creator, 'sanctum')->postJson('/api/v1/users', [
            'name' => 'Escalated',
            'email' => 'escalated@test.local',
            'password' => 'Password123',
            'business_id' => $businessB->id, // attacker tries to place into another business
        ]);

        $response->assertStatus(201);
        // Business must be forced to the creator's own business, never the requested one.
        $this->assertEquals($businessA->id, $response->json('data.business_id'));
        $this->assertNotEquals($businessB->id, $response->json('data.business_id'));
    }

    public function test_business_scoped_user_cannot_assign_foreign_branch(): void
    {
        $businessA = Business::create(['name' => 'BA2', 'slug' => 'ba2', 'is_active' => true]);
        $businessB = Business::create(['name' => 'BB2', 'slug' => 'bb2', 'is_active' => true]);
        $branchA = Branch::create(['business_id' => $businessA->id, 'name' => 'BRA2', 'slug' => 'bra2', 'is_active' => true]);
        $branchB = Branch::create(['business_id' => $businessB->id, 'name' => 'BRB2', 'slug' => 'brb2', 'is_active' => true]);

        $role = Role::create(['name' => 'BizAdmin2', 'slug' => 'biz-admin2-'.uniqid(), 'description' => 'x']);
        $perm = Permission::firstOrCreate(
            ['slug' => 'manage_users'],
            ['name' => 'Manage Users', 'description' => 'users']
        );
        $role->permissions()->attach($perm->id);

        $creator = User::create([
            'name' => 'Creator2',
            'email' => 'creator2@test.local',
            'password' => Hash::make('Password123'),
            'role_id' => $role->id,
            'business_id' => $businessA->id,
            'branch_id' => $branchA->id,
            'is_active' => true,
        ]);

        $response = $this->actingAs($creator, 'sanctum')->postJson('/api/v1/users', [
            'name' => 'ForeignBranch',
            'email' => 'foreign_branch@test.local',
            'password' => 'Password123',
            'branch_id' => $branchB->id, // belongs to another business
        ]);

        $response->assertStatus(201);
        // The foreign branch must be dropped because it does not belong to the resolved business.
        $this->assertNull($response->json('data.branch_id'));
        $this->assertEquals($businessA->id, $response->json('data.business_id'));
    }
}
