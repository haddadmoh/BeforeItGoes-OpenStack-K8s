import { Routes } from '@angular/router';

import { authGuard } from './core/guards/auth.guard';
import { guestGuard } from './core/guards/guest.guard';
import { roleGuard } from './core/guards/role.guard';

export const routes: Routes = [
  {
    path: 'checkin',
    loadComponent: () =>
      import('./pages/checkin/checkin.component').then((m) => m.CheckinComponent),
  },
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
        path: 'quick-login',
        canActivate: [guestGuard],
        loadComponent: () =>
          import('./pages/quick-login/quick-login.component').then((module) => module.QuickLoginComponent),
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
        path: 'donations',
        canActivate: [authGuard],
        loadComponent: () =>
          import('./pages/donations/donations.component').then((m) => m.DonationsComponent),
      },
      {
        path: 'reclamations',
        canActivate: [roleGuard(['CLIENT', 'VENDOR'])],
        loadComponent: () =>
          import('./pages/reclamations-page/reclamations-page.component').then((m) => m.ReclamationsPageComponent),
      },
      {
        path: 'recycle-partners',
        loadComponent: () =>
          import('./pages/recycle-partners/recycle-partners.component').then(
            (m) => m.RecyclePartnersComponent,
          ),
      },
      {
        path: 'subscriptions',
        loadComponent: () =>
          import('./pages/abonnement/subscriptions/subscriptions.component').then(
            (m) => m.SubscriptionsComponent,
          ),
      },
      {
        path: 'success',
        loadComponent: () =>
          import('./pages/abonnement/subscriptionSuccess/success.component').then(
            (m) => m.SuccessComponent,
          ),
      },
      {
        path: 'my-subscription',
        canActivate: [authGuard],
        loadComponent: () =>
          import('./pages/abonnement/my-subscription/my-subscription.component').then(
            (m) => m.MySubscriptionComponent,
          ),
      },
      {
        path: 'subscription-history',
        canActivate: [authGuard],
        loadComponent: () =>
          import('./pages/abonnement/subscription-history/subscription-history.component').then(
            (m) => m.SubscriptionHistoryComponent,
          ),
      },
      {
        path: 'contact',
        loadComponent: () =>
          import('./pages/contact/contact.component').then((m) => m.ContactComponent),
      },

      {
        path: 'recyclage',
        loadComponent: () =>
          import('./pages/recyclage-home/recyclage-home.component').then(
            (m) => m.RecyclageHomeComponent,
          ),
      },
      {
        path: 'recyclage/available-waste',
        loadComponent: () =>
          import('./pages/available-waste/available-waste.component').then(
            (m) => m.AvailableWasteComponent,
          ),
      },
      {
        path: 'recyclage/messages/:wasteLotId',
        loadComponent: () =>
          import('./pages/messages/messages.component').then(
            (m) => m.MessagesComponent,
          ),
      },
      {
        path: 'recyclage/declarer',
        loadComponent: () =>
          import('./pages/declare-waste/declare-waste.component').then(
            (m) => m.DeclareWasteComponent,
          ),
      },
      {
        path: 'recyclage/mes-dechets',
        loadComponent: () =>
          import('./pages/my-waste-lots/my-waste-lots.component').then(
            (m) => m.MyWasteLotsComponent,
          ),
      },
      {
        path: 'recyclage/suivi',
        loadComponent: () =>
          import('./pages/waste-tracking/waste-tracking.component').then(
            (m) => m.WasteTrackingComponent,
          ),
      },
      {
        path: 'recyclage/dechets-assignes',
        loadComponent: () =>
          import('./pages/assigned-waste/assigned-waste.component').then(
            (m) => m.AssignedWasteComponent,
          ),
      },
      {
        path: 'recyclage/collectes',
        loadComponent: () =>
          import('./pages/collections/collections.component').then(
            (m) => m.CollectionsComponent,
          ),
      },
      {
        path: 'recyclage/processing/:id',
        loadComponent: () =>
          import('./pages/processing/processing.component').then(
            (m) => m.ProcessingComponent,
          ),
      },
      {
        path: 'recyclage/processing-treatment/:id',
        loadComponent: () =>
          import('./pages/processing-treatment/processing-treatment.component').then(
            (m) => m.ProcessingTreatmentComponent,
          ),
      },
      {
        path: 'recyclage/report/:id',
        loadComponent: () =>
          import('./pages/report/report.component').then(
            (m) => m.ReportComponent,
          ),
      },
      {
        path: 'recyclage/ai-analyzer',
        loadComponent: () =>
          import('./pages/AI/ai-waste-analyzer.component').then(
            (m) => m.AiWasteAnalyzerComponent,
          ),
      },

      {
        path: 'events',
        loadComponent: () =>
          import('./pages/events/events.component').then((m) => m.EventsComponent),
      },
      {
        path: 'my-registrations',
        canActivate: [authGuard],
        loadComponent: () =>
          import('./pages/my-registrations/my-registrations.component').then(
            (m) => m.MyRegistrationsComponent,
          ),
      },

      {
        path: 'profile',
        canActivate: [authGuard],
        loadComponent: () =>
          import('./pages/profile/profile.component').then((m) => m.ProfileComponent),
      },
      {
        path: 'profile/edit',
        canActivate: [authGuard],
        loadComponent: () =>
          import('./pages/profile/profile.component').then((m) => m.ProfileComponent),
        data: { profileMode: 'edit' },
      },
      {
        path: 'profile/security',
        canActivate: [authGuard],
        loadComponent: () =>
          import('./pages/profile/profile.component').then((m) => m.ProfileComponent),
        data: { profileMode: 'password' },
      },
      {
        path: 'settings',
        canActivate: [authGuard],
        loadComponent: () =>
          import('./pages/profile/profile.component').then((m) => m.ProfileComponent),
        data: { profileMode: 'password' },
      },
      {
        path: 'settings/security',
        canActivate: [authGuard],
        loadComponent: () =>
          import('./pages/profile/profile.component').then((m) => m.ProfileComponent),
        data: { profileMode: 'password' },
      },
      {
        path: 'avatar-setup',
        canActivate: [authGuard],
        loadComponent: () =>
          import('./pages/avatar-setup/avatar-setup.component').then(
            (m) => m.AvatarSetupComponent,
          ),
      },
      {
        path: 'avatar/setup',
        canActivate: [authGuard],
        loadComponent: () =>
          import('./pages/avatar-setup/avatar-setup.component').then(
            (m) => m.AvatarSetupComponent,
          ),
      },
      { path: 'users', pathMatch: 'full', redirectTo: 'profile' },
      { path: '**', redirectTo: 'home' },
    ],
  },
];
