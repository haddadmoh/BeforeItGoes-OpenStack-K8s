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
  path: 'recycling/waste-management',
  loadComponent: () =>
    import('./pages/recycling/waste-management/waste-management.component').then(
      (module) => module.WasteManagementComponent,
    ),
},
{
  path: 'recycling/assignments',
  loadComponent: () =>
    import('./pages/recycling/assignments/assignments.component').then(
      (module) => module.AssignmentsComponent,
    ),
},
{
  path: 'recycling/processing-overview',
  loadComponent: () =>
    import('./pages/recycling/processing-overview/processing-overview.component').then(
      (module) => module.ProcessingOverviewComponent,
    ),
},
{
  path: 'collections/all',
  loadComponent: () =>
    import('./pages/collections/all-collections/all-collections.component').then(
      (module) => module.AllCollectionsComponent,
    ),
},
{
  path: 'collections/tracking',
  loadComponent: () =>
    import('./pages/collections/collection-tracking/collection-tracking.component').then(
      (module) => module.CollectionTrackingComponent,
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
