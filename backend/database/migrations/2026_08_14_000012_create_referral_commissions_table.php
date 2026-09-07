<?php

use Illuminate\Database\Migrations\Migration;
use Illuminate\Database\Schema\Blueprint;
use Illuminate\Support\Facades\Schema;

return new class extends Migration
{
    public function up(): void
    {
        Schema::table('users', function (Blueprint $table) {
            $table->string('referral_tier', 30)->default('bronze')->after('referred_by');
            $table->decimal('referral_commission_percent', 5, 2)->default(5)->after('referral_tier');
        });

        Schema::create('referral_commissions', function (Blueprint $table) {
            $table->id();
            $table->foreignId('referrer_id')->constrained('users')->cascadeOnDelete();
            $table->foreignId('referred_user_id')->constrained('users')->cascadeOnDelete();
            $table->decimal('amount', 15, 2)->default(0);
            $table->string('source')->default('signup')->comment('signup|deposit');
            $table->string('status', 20)->default('pending')->comment('pending|paid');
            $table->timestamps();
        });
    }

    public function down(): void
    {
        Schema::dropIfExists('referral_commissions');

        Schema::table('users', function (Blueprint $table) {
            $table->dropColumn(['referral_tier', 'referral_commission_percent']);
        });
    }
};
