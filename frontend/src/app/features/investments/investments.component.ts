import { Component, inject } from '@angular/core';
import { CommonModule } from '@angular/common';
import { FormsModule } from '@angular/forms';
import { ApiService } from '../../core/services/api.service';
import { ToastService } from '../../core/services/toast.service';
import { Investment, InvestmentPlan } from '../../core/models';

@Component({
  selector: 'app-investments',
  standalone: true,
  imports: [CommonModule, FormsModule],
  template: `
    <h1 class="page-title mb-2">Investment Plans</h1>

    <div *ngIf="!plans" class="loading">Loading plans...</div>

    <div class="grid-3" *ngIf="plans">
      <div class="card plan-card" *ngFor="let plan of plans">
        <div class="plan-head">
          <h3>{{ plan.name }}</h3>
          <span *ngIf="plan.badge" class="badge badge-info">{{ plan.badge }}</span>
        </div>
        <p class="muted small">{{ plan.description }}</p>
        <div class="plan-meta">
          <div><span class="muted small">Min</span><div class="mono">{{ api.money(plan.min_amount) }}</div></div>
          <div><span class="muted small">Max</span><div class="mono">{{ plan.max_amount ? api.money(plan.max_amount) : 'Unlimited' }}</div></div>
          <div><span class="muted small">Rate/day</span><div class="mono percent-up">{{ plan.interest_rate }}%</div></div>
          <div><span class="muted small">Duration</span><div class="mono">{{ plan.duration_days }} days</div></div>
        </div>
        <button class="btn btn-primary btn-block" (click)="select(plan)">Invest now</button>
      </div>
    </div>

    <div class="mt-3">
      <h2 class="page-title mb-2">My Investments</h2>
      <div class="card" *ngIf="investments">
        <table class="table">
          <thead>
            <tr><th>Reference</th><th>Plan</th><th>Amount</th><th>Value</th><th>Profit</th><th>Status</th><th>Ends</th></tr>
          </thead>
          <tbody>
            <ng-container *ngFor="let inv of investments.data">
              <tr>
                <td class="mono small">{{ inv.reference }}</td>
                <td>{{ inv.plan?.name }}</td>
                <td class="mono">{{ api.money(inv.amount) }}</td>
                <td class="mono">{{ api.money(inv.current_value) }}</td>
                <td class="mono percent-up">+{{ api.money(inv.total_profit) }}</td>
                <td><span class="badge" [ngClass]="'badge-' + badgeClass(inv.status)">{{ inv.status }}</span></td>
                <td class="small">{{ inv.ends_at ? (inv.ends_at | date: 'mediumDate') : '-' }}</td>
                <td>
                  <div class="row-actions" *ngIf="inv.status === 'active'">
                    <button class="btn btn-xs btn-outline" (click)="topUp(inv)">Top up</button>
                    <button class="btn btn-xs btn-danger" (click)="cancelInvestment(inv)">Cancel</button>
                  </div>
                </td>
              </tr>
              <tr *ngIf="inv.status === 'active'" class="progress-row">
                <td colspan="8">
                  <div class="progress-bar">
                    <div class="progress-fill" [style.width.%]="getProgress(inv)"></div>
                  </div>
                  <div class="muted small">{{ getDaysRemaining(inv) }} days remaining</div>
                </td>
              </tr>
            </ng-container>
            <tr *ngIf="investments.data.length === 0"><td colspan="8" class="empty">No investments yet.</td></tr>
          </tbody>
        </table>
      </div>
    </div>

    <div class="modal-backdrop" *ngIf="selected">
      <div class="modal card">
        <h3>Invest in {{ selected.name }}</h3>
        <p class="muted small mb-2">{{ selected.interest_rate }}% daily &middot; {{ selected.duration_days }} days</p>

        <div class="field">
          <label>Amount ({{ selected.min_amount | currency: 'USD' }} minimum)</label>
          <input class="input mono" type="number" [(ngModel)]="amount" name="amount" min="0" />
        </div>

        <div class="modal-actions">
          <button class="btn btn-outline" (click)="selected = null">Cancel</button>
          <button class="btn btn-primary" (click)="invest()" [disabled]="!amount || amount <= 0 || saving">
            {{ saving ? 'Investing...' : 'Confirm investment' }}
          </button>
        </div>
      </div>
    </div>

    <div class="modal-backdrop" *ngIf="topUpTarget">
      <div class="modal card">
        <h3>Top up {{ topUpTarget.reference }}</h3>
        <p class="muted small mb-2">{{ topUpTarget.plan?.name }} &middot; current daily profit {{ api.money(topUpTarget.daily_profit) }}</p>

        <div class="field">
          <label>Additional amount</label>
          <input class="input mono" type="number" [(ngModel)]="topUpAmount" name="topUpAmount" min="1" />
        </div>

        <div class="modal-actions">
          <button class="btn btn-outline" (click)="topUpTarget = null; topUpAmount = null">Cancel</button>
          <button class="btn btn-primary" (click)="confirmTopUp()" [disabled]="!topUpAmount || topUpAmount <= 0 || toppingUp">
            {{ toppingUp ? 'Topping up...' : 'Confirm top up' }}
          </button>
        </div>
      </div>
    </div>
  `,
  styles: [`
    .page-title { font-size: 20px; font-weight: 800; }
    .plan-card { display: flex; flex-direction: column; gap: 12px; }
    .plan-head { display: flex; justify-content: space-between; align-items: center; }
    .plan-head h3 { font-size: 16px; }
    .plan-meta { display: grid; grid-template-columns: 1fr 1fr; gap: 10px; background: var(--bg); border-radius: 10px; padding: 12px; }
    .btn-block { width: 100%; }
    .modal-backdrop { position: fixed; inset: 0; background: rgba(0,0,0,.6); display: flex; align-items: center; justify-content: center; z-index: 50; padding: 20px; }
    .modal { width: 100%; max-width: 380px; }
    .modal-actions { display: flex; justify-content: flex-end; gap: 10px; margin-top: 8px; }
    .row-actions { display: flex; gap: 6px; }
    .progress-row td { padding-top: 0; }
    .progress-bar { height: 6px; background: var(--bg-soft, #1e293b); border-radius: 3px; overflow: hidden; margin: 8px 0 4px; }
    .progress-fill { height: 100%; background: var(--primary, #6c5ce7); border-radius: 3px; transition: width 0.3s; }
  `],
})
export class InvestmentsComponent {
  api = inject(ApiService);
  private toast = inject(ToastService);

  plans?: InvestmentPlan[];
  investments?: { data: Investment[] };
  selected?: InvestmentPlan | null;
  amount: number | null = null;
  saving = false;
  topUpTarget?: Investment | null;
  topUpAmount: number | null = null;
  toppingUp = false;

  ngOnInit(): void {
    this.api.get<{ plans: InvestmentPlan[] }>('/plans').subscribe((res) => (this.plans = res.plans));
    this.api.get<{ data: Investment[] }>('/investments').subscribe((res) => (this.investments = res));
  }

  select(plan: InvestmentPlan): void {
    this.selected = plan;
    this.amount = plan.min_amount;
  }

  invest(): void {
    if (!this.selected || !this.amount) return;
    this.saving = true;

    this.api.post<{ message: string }>('/investments', { plan_id: this.selected.id, amount: this.amount }).subscribe({
      next: (res) => {
        this.toast.success(res.message);
        this.selected = null;
        this.saving = false;
        this.ngOnInit();
      },
      error: (err) => {
        this.saving = false;
        this.toast.error(err.error?.message ?? 'Investment failed.');
      },
    });
  }

  badgeClass(status: string): string {
    switch (status) {
      case 'active': return 'info';
      case 'completed': return 'success';
      default: return 'danger';
    }
  }

  topUp(inv: Investment): void {
    this.topUpTarget = inv;
    this.topUpAmount = null;
  }

  confirmTopUp(): void {
    if (!this.topUpTarget || !this.topUpAmount || this.topUpAmount <= 0) return;
    this.toppingUp = true;
    this.api.post<{ message: string }>(`/investments/${this.topUpTarget.id}/top-up`, { amount: this.topUpAmount }).subscribe({
      next: (res) => {
        this.toast.success(res.message);
        this.topUpTarget = null;
        this.topUpAmount = null;
        this.toppingUp = false;
        this.ngOnInit();
      },
      error: (err) => { this.toppingUp = false; this.toast.error(err.error?.message ?? 'Top-up failed.'); },
    });
  }

  cancelInvestment(inv: Investment): void {
    if (!confirm('Are you sure you want to cancel this investment? Funds will be returned to your wallet.')) return;
    this.api.post<{ message: string }>(`/investments/${inv.id}/cancel`).subscribe({
      next: (res) => { this.toast.success(res.message); this.ngOnInit(); },
      error: (err) => this.toast.error(err.error?.message ?? 'Failed to cancel investment.'),
    });
  }

  getProgress(inv: Investment): number {
    const start = new Date(inv.starts_at ?? 0).getTime();
    const now = Date.now();
    const duration = (inv.plan?.duration_days ?? 30) * 86400000;
    return Math.min(100, ((now - start) / duration) * 100);
  }

  getDaysRemaining(inv: Investment): number {
    const start = new Date(inv.starts_at ?? 0).getTime();
    const now = Date.now();
    const duration = (inv.plan?.duration_days ?? 30) * 86400000;
    return Math.max(0, Math.ceil((duration - (now - start)) / 86400000));
  }
}
