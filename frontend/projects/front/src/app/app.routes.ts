import { Routes } from '@angular/router';

import { authGuard } from './core/guards/auth.guard';
import { guestGuard } from './core/guards/guest.guard';

export const routes: Routes = [
  // ── Checkin — completely standalone, no layout, no header ──
  {
    path: 'checkin',
    loadComponent: () =>
      import('./pages/checkin/checkin.component').then(m => m.CheckinComponent),
  },

  // ── Main layout ──────────────────────────────────────────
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
        loadComponent: () => import('./pages/home/home.component').then(m => m.HomeComponent),
      },
      {
        path: 'about',
        loadComponent: () => import('./pages/about/about.component').then(m => m.AboutComponent),
      },
      {
        path: 'shop',
        loadComponent: () => import('./pages/shop/shop.component').then(m => m.ShopComponent),
      },
      {
        path: 'recycle-partners',
        loadComponent: () => import('./pages/recycle-partners/recycle-partners.component').then(m => m.RecyclePartnersComponent),
      },
      {
        path: 'contact',
        loadComponent: () => import('./pages/contact/contact.component').then(m => m.ContactComponent),
      },
      {
        path: 'sign-in',
        canActivate: [guestGuard],
        loadComponent: () => import('./pages/sign-in/sign-in.component').then(m => m.SignInComponent),
      },
      {
        path: 'auth/external/callback',
        loadComponent: () => import('./pages/external-auth-callback/external-auth-callback.component').then(m => m.ExternalAuthCallbackComponent),
      },
      {
        path: 'auth/verify-email',
        loadComponent: () => import('./pages/verify-email/verify-email.component').then(m => m.VerifyEmailComponent),
      },
      {
        path: 'sign-up',
        canActivate: [guestGuard],
        loadComponent: () => import('./pages/sign-up/sign-up.component').then(m => m.SignUpComponent),
      },
      {
        path: 'profile',
        canActivate: [authGuard],
        loadComponent: () => import('./pages/profile/profile.component').then(m => m.ProfileComponent),
      },
      {
        path: 'events',
        loadComponent: () => import('./pages/events/events.component').then(m => m.EventsComponent),
      },
      {
        path: 'my-registrations',
        canActivate: [authGuard],
        loadComponent: () => import('./pages/my-registrations/my-registrations.component').then(m => m.MyRegistrationsComponent),
      },
      { path: 'users', pathMatch: 'full', redirectTo: 'profile' },
      { path: '**', redirectTo: 'home' },
    ],
  },
];