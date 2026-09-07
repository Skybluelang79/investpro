<x-mail::message>
# Your notifications digest

Hello {{ $userName }},

Here are your recent unread notifications on {{ config('app.name') }}:

@foreach ($notifications as $notification)
- **{{ $notification->title }}** — {{ $notification->message }}
@endforeach

Log in to view all your notifications.

Thanks,<br>
{{ config('app.name') }}
</x-mail::message>