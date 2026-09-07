<?php

namespace App\Http\Controllers;

use App\Models\KycVerification;
use App\Models\Withdrawal;
use App\Models\Notification;
use App\Services\WalletService;
use App\Services\WithdrawalService;
use App\Traits\LogsActivity;
use Illuminate\Http\JsonResponse;
use Illuminate\Http\Request;
use Illuminate\Support\Facades\DB;

class WithdrawalController extends Controller
{
    use LogsActivity;

    public function __construct(private WalletService $walletService, private WithdrawalService $withdrawalService)
    {
    }

    public function index(Request $request): JsonResponse
    {
        $withdrawals = $request->user()->withdrawals()->latest()->paginate($request->integer('per_page', 15));

        return response()->json($withdrawals);
    }

    public function store(Request $request): JsonResponse
    {
        $validated = $request->validate([
            'amount' => ['required', 'numeric', 'min:'.WithdrawalService::MIN_WITHDRAWAL, 'max:'.WithdrawalService::MAX_WITHDRAWAL],
            'method' => ['required', 'string', 'max:100'],
            'currency' => ['sometimes', 'string', 'size:3'],
            'account_details' => ['required', 'array'],
        ]);

        $user = $request->user();
        $kyc = $user->kyc;

        if (! $kyc || $kyc->status !== KycVerification::STATUS_APPROVED) {
            return response()->json(['message' => 'KYC verification required before withdrawing.'], 422);
        }

        $todayTotal = $user->withdrawals()
            ->where('status', Withdrawal::STATUS_PENDING)
            ->whereDate('created_at', today())
            ->sum('amount');

        if (($todayTotal + $validated['amount']) > 100000) {
            return response()->json(['message' => 'Daily withdrawal limit of '.number_format(100000, 2).' reached. Try again tomorrow.'], 422);
        }

        $fee = $this->withdrawalService->feeFor($validated['amount']);
        $totalDebit = $validated['amount'] + $fee;
        $autoProcessed = WithdrawalService::shouldAutoApprove($validated['amount']);

        $reference = WalletService::reference('WDR');
        $currency = strtoupper($validated['currency'] ?? 'USD');

        $withdrawal = DB::transaction(function () use ($user, $validated, $reference, $totalDebit, $fee, $autoProcessed, $currency) {
            $this->walletService->debit(
                $user->id,
                $totalDebit,
                'withdrawal',
                "Withdrawal request {$reference} via {$validated['method']}" . ($fee > 0 ? " (fee ".number_format($fee, 2).')' : ''),
                $reference
            );

            return Withdrawal::create([
                'user_id' => $user->id,
                'reference' => $reference,
                'amount' => $validated['amount'],
                'fee' => $fee,
                'method' => $validated['method'],
                'currency' => $currency,
                'account_details' => $validated['account_details'],
                'auto_processed' => $autoProcessed,
                'status' => $autoProcessed ? Withdrawal::STATUS_APPROVED : Withdrawal::STATUS_PENDING,
                'processed_at' => $autoProcessed ? now() : null,
            ]);
        });

        Notification::create([
            'user_id' => $user->id,
            'title' => $autoProcessed ? 'Withdrawal approved' : 'Withdrawal requested',
            'message' => $autoProcessed
                ? 'Your withdrawal of '.number_format($validated['amount'], 2).' was automatically processed.'
                : 'Your withdrawal of '.number_format($validated['amount'], 2).' has been submitted. Funds have been held from your wallet pending approval.',
            'type' => 'info',
        ]);

        $this->logActivity(
            $autoProcessed ? 'withdrawal_auto_processed' : 'withdrawal_created',
            "Requested withdrawal of {$validated['amount']} via {$validated['method']}",
            ['withdrawal_id' => $withdrawal->id, 'amount' => $validated['amount'], 'method' => $validated['method']]
        );

        return response()->json([
            'message' => $autoProcessed
                ? 'Withdrawal approved and processed automatically.'
                : 'Withdrawal requested. Funds held from wallet pending approval.',
            'withdrawal' => $withdrawal,
        ], 201);
    }

    public function show(Request $request, Withdrawal $withdrawal): JsonResponse
    {
        if ($withdrawal->user_id !== $request->user()->id) {
            return response()->json(['message' => 'Not found.'], 404);
        }

        return response()->json(['withdrawal' => $withdrawal]);
    }
}
