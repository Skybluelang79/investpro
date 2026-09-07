<?php

namespace App\Mail;

use Illuminate\Bus\Queueable;
use Illuminate\Mail\Mailable;
use Illuminate\Mail\Mailables\Content;
use Illuminate\Mail\Mailables\Envelope;
use Illuminate\Queue\SerializesModels;

class NotificationDigestMail extends Mailable
{
    use Queueable, SerializesModels;

    public function __construct(
        public string $userName,
        public $notifications,
    ) {}

    public function envelope(): Envelope
    {
        return new Envelope(subject: 'Your InvestPro notifications digest');
    }

    public function content(): Content
    {
        return new Content(markdown: 'emails.notification-digest');
    }

    public function attachments(): array
    {
        return [];
    }
}