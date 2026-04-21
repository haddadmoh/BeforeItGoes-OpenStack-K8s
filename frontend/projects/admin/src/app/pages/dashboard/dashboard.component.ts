import { DatePipe } from '@angular/common';
import { HttpErrorResponse } from '@angular/common/http';
import {
  ChangeDetectionStrategy,
  Component,
  DestroyRef,
  computed,
  inject,
  signal,
} from '@angular/core';
import { takeUntilDestroyed } from '@angular/core/rxjs-interop';
import { finalize, forkJoin, of } from 'rxjs';
import { catchError } from 'rxjs/operators';

import {
  DailyOfferStat,
  OffersByCategoryStat,
  OffersByStatusStat,
  OffersOverviewStats,
  OffersTimelineStat,
  PriceByCategoryStat,
  SoldOutRateStat,
} from '../../core/models/offer-stats.model';
import { UserListResponseDto } from '../../core/models/user.model';
import { NotificationService } from '../../core/services/notification.service';
import { StatsService } from '../../core/services/stats.service';
import { UserApiService } from '../../core/services/user-api.service';
import { CategoryBarChartComponent } from './components/category-bar-chart.component';
import { DailyBarChartComponent } from './components/daily-bar-chart.component';
import { KpiCardsComponent } from './components/kpi-cards.component';
import { PriceChartComponent } from './components/price-chart.component';
import { SoldoutRadialComponent } from './components/soldout-radial.component';
import { StatusDonutChartComponent } from './components/status-donut-chart.component';
import { TimelineLineChartComponent } from './components/timeline-line-chart.component';
import { VendorAnalyticsComponent } from './components/vendor-analytics.component';

interface UserDashboardStats {
  totalUsers: number;
  activeUsers: number;
  blockedUsers: number;
  suspendedUsers: number;
  adminUsers: number;
}

@Component({
  selector: 'app-dashboard',
  imports: [
    DatePipe,
    KpiCardsComponent,
    StatusDonutChartComponent,
    DailyBarChartComponent,
    CategoryBarChartComponent,
    TimelineLineChartComponent,
    PriceChartComponent,
    SoldoutRadialComponent,
    VendorAnalyticsComponent,
  ],
  templateUrl: './dashboard.component.html',
  styleUrl: './dashboard.component.scss',
  changeDetection: ChangeDetectionStrategy.OnPush,
})
export class DashboardComponent {
  private readonly destroyRef = inject(DestroyRef);
  private readonly statsService = inject(StatsService);
  private readonly userApiService = inject(UserApiService);
  private readonly notificationService = inject(NotificationService);

  readonly loading = signal(false);
  readonly lastUpdated = signal<Date | null>(null);

  readonly users = signal<UserListResponseDto[]>([]);
  readonly usersError = signal('');

  readonly offersAccessDenied = signal(false);
  readonly offersError = signal('');
  readonly overview = signal<OffersOverviewStats | null>(null);
  readonly byStatus = signal<OffersByStatusStat[]>([]);
  readonly daily = signal<DailyOfferStat[]>([]);
  readonly byCategory = signal<OffersByCategoryStat[]>([]);
  readonly timeline = signal<OffersTimelineStat[]>([]);
  readonly priceByCategory = signal<PriceByCategoryStat[]>([]);
  readonly soldOutRate = signal<SoldOutRateStat | null>(null);

  readonly userStats = computed<UserDashboardStats>(() => {
    const allUsers = this.users();

    return {
      totalUsers: allUsers.length,
      activeUsers: allUsers.filter((user) => user.status === 'ACTIVE').length,
      blockedUsers: allUsers.filter((user) => user.status === 'BLOCKED').length,
      suspendedUsers: allUsers.filter((user) => user.status === 'SUSPENDED').length,
      adminUsers: allUsers.filter((user) => user.role === 'ADMIN').length,
    };
  });

  constructor() {
    this.refresh();
  }

  refresh(): void {
    this.loading.set(true);
    this.usersError.set('');
    this.offersError.set('');
    this.offersAccessDenied.set(false);

    forkJoin({
      users: this.userApiService.getUsers().pipe(
        catchError((error: unknown) => {
          this.usersError.set('Failed to load users statistics.');
          this.handleErrorNotification(error, 'Failed to load users statistics.');
          return of([] as UserListResponseDto[]);
        }),
      ),
      offers: forkJoin({
        overview: this.statsService.getOverview(),
        byStatus: this.statsService.getByStatus(),
        daily: this.statsService.getDaily(),
        byCategory: this.statsService.getByCategory(),
        timeline: this.statsService.getTimeline(),
        priceByCategory: this.statsService.getPriceByCategory(),
        soldOutRate: this.statsService.getSoldOutRate(),
      }).pipe(
        catchError((error: unknown) => {
          if (error instanceof HttpErrorResponse && error.status === 403) {
            this.offersAccessDenied.set(true);
            this.notificationService.error(
              'Access denied. Only ADMIN users can access dashboard statistics.',
            );
          } else {
            this.offersError.set('Failed to load offer statistics.');
            this.handleErrorNotification(error, 'Failed to load offer statistics.');
          }

          return of(null);
        }),
      ),
    })
      .pipe(
        takeUntilDestroyed(this.destroyRef),
        finalize(() => this.loading.set(false)),
      )
      .subscribe(({ users, offers }) => {
        this.users.set(users);

        if (offers) {
          this.overview.set(offers.overview);
          this.byStatus.set(offers.byStatus);
          this.daily.set(offers.daily);
          this.byCategory.set(offers.byCategory);
          this.timeline.set(offers.timeline);
          this.priceByCategory.set(offers.priceByCategory);
          this.soldOutRate.set(offers.soldOutRate);
        }

        this.lastUpdated.set(new Date());
      });
  }

  private handleErrorNotification(error: unknown, fallback: string): void {
    if (error instanceof HttpErrorResponse && error.status === 403) {
      this.notificationService.error(
        'Access denied. Only ADMIN users can access dashboard statistics.',
      );
      return;
    }

    this.notificationService.error(fallback);
  }
}
