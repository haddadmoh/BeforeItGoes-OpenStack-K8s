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
  processedQuantity?: number;
  compostProduced?: number;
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
  selector: 'app-processing-overview',
  standalone: true,
  imports: [CommonModule, FormsModule],
  templateUrl: './processing-overview.component.html',
  styleUrl: './processing-overview.component.scss',
})
export class ProcessingOverviewComponent implements OnInit {
  private apiUrl = 'http://localhost:8089/backend/api/waste-lots';

  loading = signal(false);
  errorMessage = signal('');
  wasteLots = signal<WasteLot[]>([]);

  selectedStatus = signal<string>('ALL');

  readonly statuses = ['ALL', 'COLLECTED', 'PROCESSING', 'RECYCLED', 'DELIVERED'];

  processingWasteLots = computed(() => {
    const allowed = ['COLLECTED', 'PROCESSING', 'RECYCLED', 'DELIVERED'];
    const status = this.selectedStatus();

    return this.wasteLots().filter((lot) => {
      const inOverview = allowed.includes(lot.status ?? '');
      const statusMatch = status === 'ALL' || lot.status === status;
      return inOverview && statusMatch;
    });
  });

  stats = computed(() => {
    const lots = this.processingWasteLots();

    return {
      collected: lots.filter((lot) => lot.status === 'COLLECTED').length,
      processing: lots.filter((lot) => lot.status === 'PROCESSING').length,
      recycled: lots.filter((lot) => lot.status === 'RECYCLED').length,
      delivered: lots.filter((lot) => lot.status === 'DELIVERED').length,
    };
  });

  constructor(private http: HttpClient) {}

  ngOnInit(): void {
    this.loadWasteLots();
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
        console.error('Processing overview load error:', error);
        this.errorMessage.set(
          error?.error?.message ||
            error?.error?.error ||
            `Erreur ${error?.status || ''} lors du chargement de la vue traitement.`
        );
        this.loading.set(false);
      },
    });
  }

  onStatusChange(value: string): void {
    this.selectedStatus.set(value);
  }

  getStatusClass(status?: string): string {
    switch (status) {
      case 'COLLECTED':
        return 'status-badge collected';
      case 'PROCESSING':
        return 'status-badge processing';
      case 'RECYCLED':
        return 'status-badge recycled';
      case 'DELIVERED':
        return 'status-badge delivered';
      default:
        return 'status-badge';
    }
  }

  getStatusLabel(status?: string): string {
    switch (status) {
      case 'COLLECTED':
        return 'Collected';
      case 'PROCESSING':
        return 'Processing';
      case 'RECYCLED':
        return 'Recycled';
      case 'DELIVERED':
        return 'Delivered';
      default:
        return status || '-';
    }
  }
}