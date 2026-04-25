import { Component, OnInit, OnDestroy, ChangeDetectorRef } from '@angular/core';
import { CommonModule }        from '@angular/common';
import { RouterModule }        from '@angular/router';
import { MatIconModule }       from '@angular/material/icon';
import { MatButtonModule }     from '@angular/material/button';
import { MatProgressSpinnerModule } from '@angular/material/progress-spinner';
import { MatTooltipModule }    from '@angular/material/tooltip';
import { Subscription }        from 'rxjs';
import { NotificationService } from '../../services/notification.service';
import {
  NotificationDTO,
  NOTIFICATION_ICONS,
  NOTIFICATION_LABELS,
} from '../../models/notification.model';

@Component({
  selector: 'app-notifications-page',
  standalone: true,
  imports: [
    CommonModule, RouterModule,
    MatIconModule, MatButtonModule,
    MatProgressSpinnerModule, MatTooltipModule,
  ],
  templateUrl: './notifications-page.component.html',
  styleUrls:   ['./notifications-page.component.scss'],
})
export class NotificationsPageComponent implements OnInit, OnDestroy {

  notifications:   NotificationDTO[] = [];
  unreadCount      = 0;
  isLoading        = true;
  activeFilter:    'all' | 'unread' = 'all';

  readonly icons  = NOTIFICATION_ICONS;
  readonly labels = NOTIFICATION_LABELS;
  private subs    = new Subscription();

  constructor(
    private notifService: NotificationService,
    private cdr:          ChangeDetectorRef,
  ) {}

  ngOnInit(): void {
    this.notifService.loadNotifications();

    this.subs.add(
      this.notifService.getNotifications().subscribe(notifs => {
        this.notifications = notifs;
        this.isLoading     = false;
        this.cdr.detectChanges();
      })
    );
    this.subs.add(
      this.notifService.getUnreadCount().subscribe(count => {
        this.unreadCount = count;
        this.cdr.detectChanges();
      })
    );
  }

  ngOnDestroy(): void { this.subs.unsubscribe(); }

  // ── Filtre ────────────────────────────────────────────

  get filteredNotifications(): NotificationDTO[] {
    return this.activeFilter === 'unread'
      ? this.notifications.filter(n => !n.isRead)
      : this.notifications;
  }

  setFilter(f: 'all' | 'unread'): void { this.activeFilter = f; }

  // ── Actions ───────────────────────────────────────────

  markAsRead(notif: NotificationDTO): void {
    if (!notif.isRead)
      this.notifService.markAsRead(notif.id).subscribe();
  }

  markAllAsRead(): void { this.notifService.markAllAsRead(); }

  // ── Helpers ───────────────────────────────────────────

  formatDate(dt: string): string {
    if (!dt) return '';
    return new Date(dt).toLocaleString('fr-FR', {
      day: '2-digit', month: 'short', year: 'numeric',
      hour: '2-digit', minute: '2-digit',
      timeZone: 'Africa/Tunis',
    });
  }

  formatRelative(dt: string): string {
    if (!dt) return '';
    const diff  = Date.now() - new Date(dt).getTime();
    const mins  = Math.floor(diff / 60000);
    const hours = Math.floor(diff / 3600000);
    const days  = Math.floor(diff / 86400000);
    if (mins < 1)   return 'Just now';
    if (mins < 60)  return `${mins} min ago`;
    if (hours < 24) return `${hours} hr ago`;
    return `${days} day${days > 1 ? 's' : ''} ago`;
  }

  trackById(_: number, n: NotificationDTO): number { return n.id; }
}