import { Routes } from '@angular/router';

import { authGuard } from './core/guards/auth.guard';
import { guestGuard } from './core/guards/guest.guard';
import { vendorGuard } from './core/guards/vendor.guard';

export const routes: Routes = [
  {
    path: '',
    loadComponent: () =>
      import('./layout/front-layout/front-layout.component').then(
        (module) => module.FrontLayoutComponent,
      ),
    children: [
      {
        path: '',
        pathMatch: 'full',
        redirectTo: 'home',
      },
      {
        path: 'home',
        loadComponent: () =>
          import('./pages/home/home.component').then((module) => module.HomeComponent),
      },
      {
        path: 'about',
        loadComponent: () =>
          import('./pages/about/about.component').then((module) => module.AboutComponent),
      },
      {
        path: 'shop',
        loadComponent: () =>
          import('./pages/shop/shop.component').then((module) => module.ShopComponent),
      },
      {
        path: 'recycle-partners',
        loadComponent: () =>
          import('./pages/recycle-partners/recycle-partners.component').then(
            (module) => module.RecyclePartnersComponent,
          ),
      },
      {
        path: 'contact',
        loadComponent: () =>
          import('./pages/contact/contact.component').then((module) => module.ContactComponent),
      },
      {
        path: 'sign-in',
        canActivate: [guestGuard],
        loadComponent: () =>
          import('./pages/sign-in/sign-in.component').then((module) => module.SignInComponent),
      },
      {
        path: 'auth/external/callback',
        loadComponent: () =>
          import('./pages/external-auth-callback/external-auth-callback.component').then(
            (module) => module.ExternalAuthCallbackComponent,
          ),
      },
      {
        path: 'auth/verify-email',
        loadComponent: () =>
          import('./pages/verify-email/verify-email.component').then(
            (module) => module.VerifyEmailComponent,
          ),
      },
      {
        path: 'sign-up',
        canActivate: [guestGuard],
        loadComponent: () =>
          import('./pages/sign-up/sign-up.component').then((module) => module.SignUpComponent),
      },
      {
        path: 'profile',
        canActivate: [authGuard],
        loadComponent: () =>
          import('./pages/profile/profile.component').then((module) => module.ProfileComponent),
      },
      {
        path: 'users',
        pathMatch: 'full',
        redirectTo: 'profile',
      },
      {
        path: 'offers',
        loadComponent: () =>
          import('./pages/marketPlace/offers/offers-list/offers-list.component').then(
            (m) => m.OffersListComponent,
          ),
      },
      {
        path: 'add-offer',
        canActivate: [vendorGuard],
        loadComponent: () =>
          import('./pages/marketPlace/offers/add-offer/add-offer.component').then(
            (m) => m.AddOfferComponent,
          ),
      },
      {
        path: 'offers/details/:id',
        canActivate: [authGuard],
        loadComponent: () =>
          import('./pages/marketPlace/offers/offer-details/offer-details.component').then(
            (m) => m.OfferDetailsComponent,
          ),
      },
      {
        path: 'favorites',
        loadComponent: () =>
          import('./pages/marketPlace/favorites/favorites.component').then(
            (m) => m.FavoritesComponent,
          ),
      },
      {
        path: '**',
        redirectTo: 'home',
      },
    ],
  },
];
