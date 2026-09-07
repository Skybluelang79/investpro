<?php

namespace App\Http\Controllers\Admin;

use App\Http\Controllers\Controller;
use App\Models\CryptoAddress;
use Illuminate\Http\JsonResponse;
use Illuminate\Http\Request;

class AdminCryptoController extends Controller
{
    public function index(): JsonResponse
    {
        return response()->json(['addresses' => CryptoAddress::all()]);
    }

    public function upsert(Request $request, string $network): JsonResponse
    {
        $validated = $request->validate([
            'address' => ['required', 'string', 'max:255'],
        ]);

        $network = strtoupper($network);

        if (! in_array($network, CryptoAddress::NETWORKS)) {
            return response()->json(['message' => 'Unsupported network.'], 422);
        }

        $crypto = CryptoAddress::updateOrCreate(['network' => $network], ['address' => $validated['address']]);

        return response()->json(['message' => 'Address saved.', 'address' => $crypto]);
    }
}
