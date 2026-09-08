import { Component, inject } from '@angular/core';
import { CommonModule } from '@angular/common';
import { FormsModule } from '@angular/forms';
import { ApiService } from '../../core/services/api.service';
import { ToastService } from '../../core/services/toast.service';

interface TicketReply {
  id: number;
  message: string;
  is_admin_reply: boolean;
  created_at: string;
}

interface SupportTicket {
  id: number;
  subject: string;
  message: string;
  priority: string;
  status: string;
  replies: TicketReply[];
  created_at: string;
}

@Component({
  selector: 'app-support',
  standalone: true,
  imports: [CommonModule, FormsModule],
  template: `
    <h1 class="page-title mb-2">Support Tickets</h1>

    <div class="card mb-2">
      <h3 class="section-title mb-2">Create a Ticket</h3>
      <form (ngSubmit)="createTicket()">
        <div class="field">
          <label>Subject</label>
          <input class="input" type="text" [(ngModel)]="form.subject" name="subject" required />
        </div>
        <div class="field">
          <label>Priority</label>
          <select class="input" [(ngModel)]="form.priority" name="priority">
            <option value="low">Low</option>
            <option value="medium">Medium</option>
            <option value="high">High</option>
          </select>
        </div>
        <div class="field">
          <label>Message</label>
          <textarea class="input" rows="4" [(ngModel)]="form.message" name="message" required></textarea>
        </div>
        <button class="btn btn-primary" type="submit" [disabled]="submitting">
          {{ submitting ? 'Creating...' : 'Create Ticket' }}
        </button>
      </form>
    </div>

    <div *ngIf="loading" class="loading">Loading...</div>

    <div class="card mb-2" *ngFor="let ticket of tickets" (click)="toggleTicket(ticket)" style="cursor:pointer">
      <div class="info-row">
        <span class="ticket-subject">#{{ ticket.id }} {{ ticket.subject }}</span>
        <span class="badge" [ngClass]="'badge-' + statusClass(ticket.status)">{{ ticket.status }}</span>
      </div>
      <div class="muted small">{{ ticket.priority | uppercase }} &middot; {{ ticket.created_at | date:'medium' }}</div>

      <div *ngIf="expandedId === ticket.id" class="ticket-detail" (click)="$event.stopPropagation()">
        <div class="replies mt-2">
          <div class="reply" *ngFor="let reply of ticket.replies" [class.admin-reply]="reply.is_admin_reply">
            <span class="reply-meta muted small">{{ reply.is_admin_reply ? 'Admin' : 'You' }} &middot; {{ reply.created_at | date:'short' }}</span>
            <p>{{ reply.message }}</p>
          </div>
          <p *ngIf="!ticket.replies?.length" class="muted small">No replies yet.</p>
        </div>

        <div *ngIf="ticket.status !== 'closed'" class="reply-form mt-2">
          <div class="field">
            <label>Reply</label>
            <textarea class="input" rows="3" [(ngModel)]="replyText" name="replyText"></textarea>
          </div>
          <div class="row">
            <button class="btn btn-primary btn-sm" type="button" (click)="sendReply(ticket)" [disabled]="!replyText.trim()">
              Reply
            </button>
            <button class="btn btn-outline btn-sm" type="button" (click)="closeTicket(ticket)">
              Close Ticket
            </button>
          </div>
        </div>
      </div>
    </div>

    <div *ngIf="!loading && !tickets.length" class="card">
      <p class="muted">You have no support tickets yet.</p>
    </div>
  `,
  styles: [`
    .page-title { font-size: 20px; font-weight: 800; }
    .section-title { font-size: 15px; font-weight: 700; }
    .info-row { display: flex; justify-content: space-between; align-items: center; }
    .ticket-subject { font-weight: 600; }
    .ticket-detail { margin-top: 14px; }
    .reply { padding: 10px 0; border-top: 1px solid var(--card-border); }
    .reply-meta { display: block; margin-bottom: 4px; }
    .admin-reply { background: rgba(255,255,255,.02); border-radius: 6px; padding: 10px; }
    .row { display: flex; gap: 10px; }
  `],
})
export class SupportComponent {
  private api = inject(ApiService);
  private toast = inject(ToastService);

  tickets: SupportTicket[] = [];
  loading = true;
  submitting = false;
  expandedId: number | null = null;
  replyText = '';
  form = { subject: '', message: '', priority: 'medium' };

  ngOnInit(): void {
    this.loadTickets();
  }

  loadTickets(): void {
    this.loading = true;
    this.api.get<{ tickets: SupportTicket[] }>('/support/tickets').subscribe({
      next: (res) => {
        this.tickets = res.tickets;
        this.loading = false;
      },
      error: () => (this.loading = false),
    });
  }

  createTicket(): void {
    this.submitting = true;
    this.api.post<{ message: string; ticket: SupportTicket }>('/support/tickets', this.form).subscribe({
      next: (res) => {
        this.toast.success(res.message);
        this.submitting = false;
        this.form = { subject: '', message: '', priority: 'medium' };
        this.loadTickets();
      },
      error: (err) => {
        this.submitting = false;
        this.toast.error(err.error?.message ?? 'Failed to create ticket.');
      },
    });
  }

  toggleTicket(ticket: SupportTicket): void {
    if (this.expandedId === ticket.id) {
      this.expandedId = null;
      this.replyText = '';
    } else {
      this.expandedId = ticket.id;
      this.replyText = '';
      if (!ticket.replies || !ticket.replies.length) {
        this.api.get<{ ticket: SupportTicket }>(`/support/tickets/${ticket.id}`).subscribe({
          next: (res) => {
            const idx = this.tickets.findIndex((t) => t.id === ticket.id);
            if (idx !== -1) this.tickets[idx] = res.ticket;
          },
          error: () => undefined,
        });
      }
    }
  }

  sendReply(ticket: SupportTicket): void {
    if (!this.replyText.trim()) return;
    this.api.post<{ message: string }>(`/support/tickets/${ticket.id}/reply`, { message: this.replyText }).subscribe({
      next: (res) => {
        this.toast.success(res.message);
        this.replyText = '';
        this.api.get<{ ticket: SupportTicket }>(`/support/tickets/${ticket.id}`).subscribe({
          next: (r) => {
            const idx = this.tickets.findIndex((t) => t.id === ticket.id);
            if (idx !== -1) this.tickets[idx] = r.ticket;
          },
          error: () => undefined,
        });
      },
      error: (err) => {
        this.toast.error(err.error?.message ?? 'Failed to send reply.');
      },
    });
  }

  closeTicket(ticket: SupportTicket): void {
    this.api.post<{ message: string }>(`/support/tickets/${ticket.id}/close`, {}).subscribe({
      next: (res) => {
        this.toast.success(res.message);
        ticket.status = 'closed';
      },
      error: (err) => {
        this.toast.error(err.error?.message ?? 'Failed to close ticket.');
      },
    });
  }

  statusClass(status: string): string {
    switch (status) {
      case 'open': return 'pending';
      case 'replied': return 'success';
      case 'closed': return 'danger';
      default: return 'pending';
    }
  }
}
