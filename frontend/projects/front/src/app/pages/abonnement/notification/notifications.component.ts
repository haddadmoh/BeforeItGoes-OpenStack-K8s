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

  // 🔹 Toggle affichage notifications
  showNotifications = false;

  ngOnInit(): void {
    const userId = this.authService.session()?.userId;
    if (!userId) return;

    // 🔹 Utiliser le nouvel endpoint "unread" si backend modifié
    this.notificationService.getUserUnreadNotifications
      ? this.notificationService.getUserUnreadNotifications(userId).subscribe({
          next: (notifs) => {
            this.notifications = notifs; // backend renvoie uniquement non lues
            this.loading = false;
          },
          error: () => {
            console.error('Erreur récupération notifications non lues');
            this.loading = false;
          }
        })
      : // fallback si l'ancien endpoint
        this.notificationService.getUserNotifications(userId).subscribe({
          next: (notifs) => {
            this.notifications = notifs.filter(n => !n.isRead); // filtrage frontend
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

  // 🔹 Marquer une notification comme lue et supprimer de la liste
  markAsRead(notif: Notification) {
    this.notificationService.markAsRead(notif.id).subscribe({
      next: () => {
        notif.isRead = true;
        // 🔥 Supprimer directement de l'affichage
        this.notifications = this.notifications.filter(n => !n.isRead);
      },
      error: () => console.error('Erreur marquer comme lu')
    });
  }

  // 🔹 Renouveler l'abonnement (après succès Stripe → marquer lu)
  renewSubscription(notif: Notification) {
    if (!notif.subscriptionId) return;

    this.subscriptionService.getByUser(this.authService.session()!.userId!).subscribe({
      next: (subs) => {
        const sub = subs.find(s => s.idSubscription === notif.subscriptionId);
        if (!sub) return;

        this.subscriptionService.createCheckoutSession(sub.subscriptionPlan.idSubscriptionPlan!).subscribe({
          next: (res) => {
            // 🔹 Après succès Stripe, marquer la notif comme lue
            this.notificationService.markAsRead(notif.id).subscribe({
              next: () => {
                notif.isRead = true;
                this.notifications = this.notifications.filter(n => !n.isRead);
                window.location.href = res.url;
              },
              error: () => {
                console.error('Erreur marquer comme lu');
                window.location.href = res.url; // continuer malgré erreur
              }
            });
          },
          error: () => alert('Erreur lors du renouvellement')
        });
      },
      error: () => alert('Erreur récupération abonnement')
    });
  }

  // 🔹 Nombre de notifications non lues
  unreadCount(): number {
    return this.notifications.length; // déjà filtrées
  }

  // 🔹 Format date
  formatDate(dateStr: string | Date): string {
    return this.datePipe.transform(dateStr, 'short') || '';
  }
}
