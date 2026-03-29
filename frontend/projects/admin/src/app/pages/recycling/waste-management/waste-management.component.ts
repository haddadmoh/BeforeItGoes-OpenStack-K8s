import { Component, OnInit, computed, signal } from '@angular/core';
import { CommonModule } from '@angular/common';
import { FormsModule } from '@angular/forms';
import { HttpClient } from '@angular/common/http';

interface WasteLot {
  id?: number;
  wasteType: 'ORGANIC_FOOD' | 'NON_ORGANIC' | 'OTHER';
  quantity: number;
  status?:
    | 'DECLARED'
    | 'ASSIGNED'
    | 'COLLECTION_PLANNED'
    | 'COLLECTED'
    | 'PROCESSING'
    | 'RECYCLED'
    | 'DELIVERED'
    | 'CANCELLED';
  description?: string;
  rejectionReason?: string;
  createdAt?: string;
  vendor?: {
    id?: number;
    fullName?: string;
    email?: string;
  };
  recyclePartner?: {
    id?: number;
    fullName?: string;
    email?: string;
  };
}

@Component({
  selector: 'app-waste-management',
  standalone: true,
  imports: [CommonModule, FormsModule],
  templateUrl: './waste-management.component.html',
  styleUrl: './waste-management.component.scss',
})
export class WasteManagementComponent implements OnInit {
  private apiUrl = 'http://localhost:8089/backend/api/waste-lots';

  loading = signal(false);
  errorMessage = signal('');
  wasteLots = signal<WasteLot[]>([]);

  selectedStatus = signal<string>('ALL');
  searchTerm = signal<string>('');

  readonly statuses = [
    'ALL',
    'DECLARED',
    'COLLECTION_PLANNED',
    'COLLECTED',
    'PROCESSING',
    'RECYCLED',
    'DELIVERED',
    'CANCELLED',
  ];

  filteredWasteLots = computed(() => {
    const status = this.selectedStatus();
    const term = this.searchTerm().trim().toLowerCase();

    return this.wasteLots().filter((lot) => {
      const matchesStatus = status === 'ALL' || lot.status === status;

      const vendorText = `${lot.vendor?.fullName ?? ''} ${lot.vendor?.email ?? ''}`.toLowerCase();
      const partnerText =
        `${lot.recyclePartner?.fullName ?? ''} ${lot.recyclePartner?.email ?? ''}`.toLowerCase();
      const lotText =
        `${lot.id ?? ''} ${lot.wasteType ?? ''} ${lot.description ?? ''} ${lot.rejectionReason ?? ''}`.toLowerCase();

      const matchesSearch =
        !term ||
        lotText.includes(term) ||
        vendorText.includes(term) ||
        partnerText.includes(term);

      return matchesStatus && matchesSearch;
    });
  });

  constructor(private http: HttpClient) {}

  ngOnInit(): void {
    this.loadWasteLots();
  }

  canDelete(status?: string): boolean {
    return status === 'DECLARED' || status === 'CANCELLED';
  }

  loadWasteLots(): void {
    this.loading.set(true);
    this.errorMessage.set('');

    this.http.get<WasteLot[]>(this.apiUrl).subscribe({
      next: (data) => {
        this.wasteLots.set(data ?? []);
        this.loading.set(false);
      },
      error: (error) => {
        console.error('Waste management load error:', error);
        this.errorMessage.set(
          error?.error?.message ||
            error?.error?.error ||
            `Erreur ${error?.status || ''} lors du chargement des déchets.`
        );
        this.loading.set(false);
      },
    });
  }

  deleteWasteLot(id?: number): void {
    if (!id) return;

    const confirmed = window.confirm('Are you sure you want to delete this waste lot?');
    if (!confirmed) return;

    this.errorMessage.set('');

    this.http.delete(`${this.apiUrl}/${id}`).subscribe({
      next: () => {
        this.loadWasteLots();
      },
      error: (error) => {
        console.error('Delete error:', error);

        this.errorMessage.set(
          error?.error?.message ||
            error?.error?.error ||
            'Cannot delete this waste lot. It may already be processed.'
        );
      },
    });
  }

  onStatusChange(value: string): void {
    this.selectedStatus.set(value);
  }

  onSearchChange(value: string): void {
    this.searchTerm.set(value);
  }

  getStatusClass(status?: string): string {
    switch (status) {
      case 'DECLARED':
        return 'status-badge declared';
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
      case 'ASSIGNED':
        return 'status-badge assigned';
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
      case 'PROCESSING':
        return 'Processing';
      case 'RECYCLED':
        return 'Recycled';
      case 'DELIVERED':
        return 'Delivered';
      case 'CANCELLED':
        return 'Cancelled';
      case 'ASSIGNED':
        return 'Assigned';
      default:
        return status || '-';
    }
  }
}