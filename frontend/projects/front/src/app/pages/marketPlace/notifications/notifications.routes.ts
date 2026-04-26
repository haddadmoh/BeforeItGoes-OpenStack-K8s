import { Routes } from '@angular/router';
import { authGuard } from '../../../auth/guards/auth.guard';
import { NotificationsPageComponent } from './components/notifications-page/notifications-page.component';

export const NOTIFICATION_ROUTES: Routes = [
  {
    path: '',
    component: NotificationsPageComponent,
    canActivate: [authGuard],
  }
];