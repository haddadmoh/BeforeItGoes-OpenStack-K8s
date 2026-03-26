import { Component, OnInit } from '@angular/core';
import { CommonModule } from '@angular/common';
import { RouterModule } from '@angular/router';
import { RecyclageService } from '../../core/services/recyclage.service';
import { CollectionModel } from '../../core/models/collection.model';

@Component({
  selector: 'app-collections',
  standalone: true,
  imports: [CommonModule, RouterModule],
  templateUrl: './collections.component.html',
  styleUrls: ['./collections.component.css'],
})
export class CollectionsComponent implements OnInit {
  collections: CollectionModel[] = [];
  loading = false;
  errorMessage = '';
  successMessage = '';

  constructor(private recyclageService: RecyclageService) {}

  ngOnInit(): void {
    this.loadCollections();
  }

  loadCollections(): void {
    this.loading = true;
    this.errorMessage = '';
    this.successMessage = '';

    this.recyclageService.getMyCollections().subscribe({
      next: (data) => {
        this.collections = data ?? [];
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

  updateCollectionStatus(collectionId?: number, status?: string): void {
    if (!collectionId || !status) return;

    this.errorMessage = '';
    this.successMessage = '';

    this.recyclageService.updateCollectionStatus(collectionId, status).subscribe({
      next: () => {
        this.successMessage = `Statut de la collecte #${collectionId} mis à jour.`;
        this.loadCollections();
      },
      error: (error) => {
        console.error('Update collection status error:', error);
        this.errorMessage =
          error?.error?.message ||
          error?.error?.error ||
          `Erreur ${error?.status || ''} lors de la mise à jour de la collecte.`;
      },
    });
  }

  getStatusClass(status?: string): string {
    switch (status) {
      case 'PLANNED':
        return 'status-badge planned';
      case 'IN_PROGRESS':
        return 'status-badge progress';
      case 'DONE':
        return 'status-badge done';
      case 'FAILED':
        return 'status-badge failed';
      case 'CANCELLED':
        return 'status-badge cancelled';
      default:
        return 'status-badge';
    }
  }

  getStatusLabel(status?: string): string {
    switch (status) {
      case 'PLANNED':
        return 'Planifiée';
      case 'IN_PROGRESS':
        return 'En cours';
      case 'DONE':
        return 'Terminée';
      case 'FAILED':
        return 'Échouée';
      case 'CANCELLED':
        return 'Annulée';
      default:
        return status || '-';
    }
  }

  canStart(status?: string): boolean {
    return status === 'PLANNED';
  }

  canCancel(status?: string): boolean {
    return status === 'PLANNED';
  }

  canFinish(status?: string): boolean {
    return status === 'IN_PROGRESS';
  }

  canFail(status?: string): boolean {
    return status === 'IN_PROGRESS';
  }

  
}