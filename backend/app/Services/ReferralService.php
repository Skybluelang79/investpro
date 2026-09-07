<?php

namespace App\Services;

use App\Models\ReferralCommission;
use App\Models\User;
use App\Models\Wallet;

class ReferralService
{
    public const TIERS = [
        'bronze' => 5,
        'silver' => 7,
        'gold' => 10,
        'platinum' => 12,
    ];

    /**
     * Award a referral commission (bonus) to the referrer of a user.
     */
    public function awardSignupBonus(User $referredUser, float $amount): ?ReferralCommission
    {
        if (! $referredUser->referred_by) {
            return null;
        }

        $referrer = User::find($referredUser->referred_by);
        if (! $referrer) {
            return null;
        }

        $commission = ReferralCommission::create([
            'referrer_id' => $referrer->id,
            'referred_user_id' => $referredUser->id,
            'amount' => $amount,
            'source' => ReferralCommission::SOURCE_SIGNUP,
            'status' => ReferralCommission::STATUS_PAID,
        ]);

        app(WalletService::class)->creditBonus(
            $referrer->id,
            $amount,
            'Referral signup reward for '.$referredUser->name,
            WalletService::reference('REF')
        );

        return $commission;
    }

    /**
     * Pay a deposit-based commission to the referrer if the referred user is eligible.
     */
    public function payDepositCommission(User $referredUser, float $depositAmount): ?ReferralCommission
    {
        if (! $referredUser->referred_by) {
            return null;
        }

        $referrer = User::find($referredUser->referred_by);
        if (! $referrer) {
            return null;
        }

        $percent = (float) $referrer->referral_commission_percent;
        if ($percent <= 0) {
            return null;
        }

        $amount = round($depositAmount * ($percent / 100), 2);
        if ($amount <= 0) {
            return null;
        }

        $commission = ReferralCommission::create([
            'referrer_id' => $referrer->id,
            'referred_user_id' => $referredUser->id,
            'amount' => $amount,
            'source' => ReferralCommission::SOURCE_DEPOSIT,
            'status' => ReferralCommission::STATUS_PAID,
        ]);

        app(WalletService::class)->creditBonus(
            $referrer->id,
            $amount,
            'Referral deposit commission ('.number_format($percent, 2).'%) for '.$referredUser->name,
            WalletService::reference('REF')
        );

        return $commission;
    }

    /**
     * Return tier based on number of direct referrals.
     */
    public static function tierFor(User $user): string
    {
        $count = $user->referrals()->count();

        if ($count >= 50) {
            return 'platinum';
        }
        if ($count >= 25) {
            return 'gold';
        }
        if ($count >= 10) {
            return 'silver';
        }

        return 'bronze';
    }

    public static function commissionPercentFor(string $tier): float
    {
        return self::TIERS[$tier] ?? self::TIERS['bronze'];
    }
}
