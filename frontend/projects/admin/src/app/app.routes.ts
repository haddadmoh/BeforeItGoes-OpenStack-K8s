import { Routes } from '@angular/router';

import { adminGuard } from './core/guards/admin.guard';
import { guestGuard } from './core/guards/guest.guard';

export const routes: Routes = [
  { path: '', pathMatch: 'full', redirectTo: 'admin/dashboard' },
  {
    path: 'sign-in',
    canActivate: [guestGuard],
    loadComponent: () =>
      import('./pages/sign-in/sign-in.component').then(m => m.SignInComponent),
  },
  {
    path: 'admin',
    canActivate: [adminGuard],
    loadComponent: () =>
      import('./layout/admin-layout/admin-layout.component').then(m => m.AdminLayoutComponent),
    children: [
      { path: '', pathMatch: 'full', redirectTo: 'dashboard' },
      {
        path: 'dashboard',
        loadComponent: () =>
          import('./pages/dashboard/dashboard.component').then(m => m.DashboardComponent),
      },
      {
        path: 'users',
        loadComponent: () =>
          import('./pages/users/users.component').then(m => m.UsersComponent),
      },
      {
        path: 'users/:id',
        loadComponent: () =>
          import('./pages/user-details/user-details.component').then(m => m.UserDetailsComponent),
      },
      {
        path: 'events',
        loadComponent: () =>
          import('./pages/events/events.component').then(m => m.EventsComponent),
      },
      {
        path: 'events/create',
        loadComponent: () =>
          import('./pages/events/event-form/event-form.component').then(m => m.EventFormComponent),
      },
      {
        path: 'events/edit/:id',
        loadComponent: () =>
          import('./pages/events/event-form/event-form.component').then(m => m.EventFormComponent),
      },
      {
        path: 'events/participations',
        loadComponent: () =>
          import('./pages/events/participations/participations.component').then(m => m.ParticipationsComponent),
      },
      { path: '**', redirectTo: 'dashboard' },
    ],
  },
  { path: '**', redirectTo: 'sign-in' },
];