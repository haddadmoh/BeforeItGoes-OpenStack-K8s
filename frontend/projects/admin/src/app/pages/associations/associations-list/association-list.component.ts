import { CommonModule } from '@angular/common';
import { Component, OnInit, inject } from '@angular/core';
import { FormsModule } from '@angular/forms';
import { HttpClient } from '@angular/common/http';
import { environment } from '../../../../environments/environment';

interface Association {
  id: number;
  name: string;
  description: string;
  email: string;
  phone: string;
  address: string;
  domain: string;
  active: boolean;
  createdAt: string;
}

@Component({
  selector: 'app-association-list',
  standalone: true,
  imports: [CommonModule, FormsModule],
  templateUrl: './association-list.component.html',
  styleUrl: './association-list.component.scss',
})
export class AssociationListComponent implements OnInit {
  private readonly http = inject(HttpClient);
  private readonly baseUrl = `${environment.apiBaseUrl}/api/associations`;

  associations: Association[] = [];
  isLoading = false;
  errorMessage = '';
  successMessage = '';

  // ── Modal Create/Edit ──
  isModalOpen = false;
  isEditing = false;
  isSaving = false;
  modalError = '';

  form: Partial<Association> = {};

  ngOnInit(): void {
    this.load();
  }

  load(): void {
    this.isLoading = true;
    this.errorMessage = '';
    this.http.get<Association[]>(this.baseUrl).subscribe({
      next: (data) => {
        this.associations = data;
        this.isLoading = false;
      },
      error: () => {
        this.errorMessage = 'Unable to load associations.';
        this.isLoading = false;
      },
    });
  }

  openCreate(): void {
    this.isEditing = false;
    this.form = { active: true };
    this.modalError = '';
    this.isModalOpen = true;
  }

  openEdit(a: Association): void {
    this.isEditing = true;
    this.form = { ...a };
    this.modalError = '';
    this.isModalOpen = true;
  }

  closeModal(): void {
    this.isModalOpen = false;
    this.form = {};
    this.modalError = '';
  }

  save(): void {
    if (!this.form.name?.trim()) {
      this.modalError = 'Name is required.';
      return;
    }

    this.isSaving = true;
    this.modalError = '';

    const request = this.isEditing
      ? this.http.put<Association>(`${this.baseUrl}/${this.form.id}`, this.form)
      : this.http.post<Association>(this.baseUrl, this.form);

    request.subscribe({
      next: (saved) => {
        if (this.isEditing) {
          this.associations = this.associations.map(a =>
            a.id === saved.id ? saved : a
          );
          this.successMessage = 'Association updated successfully!';
        } else {
          this.associations.push(saved);
          this.successMessage = 'Association created successfully!';
        }
        this.isSaving = false;
        this.closeModal();
        setTimeout(() => this.successMessage = '', 3000);
      },
      error: (err) => {
        this.modalError = err?.error?.message || 'Unable to save association.';
        this.isSaving = false;
      },
    });
  }

  toggleActive(a: Association): void {
    this.http.put(`${this.baseUrl}/${a.id}/toggle`, {}).subscribe({
      next: () => {
        a.active = !a.active;
        this.successMessage = `Association ${a.active ? 'activated' : 'deactivated'}.`;
        setTimeout(() => this.successMessage = '', 3000);
      },
      error: () => alert('Unable to toggle association.'),
    });
  }

  delete(id: number): void {
    if (!confirm('Delete this association?')) return;
    this.http.delete(`${this.baseUrl}/${id}`).subscribe({
      next: () => {
        this.associations = this.associations.filter(a => a.id !== id);
        this.successMessage = 'Association deleted.';
        setTimeout(() => this.successMessage = '', 3000);
      },
      error: () => alert('Unable to delete association.'),
    });
  }
}