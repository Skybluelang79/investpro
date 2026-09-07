import { Component, inject } from '@angular/core';
import { CommonModule } from '@angular/common';
import { FormsModule } from '@angular/forms';
import { ApiService } from '../../core/services/api.service';
import { ToastService } from '../../core/services/toast.service';
import { CryptoAddress } from '../../core/models';

@Component({
  selector: 'app-admin-crypto',
  standalone: true,
  imports: [CommonModule, FormsModule],
  template: `
    <h1 class="page-title mb-2">Crypto Deposit Addresses</h1>
    <p class="muted small mb-2">Manage the wallet addresses users pay into for crypto deposits.</p>

    <div class="card">
      <div *ngIf="addresses.length === 0" class="loading">Loading addresses...</div>
      <table class="table" *ngIf="addresses.length > 0">
        <thead>
          <tr><th>Network</th><th>Address</th><th>Actions</th></tr>
        </thead>
        <tbody>
          <tr *ngFor="let a of addresses">
            <td><strong>{{ a.network }}</strong></td>
            <td>
              <input *ngIf="editingNetwork === a.network" class="input" type="text"
                     [(ngModel)]="editValue" (keyup.enter)="save(a.network)" />
              <span *ngIf="editingNetwork !== a.network" class="mono small">{{ a.address || 'Not set' }}</span>
            </td>
            <td>
              <div class="row-actions">
                <button *ngIf="editingNetwork !== a.network" class="btn btn-xs btn-outline" (click)="startEdit(a)">Edit</button>
                <ng-container *ngIf="editingNetwork === a.network">
                  <button class="btn btn-xs btn-primary" (click)="save(a.network)" [disabled]="savingNet === a.network">
                    {{ savingNet === a.network ? 'Saving...' : 'Save' }}
                  </button>
                  <button class="btn btn-xs btn-outline" (click)="cancelEdit()">Cancel</button>
                </ng-container>
              </div>
            </td>
          </tr>
        </tbody>
      </table>
    </div>
  `,
  styles: [`
    .page-title { font-size: 20px; font-weight: 800; }
    .row-actions { display: flex; gap: 6px; }
    .mono { font-family: ui-monospace, monospace; word-break: break-all; }
  `],
})
export class AdminCryptoComponent {
  private api = inject(ApiService);
  private toast = inject(ToastService);

  addresses: CryptoAddress[] = [];
  editingNetwork: string | null = null;
  editValue = '';
  savingNet: string | null = null;

  ngOnInit(): void {
    this.load();
  }

  load(): void {
    this.api.get<{ addresses: CryptoAddress[] }>('/admin/crypto/addresses').subscribe({
      next: (res) => (this.addresses = res.addresses),
      error: (err) => this.toast.error(err.error?.message ?? 'Failed to load addresses.'),
    });
  }

  startEdit(a: CryptoAddress): void {
    this.editingNetwork = a.network;
    this.editValue = a.address ?? '';
  }

  cancelEdit(): void {
    this.editingNetwork = null;
    this.editValue = '';
    this.savingNet = null;
  }

  save(network: string): void {
    if (!this.editValue.trim()) {
      this.toast.error('Address cannot be empty.');
      return;
    }
    this.savingNet = network;
    this.api.put<{ message: string }>(`/admin/crypto/addresses/${network.toLowerCase()}`, { address: this.editValue.trim() }).subscribe({
      next: (res) => {
        this.toast.success(res.message);
        this.cancelEdit();
        this.load();
      },
      error: (err) => {
        this.savingNet = null;
        this.toast.error(err.error?.message ?? 'Save failed.');
      },
    });
  }
}