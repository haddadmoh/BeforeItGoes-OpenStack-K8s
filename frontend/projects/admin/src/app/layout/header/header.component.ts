import { Component, OnDestroy, OnInit, inject, signal } from '@angular/core';
import { CommonModule } from '@angular/common';
import { Router } from '@angular/router';
import { Subscription } from 'rxjs';

import { AdminTemplateService } from '../../core/services/admin-template.service';
import { AuthService } from '../../core/services/auth.service';
import {
  ReclamationAdminWebsocketService,
  ReclamationAdminNotificationDto,
} from '../../core/services/reclamation-admin-websocket.service';

@Component({
  selector: 'app-header',
  standalone: true,
  imports: [CommonModule],
  templateUrl: './header.component.html',
  styleUrl: './header.component.scss',
})
export class HeaderComponent implements OnInit, OnDestroy {
  private readonly templateService = inject(AdminTemplateService);
  private readonly authService = inject(AuthService);
  private readonly router = inject(Router);
  private readonly wsService = inject(ReclamationAdminWebsocketService);

  private wsSub: Subscription | null = null;

  // ✅ Notifications
  notifications = signal<ReclamationAdminNotificationDto[]>([]);
  isNotifOpen = signal(false);

  get unreadCount(): number {
    return this.notifications().length;
  }

  readonly currentUserName = () => this.authService.session()?.fullName;

  ngOnInit(): void {
    this.connectWebSocket();
  }

  ngOnDestroy(): void {
    this.wsSub?.unsubscribe();
    this.wsService.disconnect();
  }

  private connectWebSocket(): void {
    this.wsService.connect();
    this.wsSub = this.wsService.notifications$.subscribe(
      (notif: ReclamationAdminNotificationDto) => {
        if (notif.type === 'NEW_MESSAGE') {
          this.notifications.update(n => [notif, ...n]);
        }
      }
    );
  }

  toggleNotifications(): void {
    this.isNotifOpen.update(v => !v);
  }

  clearNotifications(): void {
    this.notifications.set([]);
    this.isNotifOpen.set(false);
  }

  goToReclamation(id: number): void {
    this.notifications.update(n => n.filter(x => x.reclamationId !== id));
    this.isNotifOpen.set(false);
    void this.router.navigate(['/admin/reclamations', id]);
  }

  toggleSidebar(): void {
    this.templateService.toggleSidebar();
  }

  openFrontPortal(): void {
    window.open('http://localhost:4200', '_blank');
  }

  logout(): void {
    this.authService.logout().subscribe({
      next: () => void this.router.navigate(['/sign-in']),
      error: () => void this.router.navigate(['/sign-in']),
    });
  }
}