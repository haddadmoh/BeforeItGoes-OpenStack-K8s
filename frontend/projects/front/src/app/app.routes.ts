import { Routes } from '@angular/router';

import { authGuard } from './core/guards/auth.guard';
import { guestGuard } from './core/guards/guest.guard';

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
        path: 'recyclage',
        loadComponent: () =>
          import('./pages/recyclage-home/recyclage-home.component').then(
            (module) => module.RecyclageHomeComponent
          ),
      },
      {
        path: 'recyclage/available-waste',
        loadComponent: () =>
          import('./pages/available-waste/available-waste.component').then(
            (m) => m.AvailableWasteComponent
          ),
      },
      {
        path: 'recyclage/messages/:wasteLotId',
        loadComponent: () =>
          import('./pages/messages/messages.component').then(
            (m) => m.MessagesComponent
          ),
      },
      {
        path: 'recyclage/declarer',
        loadComponent: () =>
          import('./pages/declare-waste/declare-waste.component').then(
            (module) => module.DeclareWasteComponent
          ),
      },
      {
        path: 'recyclage/mes-dechets',
        loadComponent: () =>
          import('./pages/my-waste-lots/my-waste-lots.component').then(
            (module) => module.MyWasteLotsComponent
          ),
      },
      {
        path: 'recyclage/suivi',
        loadComponent: () =>
          import('./pages/waste-tracking/waste-tracking.component').then(
            (module) => module.WasteTrackingComponent
          ),
      },
      {
        path: 'recyclage/dechets-assignes',
        loadComponent: () =>
          import('./pages/assigned-waste/assigned-waste.component').then(
            (module) => module.AssignedWasteComponent
          ),
      },
      {
        path: 'recyclage/collectes',
        loadComponent: () =>
          import('./pages/collections/collections.component').then(
            (module) => module.CollectionsComponent
          ),
      },
      {
        path: 'recyclage/processing/:id',
        loadComponent: () =>
          import('./pages/processing/processing.component').then(
            (m) => m.ProcessingComponent
          ),
      },
      {
        path: 'recyclage/processing-treatment/:id',
        loadComponent: () =>
          import('./pages/processing-treatment/processing-treatment.component').then(
            (m) => m.ProcessingTreatmentComponent
          ),
      },
      {
        path: 'recyclage/report/:id',
        loadComponent: () =>
          import('./pages/report/report.component').then(
            (m) => m.ReportComponent
          ),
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
  path: 'recyclage/ai-analyzer',
  loadComponent: () =>
    import('./pages/AI/ai-waste-analyzer.component')
      .then(m => m.AiWasteAnalyzerComponent)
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
        path: '**',
        redirectTo: 'home',
      },
    ],
  }
];