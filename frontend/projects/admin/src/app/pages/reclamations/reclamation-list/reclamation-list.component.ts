import { CommonModule } from '@angular/common';
import { Component, OnInit, inject } from '@angular/core';
import { FormsModule } from '@angular/forms';
import { Router } from '@angular/router';
import {
  ReclamationService,
  ReclamationDto,
  ReclamationStatus,
} from '../../../core/services/reclamation.service';

@Component({
  selector: 'app-reclamation-list',
  standalone: true,
  imports: [CommonModule, FormsModule],
  templateUrl: './reclamation-list.component.html',
  styleUrl: './reclamation-list.component.scss',
})
export class ReclamationListComponent implements OnInit {
  private readonly reclamationService = inject(ReclamationService);
  private readonly router = inject(Router);

  reclamations: ReclamationDto[] = [];
  isLoading = false;
  errorMessage = '';

  // Pagination
  page = 0;
  size = 10;
  totalElements = 0;
  totalPages = 0;

  // Filtres
  search = '';
  selectedStatus = '';

  readonly statuses: ReclamationStatus[] = ['OUVERTE', 'EN_COURS', 'RESOLUE', 'REJETEE'];

  ngOnInit(): void {
    this.load();
  }

  load(): void {
    this.isLoading = true;
    this.errorMessage = '';
    this.reclamationService
      .getAll(this.page, this.size, this.search, this.selectedStatus)
      .subscribe({
        next: (data) => {
          this.reclamations = data.content;
          this.totalElements = data.totalElements;
          this.totalPages = data.totalPages;
          this.isLoading = false;
        },
        error: () => {
          this.errorMessage = 'Unable to load reclamations.';
          this.isLoading = false;
        },
      });
  }

  applyFilters(): void {
    this.page = 0;
    this.load();
  }

  resetFilters(): void {
    this.search = '';
    this.selectedStatus = '';
    this.page = 0;
    this.load();
  }

  goToPage(p: number): void {
    this.page = p;
    this.load();
  }

  viewDetail(id: number): void {
    void this.router.navigate(['/admin/reclamations', id]);
  }

  getStatusBadge(status: string): string {
    switch (status) {
      case 'OUVERTE': return 'bg-label-warning';
      case 'EN_COURS': return 'bg-label-info';
      case 'RESOLUE': return 'bg-label-success';
      case 'REJETEE': return 'bg-label-danger';
      default: return 'bg-label-secondary';
    }
  }

  get pages(): number[] {
    return Array.from({ length: this.totalPages }, (_, i) => i);
  }
  getPriorityBadge(priority: string): string {
  switch (priority) {
    case 'HAUTE':   return 'bg-label-danger';
    case 'MOYENNE': return 'bg-label-warning';
    case 'BASSE':   return 'bg-label-success';
    default:        return 'bg-label-secondary';
  }
}
}