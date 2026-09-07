<?php

namespace App\Console\Commands;

use App\Mail\NotificationDigestMail;
use App\Models\Notification;
use App\Models\User;
use Illuminate\Console\Command;
use Illuminate\Support\Facades\Mail;

class SendNotificationDigest extends Command
{
    protected $signature = 'investpro:digest {--since=24}';

    protected $description = 'Send an email digest of unread notifications for each user';

    public function handle(): int
    {
        $hours = (int) $this->option('since');
        $since = now()->subHours($hours);

        $count = 0;

        User::where('role', 'user')->chunkById(200, function ($users) use ($since, &$count) {
            foreach ($users as $user) {
                $notifications = Notification::where('user_id', $user->id)
                    ->where('created_at', '>=', $since)
                    ->where('is_read', false)
                    ->latest()
                    ->limit(10)
                    ->get();

                if ($notifications->isEmpty()) {
                    continue;
                }

                try {
                    Mail::to($user->email)->send(new NotificationDigestMail($user->name, $notifications));
                    $count++;
                } catch (\Throwable $e) {
                    $this->warn('Failed to send digest to '.$user->email.': '.$e->getMessage());
                }
            }
        });

        $this->info("Sent {$count} digest email(s).");

        return self::SUCCESS;
    }
}