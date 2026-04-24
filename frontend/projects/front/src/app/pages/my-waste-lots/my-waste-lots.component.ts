import { Component, OnInit } from '@angular/core';
import { CommonModule } from '@angular/common';
import { RouterModule } from '@angular/router';
import { FormsModule } from '@angular/forms';
import { RecyclageService } from '../../core/services/recyclage.service';
import { WasteLot } from '../../core/models/waste-lot.model';

@Component({
  selector: 'app-my-waste-lots',
  standalone: true,
  imports: [CommonModule, RouterModule, FormsModule],
  templateUrl: './my-waste-lots.component.html',
  styleUrls: ['./my-waste-lots.component.scss'],
})
export class MyWasteLotsComponent implements OnInit {
  wasteLots: WasteLot[] = [];
  filteredWasteLots: WasteLot[] = [];

  loading = false;
  errorMessage = '';

  showEditModal = false;
  showDeleteModal = false;

  selectedWaste: WasteLot | null = null;

  editForm = {
    wasteType: 'ORGANIC_FOOD',
    quantity: 0,
    description: '',
    rejectionReason: '',
  };

  toastMessage = '';
  toastType: 'success' | 'error' = 'success';
  showToast = false;
  private toastTimeout: any;

  currentPage = 1;
  itemsPerPage = 6;

  searchTerm = '';
  selectedStatus = '';
  selectedType = '';

  statuses: string[] = [
    'DECLARED',
    'COLLECTION_PLANNED',
    'COLLECTED',
    'SORTED',
    'ESTIMATED',
    'PROCESSING',
    'RECYCLED',
    'DELIVERED',
    'CANCELLED',
  ];

  wasteTypes: string[] = [];

  constructor(private recyclageService: RecyclageService) {}

  ngOnInit(): void {
    this.loadWasteLots();
  }

  loadWasteLots(): void {
    this.loading = true;
    this.errorMessage = '';

    this.recyclageService.getMyWasteLots().subscribe({
      next: (data) => {
        this.wasteLots = data ?? [];
        this.filteredWasteLots = [...this.wasteLots];
        this.wasteTypes = [...new Set(this.wasteLots.map((w) => w.wasteType).filter(Boolean))] as string[];
        this.currentPage = 1;
        this.loading = false;
      },
      error: (error) => {
        console.error('My waste lots error:', error);
        this.errorMessage =
          error?.error?.message ||
          error?.error?.error ||
          `Erreur ${error?.status || ''} lors du chargement des déchets.`;
        this.loading = false;
      },
    });
  }

  applyFilters(): void {
    const term = this.searchTerm.toLowerCase().trim();

    this.filteredWasteLots = this.wasteLots.filter((waste: any) => {
      const matchesSearch =
        !term ||
        waste?.wasteType?.toLowerCase().includes(term) ||
        waste?.description?.toLowerCase().includes(term) ||
        waste?.recyclePartner?.fullName?.toLowerCase().includes(term) ||
        waste?.recyclePartner?.email?.toLowerCase().includes(term);

      const matchesStatus =
        !this.selectedStatus || waste.status === this.selectedStatus;

      const matchesType =
        !this.selectedType || waste.wasteType === this.selectedType;

      return matchesSearch && matchesStatus && matchesType;
    });

    this.currentPage = 1;
  }

  resetFilters(): void {
    this.searchTerm = '';
    this.selectedStatus = '';
    this.selectedType = '';
    this.filteredWasteLots = [...this.wasteLots];
    this.currentPage = 1;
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

  openEditModal(waste: WasteLot): void {
    if (!this.canEditOrDelete(waste.status)) {
      this.showToastMessage(
        `❌ Modification impossible (statut: ${waste.status}). Seuls les déchets DECLARED peuvent être modifiés.`,
        'error'
      );
      return;
    }

    this.selectedWaste = waste;
    this.editForm = {
      wasteType: waste.wasteType || 'ORGANIC_FOOD',
      quantity: Number(waste.quantity || 0),
      description: waste.description || '',
      rejectionReason: (waste as any).rejectionReason || '',
    };
    this.showEditModal = true;
  }

  closeEditModal(): void {
    this.showEditModal = false;
    this.selectedWaste = null;
  }

  saveEdit(): void {
    if (!this.selectedWaste?.id) return;

    const payload = {
      wasteType: this.editForm.wasteType,
      quantity: Number(this.editForm.quantity),
      description: this.editForm.description,
      rejectionReason: this.editForm.rejectionReason,
    };

    this.recyclageService.updateWasteLot(this.selectedWaste.id, payload).subscribe({
      next: () => {
        this.closeEditModal();
        this.loadWasteLots();
        this.showToastMessage('Déchet modifié avec succès.', 'success');
      },
      error: (error) => {
        console.error('Update waste error:', error);
        this.showToastMessage(
          error?.error?.message || 'Erreur lors de la modification du déchet.',
          'error'
        );
      },
    });
  }

  openDeleteModal(waste: WasteLot): void {
    if (!this.canEditOrDelete(waste.status)) {
      this.showToastMessage(
        `❌ Suppression impossible (statut: ${waste.status}). Seuls les déchets DECLARED peuvent être supprimés.`,
        'error'
      );
      return;
    }

    this.selectedWaste = waste;
    this.showDeleteModal = true;
  }

  closeDeleteModal(): void {
    this.showDeleteModal = false;
    this.selectedWaste = null;
  }

  confirmDelete(): void {
    if (!this.selectedWaste?.id) return;

    this.recyclageService.deleteWasteLot(this.selectedWaste.id).subscribe({
      next: () => {
        this.closeDeleteModal();
        this.loadWasteLots();
        this.showToastMessage('Déchet supprimé avec succès.', 'success');
      },
      error: (error) => {
        console.error('Delete waste error:', error);
        this.showToastMessage(
          error?.error?.message || 'Erreur lors de la suppression du déchet.',
          'error'
        );
      },
    });
  }

  showToastMessage(message: string, type: 'success' | 'error'): void {
    this.toastMessage = message;
    this.toastType = type;
    this.showToast = true;

    if (this.toastTimeout) {
      clearTimeout(this.toastTimeout);
    }

    this.toastTimeout = setTimeout(() => {
      this.showToast = false;
    }, 3000);
  }

  canEditOrDelete(status?: string): boolean {
    return status === 'DECLARED';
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
}