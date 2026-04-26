import { Routes } from '@angular/router';
import { authGuard, guestGuard, vendorGuard } from './auth/guards/auth.guard';
import { paymentGuard } from './pages/marketPlace/payments/guards/payment.guard';

export const routes: Routes = [
  {
    path: '',
    loadComponent: () =>
      import('./layout/front-layout/front-layout.component').then(
        (module) => module.FrontLayoutComponent,
      ),
    children: [
      { path: '', pathMatch: 'full', redirectTo: 'home' },
      {
        path: 'home',
        loadComponent: () =>
          import('./pages/home/home.component').then((m) => m.HomeComponent),
      },
      {
        path: 'about',
        loadComponent: () =>
          import('./pages/about/about.component').then((m) => m.AboutComponent),
      },
      {
        path: 'shop',
        loadComponent: () =>
          import('./pages/shop/shop.component').then((m) => m.ShopComponent),
      },
      {
        path: 'contact',
        loadComponent: () =>
          import('./pages/contact/contact.component').then((m) => m.ContactComponent),
      },
      {
        path: 'users',
        loadComponent: () =>
          import('./pages/users/users.component').then((m) => m.UsersComponent),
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
        path: 'login',
        canActivate: [guestGuard],
        loadComponent: () =>
          import('./auth/login/login.component').then((m) => m.LoginComponent),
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
      // ✅ /payment — nouvelle réservation (données temporaires du dialog)
      {
        path: 'payment',
        canActivate: [authGuard, paymentGuard],
        loadComponent: () =>
          import('./pages/marketPlace/payments/components/payment/payment.component').then(
            (m) => m.PaymentComponent,
          ),
      },
      // ✅ /payment/:id — paiement d'une réservation existante
      {
        path: 'payment/:id',
        canActivate: [authGuard, paymentGuard],
        loadComponent: () =>
          import('./pages/marketPlace/payments/components/payment/payment.component').then(
            (m) => m.PaymentComponent,
          ),
      },
      // ✅ Demo tracking GPS temps réel
      {
        path: 'delivery/demo',
        canActivate: [authGuard],
        loadComponent: () =>
          import('./pages/marketPlace/delivery/delivery-demo.component').then(
            (m) => m.DeliveryDemoComponent,
          ),
      },
      {
        path: 'delivery/:id',
        canActivate: [authGuard],
        loadComponent: () =>
          import('./pages/marketPlace/delivery/delivery-page.component').then(
            (m) => m.DeliveryPageComponent,
          ),
      },
      {
        path: 'vendor/dashboard',
        canActivate: [vendorGuard],
        loadComponent: () =>
          import('./pages/marketPlace/analytics/vendor-dashboard/vendor-dashboard.component').then(
            (m) => m.VendorDashboardComponent,
          ),
      },
      {
        path: 'sign-up',
        canActivate: [guestGuard],
        loadComponent: () =>
          import('./auth/signup/signup.component').then((m) => m.SignupComponent),
      },
      {
        path: 'auth/verify-email',
        loadComponent: () =>
          import('./pages/verify-email/verify-email.component').then(
            (m) => m.VerifyEmailComponent,
          ),
      },
      {
        path: 'auth/external/callback',
        loadComponent: () =>
          import('./pages/external-auth-callback/external-auth-callback.component').then(
            (m) => m.ExternalAuthCallbackComponent,
          ),
      },
      {
        path: 'profile',
        canActivate: [authGuard],
        loadComponent: () =>
          import('./pages/profile/profile.component').then((m) => m.ProfileComponent),
      },
      {
        path: 'favorites',
        canActivate: [authGuard],
        loadComponent: () =>
          import('./pages/marketPlace/favorites/favorites.component').then(
            (m) => m.FavoritesComponent,
          ),
      },
      {
        path: 'recycle-partners',
        loadComponent: () =>
          import('./pages/recycle-partners/recycle-partners.component').then(
            (m) => m.RecyclePartnersComponent,
          ),
      },
      { path: '**', redirectTo: 'home' },
    ],
  },
];
