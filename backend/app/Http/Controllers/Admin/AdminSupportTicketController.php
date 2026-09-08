<?php

namespace App\Http\Controllers\Admin;

use App\Http\Controllers\Controller;
use App\Models\SupportTicket;
use Illuminate\Http\JsonResponse;
use Illuminate\Http\Request;

class AdminSupportTicketController extends Controller
{
    public function index(Request $request): JsonResponse
    {
        $query = SupportTicket::with('user', 'assignee');
        if ($request->has('status')) $query->where('status', $request->input('status'));
        if ($request->has('priority')) $query->where('priority', $request->input('priority'));
        return response()->json($query->latest()->paginate(20));
    }

    public function assign(Request $request, SupportTicket $ticket): JsonResponse
    {
        $validated = $request->validate(['assigned_to' => ['required', 'exists:users,id']]);
        $ticket->update($validated);
        return response()->json(['message' => 'Ticket assigned.', 'ticket' => $ticket->fresh()->load('assignee')]);
    }
}