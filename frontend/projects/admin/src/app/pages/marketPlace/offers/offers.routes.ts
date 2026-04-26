import { Routes } from '@angular/router';

export const ADMIN_OFFERS_ROUTES: Routes = [
  {
    path: '',
    loadComponent: () =>
      import('./components/offer-list/offer-list.component').then((module) => module.OfferListComponent),
  },
  {
    path: 'new',
    loadComponent: () =>
      import('./components/offer-form/offer-form.component').then((module) => module.OfferFormComponent),
  },
  {
    path: ':id',
    loadComponent: () =>
      import('./components/offer-detail/offer-detail.component').then((module) => module.OfferDetailComponent),
  },
  {
    path: ':id/edit',
    loadComponent: () =>
      import('./components/offer-form/offer-form.component').then((module) => module.OfferFormComponent),
  },
];
