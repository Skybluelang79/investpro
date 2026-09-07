import { Component, inject } from '@angular/core';
import { CommonModule } from '@angular/common';
import { FormsModule } from '@angular/forms';
import { ApiService } from '../../core/services/api.service';
import { ToastService } from '../../core/services/toast.service';
import { Investment, MarketplaceListing } from '../../core/models';

@Component({
  selector: 'app-marketplace',
  standalone: true,
  imports: [CommonModule, FormsModule],
  template: `
    <div class="page-head mb-2">
      <div>
        <h1 class="page-title">Investment Marketplace</h1>
        <div class="muted small">Buy and sell active investment positions</div>
      </div>
      <button class="btn btn-outline" (click)="showSellForm = !showSellForm">+ Sell an investment</button>
    </div>

    <div *ngIf="!listings" class="loading">Loading marketplace...</div>

    <ng-container *ngIf="listings">
      <h3 class="section-title mb-1">Available positions</h3>
      <div class="card mb-2">
        <table class="table">
          <thead>
            <tr><th>Plan</th><th>Reference</th><th>Current value</th><th>Asking price</th><th>Seller</th><th></th></tr>
          </thead>
          <tbody>
            <tr *ngFor="let listing of listings.data">
              <td><strong>{{ listing.investment?.plan?.name }}</strong></td>
              <td class="mono small">{{ listing.investment?.reference }}</td>
              <td class="mono">{{ api.money(listing.current_value) }}</td>
              <td class="mono percent-up">{{ api.money(listing.asking_price) }}</td>
              <td class="small">{{ listing.seller?.name }}</td>
              <td>
                <button class="btn btn-sm btn-primary" (click)="buy(listing)">Buy</button>
              </td>
            </tr>
            <tr *ngIf="listings.data.length === 0"><td colspan="6" class="empty">No positions listed for sale.</td></tr>
          </tbody>
        </table>
      </div>

      <div class="card mb-2 mt-2" *ngIf="showSellForm">
        <h3 class="section-title mb-2">List an investment for sale</h3>
        <form (ngSubmit)="sell()">
          <div class="grid-2">
            <div class="field">
              <label>Investment</label>
              <select class="input" [(ngModel)]="sellInvestmentId" name="investment_id">
                <option *ngFor="let inv of myInvestments" [value]="inv.id">{{ inv.reference }} — {{ inv.plan?.name }} ({{ api.money(inv.current_value) }})</option>
              </select>
            </div>
            <div class="field">
              <label>Asking price</label>
              <input class="input mono" type="number" [(ngModel)]="askingPrice" name="asking_price" required min="1" />
            </div>
          </div>
          <div class="modal-actions">
            <button type="button" class="btn btn-outline" (click)="showSellForm = false">Cancel</button>
            <button type="submit" class="btn btn-primary" [disabled]="!selling && (!sellInvestmentId || !askingPrice || askingPrice <= 0)">{{ selling ? 'Selling...' : 'List for sale' }}</button>
          </div>
        </form>
      </div>

      <h3 class="section-title mb-1 mt-3">My listings</h3>
      <div class="card">
        <table class="table">
          <thead>
            <tr><th>Reference</th><th>Asking price</th><th>Status</th><th></th></tr>
          </thead>
          <tbody>
            <tr *ngFor="let l of myListings">
              <td class="mono small">{{ l.investment?.reference }}</td>
              <td class="mono">{{ api.money(l.asking_price) }}</td>
              <td><span class="badge" [ngClass]="l.status === 'active' ? 'badge-info' : (l.status === 'sold' ? 'badge-success' : 'badge-muted')">{{ l.status }}</span></td>
              <td><button *ngIf="l.status === 'active'" class="btn btn-xs btn-danger" (click)="cancelListing(l)">Cancel</button></td>
            </tr>
            <tr *ngIf="myListings.length === 0"><td colspan="4" class="empty">You have no listings.</td></tr>
          </tbody>
        </table>
      </div>
    </ng-container>
  `,
  styles: [`
    .page-head { display: flex; justify-content: space-between; align-items: center; gap: 12px; flex-wrap: wrap; }
    .page-title { font-size: 20px; font-weight: 800; }
    .section-title { font-size: 15px; font-weight: 700; }
    .modal-actions { display: flex; justify-content: flex-end; gap: 10px; margin-top: 12px; }
  `],
})
export class MarketplaceComponent {
  api = inject(ApiService);
  private toast = inject(ToastService);

  listings?: { data: MarketplaceListing[] };
  myListings: MarketplaceListing[] = [];
  myInvestments: Investment[] = [];
  showSellForm = false;
  sellInvestmentId: number | null = null;
  askingPrice: number | null = null;
  selling = false;

  ngOnInit(): void {
    this.api.get<{ data: MarketplaceListing[] }>('/marketplace').subscribe((res) => (this.listings = res));
    this.api.get<{ listings: MarketplaceListing[] }>('/marketplace/mine').subscribe((res) => (this.myListings = res.listings));
    this.api.get<{ data: Investment[] }>('/investments?per_page=100').subscribe((res) => (this.myInvestments = res.data.filter((i) => i.status === 'active')));
  }

  buy(listing: MarketplaceListing): void {
    if (!confirm(`Buy this investment for ${this.api.money(listing.asking_price)}?`)) return;
    this.api.post<{ message: string }>(`/marketplace/${listing.id}/buy`).subscribe({
      next: (res) => { this.toast.success(res.message); this.ngOnInit(); },
      error: (err) => this.toast.error(err.error?.message ?? 'Purchase failed.'),
    });
  }

  sell(): void {
    if (!this.sellInvestmentId || !this.askingPrice || this.askingPrice <= 0) return;
    this.selling = true;
    this.api.post<{ message: string }>('/marketplace', { investment_id: this.sellInvestmentId, asking_price: this.askingPrice }).subscribe({
      next: (res) => {
        this.toast.success(res.message);
        this.selling = false;
        this.showSellForm = false;
        this.askingPrice = null;
        this.ngOnInit();
      },
      error: (err) => { this.selling = false; this.toast.error(err.error?.message ?? 'Listing failed.'); },
    });
  }

  cancelListing(l: MarketplaceListing): void {
    this.api.post<{ message: string }>(`/marketplace/${l.id}/cancel`).subscribe({
      next: (res) => { this.toast.success(res.message); this.ngOnInit(); },
      error: (err) => this.toast.error(err.error?.message ?? 'Failed to cancel listing.'),
    });
  }
}