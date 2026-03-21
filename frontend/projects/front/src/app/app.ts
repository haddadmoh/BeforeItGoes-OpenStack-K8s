import { Component, OnInit, OnDestroy } from '@angular/core';
import { RouterOutlet }                  from '@angular/router';
import { Router, NavigationEnd }         from '@angular/router';
import { filter }                        from 'rxjs/operators';
import { Subscription }                  from 'rxjs';
import { AuthService }                   from './auth/services/auth.service';
import { NotificationService }           from './pages/marketPlace/notifications/services/notification.service';

@Component({
  selector:    'app-root',
  standalone:  true,
  imports:     [RouterOutlet],
  templateUrl: './app.html',
  styleUrl:    './app.scss',
})
export class App implements OnInit, OnDestroy {

  private routerSub!: Subscription;

  constructor(
    private authService:         AuthService,
    private notificationService: NotificationService,
    private router:              Router,
  ) {}

  ngOnInit(): void {
    // ✅ 1. Connecter immédiatement si déjà connecté au démarrage
    // (cas : refresh de page, retour sur l'app)
    if (this.authService.isLoggedIn()) {
      this.notificationService.connect();
    }

    // ✅ 2. Reconnecter après chaque navigation
    // Couvre tous les cas : après login, changement de page, etc.
    this.routerSub = this.router.events
      .pipe(filter(e => e instanceof NavigationEnd))
      .subscribe(() => {
        if (this.authService.isLoggedIn() &&
            !this.notificationService.isConnected()) {
          console.log('🔄 Reconnecting WebSocket after navigation...');
          this.notificationService.connect();
        }
      });
  }

  ngOnDestroy(): void {
    this.notificationService.disconnect();
    this.routerSub?.unsubscribe();
  }
}