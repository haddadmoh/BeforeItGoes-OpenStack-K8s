import { Component, OnInit, inject, DestroyRef } from '@angular/core';
import { OfferService } from '../../core/services/offer.service';
import { OfferPlan } from '../../core/models/offer-plan.model';
import { takeUntilDestroyed } from '@angular/core/rxjs-interop';
import { CommonModule, DatePipe } from '@angular/common';  // <-- Ajouté
import { RouterModule } from '@angular/router';             // <-- Pour routerLink
import { Location } from '@angular/common';

@Component({
  selector: 'app-offers-list',
  standalone: true,
  imports: [CommonModule, RouterModule],  // <-- Ajouté
  templateUrl: './offers-list.component.html',
  styleUrls: ['./offers-list.component.scss'],
})
export class OffersListComponent implements OnInit {
  private offerService = inject(OfferService);
  private destroyRef = inject(DestroyRef);
  private location = inject(Location);


  offers: OfferPlan[] = [];
  isLoading = true;
  errorMessage = '';
  successMessage = '';

  ngOnInit(): void {
    this.loadOffers();
  }

  loadOffers(): void {
  this.isLoading = true;
  this.errorMessage = '';
  this.offerService.getAll()
    .pipe(takeUntilDestroyed(this.destroyRef))
    .subscribe({
      next: (offers) => {
        console.log('Offres récupérées :', offers);
        this.offers = offers;
        this.isLoading = false;
      },
      error: (err) => {
        console.error('Erreur chargement offres :', err);
        this.errorMessage = 'Impossible de charger les offres';
        this.isLoading = false;
      }
    });
}

  deleteOffer(offer: OfferPlan): void {
    console.log('CLICK DELETE 👉', offer);
    if (!window.confirm(`Supprimer l'offre "${offer.title}" ?`)) return;

    this.offerService.delete(offer.id!)
      .pipe(takeUntilDestroyed(this.destroyRef))
      .subscribe({
        next: () => {
          this.successMessage = 'Offre supprimée avec succès';
          this.loadOffers();
        },
        error: () => {
          this.errorMessage = 'Erreur lors de la suppression';
        }
      });
  }
  goBack(): void {
  this.location.back();
}
}
