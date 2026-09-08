<?php

namespace App\Models;

use Illuminate\Database\Eloquent\Factories\HasFactory;
use Illuminate\Database\Eloquent\Model;
use Illuminate\Database\Eloquent\Relations\BelongsTo;

class UserNotificationPreference extends Model
{
    use HasFactory;

    protected $fillable = [
        'user_id', 'email_deposit_confirmed', 'email_withdrawal_approved', 'email_withdrawal_rejected',
        'email_kyc_approved', 'email_kyc_rejected', 'email_investment_matured',
        'email_referral_commission', 'email_notification_digest', 'push_notifications',
    ];

    protected function casts(): array
    {
        return array_fill_keys([
            'email_deposit_confirmed', 'email_withdrawal_approved', 'email_withdrawal_rejected',
            'email_kyc_approved', 'email_kyc_rejected', 'email_investment_matured',
            'email_referral_commission', 'email_notification_digest', 'push_notifications',
        ], 'boolean');
    }

    public function user(): BelongsTo
    {
        return $this->belongsTo(User::class);
    }
}
