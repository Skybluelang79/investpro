import { Component, inject } from '@angular/core';
import { CommonModule } from '@angular/common';
import { FormsModule } from '@angular/forms';
import { ApiService } from '../../core/services/api.service';
import { ToastService } from '../../core/services/toast.service';

interface NotificationPreferences {
  email_deposit_confirmed: boolean;
  email_withdrawal_approved: boolean;
  email_withdrawal_rejected: boolean;
  email_kyc_approved: boolean;
  email_kyc_rejected: boolean;
  email_investment_matured: boolean;
  email_referral_commission: boolean;
  email_notification_digest: boolean;
  push_notifications: boolean;
}

@Component({
  selector: 'app-notification-preferences',
  standalone: true,
  imports: [CommonModule, FormsModule],
  template: `
    <h1 class="page-title mb-2">Notification Preferences</h1>

    <div *ngIf="loading" class="loading">Loading...</div>

    <div class="card" *ngIf="!loading">
      <h3 class="section-title mb-2">Email Notifications</h3>

      <div class="pref-row" *ngFor="let item of prefItems">
        <span class="pref-label">{{ item.label }}</span>
        <label class="toggle">
          <input type="checkbox" [(ngModel)]="prefs[item.key]" (change)="onToggle()" />
          <span class="toggle-slider"></span>
        </label>
      </div>

      <button class="btn btn-primary mt-2" type="button" (click)="save()" [disabled]="saving">
        {{ saving ? 'Saving...' : 'Save Preferences' }}
      </button>
    </div>
  `,
  styles: [`
    .page-title { font-size: 20px; font-weight: 800; }
    .section-title { font-size: 15px; font-weight: 700; }
    .pref-row {
      display: flex; justify-content: space-between; align-items: center;
      padding: 14px 0;
      border-bottom: 1px solid var(--card-border);
    }
    .pref-row:last-of-type { border-bottom: none; }
    .pref-label { font-weight: 500; font-size: 14px; }
    .toggle {
      position: relative; display: inline-block; width: 44px; height: 24px;
    }
    .toggle input { opacity: 0; width: 0; height: 0; }
    .toggle-slider {
      position: absolute; cursor: pointer; inset: 0;
      background: var(--bg-soft); border: 1px solid var(--card-border);
      border-radius: 24px; transition: .2s;
    }
    .toggle-slider:before {
      content: ''; position: absolute;
      height: 18px; width: 18px; left: 2px; bottom: 2px;
      background: var(--text-muted); border-radius: 50%; transition: .2s;
    }
    .toggle input:checked + .toggle-slider { background: var(--primary); border-color: var(--primary); }
    .toggle input:checked + .toggle-slider:before { transform: translateX(20px); background: #fff; }
  `],
})
export class NotificationPreferencesComponent {
  private api = inject(ApiService);
  private toast = inject(ToastService);

  loading = true;
  saving = false;
  prefs: NotificationPreferences = {
    email_deposit_confirmed: true,
    email_withdrawal_approved: true,
    email_withdrawal_rejected: true,
    email_kyc_approved: true,
    email_kyc_rejected: true,
    email_investment_matured: true,
    email_referral_commission: true,
    email_notification_digest: false,
    push_notifications: true,
  };

  prefItems = [
    { key: 'email_deposit_confirmed' as const, label: 'Deposit confirmed' },
    { key: 'email_withdrawal_approved' as const, label: 'Withdrawal approved' },
    { key: 'email_withdrawal_rejected' as const, label: 'Withdrawal rejected' },
    { key: 'email_kyc_approved' as const, label: 'KYC approved' },
    { key: 'email_kyc_rejected' as const, label: 'KYC rejected' },
    { key: 'email_investment_matured' as const, label: 'Investment matured' },
    { key: 'email_referral_commission' as const, label: 'Referral commission earned' },
    { key: 'email_notification_digest' as const, label: 'Notification digest (weekly)' },
    { key: 'push_notifications' as const, label: 'Push notifications' },
  ];

  ngOnInit(): void {
    this.api.get<{ preferences: NotificationPreferences }>('/notification-preferences').subscribe({
      next: (res) => {
        this.prefs = { ...this.prefs, ...res.preferences };
        this.loading = false;
      },
      error: () => (this.loading = false),
    });
  }

  onToggle(): void {}

  save(): void {
    this.saving = true;
    this.api.put<{ message: string; preferences: NotificationPreferences }>('/notification-preferences', { preferences: this.prefs }).subscribe({
      next: (res) => {
        this.toast.success(res.message);
        this.saving = false;
      },
      error: (err) => {
        this.saving = false;
        this.toast.error(err.error?.message ?? 'Failed to save preferences.');
      },
    });
  }
}
