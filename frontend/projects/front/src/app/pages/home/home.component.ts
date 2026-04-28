import { CommonModule } from '@angular/common';
import { Component, ElementRef, OnInit, inject } from '@angular/core';
import { RouterLink } from '@angular/router';
import { forkJoin, of } from 'rxjs';
import { catchError } from 'rxjs/operators';

import { OfferDto } from '../../core/models/offer.model';
import { DirectoryService } from '../../core/services/directory.service';
import { OfferService } from '../../core/services/offer.service';
import { TranslationService } from '../../core/services/translation.service';

@Component({
  selector: 'app-home',
  imports: [CommonModule, RouterLink],
  templateUrl: './home.component.html',
  styleUrl: './home.component.scss',
})
export class HomeComponent implements OnInit {
  private readonly host = inject(ElementRef<HTMLElement>);
  private readonly offerService = inject(OfferService);
  private readonly directoryService = inject(DirectoryService);
  private readonly translationService = inject(TranslationService);

  featuredOffers: OfferDto[] = [];
  isLoading = true;
  errorMessage = '';
  stats = {
    vendors: 0,
    offers: 0,
    recyclingPartners: 0,
    availableUnits: 0,
  };

  ngOnInit(): void {
    this.loadHomeData();
    this.translatePage();
  }

  imageFor(offer: OfferDto): string {
    return offer.imageUrl || 'img/product/1.png';
  }

  trackOffer(_: number, offer: OfferDto): number {
    return offer.id;
  }

  private loadHomeData(): void {
    this.isLoading = true;
    this.errorMessage = '';

    forkJoin({
      offers: this.offerService.getAll(0, 4).pipe(catchError(() => of(null))),
      vendors: this.directoryService.getVendors().pipe(catchError(() => of([]))),
      recyclePartners: this.directoryService.getRecyclePartners().pipe(catchError(() => of([]))),
    }).subscribe(({ offers, vendors, recyclePartners }) => {
      const offerContent = offers?.content ?? [];
      this.featuredOffers = offerContent;
      this.stats = {
        vendors: vendors.length,
        offers: offers?.totalElements ?? offerContent.length,
        recyclingPartners: recyclePartners.length,
        availableUnits: offerContent.reduce((total, offer) => total + (offer.quantityAvailable ?? 0), 0),
      };
      this.errorMessage = offers ? '' : 'Featured offers could not be loaded right now.';
      this.isLoading = false;
      this.translatePage();
    });
  }

  private translatePage(): void {
    globalThis.setTimeout(() => this.translationService.translatePage(this.host.nativeElement), 200);
  }
}
