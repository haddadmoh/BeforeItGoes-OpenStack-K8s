import { Component, OnInit } from '@angular/core';
import { CommonModule } from '@angular/common';
import { RouterModule } from '@angular/router';
import { FormsModule } from '@angular/forms';
import { RecyclageService } from '../../core/services/recyclage.service';
import { WasteLot } from '../../core/models/waste-lot.model';

@Component({
  selector: 'app-assigned-waste',
  standalone: true,
  imports: [CommonModule, RouterModule, FormsModule],
  templateUrl: './assigned-waste.component.html',
  styleUrls: ['./assigned-waste.component.css'],
})
export class AssignedWasteComponent implements OnInit {
  assignedWasteLots: WasteLot[] = [];
  filteredWasteLots: WasteLot[] = [];

  loading = false;
  errorMessage = '';
  successMessage = '';

  currentPage = 1;
  itemsPerPage = 4;

  searchTerm = '';
  selectedStatus = '';
  selectedType = '';
  sortOption = 'newest';

  wasteTypes: string[] = [];
  availableStatuses: string[] = [];

  constructor(private recyclageService: RecyclageService) {}

  ngOnInit(): void {
    this.loadAssignedWaste();
  }

  loadAssignedWaste(): void {
    this.loading = true;
    this.errorMessage = '';
    this.successMessage = '';

    this.recyclageService.getAssignedWasteLots().subscribe({
      next: (data) => {
        this.assignedWasteLots = (data ?? []).filter(
          (lot) => lot.status !== 'DECLARED'
        );

        this.wasteTypes = [
          ...new Set(
            this.assignedWasteLots.map((lot) => lot.wasteType).filter(Boolean)
          ),
        ] as string[];

        this.availableStatuses = [
          ...new Set(
            this.assignedWasteLots.map((lot) => lot.status).filter(Boolean)
          ),
        ] as string[];

        this.applyFiltersAndSort();
        this.loading = false;
      },
      error: (error) => {
        console.error('Assigned waste load error:', error);
        this.errorMessage =
          error?.error?.message ||
          error?.error?.error ||
          `Erreur ${error?.status || ''} lors du chargement des déchets assignés.`;
        this.loading = false;
      },
    });
  }

  applyFiltersAndSort(): void {
    const term = this.searchTerm.toLowerCase().trim();

    let result = [...this.assignedWasteLots];

    result = result.filter((lot: any) => {
      const matchesSearch =
        !term ||
        lot?.wasteType?.toLowerCase().includes(term) ||
        lot?.description?.toLowerCase().includes(term) ||
        lot?.vendor?.fullName?.toLowerCase().includes(term) ||
        lot?.vendor?.email?.toLowerCase().includes(term);

      const matchesStatus =
        !this.selectedStatus || lot.status === this.selectedStatus;

      const matchesType =
        !this.selectedType || lot.wasteType === this.selectedType;

      return matchesSearch && matchesStatus && matchesType;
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
    this.selectedStatus = '';
    this.selectedType = '';
    this.sortOption = 'newest';
    this.applyFiltersAndSort();
  }

  createCollection(lotId?: number, recyclePartnerId?: number): void {
    if (!lotId || !recyclePartnerId) {
      this.errorMessage = 'Impossible de créer la collecte : partenaire introuvable.';
      return;
    }

    this.recyclageService.createCollection(lotId, recyclePartnerId).subscribe({
      next: () => {
        this.successMessage = `Collecte créée avec succès pour le lot #${lotId}.`;
        this.loadAssignedWaste();
      },
      error: (error) => {
        console.error('Create collection error:', error);
        this.errorMessage =
          error?.error?.message ||
          error?.error?.error ||
          `Erreur ${error?.status || ''} lors de la création de la collecte pour le lot #${lotId}.`;
      },
    });
  }

  canCreateCollection(status?: string): boolean {
    return status === 'COLLECTION_PLANNED' || status === 'DECLARED';
  }

  showInitialProcessing(status?: string): boolean {
    return status === 'COLLECTED' || status === 'SORTED' || status === 'ESTIMATED';
  }

  showTreatment(status?: string): boolean {
    return status === 'PROCESSING' || status === 'RECYCLED' || status === 'DELIVERED';
  }

  showReport(status?: string): boolean {
    return status === 'ESTIMATED' || status === 'PROCESSING' || status === 'RECYCLED' || status === 'DELIVERED';
  }

  getStatusClass(status?: string): string {
    switch (status) {
      case 'DECLARED':
        return 'status-badge declared';
      case 'COLLECTION_PLANNED':
        return 'status-badge planned';
      case 'COLLECTED':
        return 'status-badge collected';
      case 'SORTED':
        return 'status-badge sorted';
      case 'ESTIMATED':
        return 'status-badge estimated';
      case 'PROCESSING':
        return 'status-badge processing';
      case 'RECYCLED':
        return 'status-badge recycled';
      case 'DELIVERED':
        return 'status-badge delivered';
      case 'CANCELLED':
        return 'status-badge cancelled';
      default:
        return 'status-badge';
    }
  }

  getStatusLabel(status?: string): string {
    switch (status) {
      case 'DECLARED':
        return 'Declared';
      case 'COLLECTION_PLANNED':
        return 'Collection Planned';
      case 'COLLECTED':
        return 'Collected';
      case 'SORTED':
        return 'Sorted';
      case 'ESTIMATED':
        return 'Estimated';
      case 'PROCESSING':
        return 'Processing';
      case 'RECYCLED':
        return 'Recycled';
      case 'DELIVERED':
        return 'Delivered';
      case 'CANCELLED':
        return 'Cancelled';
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