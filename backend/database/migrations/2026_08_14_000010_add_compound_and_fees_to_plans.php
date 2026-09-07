<?php

use Illuminate\Database\Migrations\Migration;
use Illuminate\Database\Schema\Blueprint;
use Illuminate\Support\Facades\Schema;

return new class extends Migration
{
    public function up(): void
    {
        Schema::table('investment_plans', function (Blueprint $table) {
            $table->boolean('compounds')->default(false)->after('badge')->comment('When true, daily profit is reinvested into the principal instead of paid out');
            $table->decimal('withdrawal_fee_percent', 5, 2)->default(0)->after('compounds')->comment('Withdrawal fee in percent applied to payouts');
        });

        Schema::table('investments', function (Blueprint $table) {
            $table->boolean('compounding')->default(false)->after('daily_profit');
        });
    }

    public function down(): void
    {
        Schema::table('investment_plans', function (Blueprint $table) {
            $table->dropColumn(['compounds', 'withdrawal_fee_percent']);
        });

        Schema::table('investments', function (Blueprint $table) {
            $table->dropColumn('compounding');
        });
    }
};
