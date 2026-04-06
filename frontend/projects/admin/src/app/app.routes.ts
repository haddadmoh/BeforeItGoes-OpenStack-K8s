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
        path: 'users/:id',
        loadComponent: () =>
          import('./pages/user-details/user-details.component').then(
            (module) => module.UserDetailsComponent,
          ),
      },
      // ── Reclamations ──
      {
        path: 'reclamations',
        loadComponent: () =>
          import('./pages/reclamations/reclamation-list/reclamation-list.component').then(
            (module) => module.ReclamationListComponent,
          ),
      },
      {
        path: 'reclamations/:id',
        loadComponent: () =>
          import('./pages/reclamations/reclamation-detail/reclamation-detail.component').then(
            (module) => module.ReclamationDetailComponent,
          ),
      },
      // ── Donations ──
      {
        path: 'donations',
        loadComponent: () =>
          import('./pages/donations/donation-list/donation-list.component').then(
            (module) => module.DonationListComponent,
          ),
      },
      // ✅ Stats AVANT :id
      {
        path: 'donations/stats',
        loadComponent: () =>
          import('./pages/donations/donation-stats/donation-stats.component').then(
            (m) => m.DonationStatsComponent,
          ),
      },
      // ✅ Detail APRÈS stats
      {
        path: 'donations/:id',
        loadComponent: () =>
          import('./pages/donations/donation-detail/donation-detail.component').then(
            (module) => module.DonationDetailComponent,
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