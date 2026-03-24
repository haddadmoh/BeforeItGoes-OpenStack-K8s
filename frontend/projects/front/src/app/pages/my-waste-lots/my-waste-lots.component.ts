import { Component, OnInit } from '@angular/core';
import { CommonModule } from '@angular/common';
import { RouterModule } from '@angular/router';
import { RecyclageService } from '../../core/services/recyclage.service';
import { WasteLot } from '../../core/models/waste-lot.model';

@Component({
  selector: 'app-my-waste-lots',
  standalone: true,
  imports: [CommonModule, RouterModule],
  templateUrl: './my-waste-lots.component.html',
  styleUrls: ['./my-waste-lots.component.css'],
})
export class MyWasteLotsComponent implements OnInit {
  wasteLots: WasteLot[] = [];
  loading = false;
  errorMessage = '';

  // temporaire
  vendorId = 1;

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
        console.error('My waste lots error:', error);
        this.errorMessage =
          error?.error?.message ||
          error?.error?.error ||
          `Erreur ${error?.status || ''} lors du chargement des déchets.`;
        this.loading = false;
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
}