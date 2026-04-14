import { Component, OnInit } from '@angular/core';
import { CommonModule } from '@angular/common';
import { RouterModule } from '@angular/router';
import { RecyclageService } from '../../core/services/recyclage.service';
import { WasteLot } from '../../core/models/waste-lot.model';

@Component({
  selector: 'app-assigned-waste',
  standalone: true,
  imports: [CommonModule, RouterModule],
  templateUrl: './assigned-waste.component.html',
  styleUrls: ['./assigned-waste.component.css'],
})
export class AssignedWasteComponent implements OnInit {
  wasteLots: WasteLot[] = [];
  filteredWasteLots: WasteLot[] = [];
  loading = false;
  errorMessage = '';
  successMessage = '';

  currentPage = 1;
  itemsPerPage = 4;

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
        this.wasteLots = data ?? [];

        this.filteredWasteLots = this.wasteLots.filter((lot) =>
          lot.status === 'COLLECTION_PLANNED' ||
          lot.status === 'COLLECTED' ||
          lot.status === 'SORTED' ||
          lot.status === 'ESTIMATED' ||
          lot.status === 'PROCESSING' ||
          lot.status === 'RECYCLED' ||
          lot.status === 'DELIVERED'
        );

        this.currentPage = 1;
        this.loading = false;
      },
      error: (error) => {
        console.error('Assigned waste error:', error);
        this.errorMessage =
          error?.error?.message ||
          error?.error?.error ||
          `Erreur ${error?.status || ''} lors du chargement des déchets assignés.`;
        this.loading = false;
      },
    });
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

  createCollection(wasteLotId?: number): void {
    if (!wasteLotId) return;

    const lot = this.filteredWasteLots.find((item) => item.id === wasteLotId);
    const partnerId = lot?.recyclePartner?.id;

    if (!partnerId) {
      this.errorMessage = 'Impossible de trouver le partenaire de recyclage.';
      return;
    }

    this.errorMessage = '';
    this.successMessage = '';

    this.recyclageService.createCollection(wasteLotId, partnerId).subscribe({
      next: () => {
        this.successMessage = `Collecte créée pour le lot #${wasteLotId}.`;
        this.loadAssignedWaste();
      },
      error: (error) => {
        console.error('Create collection error:', error);
        this.errorMessage =
          error?.error?.message ||
          error?.error?.error ||
          'Une collecte existe déjà pour ce lot.';
      },
    });
  }

  getStatusClass(status?: string): string {
    switch (status) {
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
      case 'COLLECTION_PLANNED':
        return 'Collection planned';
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

  canCreateCollection(status?: string): boolean {
    return status === 'COLLECTION_PLANNED';
  }

  showInitialProcessing(status?: string): boolean {
    return (
      status === 'COLLECTION_PLANNED' ||
      status === 'COLLECTED' ||
      status === 'SORTED' ||
      status === 'ESTIMATED'
    );
  }

  showTreatment(status?: string): boolean {
    return (
      status === 'ESTIMATED' ||
      status === 'PROCESSING' ||
      status === 'RECYCLED' ||
      status === 'DELIVERED'
    );
  }

  showReport(status?: string): boolean {
    return status === 'RECYCLED' || status === 'DELIVERED';
  }
}