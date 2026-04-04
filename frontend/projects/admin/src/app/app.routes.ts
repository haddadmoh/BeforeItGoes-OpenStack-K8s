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
      {
        path: 'events',
        loadComponent: () =>
          import('./pages/events/events.component').then(
            (module) => module.EventsComponent,
          ),
      },
      {
        path: 'events/create',
        loadComponent: () =>
          import('./pages/events/event-form/event-form.component').then(
            (module) => module.EventFormComponent,
          ),
      },
      {
        path: 'events/edit/:id',
        loadComponent: () =>
          import('./pages/events/event-form/event-form.component').then(
            (module) => module.EventFormComponent,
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