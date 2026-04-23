import { Component, OnInit, inject } from '@angular/core';
import { CommonModule } from '@angular/common';
import { FormsModule } from '@angular/forms';
import { SubscriptionService, Subscription } from '../../../core/services/subscription.service';
import { HttpErrorResponse } from '@angular/common/http';

@Component({
  selector: 'app-subscription-history',
  standalone: true,
  imports: [CommonModule, FormsModule],
  templateUrl: './subscription-history.component.html',
  styleUrls: ['./subscription-history.component.scss']
})
export class SubscriptionHistoryComponent implements OnInit {

  private subscriptionService = inject(SubscriptionService);

  subscriptions: Subscription[] = [];
  filteredSubscriptions: Subscription[] = [];
  isLoading = true;
  error = false;

  // 🔹 Recherche & filtre
  searchTerm: string = '';
  statusFilter: string = '';

  ngOnInit(): void {
    this.subscriptionService.getHistory().subscribe({
      next: (data: Subscription[]) => {   // typage explicite
        console.log("🔥 HISTORY DATA =", data);
        this.subscriptions = data;
        this.applyFilters(); // appliquer filtre dès le chargement
        this.error = data.length === 0;
        this.isLoading = false;
      },
      error: (err: HttpErrorResponse) => { // type ajouté
        console.error("Erreur historique:", err);
        this.error = true;
        this.isLoading = false;
      }
    });
  }

  // 🔹 badge status pour chaque abonnement
  getStatusClass(status?: string): string {
    switch (status) {
      case 'ACTIVE': return 'bg-success';
      case 'EXPIRED': return 'bg-secondary';
      case 'CANCELLED': return 'bg-danger';
      default: return 'bg-dark';
    }
  }

  // 🔹 Méthode pour retourner au composant subscriptions
  goBack(): void {
    window.history.back(); // simple retour
  }

  // 🔹 filtrer selon searchTerm et statusFilter
  applyFilters(): void {
    this.filteredSubscriptions = this.subscriptions.filter(sub => {
      const matchesName = sub.subscriptionPlan.name
        .toLowerCase()
        .includes(this.searchTerm.toLowerCase());
      const matchesStatus = this.statusFilter
        ? sub.status === this.statusFilter
        : true;
      return matchesName && matchesStatus;
    });
  }
}
