import { Routes } from '@angular/router';

import { authGuard } from './core/guards/auth.guard';
import { guestGuard } from './core/guards/guest.guard';

export const routes: Routes = [
  {
    path: '',
    loadComponent: () =>
      import('./layout/auth-layout/auth-layout.component').then(
        (module) => module.AuthLayoutComponent,
      ),
    children: [
      {
        path: 'sign-in',
        canActivate: [guestGuard],
        loadComponent: () =>
          import('./pages/sign-in/sign-in.component').then((module) => module.SignInComponent),
      },
      {
        path: 'sign-up',
        canActivate: [guestGuard],
        loadComponent: () =>
          import('./pages/sign-up/sign-up.component').then((module) => module.SignUpComponent),
      },
      {
        path: 'forgot-password',
        canActivate: [guestGuard],
        loadComponent: () =>
          import('./pages/forgot-password/forgot-password.component').then(
            (module) => module.ForgotPasswordComponent,
          ),
      },
      {
        path: 'reset-password',
        canActivate: [guestGuard],
        loadComponent: () =>
          import('./pages/reset-password/reset-password.component').then(
            (module) => module.ResetPasswordComponent,
          ),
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
    ],
  },
  {
    path: '',
    loadComponent: () =>
      import('./layout/main-layout/main-layout.component').then(
        (module) => module.MainLayoutComponent,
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
          path: 'subscriptions',
          loadComponent: () =>
            import('./pages/abonnement/subscriptions/subscriptions.component').then(module => module.SubscriptionsComponent),
      },
      {
          path: 'success',
          loadComponent: () =>
            import('./pages/abonnement/subscriptionSuccess/success.component').then(m => m.SuccessComponent),
        },
        {
            path: 'my-subscription',
            canActivate: [authGuard], // obligatoire pour vérifier que l'utilisateur est connecté
            loadComponent: () =>
              import('./pages/abonnement/my-subscription/my-subscription.component').then(
                (module) => module.MySubscriptionComponent
              ),
          },
       {
        path: 'subscription-history',
        canActivate: [authGuard], // protège l'accès (user connecté seulement)
        loadComponent: () =>
          import('./pages/abonnement/subscription-history/subscription-history.component')
            .then((module) => module.SubscriptionHistoryComponent),
      },
      {
        path: 'contact',
        loadComponent: () =>
          import('./pages/contact/contact.component').then((module) => module.ContactComponent),
      },
      {
        path: 'profile',
        canActivate: [authGuard],
        loadComponent: () =>
          import('./pages/profile/profile.component').then((module) => module.ProfileComponent),
      },
      {
        path: 'profile/edit',
        canActivate: [authGuard],
        loadComponent: () =>
          import('./pages/profile/profile.component').then((module) => module.ProfileComponent),
        data: { profileMode: 'edit' },
      },
      {
        path: 'profile/security',
        canActivate: [authGuard],
        loadComponent: () =>
          import('./pages/profile/profile.component').then((module) => module.ProfileComponent),
        data: { profileMode: 'password' },
      },
      {
        path: 'settings',
        canActivate: [authGuard],
        loadComponent: () =>
          import('./pages/profile/profile.component').then((module) => module.ProfileComponent),
        data: { profileMode: 'password' },
      },
      {
        path: 'settings/security',
        canActivate: [authGuard],
        loadComponent: () =>
          import('./pages/profile/profile.component').then((module) => module.ProfileComponent),
        data: { profileMode: 'password' },
      },
      {
        path: 'avatar-setup',
        canActivate: [authGuard],
        loadComponent: () =>
          import('./pages/avatar-setup/avatar-setup.component').then((module) => module.AvatarSetupComponent),
      },
      {
        path: 'avatar/setup',
        canActivate: [authGuard],
        loadComponent: () =>
          import('./pages/avatar-setup/avatar-setup.component').then((module) => module.AvatarSetupComponent),
      },
      {
        path: 'users',
        pathMatch: 'full',
        redirectTo: 'profile',
      },
      {
        path: '**',
        redirectTo: 'home',
      },
    ],
  },
];
