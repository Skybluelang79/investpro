<?php

namespace App\Http\Controllers\Admin;

use App\Http\Controllers\Controller;
use App\Models\SystemSetting;
use Illuminate\Http\JsonResponse;
use Illuminate\Http\Request;
use Illuminate\Support\Facades\Artisan;

class AdminSystemController extends Controller
{
    public function settings(): JsonResponse
    {
        return response()->json([
            'maintenance_mode' => SystemSetting::getBool('maintenance_mode', false),
            'maintenance_message' => SystemSetting::get('maintenance_message', ''),
            'auto_approve_max' => SystemSetting::get('auto_approve_max', 500),
            'withdrawal_fee_percent' => SystemSetting::get('withdrawal_fee_percent', 1),
        ]);
    }

    public function updateSettings(Request $request): JsonResponse
    {
        $validated = $request->validate([
            'maintenance_mode' => ['sometimes', 'boolean'],
            'maintenance_message' => ['nullable', 'string', 'max:500'],
            'auto_approve_max' => ['sometimes', 'numeric', 'min:0'],
            'withdrawal_fee_percent' => ['sometimes', 'numeric', 'min:0', 'max:100'],
        ]);

        foreach ($validated as $key => $value) {
            SystemSetting::set($key, $value);
        }

        return response()->json(['message' => 'Settings updated.']);
    }

    public function health(): JsonResponse
    {
        $schedulerOk = \App\Models\Investment::query()
            ->where('next_payout_at', '<=', now()->subDays(2))
            ->where('status', 'active')
            ->doesntExist();

        $lastActivity = \App\Models\ActivityLog::latest()->value('created_at');

        return response()->json([
            'scheduler_ok' => $schedulerOk,
            'last_activity_at' => $lastActivity,
            'db_ok' => true,
        ]);
    }

    public function backup(Request $request): JsonResponse
    {
        $code = Artisan::call('backup:db', ['--stream' => false]);

        if ($code !== 0) {
            return response()->json(['message' => 'Backup could not be generated.'], 500);
        }

        $path = $request->input('path');

        return response()->json(['message' => 'Backup generated.', 'path' => $path]);
    }
}
