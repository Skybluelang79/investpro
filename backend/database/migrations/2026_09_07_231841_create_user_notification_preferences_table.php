<?php

use Illuminate\Database\Migrations\Migration;
use Illuminate\Database\Schema\Blueprint;
use Illuminate\Support\Facades\Schema;

return new class extends Migration
{
    /**
     * Run the migrations.
     */
    public function up(): void
    {
        Schema::create('user_notification_preferences', function (Blueprint $table) {
            $table->id();
            $table->foreignId('user_id')->constrained()->cascadeOnDelete()->unique();
            $table->boolean('email_deposit_confirmed')->default(true);
            $table->boolean('email_withdrawal_approved')->default(true);
            $table->boolean('email_withdrawal_rejected')->default(true);
            $table->boolean('email_kyc_approved')->default(true);
            $table->boolean('email_kyc_rejected')->default(true);
            $table->boolean('email_investment_matured')->default(true);
            $table->boolean('email_referral_commission')->default(true);
            $table->boolean('email_notification_digest')->default(true);
            $table->boolean('push_notifications')->default(false);
            $table->timestamps();
        });
    }

    /**
     * Reverse the migrations.
     */
    public function down(): void
    {
        Schema::dropIfExists('user_notification_preferences');
    }
};
