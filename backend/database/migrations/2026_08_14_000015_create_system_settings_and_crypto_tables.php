<?php

use Illuminate\Database\Migrations\Migration;
use Illuminate\Database\Schema\Blueprint;
use Illuminate\Support\Facades\Schema;

return new class extends Migration
{
    public function up(): void
    {
        Schema::create('system_settings', function (Blueprint $table) {
            $table->id();
            $table->string('key')->unique();
            $table->text('value')->nullable();
            $table->timestamps();
        });

        Schema::create('crypto_addresses', function (Blueprint $table) {
            $table->id();
            $table->string('network', 10)->unique()->comment('BTC|ETH|USDT');
            $table->string('address');
            $table->timestamps();
        });

        Schema::table('withdrawals', function (Blueprint $table) {
            $table->boolean('auto_processed')->default(false)->after('method');
            $table->decimal('fee', 15, 2)->default(0)->after('amount');
            $table->string('currency', 3)->default('USD')->after('method');
        });
    }

    public function down(): void
    {
        Schema::table('withdrawals', function (Blueprint $table) {
            $table->dropColumn(['auto_processed', 'fee', 'currency']);
        });

        Schema::dropIfExists('crypto_addresses');
        Schema::dropIfExists('system_settings');
    }
};
