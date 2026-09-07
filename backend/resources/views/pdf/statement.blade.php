<!DOCTYPE html>
<html>
<head>
    <meta charset="utf-8" />
    <style>
        body { font-family: DejaVu Sans, sans-serif; font-size: 12px; color: #333; }
        h1 { font-size: 20px; margin: 0 0 4px; }
        h3 { font-size: 14px; margin: 20px 0 8px; }
        .muted { color: #777; }
        table { width: 100%; border-collapse: collapse; margin-top: 10px; }
        th, td { padding: 8px 10px; border-bottom: 1px solid #e2e2e2; text-align: left; }
        th { background: #f6f6f6; font-size: 11px; text-transform: uppercase; letter-spacing: .5px; }
        .pos { color: #16a34a; }
        .neg { color: #dc2626; }
        .mono { font-family: monospace; }
        .header { padding: 14px 18px; background: #111827; color: #fff; }
    </style>
</head>
<body>
    <div class="header">
        <h1>{{ config('app.name') }} — Account Statement</h1>
        <div style="color:#cbd5e1;font-size:11px;">
            {{ $user->name }} &middot; {{ $user->email }}
        </div>
    </div>

    <p class="muted">
        Period: {{ $from->format('M j, Y') }} to {{ $to->format('M j, Y') }}<br/>
        Generated: {{ now()->format('M j, Y H:i') }} (UTC)
    </p>

    <h3>Summary</h3>
    <table>
        <tr><th>Total credits</th><th>Total debits</th><th>Wallet balance</th><th>Bonus balance</th></tr>
        <tr>
            <td class="pos">{{ number_format($transactions->where('amount', '>', 0)->sum('amount'), 2) }}</td>
            <td class="neg">{{ number_format(abs($transactions->where('amount', '<', 0)->sum('amount')), 2) }}</td>
            <td class="mono">{{ number_format($wallet?->balance ?? 0, 2) }}</td>
            <td class="mono">{{ number_format($wallet?->bonus ?? 0, 2) }}</td>
        </tr>
    </table>

    <h3>Transactions</h3>
    @if ($transactions->isEmpty())
        <p class="muted">No transactions in this period.</p>
    @else
        <table>
            <thead>
                <tr><th>Date</th><th>Type</th><th>Description</th><th>Reference</th><th>Amount</th><th>Balance</th></tr>
            </thead>
            <tbody>
                @foreach ($transactions as $tx)
                    <tr>
                        <td>{{ $tx->created_at->format('M j, Y H:i') }}</td>
                        <td>{{ $tx->type }}</td>
                        <td>{{ $tx->description ?? '-' }}</td>
                        <td class="mono">{{ $tx->reference ?? '-' }}</td>
                        <td class="{{ $tx->amount >= 0 ? 'pos' : 'neg' }}">{{ $tx->amount >= 0 ? '+' : '' }}{{ number_format($tx->amount, 2) }}</td>
                        <td class="mono">{{ number_format($tx->balance_after, 2) }}</td>
                    </tr>
                @endforeach
            </tbody>
        </table>
    @endif

    <p class="muted" style="margin-top:20px;">This is an auto-generated statement and does not require a signature.</p>
</body>
</html>