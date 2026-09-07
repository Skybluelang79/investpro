import { Component, inject } from '@angular/core';
import { CommonModule } from '@angular/common';
import { FormsModule } from '@angular/forms';
import { ApiService } from '../../core/services/api.service';
import { ToastService } from '../../core/services/toast.service';
import { Deposit } from '../../core/models';

@Component({
  selector: 'app-deposits',
  standalone: true,
  imports: [CommonModule, FormsModule],
  template: `
    <h1 class="page-title mb-2">Deposit Funds</h1>

    <div class="grid-2">
      <div class="card">
        <h3 class="section-title mb-2">Make a deposit</h3>
        <form (ngSubmit)="submit()">
          <div class="field">
            <label>Amount (USD)</label>
            <input class="input mono" type="number" [(ngModel)]="form.amount" name="amount" required min="1" />
          </div>
          <div class="field">
            <label>Method</label>
            <select class="input" [(ngModel)]="form.method" name="method" (change)="loadCryptoAddresses()">
              <option value="bank_transfer">Bank Transfer</option>
              <option value="crypto_usdt">Crypto (USDT)</option>
              <option value="card">Credit / Debit Card</option>
            </select>
          </div>
          <div class="crypto-info" *ngIf="form.method === 'crypto_usdt'">
            <label>Deposit to crypto address</label>
            <select class="input mb-1" [(ngModel)]="selectedNetwork" name="network">
              <option *ngFor="let net of cryptoNetworks" [value]="net">{{ net }}</option>
            </select>
            <div class="address-row" *ngIf="cryptoAddresses[selectedNetwork]">
              <code class="address mono">{{ cryptoAddresses[selectedNetwork] }}</code>
              <button type="button" class="btn btn-xs btn-outline" (click)="copyAddress()">Copy</button>
            </div>
            <p class="muted small" *ngIf="!cryptoAddresses[selectedNetwork]">No deposit address configured for this network yet.</p>
            <p class="note small">After submitting, transfer to the address above and your deposit will be credited once confirmed.</p>
          </div>
          <button class="btn btn-primary" type="submit" [disabled]="submitting">
            {{ submitting ? 'Submitting...' : 'Submit deposit' }}
          </button>
        </form>
        <p class="muted small mt-2">Deposits are reviewed by an administrator before being credited to your wallet.</p>
      </div>

      <div class="card">
        <h3 class="section-title mb-2">Deposit History</h3>
        <table class="table">
          <thead><tr><th>Reference</th><th>Amount</th><th>Method</th><th>Status</th><th>Date</th></tr></thead>
          <tbody>
            <tr *ngFor="let d of deposits">
              <td class="mono small">{{ d.reference }}</td>
              <td class="mono">{{ api.money(d.amount) }}</td>
              <td class="small">{{ d.method }}</td>
              <td><span class="badge" [ngClass]="'badge-' + statusClass(d.status)">{{ d.status }}</span></td>
              <td class="small">{{ d.created_at | date: 'mediumDate' }}</td>
            </tr>
            <tr *ngIf="deposits.length === 0"><td colspan="5" class="empty">No deposits yet.</td></tr>
          </tbody>
        </table>
      </div>
    </div>
  `,
  styles: [`
    .page-title { font-size: 20px; font-weight: 800; }
    .section-title { font-size: 15px; font-weight: 700; }
    .crypto-info { border: 1px solid var(--card-border, #334155); border-radius: 10px; padding: 12px; margin: 12px 0; }
    .address-row { display: flex; align-items: center; gap: 8px; }
    .address {
      flex: 1; font-size: 13px; word-break: break-all; padding: 8px 10px;
      background: rgba(100, 116, 139, 0.1); border-radius: 8px; display: block;
    }
    .note { color: var(--text-muted, #94a3b8); }
  `],
})
export class DepositsComponent {
  api = inject(ApiService);
  private toast = inject(ToastService);

  form = { amount: null as number | null, method: 'bank_transfer' };
  deposits: Deposit[] = [];
  submitting = false;
  cryptoAddresses: Record<string, string> = {};
  cryptoNetworks: string[] = ['BTC', 'ETH', 'USDT'];
  selectedNetwork = 'USDT';

  ngOnInit(): void {
    this.api.get<{ data: Deposit[] }>('/deposits').subscribe((res) => (this.deposits = res.data));
    if (this.form.method === 'crypto_usdt') this.loadCryptoAddresses();
  }

  loadCryptoAddresses(): void {
    this.api.get<{ addresses: Record<string, string> }>('/crypto/addresses').subscribe({
      next: (res) => {
        this.cryptoAddresses = res.addresses ?? {};
        const configured = this.cryptoNetworks.filter((n) => this.cryptoAddresses[n]);
        if (configured.length > 0 && !this.cryptoAddresses[this.selectedNetwork]) {
          this.selectedNetwork = configured[0];
        }
      },
      error: () => undefined,
    });
  }

  async copyAddress(): Promise<void> {
    const addr = this.cryptoAddresses[this.selectedNetwork];
    if (!addr) return;
    try {
      await navigator.clipboard.writeText(addr);
      this.toast.success('Deposit address copied.');
    } catch {
      this.toast.error('Unable to copy address.');
    }
  }

  submit(): void {
    if (!this.form.amount || this.form.amount <= 0) return;
    this.submitting = true;
    const payload: any = { amount: this.form.amount, method: this.form.method };
    if (this.form.method === 'crypto_usdt') payload.network = this.selectedNetwork;

    this.api.post<{ message: string }>('/deposits', payload).subscribe({
      next: (res) => {
        this.toast.success(res.message);
        this.form.amount = null;
        this.submitting = false;
        this.ngOnInit();
      },
      error: (err) => {
        this.submitting = false;
        this.toast.error(err.error?.message ?? 'Deposit failed.');
      },
    });
  }

  statusClass(status: string): string {
    switch (status) {
      case 'completed': return 'success';
      case 'failed': return 'danger';
      default: return 'pending';
    }
  }
}
