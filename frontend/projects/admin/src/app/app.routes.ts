import { Routes } from '@angular/router';

import { adminGuard } from './core/guards/admin.guard';
import { guestGuard } from './core/guards/guest.guard';

export const routes: Routes = [
  {
    path: '',
    pathMatch: 'full',
    redirectTo: 'admin/dashboard',
  },
  {
    path: 'sign-in',
    canActivate: [guestGuard],
    loadComponent: () =>
      import('./pages/sign-in/sign-in.component').then((module) => module.SignInComponent),
  },
  {
    path: 'admin',
    canActivate: [adminGuard],
    loadComponent: () =>
      import('./layout/admin-layout/admin-layout.component').then(
        (module) => module.AdminLayoutComponent,
      ),
    children: [
      {
        path: '',
        pathMatch: 'full',
        redirectTo: 'dashboard',
      },
      {
        path: 'dashboard',
        loadComponent: () =>
          import('./pages/dashboard/dashboard.component').then(
            (module) => module.DashboardComponent,
          ),
      },
      {
        path: 'users',
        loadComponent: () =>
          import('./pages/users/users.component').then(
            (module) => module.UsersComponent,
          ),
      },
     {
       path: 'subscriptionsPlan',
       loadComponent: () =>
         import('./pages/subscriptions-plan/subscriptions-plan.component').then(
           (m) => m.SubscriptionsPlanComponent
          ),
      },
      {
         path: 'subscriptions/add',
         loadComponent: () =>
          import('./pages/subscription-add/subscription-add.component').then(
            m => m.SubscriptionAddComponent),
      },
      {
        path: 'subscriptions/:id',
        loadComponent: () =>
          import('./pages/subscription-details/subscription-details.component').then(
            m => m.SubscriptionDetailsComponent),
      },
            {
        path: 'offers/create',
        loadComponent: () =>
          import('./pages/offer-form-add/offer-form.component').then(
            m => m.OfferFormComponent
          ),
      },
            {
        path: 'offers',
        loadComponent: () =>
          import('./pages/offers-list/offers-list.component').then(
            m => m.OffersListComponent
          ),
      },
      {
        path: 'users/:id',
        loadComponent: () =>
          import('./pages/user-details/user-details.component').then(
            (module) => module.UserDetailsComponent,
          ),
      },
      {
        path: '**',
        redirectTo: 'dashboard',
      },
    ],
  },
  {
    path: '**',
    redirectTo: 'sign-in',
  },
];
