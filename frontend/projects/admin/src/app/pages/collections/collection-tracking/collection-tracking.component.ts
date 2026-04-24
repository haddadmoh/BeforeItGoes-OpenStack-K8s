import { Component, OnInit, computed, signal } from '@angular/core';
import { CommonModule } from '@angular/common';
import { FormsModule } from '@angular/forms';
import { HttpClient } from '@angular/common/http';

interface CollectionModel {
  id?: number;
  collectedAt?: string;
  status?: 'PLANNED' | 'IN_PROGRESS' | 'DONE' | 'FAILED' | 'CANCELLED';
  wasteLot?: {
    id?: number;
    wasteType?: string;
    quantity?: number;
    description?: string;
    vendor?: {
      id?: number;
      fullName?: string;
      email?: string;
    };
  };
  recyclePartner?: {
    id?: number;
    fullName?: string;
    email?: string;
  };
}

@Component({
  selector: 'app-collection-tracking',
  standalone: true,
  imports: [CommonModule, FormsModule],
  templateUrl: './collection-tracking.component.html',
  styleUrl: './collection-tracking.component.scss',
})
export class CollectionTrackingComponent implements OnInit {
  private apiUrl = 'http://localhost:8089/backend/api/collections';

  loading = signal(false);
  errorMessage = signal('');
  collections = signal<CollectionModel[]>([]);

  selectedStatus = signal<string>('ALL');

  readonly statuses = ['ALL', 'PLANNED', 'IN_PROGRESS', 'DONE', 'FAILED', 'CANCELLED'];

  filteredCollections = computed(() => {
    const status = this.selectedStatus();
    return this.collections().filter((item) => status === 'ALL' || item.status === status);
  });

  stats = computed(() => {
    const items = this.collections();
    return {
      planned: items.filter((item) => item.status === 'PLANNED').length,
      progress: items.filter((item) => item.status === 'IN_PROGRESS').length,
      done: items.filter((item) => item.status === 'DONE').length,
      failed: items.filter((item) => item.status === 'FAILED').length,
    };
  });

  constructor(private http: HttpClient) {}

  ngOnInit(): void {
    this.loadCollections();
  }

  loadCollections(): void {
    this.loading.set(true);
    this.errorMessage.set('');

    this.http.get<CollectionModel[]>(this.apiUrl).subscribe({
      next: (data) => {
        this.collections.set(data ?? []);
        this.loading.set(false);
      },
      error: (error) => {
        console.error('Collection tracking load error:', error);
        this.errorMessage.set(
          error?.error?.message ||
            error?.error?.error ||
            `Erreur ${error?.status || ''} lors du chargement du suivi des collectes.`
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
        return 'Planned';
      case 'IN_PROGRESS':
        return 'In Progress';
      case 'DONE':
        return 'Done';
      case 'FAILED':
        return 'Failed';
      case 'CANCELLED':
        return 'Cancelled';
      default:
        return status || '-';
    }
  }

  getProgressPercent(status?: string): number {
    switch (status) {
      case 'PLANNED':
        return 25;
      case 'IN_PROGRESS':
        return 55;
      case 'DONE':
        return 100;
      case 'FAILED':
      case 'CANCELLED':
        return 100;
      default:
        return 0;
    }
  }

  getProgressClass(status?: string): string {
    switch (status) {
      case 'PLANNED':
        return 'progress-fill planned';
      case 'IN_PROGRESS':
        return 'progress-fill progress';
      case 'DONE':
        return 'progress-fill done';
      case 'FAILED':
        return 'progress-fill failed';
      case 'CANCELLED':
        return 'progress-fill cancelled';
      default:
        return 'progress-fill';
    }
  }
}