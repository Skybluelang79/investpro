<?php

namespace App\Http\Controllers;

use App\Models\UserNotificationPreference;
use Illuminate\Http\JsonResponse;
use Illuminate\Http\Request;

class NotificationPreferenceController extends Controller
{
    public function show(Request $request): JsonResponse
    {
        $pref = $request->user()->notificationPreference;
        if (!$pref) {
            $pref = UserNotificationPreference::create(['user_id' => $request->user()->id]);
        }
        return response()->json(['preferences' => $pref]);
    }

    public function update(Request $request): JsonResponse
    {
        $validated = $request->validate([
            'email_deposit_confirmed' => ['sometimes', 'boolean'],
            'email_withdrawal_approved' => ['sometimes', 'boolean'],
            'email_withdrawal_rejected' => ['sometimes', 'boolean'],
            'email_kyc_approved' => ['sometimes', 'boolean'],
            'email_kyc_rejected' => ['sometimes', 'boolean'],
            'email_investment_matured' => ['sometimes', 'boolean'],
            'email_referral_commission' => ['sometimes', 'boolean'],
            'email_notification_digest' => ['sometimes', 'boolean'],
            'push_notifications' => ['sometimes', 'boolean'],
        ]);

        $pref = $request->user()->notificationPreference;
        if (!$pref) {
            $validated['user_id'] = $request->user()->id;
            $pref = UserNotificationPreference::create($validated);
        } else {
            $pref->update($validated);
        }

        return response()->json(['message' => 'Preferences updated.', 'preferences' => $pref->fresh()]);
    }
}