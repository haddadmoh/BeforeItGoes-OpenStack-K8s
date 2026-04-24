import { Component, OnInit } from '@angular/core';
import { CommonModule } from '@angular/common';
import { RouterModule } from '@angular/router';
import { FormsModule } from '@angular/forms';
import { RecyclageService } from '../../core/services/recyclage.service';
import { WasteLot } from '../../core/models/waste-lot.model';

@Component({
  selector: 'app-available-waste',
  standalone: true,
  imports: [CommonModule, RouterModule, FormsModule],
  templateUrl: './available-waste.component.html',
  styleUrls: ['./available-waste.component.scss'],
})
export class AvailableWasteComponent implements OnInit {
  wasteLots: WasteLot[] = [];
  filteredWasteLots: WasteLot[] = [];

  loading = false;
  errorMessage = '';
  successMessage = '';
  claimingLotId: number | null = null;

  currentPage = 1;
  itemsPerPage = 4;

  searchTerm = '';
  selectedType = '';
  sortOption = 'newest';

  wasteTypes: string[] = [];

  constructor(private recyclageService: RecyclageService) {}

  ngOnInit(): void {
    this.loadAvailableWasteLots();
  }

  loadAvailableWasteLots(): void {
    this.loading = true;
    this.errorMessage = '';
    this.successMessage = '';

    this.recyclageService.getAvailableWasteLots().subscribe({
      next: (data) => {
        this.wasteLots = (data ?? []).filter((lot) => lot.status === 'DECLARED');
        this.wasteTypes = [...new Set(this.wasteLots.map((lot) => lot.wasteType).filter(Boolean))] as string[];
        this.applyFiltersAndSort();
        this.loading = false;
      },
      error: (error) => {
        console.error('Available waste load error:', error);
        this.errorMessage =
          error?.error?.message ||
          error?.error?.error ||
          `Erreur ${error?.status || ''} lors du chargement des déchets disponibles.`;
        this.loading = false;
      },
    });
  }

  claimWasteLot(lotId?: number): void {
    if (!lotId) return;

    this.claimingLotId = lotId;
    this.errorMessage = '';
    this.successMessage = '';

    this.recyclageService.claimWasteLot(lotId).subscribe({
      next: () => {
        this.successMessage = `Le lot #${lotId} a été réclamé avec succès.`;
        this.claimingLotId = null;
        this.loadAvailableWasteLots();
      },
      error: (error) => {
        console.error('Claim waste error:', error);
        this.errorMessage =
          error?.error?.message ||
          error?.error?.error ||
          `Erreur ${error?.status || ''} lors de la réclamation du lot #${lotId}.`;
        this.claimingLotId = null;
      },
    });
  }

  applyFiltersAndSort(): void {
    const term = this.searchTerm.toLowerCase().trim();

    let result = [...this.wasteLots];

    result = result.filter((lot: any) => {
      const matchesSearch =
        !term ||
        lot?.wasteType?.toLowerCase().includes(term) ||
        lot?.description?.toLowerCase().includes(term) ||
        lot?.vendor?.fullName?.toLowerCase().includes(term) ||
        lot?.vendor?.email?.toLowerCase().includes(term);

      const matchesType =
        !this.selectedType || lot.wasteType === this.selectedType;

      return matchesSearch && matchesType;
    });

    result.sort((a: any, b: any) => {
      switch (this.sortOption) {
        case 'oldest':
          return new Date(a.createdAt || 0).getTime() - new Date(b.createdAt || 0).getTime();

        case 'quantityDesc':
          return (b.quantity || 0) - (a.quantity || 0);

        case 'quantityAsc':
          return (a.quantity || 0) - (b.quantity || 0);

        case 'idDesc':
          return (b.id || 0) - (a.id || 0);

        case 'idAsc':
          return (a.id || 0) - (b.id || 0);

        case 'newest':
        default:
          return new Date(b.createdAt || 0).getTime() - new Date(a.createdAt || 0).getTime();
      }
    });

    this.filteredWasteLots = result;
    this.currentPage = 1;
  }

  resetFilters(): void {
    this.searchTerm = '';
    this.selectedType = '';
    this.sortOption = 'newest';
    this.applyFiltersAndSort();
  }

  getStatusClass(status?: string): string {
    switch (status) {
      case 'DECLARED':
        return 'status-badge available';
      default:
        return 'status-badge';
    }
  }

  getStatusLabel(status?: string): string {
    switch (status) {
      case 'DECLARED':
        return 'Disponible';
      default:
        return status || '-';
    }
  }

  get paginatedWasteLots(): WasteLot[] {
    const start = (this.currentPage - 1) * this.itemsPerPage;
    return this.filteredWasteLots.slice(start, start + this.itemsPerPage);
  }

  get totalPages(): number {
    return Math.max(1, Math.ceil(this.filteredWasteLots.length / this.itemsPerPage));
  }

  get pages(): number[] {
    return Array.from({ length: this.totalPages }, (_, i) => i + 1);
  }

  goToPage(page: number): void {
    if (page < 1 || page > this.totalPages) return;
    this.currentPage = page;
    window.scrollTo({ top: 0, behavior: 'smooth' });
  }

  previousPage(): void {
    this.goToPage(this.currentPage - 1);
  }

  nextPage(): void {
    this.goToPage(this.currentPage + 1);
  }
}