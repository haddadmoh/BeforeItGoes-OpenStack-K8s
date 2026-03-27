// src/app/components/notifications/notifications.component.ts
import { Component, OnInit, inject } from '@angular/core';
import { CommonModule, DatePipe } from '@angular/common';
import { NotificationService, Notification } from '../../../core/services/notification.service';
import { AuthService } from '../../../core/services/auth.service';
import { SubscriptionService } from '../../../core/services/subscription.service';
import { RouterModule } from '@angular/router';

@Component({
  selector: 'app-notifications',
  standalone: true,
  imports: [CommonModule, RouterModule],
  templateUrl: './notifications.component.html',
  styleUrls: ['./notifications.component.scss'],
  providers: [DatePipe]
})
export class NotificationsComponent implements OnInit {
  private notificationService = inject(NotificationService);
  private authService = inject(AuthService);
  private subscriptionService = inject(SubscriptionService);
  private datePipe = inject(DatePipe);

  notifications: Notification[] = [];
  loading = true;

  // 🔹 Nouvelle variable pour toggle affichage notifications
  showNotifications = false;

  ngOnInit(): void {
    const userId = this.authService.session()?.userId;
    if (!userId) return;

    this.notificationService.getUserNotifications(userId).subscribe({
      next: (notifs) => {
        this.notifications = notifs;
        this.loading = false;
      },
      error: () => {
        console.error('Erreur récupération notifications');
        this.loading = false;
      }
    });
  }

  // 🔹 Toggle affichage notifications
  toggleNotifications() {
    this.showNotifications = !this.showNotifications;
  }

  markAsRead(notif: Notification) {
    this.notificationService.markAsRead(notif.id).subscribe({
      next: () => notif.isRead = true,
      error: () => console.error('Erreur marquer comme lu')
    });
  }

  renewSubscription(notif: Notification) {
    if (!notif.subscriptionId) return;

    this.subscriptionService.getByUser(this.authService.session()!.userId!).subscribe({
      next: (subs) => {
        const sub = subs.find(s => s.idSubscription === notif.subscriptionId);
        if (!sub) return;

        this.subscriptionService.createCheckoutSession(sub.subscriptionPlan.idSubscriptionPlan!).subscribe({
          next: (res) => window.location.href = res.url,
          error: () => alert('Erreur lors du renouvellement')
        });
      },
      error: () => alert('Erreur récupération abonnement')
    });
  }

  unreadCount(): number {
    return this.notifications.filter(n => !n.isRead).length;
  }

  formatDate(dateStr: string | Date): string {
    return this.datePipe.transform(dateStr, 'short') || '';
  }
}
