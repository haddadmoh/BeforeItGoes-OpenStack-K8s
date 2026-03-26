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

  constructor(private recyclageService: RecyclageService) {}

  ngOnInit(): void {
    this.loadTracking();
  }

  loadTracking(): void {
    this.loading = true;
    this.errorMessage = '';

    this.recyclageService.getMyWasteLots().subscribe({
      next: (data) => {
        this.wasteLots = data ?? [];
        this.loading = false;
      },
      error: (error) => {
        console.error('Tracking error:', error);
        this.errorMessage =
          error?.error?.message ||
          error?.error?.error ||
          `Erreur ${error?.status || ''} lors du chargement du suivi.`;
        this.loading = false;
      },
    });
  }

  getStatusLabel(status?: string): string {
    switch (status) {
      case 'DECLARED':
        return 'Declared';
      case 'ASSIGNED':
        return 'Assigned';
      case 'COLLECTION_PLANNED':
        return 'Collection Planned';
      case 'COLLECTED':
        return 'Collected';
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

  getProgressPercent(status?: string): number {
    switch (status) {
      case 'DECLARED':
        return 15;
      case 'ASSIGNED':
        return 30;
      case 'COLLECTION_PLANNED':
        return 45;
      case 'COLLECTED':
        return 60;
      case 'PROCESSING':
        return 75;
      case 'RECYCLED':
        return 90;
      case 'DELIVERED':
        return 100;
      case 'CANCELLED':
        return 100;
      default:
        return 0;
    }
  }

  isStepDone(currentStatus: string | undefined, step: string): boolean {
    const order = [
      'DECLARED',
      'ASSIGNED',
      'COLLECTION_PLANNED',
      'COLLECTED',
      'PROCESSING',
      'RECYCLED',
      'DELIVERED',
    ];

    if (!currentStatus || currentStatus === 'CANCELLED') {
      return false;
    }

    return order.indexOf(currentStatus) >= order.indexOf(step);
  }
}