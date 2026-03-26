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
          lot.status === 'ASSIGNED' ||
          lot.status === 'COLLECTION_PLANNED' ||
          lot.status === 'COLLECTED' ||
          lot.status === 'PROCESSING' ||
          lot.status === 'RECYCLED' ||
          lot.status === 'DELIVERED'
        );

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
      case 'DECLARED':
        return 'status-badge declared';
      case 'ASSIGNED':
        return 'status-badge assigned';
      case 'COLLECTION_PLANNED':
        return 'status-badge planned';
      case 'COLLECTED':
        return 'status-badge collected';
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

  canCreateCollection(status?: string): boolean {
    return status === 'ASSIGNED';
  }
}