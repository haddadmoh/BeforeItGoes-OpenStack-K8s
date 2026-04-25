import {
  Component, OnInit, OnDestroy,
  HostListener, ChangeDetectorRef,
} from '@angular/core';
import { CommonModule }        from '@angular/common';
import { RouterModule }        from '@angular/router';
import { MatIconModule }       from '@angular/material/icon';
import { MatButtonModule }     from '@angular/material/button';
import { MatRippleModule }     from '@angular/material/core';
import { Subscription }        from 'rxjs';
import { NotificationService } from '../../services/notification.service';
import { NotificationDTO, NOTIFICATION_ICONS } from '../../models/notification.model';

@Component({
  selector:    'app-notification-bell',
  standalone:  true,
  imports:     [CommonModule, RouterModule, MatIconModule, MatButtonModule, MatRippleModule],
  templateUrl: './notification-bell.component.html',
  styleUrls:   ['./notification-bell.component.scss'],
})
export class NotificationBellComponent implements OnInit, OnDestroy {

  notifications: NotificationDTO[] = [];
  unreadCount   = 0;
  isOpen        = false;

  readonly icons = NOTIFICATION_ICONS;
  private subs   = new Subscription();

  constructor(
    private notifService: NotificationService,
    private cdr:          ChangeDetectorRef,
  ) {}

  ngOnInit(): void {
    // ✅ Toujours s'abonner — pas de vérification isLoggedIn
    this.subs.add(
      this.notifService.getNotifications().subscribe(notifs => {
        this.notifications = notifs.slice(0, 5);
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

  toggleDropdown(): void { this.isOpen = !this.isOpen; }

  @HostListener('document:click', ['$event'])
  onDocumentClick(event: MouseEvent): void {
    const target = event.target as HTMLElement;
    if (!target.closest('.notif-bell-wrap')) {
      this.isOpen = false;
    }
  }

  onMarkAllRead(event: MouseEvent): void {
    event.stopPropagation();
    this.notifService.markAllAsRead();
  }

  onMarkRead(event: MouseEvent, notif: NotificationDTO): void {
    event.stopPropagation();
    if (!notif.isRead) this.notifService.markAsRead(notif.id).subscribe();
  }

  formatTime(dt: string): string {
    if (!dt) return '';
    const diff  = Date.now() - new Date(dt).getTime();
    const mins  = Math.floor(diff / 60000);
    const hours = Math.floor(diff / 3600000);
    const days  = Math.floor(diff / 86400000);
    if (mins  < 1)  return 'Just now';
    if (mins  < 60) return `${mins}m ago`;
    if (hours < 24) return `${hours}h ago`;
    return `${days}d ago`;
  }
}