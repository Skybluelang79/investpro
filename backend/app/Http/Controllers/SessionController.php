<?php

namespace App\Http\Controllers;

use App\Models\Notification;
use Illuminate\Http\JsonResponse;
use Illuminate\Http\Request;

class SessionController extends Controller
{
    public function index(Request $request): JsonResponse
    {
        return response()->json([
            'current_token' => $request->user()->current_session_token,
            'last_activity' => $request->user()->last_login_at,
        ]);
    }

    public function revokeAll(Request $request): JsonResponse
    {
        $user = $request->user();

        $user->tokens()->where('id', '!=', $request->user()->currentAccessToken()->id)->delete();

        Notification::create([
            'user_id' => $user->id,
            'title' => 'All sessions revoked',
            'message' => 'All other sessions have been logged out.',
            'type' => 'info',
        ]);

        return response()->json(['message' => 'All other sessions have been revoked.']);
    }
}
