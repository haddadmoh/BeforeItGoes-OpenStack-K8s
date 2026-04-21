import { CommonModule } from '@angular/common';
import { Component, OnInit } from '@angular/core';
import { FormsModule } from '@angular/forms';
import { RouterModule } from '@angular/router';
import { RecyclageService } from '../../core/services/recyclage.service';
import { WasteLot } from '../../core/models/waste-lot.model';

type LotStatus =
  | 'DECLARED'
  | 'COLLECTION_PLANNED'
  | 'COLLECTED'
  | 'SORTED'
  | 'ESTIMATED'
  | 'PROCESSING'
  | 'RECYCLED'
  | 'DELIVERED'
  | 'CANCELLED';

@Component({
  selector: 'app-collections',
  standalone: true,
  imports: [CommonModule, RouterModule, FormsModule],
  templateUrl: './collections.component.html',
  styleUrls: ['./collections.component.css']
})
export class CollectionsComponent implements OnInit {
  loading = false;
  errorMessage = '';

  trackedLots: WasteLot[] = [];
  filteredLots: WasteLot[] = [];

  searchTerm = '';
  selectedStatus = '';
  sortOption = 'newest';

  currentPage = 1;
  pageSize = 6;

  readonly statusOptions: LotStatus[] = [
    'COLLECTION_PLANNED',
    'COLLECTED',
    'SORTED',
    'ESTIMATED',
    'PROCESSING',
    'RECYCLED',
    'DELIVERED'
  ];

  constructor(private recyclageService: RecyclageService) {}

  ngOnInit(): void {
    this.loadLots();
  }

  loadLots(): void {
    this.loading = true;
    this.errorMessage = '';

    this.recyclageService.getAssignedWasteLots().subscribe({
      next: (lots: WasteLot[]) => {
        this.trackedLots = (lots || [])
          .filter((lot) => this.shouldAppearInTracking(lot.status))
          .sort((a, b) => {
            const dateA = a.createdAt ? new Date(a.createdAt).getTime() : 0;
            const dateB = b.createdAt ? new Date(b.createdAt).getTime() : 0;
            return dateB - dateA;
          });

        this.applyFiltersSortAndPaginationReset();
        this.loading = false;
      },
      error: (err) => {
        this.errorMessage =
          err?.error?.message || 'Impossible de charger le suivi des lots.';
        this.loading = false;
      }
    });
  }

  shouldAppearInTracking(status?: string): boolean {
    return [
      'COLLECTION_PLANNED',
      'COLLECTED',
      'SORTED',
      'ESTIMATED',
      'PROCESSING',
      'RECYCLED',
      'DELIVERED'
    ].includes(status || '');
  }

  applyFiltersSortAndPaginationReset(): void {
    this.currentPage = 1;
    this.applyFiltersAndSort();
  }

  applyFiltersAndSort(): void {
    const term = this.searchTerm.trim().toLowerCase();

    let result = [...this.trackedLots];

    if (term) {
      result = result.filter((lot) => {
        const vendorName = lot.vendor?.fullName?.toLowerCase() || '';
        const vendorEmail = lot.vendor?.email?.toLowerCase() || '';
        const wasteType = lot.wasteType?.toLowerCase() || '';
        const description = lot.description?.toLowerCase() || '';
        const status = lot.status?.toLowerCase() || '';
        const id = String(lot.id ?? '');

        return (
          vendorName.includes(term) ||
          vendorEmail.includes(term) ||
          wasteType.includes(term) ||
          description.includes(term) ||
          status.includes(term) ||
          id.includes(term)
        );
      });
    }

    if (this.selectedStatus) {
      result = result.filter((lot) => lot.status === this.selectedStatus);
    }

    result.sort((a, b) => {
      switch (this.sortOption) {
        case 'oldest': {
          const aTime = a.createdAt ? new Date(a.createdAt).getTime() : 0;
          const bTime = b.createdAt ? new Date(b.createdAt).getTime() : 0;
          return aTime - bTime;
        }
        case 'quantityAsc':
          return (a.quantity ?? 0) - (b.quantity ?? 0);
        case 'quantityDesc':
          return (b.quantity ?? 0) - (a.quantity ?? 0);
        case 'progressAsc':
          return this.getProgress(a.status) - this.getProgress(b.status);
        case 'progressDesc':
          return this.getProgress(b.status) - this.getProgress(a.status);
        case 'status':
          return this.getStatusLabel(a.status).localeCompare(this.getStatusLabel(b.status));
        case 'newest':
        default: {
          const aTime = a.createdAt ? new Date(a.createdAt).getTime() : 0;
          const bTime = b.createdAt ? new Date(b.createdAt).getTime() : 0;
          return bTime - aTime;
        }
      }
    });

    this.filteredLots = result;

    if (this.currentPage > this.totalPages) {
      this.currentPage = this.totalPages || 1;
    }
  }

  resetFilters(): void {
    this.searchTerm = '';
    this.selectedStatus = '';
    this.sortOption = 'newest';
    this.currentPage = 1;
    this.applyFiltersAndSort();
  }

  get paginatedLots(): WasteLot[] {
    const start = (this.currentPage - 1) * this.pageSize;
    return this.filteredLots.slice(start, start + this.pageSize);
  }

  get totalPages(): number {
    return Math.max(1, Math.ceil(this.filteredLots.length / this.pageSize));
  }

  get pages(): number[] {
    return Array.from({ length: this.totalPages }, (_, i) => i + 1);
  }

  goToPage(page: number): void {
    if (page < 1 || page > this.totalPages) return;
    this.currentPage = page;
  }

  previousPage(): void {
    if (this.currentPage > 1) this.currentPage--;
  }

  nextPage(): void {
    if (this.currentPage < this.totalPages) this.currentPage++;
  }

  get totalTracked(): number {
    return this.trackedLots.length;
  }

  get waitingCollectionCount(): number {
    return this.trackedLots.filter(
      (lot) => lot.status === 'COLLECTION_PLANNED'
    ).length;
  }

  get inProgressCount(): number {
    return this.trackedLots.filter((lot) =>
      ['COLLECTED', 'SORTED', 'ESTIMATED', 'PROCESSING'].includes(lot.status || '')
    ).length;
  }

  get completedCount(): number {
    return this.trackedLots.filter((lot) =>
      ['RECYCLED', 'DELIVERED'].includes(lot.status || '')
    ).length;
  }

  getProgress(status?: string): number {
    switch (status as LotStatus) {
      case 'DECLARED':
        return 10;
      case 'COLLECTION_PLANNED':
        return 25;
      case 'COLLECTED':
        return 45;
      case 'SORTED':
        return 60;
      case 'ESTIMATED':
        return 75;
      case 'PROCESSING':
        return 85;
      case 'RECYCLED':
      case 'DELIVERED':
        return 100;
      case 'CANCELLED':
        return 0;
      default:
        return 0;
    }
  }

  getProgressLabel(status?: string): string {
    switch (status as LotStatus) {
      case 'COLLECTION_PLANNED':
        return 'En attente de collecte';
      case 'COLLECTED':
        return 'Collecté';
      case 'SORTED':
        return 'Tri effectué';
      case 'ESTIMATED':
        return 'En attente du traitement réel';
      case 'PROCESSING':
        return 'Traitement en cours';
      case 'RECYCLED':
        return 'Recyclé';
      case 'DELIVERED':
        return 'Livré / terminé';
      default:
        return 'Statut inconnu';
    }
  }

  getStatusLabel(status?: string): string {
    switch (status as LotStatus) {
      case 'DECLARED':
        return 'Déclaré';
      case 'COLLECTION_PLANNED':
        return 'Collecte planifiée';
      case 'COLLECTED':
        return 'Collecté';
      case 'SORTED':
        return 'Trié';
      case 'ESTIMATED':
        return 'Estimé';
      case 'PROCESSING':
        return 'En traitement';
      case 'RECYCLED':
        return 'Recyclé';
      case 'DELIVERED':
        return 'Livré';
      case 'CANCELLED':
        return 'Annulé';
      default:
        return status || '-';
    }
  }

  getStatusClass(status?: string): string {
    switch (status as LotStatus) {
      case 'COLLECTION_PLANNED':
        return 'status-badge planned';
      case 'COLLECTED':
      case 'SORTED':
      case 'ESTIMATED':
      case 'PROCESSING':
        return 'status-badge progress';
      case 'RECYCLED':
      case 'DELIVERED':
        return 'status-badge completed';
      case 'CANCELLED':
        return 'status-badge cancelled';
      default:
        return 'status-badge neutral';
    }
  }
}