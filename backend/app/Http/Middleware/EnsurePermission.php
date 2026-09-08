<?php

namespace App\Http\Middleware;

use Closure;
use Illuminate\Http\Request;
use Symfony\Component\HttpFoundation\Response;

class EnsurePermission
{
    public function handle(Request $request, Closure $next, string $permission): Response
    {
        $user = $request->user();
        if (!$user || !$user->roles()->whereHas('permissions', fn ($q) => $q->where('name', $permission))->exists()) {
            return response()->json(['message' => 'Forbidden. Required permission: '.$permission], 403);
        }
        return $next($request);
    }
}