<?php

namespace App\Models;

use Illuminate\Database\Eloquent\Factories\HasFactory;
use Illuminate\Database\Eloquent\Model;

class CryptoAddress extends Model
{
    use HasFactory;

    public const NETWORKS = ['BTC', 'ETH', 'USDT'];

    protected $fillable = ['network', 'address'];

    public static function addressFor(string $network): ?string
    {
        return static::where('network', strtoupper($network))->value('address');
    }
}
