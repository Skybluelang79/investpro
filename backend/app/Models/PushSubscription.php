<?php

namespace App\Models;

use Illuminate\Database\Eloquent\Model;

class PushSubscription extends Model
{
    protected $fillable = ['user_id', 'endpoint', 'keys'];

    protected function casts(): array
    {
        return ['keys' => 'array'];
    }

    public function user()
    {
        return $this->belongsTo(User::class);
    }
}
