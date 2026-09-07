<?php

namespace App\Http\Controllers;

use App\Models\Investment;
use App\Models\MarketplaceListing;
use App\Models\MarketplaceTrade;
use App\Models\Notification;
use App\Services\WalletService;
use App\Traits\LogsActivity;
use Illuminate\Http\JsonResponse;
use Illuminate\Http\Request;
use Illuminate\Support\Facades\DB;

class MarketplaceController extends Controller
{
    use LogsActivity;

    public function __construct(private WalletService $walletService)
    {
    }

    public function index(Request $request): JsonResponse
    {
        $listings = MarketplaceListing::with(['investment.plan', 'seller:id,name'])
            ->where('status', MarketplaceListing::STATUS_ACTIVE)
            ->where('seller_id', '!=', $request->user()->id)
            ->latest()
            ->paginate($request->integer('per_page', 15));

        return response()->json($listings);
    }

    public function myListings(Request $request): JsonResponse
    {
        $listings = $request->user()->marketplaceListings()
            ->with('investment.plan')
            ->latest()
            ->get();

        return response()->json(['listings' => $listings]);
    }

    public function store(Request $request): JsonResponse
    {
        $validated = $request->validate([
            'investment_id' => ['required', 'integer', 'exists:investments,id'],
            'asking_price' => ['required', 'numeric', 'min:1'],
        ]);

        $investment = Investment::where('id', $validated['investment_id'])
            ->where('user_id', $request->user()->id)
            ->where('status', Investment::STATUS_ACTIVE)
            ->first();

        if (! $investment) {
            return response()->json(['message' => 'Only your own active investments can be listed.'], 422);
        }

        if ($investment->listing && $investment->listing->status === MarketplaceListing::STATUS_ACTIVE) {
            return response()->json(['message' => 'This investment is already listed for sale.'], 422);
        }

        $listing = MarketplaceListing::updateOrCreate(
            ['investment_id' => $investment->id],
            [
                'seller_id' => $investment->user_id,
                'asking_price' => $validated['asking_price'],
                'current_value' => $investment->current_value,
                'status' => MarketplaceListing::STATUS_ACTIVE,
            ]
        );

        $this->logActivity('marketplace_listed', "Listed investment {$investment->reference} for ".number_format($validated['asking_price'], 2));

        return response()->json(['message' => 'Investment listed for sale.', 'listing' => $listing->fresh()->load('investment.plan')], 201);
    }

    public function cancel(Request $request, MarketplaceListing $listing): JsonResponse
    {
        if ($listing->seller_id !== $request->user()->id) {
            return response()->json(['message' => 'Not found.'], 404);
        }

        if ($listing->status !== MarketplaceListing::STATUS_ACTIVE) {
            return response()->json(['message' => 'Listing is not active.'], 422);
        }

        $listing->update(['status' => MarketplaceListing::STATUS_CANCELLED]);

        return response()->json(['message' => 'Listing cancelled.', 'listing' => $listing->fresh()]);
    }

    public function buy(Request $request, MarketplaceListing $listing): JsonResponse
    {
        if ($listing->status !== MarketplaceListing::STATUS_ACTIVE) {
            return response()->json(['message' => 'Listing is not active.'], 422);
        }

        if ($listing->seller_id === $request->user()->id) {
            return response()->json(['message' => 'You cannot buy your own listing.'], 422);
        }

        $price = $listing->asking_price;

        DB::transaction(function () use ($request, $listing, $price) {
            $this->walletService->debit($request->user()->id, $price, 'investment', "Purchase of investment {$listing->investment->reference} via marketplace", WalletService::reference('MPT'));

            $this->walletService->credit(
                $listing->seller_id,
                $price,
                'return',
                "Sale of investment {$listing->investment->reference} via marketplace",
                WalletService::reference('MPT')
            );

            $listing->investment->update(['user_id' => $request->user()->id]);
            $listing->update(['status' => MarketplaceListing::STATUS_SOLD]);

            MarketplaceTrade::create([
                'listing_id' => $listing->id,
                'buyer_id' => $request->user()->id,
                'seller_id' => $listing->seller_id,
                'price' => $price,
                'completed_at' => now(),
            ]);

            Notification::create([
                'user_id' => $request->user()->id,
                'title' => 'Investment purchased',
                'message' => 'You purchased investment '.$listing->investment->reference.' for '.number_format($price, 2).'.',
                'type' => 'success',
            ]);

            Notification::create([
                'user_id' => $listing->seller_id,
                'title' => 'Investment sold',
                'message' => 'Your investment '.$listing->investment->reference.' was sold for '.number_format($price, 2).'.',
                'type' => 'success',
            ]);
        });

        $this->logActivity('marketplace_bought', "Purchased investment {$listing->investment->reference} for ".number_format($price, 2));

        return response()->json(['message' => 'Investment purchased successfully.', 'trade' => $listing->trade]);
    }
}
