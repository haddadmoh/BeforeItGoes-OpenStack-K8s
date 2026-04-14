import { Component, OnInit } from '@angular/core';
import { CommonModule } from '@angular/common';
import { RouterModule } from '@angular/router';
import { RecyclageService } from '../../core/services/recyclage.service';

type CollectionStatus = 'PLANNED' | 'IN_PROGRESS' | 'COMPLETED' | 'FAILED' | 'CANCELLED';

interface CollectionViewModel {
  id: number;
  wasteLotId: number;
  wasteType?: string;
  quantity?: number;
  vendorName?: string;
  partnerName?: string;
  collectionDate?: string | null;
  collectionNotes?: string | null;
  status: CollectionStatus;
}

@Component({
  selector: 'app-collections',
  standalone: true,
  imports: [CommonModule, RouterModule],
  templateUrl: './collections.component.html',
  styleUrls: ['./collections.component.css'],
})
export class CollectionsComponent implements OnInit {
  collections: CollectionViewModel[] = [];

  loading = false;
  errorMessage = '';
  successMessage = '';

  currentPage = 1;
  itemsPerPage = 5;

  constructor(private recyclageService: RecyclageService) {}

  ngOnInit(): void {
    this.loadCollections();
  }

  loadCollections(): void {
    this.loading = true;
    this.errorMessage = '';
    this.successMessage = '';

    this.recyclageService.getMyCollections().subscribe({
      next: (data: any[]) => {
        this.collections = (data ?? []).map((item) => this.mapCollection(item));
        this.currentPage = 1;
        this.loading = false;
      },
      error: (error) => {
        console.error('Collections error:', error);
        this.errorMessage =
          error?.error?.message ||
          error?.error?.error ||
          `Erreur ${error?.status || ''} lors du chargement des collectes.`;
        this.loading = false;
      },
    });
  }

  private mapCollection(item: any): CollectionViewModel {
    return {
      id: item.id,
      wasteLotId: item.wasteLot?.id ?? item.wasteLotId ?? 0,
      wasteType: item.wasteLot?.wasteType ?? item.wasteType ?? '',
      quantity: item.wasteLot?.quantity ?? item.quantity ?? null,
      vendorName:
        item.wasteLot?.vendor?.fullName ||
        item.wasteLot?.vendor?.email ||
        item.vendorName ||
        'Vendor',
      partnerName:
        item.recyclePartner?.fullName ||
        item.recyclePartner?.email ||
        item.partnerName ||
        '',
      collectionDate: item.collectionDate ?? item.scheduledAt ?? null,
      collectionNotes: item.collectionNotes ?? null,
      status: (item.status ?? 'PLANNED') as CollectionStatus,
    };
  }

  get actionableCollections(): CollectionViewModel[] {
    return this.collections.filter(
      (c) => c.status === 'PLANNED' || c.status === 'IN_PROGRESS'
    );
  }

  get historicalCollections(): CollectionViewModel[] {
    return this.collections.filter(
      (c) => c.status === 'COMPLETED' || c.status === 'FAILED' || c.status === 'CANCELLED'
    );
  }

  get paginatedHistory(): CollectionViewModel[] {
    const start = (this.currentPage - 1) * this.itemsPerPage;
    return this.historicalCollections.slice(start, start + this.itemsPerPage);
  }

  get totalPages(): number {
    return Math.max(1, Math.ceil(this.historicalCollections.length / this.itemsPerPage));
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

  get plannedCount(): number {
    return this.collections.filter((c) => c.status === 'PLANNED').length;
  }

  get inProgressCount(): number {
    return this.collections.filter((c) => c.status === 'IN_PROGRESS').length;
  }

  get completedCount(): number {
    return this.collections.filter((c) => c.status === 'COMPLETED').length;
  }

  get failedCount(): number {
    return this.collections.filter((c) => c.status === 'FAILED').length;
  }

  startCollection(collectionId: number): void {
    this.updateCollectionStatus(collectionId, 'IN_PROGRESS', 'Collecte démarrée avec succès.');
  }

  completeCollection(collectionId: number): void {
    this.updateCollectionStatus(collectionId, 'COMPLETED', 'Collecte terminée avec succès.');
  }

  failCollection(collectionId: number): void {
    this.updateCollectionStatus(collectionId, 'FAILED', 'Collecte marquée en échec.');
  }

  cancelCollection(collectionId: number): void {
    this.updateCollectionStatus(collectionId, 'CANCELLED', 'Collecte annulée.');
  }

  private updateCollectionStatus(
    collectionId: number,
    status: string,
    successMessage: string
  ): void {
    this.errorMessage = '';
    this.successMessage = '';

    this.recyclageService.updateCollectionStatus(collectionId, status).subscribe({
      next: () => {
        this.successMessage = successMessage;
        this.loadCollections();
      },
      error: (error) => {
        console.error('Collection status update error:', error);
        this.errorMessage =
          error?.error?.message ||
          error?.error?.error ||
          'Erreur lors de la mise à jour de la collecte.';
      },
    });
  }

  getStatusClass(status: CollectionStatus): string {
    switch (status) {
      case 'PLANNED':
        return 'status-badge planned';
      case 'IN_PROGRESS':
        return 'status-badge in-progress';
      case 'COMPLETED':
        return 'status-badge completed';
      case 'FAILED':
        return 'status-badge failed';
      case 'CANCELLED':
        return 'status-badge cancelled';
      default:
        return 'status-badge';
    }
  }

  getStatusLabel(status: CollectionStatus): string {
    switch (status) {
      case 'PLANNED':
        return 'Planifiée';
      case 'IN_PROGRESS':
        return 'En cours';
      case 'COMPLETED':
        return 'Terminée';
      case 'FAILED':
        return 'Échouée';
      case 'CANCELLED':
        return 'Annulée';
      default:
        return status;
    }
  }
}