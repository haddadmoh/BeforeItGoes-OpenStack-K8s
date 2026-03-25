import { Component, OnInit, computed, signal } from '@angular/core';
import { CommonModule } from '@angular/common';
import { FormsModule } from '@angular/forms';
import { HttpClient } from '@angular/common/http';

interface User {
  id?: number;
  fullName?: string;
  email?: string;
  role?: string;
  status?: string;
}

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
  selector: 'app-assignments',
  standalone: true,
  imports: [CommonModule, FormsModule],
  templateUrl: './assignments.component.html',
  styleUrl: './assignments.component.scss',
})
export class AssignmentsComponent implements OnInit {
  private wasteApi = 'http://localhost:8089/backend/api/waste-lots';
private usersApi = 'http://localhost:8089/backend/api/admin/users';

  loading = signal(false);
  assigning = signal<number | null>(null);
  errorMessage = signal('');
  successMessage = signal('');

  wasteLots = signal<WasteLot[]>([]);
  partners = signal<User[]>([]);

  selectedPartnerByLot = signal<Record<number, string>>({});

  assignableWasteLots = computed(() =>
    this.wasteLots().filter((lot) => lot.status === 'DECLARED' || lot.status === 'ASSIGNED')
  );

  constructor(private http: HttpClient) {}

  ngOnInit(): void {
    this.loadData();
  }

  loadData(): void {
    this.loading.set(true);
    this.errorMessage.set('');
    this.successMessage.set('');

    this.http.get<WasteLot[]>(this.wasteApi).subscribe({
      next: (wasteData) => {
        this.wasteLots.set(wasteData ?? []);

        this.http.get<User[]>(this.usersApi).subscribe({
          next: (usersData) => {
            const filteredPartners = (usersData ?? []).filter(
              (user) => user.role === 'RECYCLE_PARTNER' && user.status === 'ACTIVE'
            );

            this.partners.set(filteredPartners);

            const currentSelections: Record<number, string> = {};
            this.assignableWasteLots().forEach((lot) => {
              currentSelections[lot.id!] = lot.recyclePartner?.id?.toString() || '';
            });
            this.selectedPartnerByLot.set(currentSelections);

            this.loading.set(false);
          },
          error: (error) => {
            console.error('Partners load error:', error);
            this.errorMessage.set(
              error?.error?.message ||
                error?.error?.error ||
                `Erreur ${error?.status || ''} lors du chargement des partenaires.`
            );
            this.loading.set(false);
          },
        });
      },
      error: (error) => {
        console.error('Waste lots load error:', error);
        this.errorMessage.set(
          error?.error?.message ||
            error?.error?.error ||
            `Erreur ${error?.status || ''} lors du chargement des déchets.`
        );
        this.loading.set(false);
      },
    });
  }

  updateSelectedPartner(lotId: number, partnerId: string): void {
    this.selectedPartnerByLot.update((current) => ({
      ...current,
      [lotId]: partnerId,
    }));
  }

  assignPartner(lot: WasteLot): void {
    const lotId = lot.id!;
    const selectedPartnerId = this.selectedPartnerByLot()[lotId];

    this.errorMessage.set('');
    this.successMessage.set('');

    if (!selectedPartnerId) {
      this.errorMessage.set(`Veuillez sélectionner un partenaire pour le lot #${lotId}.`);
      return;
    }

    this.assigning.set(lotId);

    this.http
      .put<WasteLot>(`${this.wasteApi}/${lotId}/assign-partner/${selectedPartnerId}`, {})
      .subscribe({
        next: () => {
          this.successMessage.set(`Le lot #${lotId} a été assigné avec succès.`);
          this.assigning.set(null);
          this.loadData();
        },
        error: (error) => {
          console.error('Assign partner error:', error);
          this.errorMessage.set(
            error?.error?.message ||
              error?.error?.error ||
              `Erreur ${error?.status || ''} lors de l’assignation du lot #${lotId}.`
          );
          this.assigning.set(null);
        },
      });
  }

  getStatusClass(status?: string): string {
    switch (status) {
      case 'DECLARED':
        return 'status-badge declared';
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
      case 'ASSIGNED':
        return 'Assigned';
      default:
        return status || '-';
    }
  }
}