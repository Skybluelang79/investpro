<?php

namespace App\Http\Controllers;

use App\Models\SupportTicket;
use App\Models\SupportTicketReply;
use App\Models\Notification;
use Illuminate\Http\JsonResponse;
use Illuminate\Http\Request;

class SupportTicketController extends Controller
{
    public function index(Request $request): JsonResponse
    {
        $tickets = $request->user()->tickets()->with('replies')->latest()->paginate(20);
        return response()->json($tickets);
    }

    public function store(Request $request): JsonResponse
    {
        $validated = $request->validate([
            'subject' => ['required', 'string', 'max:255'],
            'message' => ['required', 'string'],
            'priority' => ['sometimes', 'string', 'in:low,normal,high,urgent'],
        ]);
        $validated['user_id'] = $request->user()->id;

        $ticket = SupportTicket::create($validated);

        Notification::create([
            'user_id' => $request->user()->id,
            'title' => 'Support ticket created',
            'message' => "Your ticket \"{$ticket->subject}\" has been submitted.",
            'type' => 'info',
        ]);

        return response()->json(['message' => 'Ticket created.', 'ticket' => $ticket], 201);
    }

    public function show(Request $request, SupportTicket $ticket): JsonResponse
    {
        if ($ticket->user_id !== $request->user()->id && !$request->user()->isAdmin()) {
            return response()->json(['message' => 'Not found.'], 404);
        }
        return response()->json(['ticket' => $ticket->load('replies.user')]);
    }

    public function reply(Request $request, SupportTicket $ticket): JsonResponse
    {
        if ($ticket->user_id !== $request->user()->id && !$request->user()->isAdmin()) {
            return response()->json(['message' => 'Not found.'], 404);
        }
        if ($ticket->status === SupportTicket::STATUS_CLOSED) {
            return response()->json(['message' => 'Ticket is closed.'], 422);
        }

        $validated = $request->validate(['message' => ['required', 'string']]);

        $reply = SupportTicketReply::create([
            'ticket_id' => $ticket->id,
            'user_id' => $request->user()->id,
            'message' => $validated['message'],
            'is_staff' => $request->user()->isAdmin(),
        ]);

        if ($ticket->status !== SupportTicket::STATUS_REPLIED && $request->user()->isAdmin()) {
            $ticket->update(['status' => SupportTicket::STATUS_REPLIED]);
        }

        Notification::create([
            'user_id' => $ticket->user_id,
            'title' => 'New reply on your ticket',
            'message' => "A new reply has been posted on \"{$ticket->subject}\".",
            'type' => 'info',
        ]);

        return response()->json(['message' => 'Reply sent.', 'reply' => $reply], 201);
    }

    public function close(Request $request, SupportTicket $ticket): JsonResponse
    {
        if ($ticket->user_id !== $request->user()->id && !$request->user()->isAdmin()) {
            return response()->json(['message' => 'Not found.'], 404);
        }
        $ticket->update(['status' => SupportTicket::STATUS_CLOSED]);
        return response()->json(['message' => 'Ticket closed.']);
    }
}