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
  selector: 'app-all-collections',
  standalone: true,
  imports: [CommonModule, FormsModule],
  templateUrl: './all-collections.component.html',
  styleUrl: './all-collections.component.scss',
})
export class AllCollectionsComponent implements OnInit {
  private apiUrl = 'http://localhost:8089/backend/api/collections';

  loading = signal(false);
  errorMessage = signal('');
  collections = signal<CollectionModel[]>([]);

  selectedStatus = signal<string>('ALL');
  searchTerm = signal<string>('');

  readonly statuses = ['ALL', 'PLANNED', 'IN_PROGRESS', 'DONE', 'FAILED', 'CANCELLED'];

  filteredCollections = computed(() => {
    const status = this.selectedStatus();
    const term = this.searchTerm().trim().toLowerCase();

    return this.collections().filter((item) => {
      const matchesStatus = status === 'ALL' || item.status === status;

      const collectionText =
        `${item.id ?? ''} ${item.wasteLot?.id ?? ''} ${item.wasteLot?.wasteType ?? ''} ${item.wasteLot?.description ?? ''}`.toLowerCase();

      const partnerText =
        `${item.recyclePartner?.fullName ?? ''} ${item.recyclePartner?.email ?? ''}`.toLowerCase();

      const vendorText =
        `${item.wasteLot?.vendor?.fullName ?? ''} ${item.wasteLot?.vendor?.email ?? ''}`.toLowerCase();

      const matchesSearch =
        !term ||
        collectionText.includes(term) ||
        partnerText.includes(term) ||
        vendorText.includes(term);

      return matchesStatus && matchesSearch;
    });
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
        console.error('All collections load error:', error);
        this.errorMessage.set(
          error?.error?.message ||
            error?.error?.error ||
            `Erreur ${error?.status || ''} lors du chargement des collectes.`
        );
        this.loading.set(false);
      },
    });
  }

  deleteCollection(id?: number): void {
  if (!id) return;

  const confirmed = window.confirm('Are you sure you want to delete this collection?');
  if (!confirmed) return;

  this.errorMessage.set('');

  this.http.delete(`${this.apiUrl}/${id}`).subscribe({
    next: () => {
      this.loadCollections();
    },
    error: (error) => {
      console.error('Delete collection error:', error);

      this.errorMessage.set(
        error?.error?.message ||
          error?.error?.error ||
          'Cannot delete this collection.'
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
}