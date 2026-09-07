<?php

namespace App\Http\Controllers;

use App\Models\ReferralCommission;
use App\Services\ReferralService;
use Illuminate\Http\JsonResponse;
use Illuminate\Http\Request;

class ReferralController extends Controller
{
    public function index(Request $request): JsonResponse
    {
        $user = $request->user();

        $referrals = $user->referrals()->latest()->get(['id', 'name', 'email', 'created_at']);
        $commissions = ReferralCommission::where('referrer_id', $user->id)->latest()->get();

        return response()->json([
            'referral_code' => $user->referral_code,
            'referral_tier' => $user->referral_tier,
            'referral_commission_percent' => (float) $user->referral_commission_percent,
            'referrals_count' => $referrals->count(),
            'commissions_total' => (float) $commissions->sum('amount'),
            'referrals' => $referrals,
            'commissions' => $commissions,
            'next_tier' => ReferralService::tierFor($user->loadCount('referrals')),
        ]);
    }
}
