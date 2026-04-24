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

  currentPage = 1;
  itemsPerPage = 6;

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
        this.currentPage = 1;
        this.loading = false;
      },
      error: (error) => {
        console.error('Tracking waste lots error:', error);
        this.errorMessage =
          error?.error?.message ||
          error?.error?.error ||
          `Erreur ${error?.status || ''} lors du chargement du suivi.`;
        this.loading = false;
      },
    });
  }

  get paginatedWasteLots(): WasteLot[] {
    const start = (this.currentPage - 1) * this.itemsPerPage;
    return this.wasteLots.slice(start, start + this.itemsPerPage);
  }

  get totalPages(): number {
    return Math.max(1, Math.ceil(this.wasteLots.length / this.itemsPerPage));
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

  getProgressPercent(status?: string): number {
    switch (status) {
      case 'DECLARED':
        return 12;
      case 'COLLECTION_PLANNED':
        return 25;
      case 'COLLECTED':
        return 38;
      case 'SORTED':
        return 50;
      case 'ESTIMATED':
        return 62;
      case 'PROCESSING':
        return 75;
      case 'RECYCLED':
        return 88;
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
      'COLLECTION_PLANNED',
      'COLLECTED',
      'SORTED',
      'ESTIMATED',
      'PROCESSING',
      'RECYCLED',
      'DELIVERED'
    ];

    if (!currentStatus || currentStatus === 'CANCELLED') return false;

    return order.indexOf(currentStatus) >= order.indexOf(step);
  }
}