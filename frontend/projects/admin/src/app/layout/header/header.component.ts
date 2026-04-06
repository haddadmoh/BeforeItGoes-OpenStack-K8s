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

  // ✅ Notifications NEW_MESSAGE
  notifications = signal<ReclamationAdminNotificationDto[]>([]);
  isNotifOpen = signal(false);

  // ✅ Escalades HAUTE priorité
  escalades = signal<ReclamationAdminNotificationDto[]>([]);
  isEscaladeOpen = signal(false);

  get unreadCount(): number {
    return this.notifications().length;
  }

  get escaladeCount(): number {
    return this.escalades().length;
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
      if (notif.type === 'ESCALADE') {
        this.escalades.update(n => [notif, ...n]);
        this.playAlertSound();
      }
      // ✅ Supprime l'escalade si la réclamation est traitée
      if (notif.type === 'RECLAMATION_STATUS') {
        const status = notif.status;
        if (status === 'RESOLUE' || status === 'REJETEE' || status === 'EN_COURS') {
          this.escalades.update(n =>
            n.filter(x => x.reclamationId !== notif.reclamationId)
          );
          this.notifications.update(n =>
            n.filter(x => x.reclamationId !== notif.reclamationId)
          );
        }
      }
    }
  );
}
  // ✅ Son d'alerte
  private playAlertSound(): void {
    try {
      const ctx = new AudioContext();
      const oscillator = ctx.createOscillator();
      const gain = ctx.createGain();
      oscillator.connect(gain);
      gain.connect(ctx.destination);
      oscillator.frequency.setValueAtTime(880, ctx.currentTime);
      oscillator.frequency.setValueAtTime(660, ctx.currentTime + 0.1);
      oscillator.frequency.setValueAtTime(880, ctx.currentTime + 0.2);
      gain.gain.setValueAtTime(0.3, ctx.currentTime);
      gain.gain.exponentialRampToValueAtTime(0.001, ctx.currentTime + 0.5); // ✅ fix typo
      oscillator.start(ctx.currentTime);
      oscillator.stop(ctx.currentTime + 0.5);
    } catch (e) {
      console.warn('Audio not available');
    }
  }

  // ── Notifications ──
  toggleNotifications(): void {
    this.isNotifOpen.update(v => !v);
    this.isEscaladeOpen.set(false);
  }

  clearNotifications(): void {
    this.notifications.set([]);
    this.isNotifOpen.set(false);
  }

  goToReclamation(id: number): void {
    this.notifications.update(n => n.filter(x => x.reclamationId !== id));
    this.escalades.update(n => n.filter(x => x.reclamationId !== id));
    this.isNotifOpen.set(false);
    this.isEscaladeOpen.set(false);
    void this.router.navigate(['/admin/reclamations', id]);
  }

  // ── Escalades ──
  toggleEscalade(): void {
    this.isEscaladeOpen.update(v => !v);
    this.isNotifOpen.set(false);
  }

  clearEscalades(): void {
    this.escalades.set([]);
    this.isEscaladeOpen.set(false);
  }

  // ── Layout ──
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