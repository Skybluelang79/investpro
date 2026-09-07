<?php

namespace App\Services;

use App\Models\Withdrawal;

class WithdrawalService
{
    public const AUTO_APPROVE_MAX = 500;
    public const MIN_WITHDRAWAL = 20;
    public const MAX_WITHDRAWAL = 50000;

    /**
     * Calculate the withdrawal fee for a given amount and optional plan-level fee percent.
     */
    public function feeFor(float $amount, float $feePercent = 0): float
    {
        if ($feePercent > 0) {
            return round($amount * ($feePercent / 100), 2);
        }

        // Default tiered fee schedule.
        $percent = 1.0; // base fee
        if ($amount > 10000) {
            $percent = 0.5;
        } elseif ($amount > 5000) {
            $percent = 0.75;
        }

        return round($amount * ($percent / 100), 2);
    }

    public static function shouldAutoApprove(float $amount): bool
    {
        return $amount <= self::AUTO_APPROVE_MAX;
    }
}
