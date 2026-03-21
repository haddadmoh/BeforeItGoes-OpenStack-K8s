import { Routes } from '@angular/router';
import { AddOfferComponent } from './pages/marketPlace/offers/add-offer/add-offer.component';
import { authGuard, guestGuard, vendorGuard } from './auth/guards/auth.guard';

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
        path: 'contact',
        loadComponent: () =>
          import('./pages/contact/contact.component').then((module) => module.ContactComponent),
      },
      {
        path: 'users',
        loadComponent: () =>
          import('./pages/users/users.component').then((module) => module.UsersComponent),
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
      // ── Auth pages (pas de layout) ───────────────────────
      {
        path: 'login',
        canActivate: [guestGuard], // redirige si déjà connecté
        loadComponent: () => import('./auth/login/login.component').then((m) => m.LoginComponent),
      },
      {
        path: 'reservations',
        canActivate: [authGuard],
        loadComponent: () =>
          import('./pages/marketPlace/reservations/reservations.component').then(
            (m) => m.ReservationsComponent,
          ),
      },
      {
        path: 'notifications',
        canActivate: [authGuard],
        loadComponent: () =>
          import('./pages/marketPlace/notifications/components/notifications-page/notifications-page.component').then(
            (m) => m.NotificationsPageComponent,
          ),
      },
      {
        path: '**',
        redirectTo: 'home',
      },
    ],
  },
];
