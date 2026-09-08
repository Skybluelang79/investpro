<?php

namespace Database\Seeders;

use App\Models\Role;
use App\Models\Permission;
use Illuminate\Database\Seeder;

class RoleSeeder extends Seeder
{
    public function run(): void
    {
        $permissions = [
            'users.view', 'users.edit', 'users.delete',
            'plans.view', 'plans.create', 'plans.edit', 'plans.delete',
            'investments.view', 'investments.approve',
            'deposits.view', 'deposits.approve', 'deposits.reject',
            'withdrawals.view', 'withdrawals.approve', 'withdrawals.reject',
            'kyc.view', 'kyc.approve', 'kyc.reject',
            'reports.view', 'system.manage', 'announcements.manage', 'advertisements.manage',
            'faqs.manage', 'crypto.manage', 'support.view', 'support.reply',
        ];

        foreach ($permissions as $perm) {
            Permission::firstOrCreate(['name' => $perm, 'guard_name' => 'api']);
        }

        $admin = Role::firstOrCreate(['name' => 'admin', 'guard_name' => 'api'], ['description' => 'Administrator']);
        $admin->permissions()->sync(Permission::all()->pluck('id'));

        $user = Role::firstOrCreate(['name' => 'user', 'guard_name' => 'api'], ['description' => 'Regular user']);
        // Users get minimal permissions by default
        $user->permissions()->sync(
            Permission::whereIn('name', ['plans.view', 'investments.view'])->pluck('id')
        );

        $support = Role::firstOrCreate(['name' => 'support', 'guard_name' => 'api'], ['description' => 'Support agent']);
        $support->permissions()->sync(
            Permission::whereIn('name', ['support.view', 'support.reply', 'users.view'])->pluck('id')
        );

        // Assign default role to all existing users
        \App\Models\User::whereNull('role')->update(['role' => 'user']);
    }
}