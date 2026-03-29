import { Component, OnInit } from '@angular/core';
import { CommonModule } from '@angular/common';
import { RouterModule } from '@angular/router';
import { RecyclageService } from '../../core/services/recyclage.service';
import { WasteLot } from '../../core/models/waste-lot.model';

@Component({
  selector: 'app-available-waste',
  standalone: true,
  imports: [CommonModule, RouterModule],
  templateUrl: './available-waste.component.html',
  styleUrls: ['./available-waste.component.scss'],
})
export class AvailableWasteComponent implements OnInit {
  wasteLots: WasteLot[] = [];
  loading = false;
  errorMessage = '';
  successMessage = '';
  claimingLotId: number | null = null;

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

  getStatusClass(status?: string): string {
    switch (status) {
      case 'DECLARED':
        return 'status-badge declared';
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
}