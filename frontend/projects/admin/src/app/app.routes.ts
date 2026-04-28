import { Routes } from '@angular/router';

import { adminGuard } from './core/guards/admin.guard';
import { guestGuard } from './core/guards/guest.guard';

export const routes: Routes = [
  { path: '', pathMatch: 'full', redirectTo: 'admin/dashboard' },
  {
    path: 'sign-in',
    canActivate: [guestGuard],
    loadComponent: () =>
      import('./pages/sign-in/sign-in.component').then((m) => m.SignInComponent),
  },
  {
    path: 'admin',
    canActivate: [adminGuard],
    loadComponent: () =>
      import('./layout/admin-layout/admin-layout.component').then((m) => m.AdminLayoutComponent),
    children: [
      { path: '', pathMatch: 'full', redirectTo: 'dashboard' },

      {
        path: 'dashboard',
        loadComponent: () =>
          import('./pages/dashboard/dashboard.component').then((m) => m.DashboardComponent),
      },
      {
        path: 'users',
        loadComponent: () =>
          import('./pages/users/users.component').then((m) => m.UsersComponent),
      },
      {
        path: 'users/:id',
        loadComponent: () =>
          import('./pages/user-details/user-details.component').then((m) => m.UserDetailsComponent),
      },
      {
        path: 'reclamations',
        loadComponent: () =>
          import('./pages/reclamations/reclamation-list/reclamation-list.component').then(
            (m) => m.ReclamationListComponent,
          ),
      },
      {
        path: 'reclamations/:id',
        loadComponent: () =>
          import('./pages/reclamations/reclamation-detail/reclamation-detail.component').then(
            (m) => m.ReclamationDetailComponent,
          ),
      },
      {
        path: 'donations',
        loadComponent: () =>
          import('./pages/donations/donation-list/donation-list.component').then(
            (m) => m.DonationListComponent,
          ),
      },
      {
        path: 'donations/stats',
        loadComponent: () =>
          import('./pages/donations/donation-stats/donation-stats.component').then(
            (m) => m.DonationStatsComponent,
          ),
      },
      {
        path: 'donations/:id',
        loadComponent: () =>
          import('./pages/donations/donation-detail/donation-detail.component').then(
            (m) => m.DonationDetailComponent,
          ),
      },
      {
        path: 'associations',
        loadComponent: () =>
          import('./pages/associations/associations-list/association-list.component').then(
            (m) => m.AssociationListComponent,
          ),
      },

      {
        path: 'subscriptionsPlan',
        loadComponent: () =>
          import('./pages/subscriptions-plan/subscriptions-plan.component').then(
            (m) => m.SubscriptionsPlanComponent,
          ),
      },
      {
        path: 'subscriptions',
        loadComponent: () =>
          import('./pages/subscriptions/subscriptions.component').then(
            (m) => m.SubscriptionsComponent,
          ),
      },
      {
        path: 'subscriptions/add',
        loadComponent: () =>
          import('./pages/subscription-add/subscription-add.component').then(
            (m) => m.SubscriptionAddComponent,
          ),
      },
      {
        path: 'subscriptions/:id',
        loadComponent: () =>
          import('./pages/subscription-details/subscription-details.component').then(
            (m) => m.SubscriptionDetailsComponent,
          ),
      },

      {
        path: 'offers/create',
        loadComponent: () =>
          import('./pages/offer-form-add/offer-form.component').then(
            (m) => m.OfferFormComponent,
          ),
      },
      {
        path: 'offers',
        loadComponent: () =>
          import('./pages/offers-list/offers-list.component').then(
            (m) => m.OffersListComponent,
          ),
      },

      {
        path: 'recycling/waste-management',
        loadComponent: () =>
          import('./pages/recycling/waste-management/waste-management.component').then(
            (m) => m.WasteManagementComponent,
          ),
      },
      {
        path: 'recycling/assignments',
        loadComponent: () =>
          import('./pages/recycling/assignments/assignments.component').then(
            (m) => m.AssignmentsComponent,
          ),
      },
      {
        path: 'recycling/processing-overview',
        loadComponent: () =>
          import('./pages/recycling/processing-overview/processing-overview.component').then(
            (m) => m.ProcessingOverviewComponent,
          ),
      },

      {
        path: 'collections/all',
        loadComponent: () =>
          import('./pages/collections/all-collections/all-collections.component').then(
            (m) => m.AllCollectionsComponent,
          ),
      },
      {
        path: 'collections/tracking',
        loadComponent: () =>
          import('./pages/collections/collection-tracking/collection-tracking.component').then(
            (m) => m.CollectionTrackingComponent,
          ),
      },

      {
        path: 'events',
        loadComponent: () =>
          import('./pages/events/events.component').then((m) => m.EventsComponent),
      },
      {
        path: 'events/create',
        loadComponent: () =>
          import('./pages/events/event-form/event-form.component').then(
            (m) => m.EventFormComponent,
          ),
      },
      {
        path: 'events/edit/:id',
        loadComponent: () =>
          import('./pages/events/event-form/event-form.component').then(
            (m) => m.EventFormComponent,
          ),
      },
      {
        path: 'events/participations',
        loadComponent: () =>
          import('./pages/events/participations/participations.component').then(
            (m) => m.ParticipationsComponent,
          ),
      },

      { path: '**', redirectTo: 'dashboard' },
    ],
  },
  { path: '**', redirectTo: 'sign-in' },
];
