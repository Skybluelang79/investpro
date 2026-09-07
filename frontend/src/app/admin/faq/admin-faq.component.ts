import { Component, inject } from '@angular/core';
import { CommonModule } from '@angular/common';
import { FormsModule } from '@angular/forms';
import { ApiService } from '../../core/services/api.service';
import { ToastService } from '../../core/services/toast.service';
import { Faq, FaqCategory } from '../../core/models';

@Component({
  selector: 'app-admin-faq',
  standalone: true,
  imports: [CommonModule, FormsModule],
  template: `
    <h1 class="page-title mb-2">FAQ Management</h1>

    <div class="grid-2">
      <div class="card mb-2">
        <h3 class="section-title mb-2">FAQ</h3>
        <div class="mb-2">
          <button class="btn btn-primary btn-sm" (click)="showCreateForm = true">+ Add FAQ</button>
        </div>

        <div class="card mb-2" *ngIf="showCreateForm">
          <h4 class="section-title mb-2">{{ editing ? 'Edit FAQ' : 'Create FAQ' }}</h4>
          <form (ngSubmit)="save()">
            <div class="field">
              <label>Question</label>
              <input class="input" type="text" [(ngModel)]="form.question" name="question" required />
            </div>
            <div class="field">
              <label>Answer</label>
              <textarea class="input" rows="4" [(ngModel)]="form.answer" name="answer" required></textarea>
            </div>
            <div class="field">
              <label>Category</label>
              <select class="input" [(ngModel)]="form.faq_category_id" name="faq_category_id">
                <option [ngValue]="null">None</option>
                <option *ngFor="let c of categories" [ngValue]="c.id">{{ c.name }}</option>
              </select>
            </div>
            <div class="field">
              <label>Sort Order</label>
              <input class="input" type="number" [(ngModel)]="form.sort_order" name="sort_order" />
            </div>
            <div class="field">
              <label class="toggle-label">
                <input type="checkbox" [(ngModel)]="form.is_active" name="is_active" />
                Active
              </label>
            </div>
            <div class="modal-actions">
              <button type="button" class="btn btn-outline btn-sm" (click)="cancelForm()">Cancel</button>
              <button type="submit" class="btn btn-primary btn-sm" [disabled]="saving">{{ saving ? 'Saving...' : 'Save' }}</button>
            </div>
          </form>
        </div>

        <div class="card">
          <div *ngIf="faqs.length === 0" class="loading">No FAQs yet.</div>
          <table class="table" *ngIf="faqs.length > 0">
            <thead>
              <tr><th>Question</th><th>Category</th><th>Status</th><th>Actions</th></tr>
            </thead>
            <tbody>
              <tr *ngFor="let f of faqs">
                <td class="small">{{ f.question }}</td>
                <td class="small">{{ f.category?.name ?? '-' }}</td>
                <td>
                  <span class="badge" [ngClass]="f.is_active ? 'badge-success' : 'badge-danger'">
                    {{ f.is_active ? 'Active' : 'Inactive' }}
                  </span>
                </td>
                <td>
                  <div class="row-actions">
                    <button class="btn btn-xs btn-outline" (click)="edit(f)">Edit</button>
                    <button class="btn btn-xs btn-danger" (click)="delete(f.id)">Delete</button>
                  </div>
                </td>
              </tr>
            </tbody>
          </table>
        </div>
      </div>

      <div class="card mb-2">
        <h3 class="section-title mb-2">Categories</h3>
        <form (ngSubmit)="addCategory()" class="row-actions mb-2">
          <input class="input" type="text" [(ngModel)]="newCategoryName" name="new_category_name" placeholder="Category name" required />
          <button type="submit" class="btn btn-primary btn-sm" [disabled]="savingCategory">Add</button>
        </form>
        <table class="table" *ngIf="categories.length > 0">
          <thead><tr><th>Name</th><th>FAQs</th></tr></thead>
          <tbody>
            <tr *ngFor="let c of categories">
              <td class="small">{{ c.name }}</td>
              <td class="small">{{ faqCount(c.id) }}</td>
            </tr>
          </tbody>
        </table>
      </div>
    </div>
  `,
  styles: [`
    .page-title { font-size: 20px; font-weight: 800; }
    .section-title { font-size: 15px; font-weight: 700; }
    .row-actions { display: flex; gap: 6px; }
    .modal-actions { display: flex; justify-content: flex-end; gap: 10px; margin-top: 12px; }
    .toggle-label { display: flex; align-items: center; gap: 8px; cursor: pointer; font-size: 14px; }
    .toggle-label input[type="checkbox"] { width: 16px; height: 16px; accent-color: var(--primary, #6c5ce7); }
    .grid-2 { display: grid; grid-template-columns: 1fr 1fr; gap: 16px; }
    @media (max-width: 900px) { .grid-2 { grid-template-columns: 1fr; } }
  `],
})
export class AdminFaqComponent {
  private api = inject(ApiService);
  private toast = inject(ToastService);

  faqs: Faq[] = [];
  categories: FaqCategory[] = [];
  showCreateForm = false;
  saving = false;
  savingCategory = false;
  editing: Faq | null = null;
  form: Partial<Faq> = {};
  newCategoryName = '';

  ngOnInit(): void {
    this.load();
  }

  load(): void {
    this.api.get<{ faqs: Faq[]; categories: FaqCategory[] }>('/admin/faqs').subscribe({
      next: (res) => {
        this.faqs = res.faqs;
        this.categories = res.categories;
      },
      error: (err) => this.toast.error(err.error?.message ?? 'Failed to load FAQs.'),
    });
  }

  save(): void {
    this.saving = true;
    const payload = {
      ...this.form,
      is_active: this.form.is_active ?? false,
    };
    const obs = this.form.id
      ? this.api.put<{ message: string }>(`/admin/faqs/${this.form.id}`, payload)
      : this.api.post<{ message: string }>('/admin/faqs', payload);

    obs.subscribe({
      next: (res) => {
        this.toast.success(res.message);
        this.saving = false;
        this.showCreateForm = false;
        this.editing = null;
        this.form = {};
        this.load();
      },
      error: (err) => {
        this.saving = false;
        this.toast.error(err.error?.message ?? 'Save failed.');
      },
    });
  }

  edit(faq: Faq): void {
    this.editing = faq;
    this.form = { ...faq, faq_category_id: faq.faq_category_id ?? null, is_active: !!faq.is_active };
    this.showCreateForm = true;
  }

  delete(id: number): void {
    if (!confirm('Delete this FAQ?')) return;
    this.api.delete<{ message: string }>(`/admin/faqs/${id}`).subscribe({
      next: (res) => { this.toast.success(res.message); this.load(); },
      error: (err) => this.toast.error(err.error?.message ?? 'Delete failed.'),
    });
  }

  addCategory(): void {
    if (!this.newCategoryName.trim()) return;
    this.savingCategory = true;
    this.api.post<{ message: string }>('/admin/faq-categories', { name: this.newCategoryName.trim() }).subscribe({
      next: (res) => {
        this.toast.success(res.message);
        this.newCategoryName = '';
        this.savingCategory = false;
        this.load();
      },
      error: (err) => { this.savingCategory = false; this.toast.error(err.error?.message ?? 'Failed to add category.'); },
    });
  }

  faqCount(categoryId: number): number {
    return this.faqs.filter((f) => f.faq_category_id === categoryId).length;
  }

  cancelForm(): void {
    this.showCreateForm = false;
    this.editing = null;
    this.form = {};
  }
}