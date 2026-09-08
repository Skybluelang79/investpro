import { Component, inject } from '@angular/core';
import { CommonModule } from '@angular/common';
import { FormsModule } from '@angular/forms';
import { ApiService } from '../../core/services/api.service';
import { ToastService } from '../../core/services/toast.service';

@Component({
  selector: 'app-admin-system',
  standalone: true,
  imports: [CommonModule, FormsModule],
  template: `
    <h1 class="page-title mb-2">System Settings</h1>

    <div class="grid-2">
      <div class="card mb-2">
        <h3 class="section-title mb-2">General Settings</h3>
        <form (ngSubmit)="save()">
          <div class="field">
            <label class="toggle-label">
              <input type="checkbox" [(ngModel)]="form.maintenance_mode" name="maintenance_mode" />
              Maintenance mode
            </label>
          </div>
          <div class="field">
            <label>Maintenance message</label>
            <textarea class="input" rows="3" [(ngModel)]="form.maintenance_message" name="maintenance_message"></textarea>
          </div>
          <div class="field">
            <label>Auto-approve withdrawals up to ($)</label>
            <input class="input" type="number" [(ngModel)]="form.auto_approve_max" name="auto_approve_max" />
          </div>
          <div class="field">
            <label>Default withdrawal fee (%)</label>
            <input class="input" type="number" step="0.01" [(ngModel)]="form.withdrawal_fee_percent" name="withdrawal_fee_percent" />
          </div>
          <div class="modal-actions">
            <button type="submit" class="btn btn-primary" [disabled]="saving">{{ saving ? 'Saving...' : 'Save Settings' }}</button>
          </div>
        </form>
      </div>

      <div>
        <div class="card mb-2">
          <h3 class="section-title mb-2">System Health</h3>
          <div class="mb-1">
            <span class="badge" [ngClass]="health?.scheduler_ok ? 'badge-success' : 'badge-danger'">
              {{ health?.scheduler_ok ? 'Scheduler OK' : 'Scheduler issue detected' }}
            </span>
            <span class="badge" [ngClass]="health?.db_ok ? 'badge-success' : 'badge-danger'">Database OK</span>
          </div>
          <div class="muted small" *ngIf="health?.last_activity_at">Last activity: {{ health!.last_activity_at | date: 'medium' }}</div>
          <button class="btn btn-outline btn-sm mt-2" (click)="refreshHealth()">Refresh health</button>
        </div>

        <div class="card">
          <h3 class="section-title mb-2">Database Backup</h3>
          <p class="muted small mb-2">Backups are also scheduled automatically every night at 02:00.</p>
          <button class="btn btn-primary" (click)="backup()" [disabled]="backingUp">{{ backingUp ? 'Backing up...' : 'Run backup now' }}</button>
        </div>
      </div>
    </div>
  `,
  styles: [`
    .page-title { font-size: 20px; font-weight: 800; }
    .section-title { font-size: 15px; font-weight: 700; }
    .modal-actions { display: flex; justify-content: flex-end; gap: 10px; margin-top: 12px; }
    .toggle-label { display: flex; align-items: center; gap: 8px; cursor: pointer; font-size: 14px; }
    .toggle-label input[type="checkbox"] { width: 16px; height: 16px; accent-color: var(--primary, #6c5ce7); }
    .grid-2 { display: grid; grid-template-columns: 1fr 1fr; gap: 16px; }
    @media (max-width: 900px) { .grid-2 { grid-template-columns: 1fr; } }
  `],
})
export class AdminSystemComponent {
  private api = inject(ApiService);
  private toast = inject(ToastService);

  form: {
    maintenance_mode: boolean;
    maintenance_message: string;
    auto_approve_max: number;
    withdrawal_fee_percent: number;
  } = { maintenance_mode: false, maintenance_message: '', auto_approve_max: 500, withdrawal_fee_percent: 1 };

  saving = false;
  backingUp = false;
  health: { scheduler_ok: boolean; db_ok: boolean; last_activity_at?: string } | null = null;

  ngOnInit(): void {
    this.load();
    this.refreshHealth();
  }

  load(): void {
    this.api.get<any>('/admin/system/settings').subscribe({
      next: (res) => {
        this.form = {
          maintenance_mode: !!res.maintenance_mode,
          maintenance_message: res.maintenance_message ?? '',
          auto_approve_max: Number(res.auto_approve_max ?? 500),
          withdrawal_fee_percent: Number(res.withdrawal_fee_percent ?? 1),
        };
      },
      error: (err) => this.toast.error(err.error?.message ?? 'Failed to load settings.'),
    });
  }

  save(): void {
    this.saving = true;
    this.api.put<{ message: string }>('/admin/system/settings', this.form).subscribe({
      next: (res) => {
        this.toast.success(res.message);
        this.saving = false;
      },
      error: (err) => { this.saving = false; this.toast.error(err.error?.message ?? 'Save failed.'); },
    });
  }

  refreshHealth(): void {
    this.api.get<any>('/admin/system/health').subscribe({
      next: (res) => (this.health = res),
      error: () => this.toast.error('Could not fetch system health.'),
    });
  }

  backup(): void {
    this.backingUp = true;
    this.api.post<{ message: string }>('/admin/system/backup').subscribe({
      next: (res) => {
        this.toast.success(res.message);
        this.backingUp = false;
      },
      error: (err) => { this.backingUp = false; this.toast.error(err.error?.message ?? 'Backup failed.'); },
    });
  }
}