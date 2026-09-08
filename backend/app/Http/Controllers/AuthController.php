<?php

namespace App\Http\Controllers;

use App\Jobs\SendEmailJob;
use App\Mail\WelcomeMail;
use App\Models\Wallet;
use App\Models\Notification;
use App\Services\ReferralService;
use App\Services\WalletService;
use Illuminate\Http\JsonResponse;
use Illuminate\Http\Request;
use Illuminate\Support\Facades\Hash;
use App\Traits\LogsActivity;
use Illuminate\Validation\ValidationException;

class AuthController extends Controller
{
    use LogsActivity;

    public function __construct(private WalletService $walletService, private ReferralService $referralService)
    {
    }

    public function register(Request $request): JsonResponse
    {
        $validated = $request->validate([
            'name' => ['required', 'string', 'max:255'],
            'email' => ['required', 'string', 'email', 'max:255', 'unique:users,email'],
            'password' => ['required', 'string', 'min:8', 'confirmed'],
            'phone' => ['nullable', 'string', 'max:30'],
            'referral_code' => ['nullable', 'string', 'exists:users,referral_code'],
        ]);

        $referrerId = isset($validated['referral_code'])
            ? \App\Models\User::where('referral_code', $validated['referral_code'])->value('id')
            : null;

        $user = \App\Models\User::create([
            'name' => $validated['name'],
            'email' => $validated['email'],
            'password' => $validated['password'],
            'phone' => $validated['phone'] ?? null,
            'referral_code' => strtoupper(substr(md5(uniqid((string) mt_rand(), true)), 0, 8)),
            'referred_by' => $referrerId,
            'referral_tier' => 'bronze',
            'referral_commission_percent' => ReferralService::commissionPercentFor('bronze'),
        ]);

        $this->walletService->getOrCreate($user->id);

        if ($referrerId) {
            $this->referralService->awardSignupBonus($user, 10);

            $referrer = \App\Models\User::find($referrerId);
            if ($referrer) {
                $newTier = ReferralService::tierFor($referrer);
                $referrer->update([
                    'referral_tier' => $newTier,
                    'referral_commission_percent' => ReferralService::commissionPercentFor($newTier),
                ]);
            }

            Notification::create([
                'user_id' => $referrerId,
                'title' => 'Referral bonus earned',
                'message' => 'You earned a referral bonus of 10.00 for inviting '.$user->name.'.',
                'type' => 'success',
            ]);

            $this->walletService->creditBonus(
                $user->id,
                5,
                'Referral signup bonus',
                WalletService::reference('REF')
            );

            Notification::create([
                'user_id' => $user->id,
                'title' => 'Welcome bonus credited',
                'message' => 'You received a referral signup bonus of 5.00.',
                'type' => 'success',
            ]);
        }

        Notification::create([
            'user_id' => $user->id,
            'title' => 'Welcome to InvestPro',
            'message' => 'Your account has been created. Complete your KYC to unlock withdrawals.',
            'type' => 'info',
        ]);

        $token = $user->createToken('auth')->plainTextToken;

        try {
            SendEmailJob::dispatch($user->email, new WelcomeMail($user->name, $user->referral_code));
        } catch (\Throwable $e) {
            \Illuminate\Support\Facades\Log::warning('Failed to dispatch welcome email: '.$e->getMessage());
        }

        return response()->json([
            'message' => 'Account created successfully.',
            'token' => $token,
            'user' => $user->load('wallet'),
        ], 201);
    }

    public function login(Request $request): JsonResponse
    {
        $validated = $request->validate([
            'email' => ['required', 'string', 'email'],
            'password' => ['required', 'string'],
        ]);

        $user = \App\Models\User::where('email', $validated['email'])->first();

        if (! $user || ! Hash::check($validated['password'], $user->password)) {
            throw ValidationException::withMessages([
                'email' => ['The provided credentials are incorrect.'],
            ]);
        }

        if (! $user->is_active) {
            return response()->json(['message' => 'Your account has been deactivated. Contact support.'], 403);
        }

        $this->logActivity('login', 'User logged in', null, $user->id);

        if ($user->two_factor_enabled) {
            return response()->json([
                'message' => 'Two-factor authentication required.',
                'requires_2fa' => true,
                'email' => $user->email,
            ]);
        }

        $token = $user->createToken('auth')->plainTextToken;

        return response()->json([
            'message' => 'Logged in successfully.',
            'token' => $token,
            'user' => $user->load('wallet'),
        ]);
    }

    public function logout(Request $request): JsonResponse
    {
        $this->logActivity('logout', 'User logged out');

        $request->user()->currentAccessToken()->delete();

        return response()->json(['message' => 'Logged out.']);
    }

    public function me(Request $request): JsonResponse
    {
        $user = $request->user()->load(['wallet', 'kyc']);

        return response()->json(['user' => $user]);
    }
}
