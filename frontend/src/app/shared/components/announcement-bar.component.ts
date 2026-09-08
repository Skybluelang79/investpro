import { Component, OnInit, inject } from '@angular/core';
import { CommonModule } from '@angular/common';
import { ApiService } from '../../core/services/api.service';

interface Announcement {
  id: number;
  title: string;
  message: string;
  is_active: boolean;
}

@Component({
  selector: 'app-announcement-bar',
  standalone: true,
  imports: [CommonModule],
  template: `
    <div class="announcement-bar" *ngIf="announcement">
      <div class="announcement-content">
        <span class="announcement-text">
          <strong *ngIf="announcement.title">{{ announcement.title }}:</strong>
          {{ announcement.message }}
        </span>
        <button class="announcement-close" (click)="dismiss(announcement)" aria-label="Close announcement">
          &times;
        </button>
      </div>
    </div>
  `,
  styles: [`
    :host {
      display: block;
      width: 100%;
    }

    .announcement-bar {
      width: 100%;
      background: linear-gradient(135deg, var(--color-primary, #2563eb), var(--color-secondary, #7c3aed));
      color: #ffffff;
      padding: 12px 24px;
      box-sizing: border-box;
      position: relative;
      z-index: 100;
    }

    .announcement-content {
      display: flex;
      align-items: center;
      justify-content: center;
      gap: 16px;
      max-width: 1200px;
      margin: 0 auto;
    }

    .announcement-text {
      font-size: 14px;
      font-weight: 500;
      letter-spacing: 0.02em;
      text-align: center;
      flex: 1;
    }

    .announcement-close {
      background: transparent;
      border: none;
      color: #ffffff;
      font-size: 22px;
      cursor: pointer;
      padding: 0 4px;
      line-height: 1;
      opacity: 0.8;
      transition: opacity 0.2s ease;
      flex-shrink: 0;
    }

    .announcement-close:hover {
      opacity: 1;
    }
  `]
})
export class AnnouncementBarComponent implements OnInit {
  private api = inject(ApiService);

  announcement: Announcement | null = null;

  private readonly STORAGE_KEY = 'dismissed_announcements';

  ngOnInit(): void {
    this.fetchAnnouncements();
  }

  dismiss(announcement: Announcement): void {
    const dismissed = this.getDismissed();
    dismissed.push(announcement.id);
    localStorage.setItem(this.STORAGE_KEY, JSON.stringify(dismissed));
    this.announcement = null;
    this.api.post(`/announcements/${announcement.id}/read`).subscribe({ error: () => {} });
  }

  private fetchAnnouncements(): void {
    this.api.get<{ announcements: Announcement[] }>('/announcements').subscribe({
      next: (res) => {
        const dismissed = this.getDismissed();
        const active = (res.announcements ?? []).filter((a) => a.is_active && !dismissed.includes(a.id));
        if (active.length > 0) {
          this.announcement = active[0];
        }
      },
      error: () => {},
    });
  }

  private getDismissed(): number[] {
    try {
      const raw = localStorage.getItem(this.STORAGE_KEY);
      return raw ? (JSON.parse(raw) as number[]) : [];
    } catch {
      return [];
    }
  }
}
