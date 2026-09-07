import { Component, inject } from '@angular/core';
import { CommonModule } from '@angular/common';
import { ApiService } from '../../core/services/api.service';

@Component({
  selector: 'app-faq',
  standalone: true,
  imports: [CommonModule],
  template: `
    <div class="faq-page">
      <h1 class="title">Frequently Asked Questions</h1>
      <p class="muted">Helpful answers to common questions about investing with {{ appName }}</p>

      <div *ngIf="!faqs" class="loading">Loading FAQs...</div>

      <div *ngFor="let group of faqGroups" class="faq-group">
        <h2 class="group-title">{{ group.name }}</h2>
        <div class="card" *ngFor="let faq of group.items">
          <button class="faq-q" (click)="toggle(group.name + faq.id)">
            <span>{{ faq.question }}</span>
            <span class="chev">{{ open === group.name + faq.id ? '&minus;' : '+' }}</span>
          </button>
          <div *ngIf="open === group.name + faq.id" class="faq-a">{{ faq.answer }}</div>
        </div>
      </div>
    </div>
  `,
  styles: [`
    .faq-page { max-width: 760px; margin: 0 auto; padding: 24px; }
    .title { font-size: 24px; font-weight: 800; margin-bottom: 4px; }
    .faq-group { margin-top: 24px; }
    .group-title { font-size: 16px; font-weight: 700; margin-bottom: 10px; }
    .card { margin-bottom: 8px; padding: 14px 18px; }
    .faq-q { width: 100%; display: flex; justify-content: space-between; align-items: center; background: none; border: none; color: var(--text); font-size: 14px; font-weight: 600; cursor: pointer; text-align: left; }
    .chev { font-size: 18px; color: var(--muted); }
    .faq-a { margin-top: 10px; color: var(--text-muted); font-size: 13px; line-height: 1.6; }
  `],
})
export class FaqComponent {
  api = inject(ApiService);
  appName = 'InvestPro';
  faqs?: Record<string, { id: number; question: string; answer: string }[]>;
  open = '';

  ngOnInit(): void {
    this.api.get<{ faqs: Record<string, { id: number; question: string; answer: string }[]> }>('/faqs').subscribe((res) => {
      this.faqs = res.faqs;
    });
  }

  get faqGroups(): { name: string; items: { id: number; question: string; answer: string }[] }[] {
    if (!this.faqs) return [];
    return Object.entries(this.faqs).map(([name, items]) => ({ name, items }));
  }

  toggle(key: string): void {
    this.open = this.open === key ? '' : key;
  }
}