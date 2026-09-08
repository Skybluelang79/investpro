<?php

namespace App\Http\Middleware;

use Closure;
use Illuminate\Http\Request;
use Symfony\Component\HttpFoundation\Response;

class CheckPasswordExpiry
{
    public function handle(Request $request, Closure $next): Response
    {
        $user = $request->user();
        if ($user && $user->password_changed_at && $user->password_changed_at->diffInDays(now()) > 90) {
            return response()->json([
                'message' => 'Your password has expired. Please change it.',
                'password_expired' => true,
            ], 403);
        }
        return $next($request);
    }
}