import { Component, OnInit } from '@angular/core';
import { CommonModule } from '@angular/common';
import { RouterModule } from '@angular/router';
import { RecyclageService } from '../../core/services/recyclage.service';
import { WasteLot } from '../../core/models/waste-lot.model';

@Component({
  selector: 'app-waste-tracking',
  standalone: true,
  imports: [CommonModule, RouterModule],
  templateUrl: './waste-tracking.component.html',
  styleUrls: ['./waste-tracking.component.css'],
})
export class WasteTrackingComponent implements OnInit {
  wasteLots: WasteLot[] = [];
  loading = false;
  errorMessage = '';

  vendorId = 1;

  steps = [
    'DECLARED',
    'ASSIGNED',
    'COLLECTION_PLANNED',
    'COLLECTED',
    'PROCESSING',
    'RECYCLED',
    'DELIVERED',
  ];

  stepLabels: Record<string, string> = {
    DECLARED: 'Déclaré',
    ASSIGNED: 'Assigné',
    COLLECTION_PLANNED: 'Collecte planifiée',
    COLLECTED: 'Collecté',
    PROCESSING: 'En traitement',
    RECYCLED: 'Recyclé',
    DELIVERED: 'Livré',
    CANCELLED: 'Annulé',
  };

  constructor(private recyclageService: RecyclageService) {}

  ngOnInit(): void {
    this.loadWasteLots();
  }

  loadWasteLots(): void {
    this.loading = true;
    this.errorMessage = '';

    this.recyclageService.getWasteLotsByVendor(this.vendorId).subscribe({
      next: (data) => {
        this.wasteLots = data;
        this.loading = false;
      },
      error: (error) => {
        console.error('Waste tracking error:', error);
        this.errorMessage =
          error?.error?.message ||
          error?.error?.error ||
          `Erreur ${error?.status || ''} lors du chargement du suivi.`;
        this.loading = false;
      },
    });
  }

  getStepIndex(status?: string): number {
    if (!status || status === 'CANCELLED') return 0;
    const index = this.steps.indexOf(status);
    return index >= 0 ? index + 1 : 0;
  }

  getProgressPercent(status?: string): number {
    if (!status || status === 'CANCELLED') return 0;
    const currentIndex = this.steps.indexOf(status);
    if (currentIndex < 0) return 0;
    return ((currentIndex + 1) / this.steps.length) * 100;
  }

  isStepActive(currentStatus: string | undefined, step: string): boolean {
    if (!currentStatus || currentStatus === 'CANCELLED') return false;
    return this.steps.indexOf(step) <= this.steps.indexOf(currentStatus);
  }

  isCurrentStep(currentStatus: string | undefined, step: string): boolean {
    return currentStatus === step;
  }

  getStatusLabel(status?: string): string {
    if (!status) return '-';
    return this.stepLabels[status] || status;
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
}