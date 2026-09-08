<?php

namespace App\Services;

use App\Mail\InvestmentMaturedMail;
use App\Models\Investment;
use App\Models\InvestmentPlan;
use App\Models\Notification;
use Illuminate\Support\Facades\DB;
use Illuminate\Support\Facades\Log;
use App\Jobs\SendEmailJob;

class InvestmentService
{
    public function __construct(private WalletService $walletService)
    {
    }

    public function create(int $userId, int $planId, float $amount): Investment
    {
        /** @var InvestmentPlan $plan */
        $plan = InvestmentPlan::findOrFail($planId);

        if (! $plan->is_active) {
            throw new \RuntimeException('This investment plan is not available.');
        }

        if ($amount < $plan->min_amount) {
            throw new \RuntimeException('Amount is below the plan minimum of '.number_format($plan->min_amount, 2).'.');
        }

        if ($plan->max_amount && $amount > $plan->max_amount) {
            throw new \RuntimeException('Amount exceeds the plan maximum of '.number_format($plan->max_amount, 2).'.');
        }

        return DB::transaction(function () use ($userId, $plan, $amount) {
            $this->walletService->debit($userId, $amount, 'investment', "Investment in {$plan->name}");

            $reference = WalletService::reference('INV');
            $dailyProfit = $amount * ($plan->interest_rate / 100);
            $now = now();

            $investment = Investment::create([
                'user_id' => $userId,
                'plan_id' => $plan->id,
                'reference' => $reference,
                'amount' => $amount,
                'current_value' => $amount,
                'total_profit' => 0,
                'daily_profit' => round($dailyProfit, 2),
                'compounding' => (bool) $plan->compounds,
                'status' => Investment::STATUS_ACTIVE,
                'starts_at' => $now,
                'ends_at' => $now->copy()->addDays($plan->duration_days),
                'next_payout_at' => $now->copy()->addDay(),
            ]);

            Notification::create([
                'user_id' => $userId,
                'title' => 'Investment started',
                'message' => "Your {$plan->name} investment of ".number_format($amount, 2).' is now active.'.((bool) $plan->compounds ? ' Interest compounds.' : ''),
                'type' => 'success',
            ]);

            return $investment->load('plan');
        });
    }

    /**
     * Add additional funds to an active investment, recomputing the daily profit.
     */
    public function topUp(int $userId, int $investmentId, float $amount): Investment
    {
        /** @var Investment $investment */
        $investment = Investment::where('id', $investmentId)->where('user_id', $userId)->firstOrFail();

        if ($investment->status !== Investment::STATUS_ACTIVE) {
            throw new \RuntimeException('Only active investments can be topped up.');
        }

        /** @var InvestmentPlan $plan */
        $plan = $investment->plan;

        return DB::transaction(function () use ($investment, $plan, $amount) {
            $this->walletService->debit($investment->user_id, $amount, 'investment', "Top-up on {$investment->reference} ({$plan->name})");

            $newDaily = $amount * ($plan->interest_rate / 100);

            $investment->amount += $amount;
            $investment->current_value += $amount;
            $investment->daily_profit = round($investment->daily_profit + $newDaily, 2);
            $investment->save();

            Notification::create([
                'user_id' => $investment->user_id,
                'title' => 'Investment topped up',
                'message' => 'Added '.number_format($amount, 2)." to {$investment->reference}. New daily profit: ".number_format($investment->daily_profit, 2).'.',
                'type' => 'success',
            ]);

            return $investment->fresh()->load('plan');
        });
    }

    /**
     * Accrue daily profits for active investments that are due a payout.
     */
    public function accrueDueProfits(): int
    {
        $processed = 0;

        Investment::where('status', Investment::STATUS_ACTIVE)
            ->where('next_payout_at', '<=', now())
            ->chunkById(100, function ($investments) use (&$processed) {
                foreach ($investments as $investment) {
                    $this->accrue($investment);
                    $processed++;
                }
            });

        return $processed;
    }

    public function accrue(Investment $investment): void
    {
        DB::transaction(function () use ($investment) {
            $isCompounding = (bool) $investment->compounding;

            if ($isCompounding) {
                $investment->current_value += $investment->daily_profit;
                $investment->total_profit += $investment->daily_profit;
                // Recompute daily profit on the new principal so interest compounds.
                $investment->daily_profit = round($investment->current_value * ($investment->plan->interest_rate / 100), 2);
            } else {
                $investment->current_value += $investment->daily_profit;
                $investment->total_profit += $investment->daily_profit;
            }
            $investment->next_payout_at = now()->addDay();

            if ($investment->ends_at && now()->gte($investment->ends_at)) {
                $investment->status = Investment::STATUS_COMPLETED;
                $investment->next_payout_at = null;

                $this->walletService->credit(
                    $investment->user_id,
                    $investment->current_value,
                    'return',
                    "Return of capital on investment {$investment->reference} ({$investment->plan->name})",
                    $investment->reference
                );

                Notification::create([
                    'user_id' => $investment->user_id,
                    'title' => 'Investment completed',
                    'message' => "Investment {$investment->reference} matured. Total value ".number_format($investment->current_value, 2).' credited to your wallet.',
                    'type' => 'success',
                ]);

                $user = $investment->user;
                try {
                    $pref = $user->notificationPreference;
                    if (!$pref || $pref->email_investment_matured) {
                        SendEmailJob::dispatch($user->email, new InvestmentMaturedMail(
                            $user->name,
                            $investment->reference,
                            $investment->amount,
                            $investment->total_profit
                        ));
                    }
                } catch (\Throwable $e) {
                    Log::warning('Failed to dispatch investment matured email: '.$e->getMessage());
                }
            } elseif (! $isCompounding) {
                $this->walletService->credit(
                    $investment->user_id,
                    $investment->daily_profit,
                    'profit',
                    "Daily profit for {$investment->reference}",
                    $investment->reference
                );
            }

            $investment->save();
        });
    }
}
