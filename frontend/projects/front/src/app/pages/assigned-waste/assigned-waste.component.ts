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

  // temporaire
  partnerId = 2;

  constructor(private recyclageService: RecyclageService) {}

  ngOnInit(): void {
    this.loadAssignedWaste();
  }

  loadAssignedWaste(): void {
    this.loading = true;
    this.errorMessage = '';

    this.recyclageService.getAllWasteLots().subscribe({
      next: (data) => {
        this.wasteLots = data;

        this.filteredWasteLots = this.wasteLots.filter((lot) => {
          const partnerMatch = lot.recyclePartner?.id === this.partnerId;
          const assignedStatus =
            lot.status === 'ASSIGNED' ||
            lot.status === 'COLLECTION_PLANNED' ||
            lot.status === 'COLLECTED' ||
            lot.status === 'PROCESSING' ||
            lot.status === 'RECYCLED' ||
            lot.status === 'DELIVERED';

          return partnerMatch || assignedStatus;
        });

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