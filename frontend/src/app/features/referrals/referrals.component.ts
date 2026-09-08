import { Component, inject, OnInit } from '@angular/core';
import { CommonModule } from '@angular/common';
import { FormsModule } from '@angular/forms';
import { ApiService } from '../../core/services/api.service';
import { ToastService } from '../../core/services/toast.service';
import { DashboardData, ReferralData } from '../../core/models';

@Component({
  selector: 'app-referrals',
  standalone: true,
  imports: [CommonModule, FormsModule],
  template: `
    <div class="page-head mb-2">
      <div>
        <h1 class="page-title">Referral Dashboard</h1>
        <div class="muted small">Invite friends and earn bonus rewards</div>
      </div>
    </div>

    <div class="grid-4 mb-2">
      <div class="card stat">
        <div class="stat-label muted">Total Referrals</div>
        <div class="stat-value">{{ referralsCount }}</div>
      </div>
      <div class="card stat">
        <div class="stat-label muted">Total Bonus Earned</div>
        <div class="stat-value mono">{{ api.money(bonusEarned) }}</div>
      </div>
      <div class="card stat">
        <div class="stat-label muted">Referral Tier</div>
        <div class="stat-value" style="text-transform: capitalize;">{{ referralTier ?? '-' }}</div>
      </div>
      <div class="card stat">
        <div class="stat-label muted">Deposit Commission</div>
        <div class="stat-value mono">{{ referralCommissionPercent ?? 0 }}%</div>
      </div>
    </div>

    <div class="grid-2 mb-2">
      <div class="card promo">
        <div class="stat-label muted mb-1">Your Referral Code</div>
        <div class="code-display mono">{{ referralCode ?? 'Not available' }}</div>
        <button class="btn btn-primary btn-sm mt-2 full-width" type="button" (click)="copyCode()" [disabled]="!referralCode">
          Copy Code
        </button>
      </div>
      <div class="card promo">
        <div class="stat-label muted mb-1">Share Link</div>
        <div class="link-box">{{ shareLink }}</div>
        <button class="btn btn-primary btn-sm mt-2 full-width" type="button" (click)="copyLink()" [disabled]="!referralCode">
          Copy Link
        </button>
      </div>
    </div>

    <div class="card mb-2" *ngIf="referralTier">
      <h3 class="section-title">Your Referral Tier</h3>
      <div class="tier-badge" [ngClass]="tierClass">{{ referralTier | titlecase }}</div>
      <div class="progress-bar">
        <div class="progress-fill" [style.width.%]="tierProgress"></div>
      </div>
      <div class="muted small">{{ nextTier ? 'Earn ' + api.money(nextTierThreshold - bonusEarned) + ' in commissions to reach the next tier (' + (nextTier | titlecase) + ')' : 'You are at the highest tier!' }}</div>
    </div>

    <div class="card mb-2" *ngIf="chartData.length > 0">
      <div class="stat-label muted mb-2">Referral Activity (Last 6 Months)</div>
      <div class="bar-chart">
        <div class="bar-group" *ngFor="let point of chartData">
          <div class="bars">
            <div class="bar bar-referrals" [style.height.%]="barHeight(point.referrals)" [title]="point.referrals + ' referrals'"></div>
            <div class="bar bar-bonus" [style.height.%]="barHeight(point.bonus)" [title]="api.money(point.bonus) + ' bonus'"></div>
          </div>
          <div class="bar-label muted small">{{ point.month }}</div>
        </div>
      </div>
      <div class="legend small mt-2">
        <span><i class="dot green"></i> Referrals</span>
        <span><i class="dot blue"></i> Bonus earned</span>
      </div>
    </div>

    <div class="card" *ngIf="recentReferrals.length > 0">
      <div class="stat-label muted mb-2">Recent Referrals</div>
      <table class="table">
        <thead>
          <tr><th>Name</th><th>Email</th><th>Joined</th></tr>
        </thead>
        <tbody>
          <tr *ngFor="let ref of recentReferrals">
            <td class="small">{{ ref.name }}</td>
            <td class="small">{{ ref.email }}</td>
            <td class="small">{{ ref.created_at | date: 'medium' }}</td>
          </tr>
        </tbody>
      </table>
    </div>
  `,
  styles: [`
    .page-head { display: flex; justify-content: space-between; align-items: center; gap: 12px; flex-wrap: wrap; }
    .page-title { font-size: 20px; font-weight: 800; }
    .promo { padding: 20px; }
    .code-display { font-size: 22px; font-weight: 700; padding: 12px 0; }
    .link-box {
      background: rgba(100, 116, 139, 0.08); border: 1px solid rgba(148, 163, 184, 0.3);
      padding: 10px 12px; border-radius: 10px; word-break: break-all; font-size: 13px;
      max-height: 60px; overflow-y: auto;
    }
    .full-width { width: 100%; }
    .bar-chart {
      display: flex; gap: 12px; align-items: flex-end; height: 160px; padding-top: 10px;
    }
    .bar-group { flex: 1; display: flex; flex-direction: column; align-items: center; height: 100%; justify-content: flex-end; }
    .bars { display: flex; gap: 4px; align-items: flex-end; height: 130px; }
    .bar {
      width: 20px; min-height: 4px; border-radius: 4px 4px 0 0; transition: height 0.3s ease;
    }
    .bar-referrals { background: #22c55e; }
    .bar-bonus { background: #38bdf8; }
    .bar-label { margin-top: 6px; text-align: center; }
    .legend { display: flex; gap: 16px; }
    .dot { display: inline-block; width: 10px; height: 10px; border-radius: 50%; margin-right: 6px; }
    .dot.green { background: #22c55e; }
    .dot.blue { background: #38bdf8; }
    .section-title { font-size: 15px; font-weight: 700; margin-bottom: 8px; }
    .tier-badge {
      display: inline-block; padding: 6px 14px; border-radius: 20px; font-weight: 700; font-size: 14px; margin-bottom: 12px;
      text-transform: capitalize;
    }
    .tier-badge.bronze { background: #7c5c3a; color: #fff; }
    .tier-badge.silver { background: #a8a8a8; color: #fff; }
    .tier-badge.gold { background: #f59e0b; color: #fff; }
    .tier-badge.platinum { background: #10b981; color: #fff; }
    .tier-badge.diamond { background: #6366f1; color: #fff; }
    .progress-bar { height: 8px; background: var(--bg-soft, #1e293b); border-radius: 4px; overflow: hidden; margin: 0 0 8px; }
    .progress-fill { height: 100%; background: linear-gradient(90deg, #667eea, #764ba2); border-radius: 4px; transition: width 0.3s; }
  `],
})
export class ReferralsComponent implements OnInit {
  api = inject(ApiService);
  private toast = inject(ToastService);

  referralCode: string | null = null;
  shareLink = '';
  referralsCount = 0;
  bonusEarned = 0;
  referralTier: string | null = null;
  referralCommissionPercent: number | null = null;
  chartData: { month: string; referrals: number; bonus: number }[] = [];
  recentReferrals: { name: string; email: string; created_at?: string }[] = [];
  private maxChartValue = 1;

  private readonly TIERS: { name: string; threshold: number }[] = [
    { name: 'bronze', threshold: 0 },
    { name: 'silver', threshold: 100 },
    { name: 'gold', threshold: 500 },
    { name: 'platinum', threshold: 2000 },
    { name: 'diamond', threshold: 10000 },
  ];

  ngOnInit(): void {
    this.api.get<ReferralData>('/referrals').subscribe({
      next: (res) => {
        this.referralCode = res.referral_code ?? null;
        this.referralsCount = res.referrals_count;
        this.bonusEarned = res.commissions_total ?? 0;
        this.referralTier = res.referral_tier ?? null;
        this.referralCommissionPercent = res.referral_commission_percent ?? 0;
        this.recentReferrals = res.referrals ?? [];
        this.shareLink = this.referralCode
          ? `${window.location.origin}/auth/register?referral=${this.referralCode}`
          : '';
      },
      error: () => this.toast.error('Failed to load referral data.'),
    });

    this.api.get<DashboardData>('/dashboard').subscribe({
      next: (res) => {
        this.chartData = res.referral_chart ?? [];
        if (this.chartData.length > 0) {
          this.maxChartValue = Math.max(
            ...this.chartData.map((c) => Math.max(c.referrals, c.bonus)),
            1,
          );
        }
      },
      error: () => undefined,
    });
  }

  barHeight(value: number): number {
    return Math.max((value / this.maxChartValue) * 100, 3);
  }

  get tierClass(): string {
    const tier = (this.referralTier ?? '').toLowerCase();
    return this.TIERS.some((t) => t.name === tier) ? tier : 'bronze';
  }

  get nextTier(): string | null {
    for (const tier of this.TIERS) {
      if (tier.threshold > this.bonusEarned) {
        return tier.name;
      }
    }
    return null;
  }

  get nextTierThreshold(): number {
    const next = this.TIERS.find((t) => t.name === this.nextTier);
    return next ? next.threshold : this.bonusEarned;
  }

  get tierProgress(): number {
    const currentThreshold = [...this.TIERS].reverse().find((t) => t.threshold <= this.bonusEarned)?.threshold ?? 0;
    const max = this.nextTier ? this.nextTierThreshold : currentThreshold;
    if (!this.nextTier) return 100;
    const span = max - currentThreshold;
    if (span <= 0) return 100;
    return Math.min(100, Math.max(0, ((this.bonusEarned - currentThreshold) / span) * 100));
  }

  async copyCode(): Promise<void> {
    if (!this.referralCode) {
      this.toast.error('Referral code is not available.');
      return;
    }
    try {
      await navigator.clipboard.writeText(this.referralCode);
      this.toast.success('Referral code copied to clipboard.');
    } catch {
      this.toast.error('Unable to copy referral code.');
    }
  }

  async copyLink(): Promise<void> {
    if (!this.shareLink) {
      this.toast.error('Referral link is not available.');
      return;
    }
    try {
      await navigator.clipboard.writeText(this.shareLink);
      this.toast.success('Referral link copied to clipboard.');
    } catch {
      this.toast.error('Unable to copy referral link.');
    }
  }
}
