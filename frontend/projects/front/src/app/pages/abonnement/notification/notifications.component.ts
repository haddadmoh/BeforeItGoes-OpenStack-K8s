import { Component, OnInit, OnDestroy, inject, NgZone } from '@angular/core';
import { CommonModule, DatePipe } from '@angular/common';
import { NotificationService, Notification } from '../../../core/services/notification.service';
import { AuthService } from '../../../core/services/auth.service';
import { SubscriptionService } from '../../../core/services/subscription.service';
import { RouterModule } from '@angular/router';
import { RealtimeNotificationService } from '../../../core/services/realtime-notification.service';
import { Subscription } from 'rxjs';

@Component({
  selector: 'app-notifications',
  standalone: true,
  imports: [CommonModule, RouterModule],
  templateUrl: './notifications.component.html',
  styleUrls: ['./notifications.component.scss'],
  providers: [DatePipe]
})
export class NotificationsComponent implements OnInit, OnDestroy {

  private notificationService = inject(NotificationService);
  private authService = inject(AuthService);
  private subscriptionService = inject(SubscriptionService);
  private datePipe = inject(DatePipe);
  private realtimeService = inject(RealtimeNotificationService);
  private ngZone = inject(NgZone);

  notifications: Notification[] = [];
  loading = true;
  showNotifications = false;

  private subscriptions: Subscription[] = [];

  ngOnInit(): void {
    const userId = this.authService.session()?.userId;
     if (!userId) {
    this.loading = false; // ✅ IMPORTANT
    return;
  }

    // 🔹 Charger notifications existantes
    this.loadNotifications(userId);

    // 🔹 Connexion au WebSocket temps réel
    const sub = this.realtimeService.notifications$.subscribe({
      next: (notif) => {
        console.log("🔔 Notification reçue temps réel :", notif);

        // 🔹 Angular doit détecter les changements
        this.ngZone.run(() => {
          this.notifications.unshift(notif);
        });
      },
      error: (err) => {
        console.error("Erreur WebSocket :", err);
      }
    });

    this.subscriptions.push(sub);
  }

  ngOnDestroy(): void {
    this.subscriptions.forEach(s => s.unsubscribe());
  }

  private loadNotifications(userId: number) {
    if (this.notificationService.getUserUnreadNotifications) {
      this.notificationService.getUserUnreadNotifications(userId).subscribe({
        next: (notifs) => {
           console.log("🔥 NOTIFS BACKEND:", notifs);
          this.notifications = notifs;
          this.loading = false;
        },
        error: () => {
          console.error('Erreur récupération notifications non lues');
          this.loading = false;
        }
      });
    } else {
      this.notificationService.getUserNotifications(userId).subscribe({
        next: (notifs) => {
          this.notifications = notifs.filter(n => !n.isRead);
          this.loading = false;
        },
        error: () => {
          console.error('Erreur récupération notifications');
          this.loading = false;
        }
      });
    }
  }

  // 🔹 Toggle affichage
  toggleNotifications() {
    this.showNotifications = !this.showNotifications;
  }

  // 🔹 Marquer comme lu
  markAsRead(notif: Notification) {
    this.notificationService.markAsRead(notif.id).subscribe({
      next: () => {
        notif.isRead = true;
        this.notifications = this.notifications.filter(n => !n.isRead);
      },
      error: () => console.error('Erreur marquer comme lu')
    });
  }

  // 🔹 Renouveler abonnement
  renewSubscription(notif: Notification) {
    if (!notif.subscriptionId) return;

    this.subscriptionService.getByUser(this.authService.session()!.userId!).subscribe({
      next: (subs) => {
        const sub = subs.find(s => s.idSubscription === notif.subscriptionId);
        if (!sub) return;

        this.subscriptionService.createCheckoutSession(sub.subscriptionPlan.idSubscriptionPlan!).subscribe({
          next: (res) => {
            this.notificationService.markAsRead(notif.id).subscribe({
              next: () => {
                notif.isRead = true;
                this.notifications = this.notifications.filter(n => !n.isRead);
                window.location.href = res.url;
              },
              error: () => {
                console.error('Erreur marquer comme lu');
                window.location.href = res.url;
              }
            });
          },
          error: () => alert('Erreur lors du renouvellement')
        });
      },
      error: () => alert('Erreur récupération abonnement')
    });
  }

  // 🔹 Nombre non lues
  unreadCount(): number {
    return this.notifications.filter(n => !n.isRead).length;
  }

  // 🔹 Format date
  formatDate(dateStr: string | Date): string {
    return this.datePipe.transform(dateStr, 'short') || '';
  }
}
