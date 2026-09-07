<?php

namespace App\Http\Controllers;

use App\Models\CryptoAddress;
use Illuminate\Http\JsonResponse;

class CryptoController extends Controller
{
    public function addresses(): JsonResponse
    {
        $addresses = CryptoAddress::all()->pluck('address', 'network');

        return response()->json(['addresses' => $addresses]);
    }

    public function address(string $network): JsonResponse
    {
        $address = CryptoAddress::addressFor($network);

        if (! $address) {
            return response()->json(['message' => 'No deposit address configured for '.strtoupper($network).'.'], 404);
        }

        return response()->json(['network' => strtoupper($network), 'address' => $address]);
    }
}
