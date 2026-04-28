import { CommonModule } from '@angular/common';
import { Component, OnInit, computed, inject, signal } from '@angular/core';
import { RouterLink } from '@angular/router';

import {
  AdminDashboardOverview,
  ChartSlice,
  MonthlyPoint,
  RankingItem,
} from '../../core/models/admin-dashboard.model';
import { AdminDashboardService } from '../../core/services/admin-dashboard.service';

type DashboardPeriod = '7' | '30' | '90' | 'all';

@Component({
  selector: 'app-dashboard',
  imports: [CommonModule, RouterLink],
  templateUrl: './dashboard.component.html',
  styleUrl: './dashboard.component.scss',
})
export class DashboardComponent implements OnInit {
  private readonly dashboardService = inject(AdminDashboardService);

  readonly overview = signal<AdminDashboardOverview | null>(null);
  readonly isLoading = signal(false);
  readonly errorMessage = signal('');
  readonly selectedPeriod = signal<DashboardPeriod>('30');

  readonly lastUpdatedLabel = computed(() => {
    const generatedAt = this.overview()?.generatedAt;
    return generatedAt ? this.formatDate(generatedAt) : 'Not loaded yet';
  });

  readonly kpiCards = computed(() => {
    const kpis = this.overview()?.kpis;
    return [
      { icon: 'bx-user', label: 'Total users', value: kpis?.totalUsers ?? 0, helper: 'All registered accounts', tone: 'primary' },
      { icon: 'bx-store', label: 'Vendors', value: kpis?.totalVendors ?? 0, helper: 'Food providers onboarded', tone: 'gold' },
      { icon: 'bx-basket', label: 'Active offers', value: kpis?.activeOffers ?? 0, helper: 'Reduce marketplace supply', tone: 'success' },
      { icon: 'bx-receipt', label: 'Reservations', value: kpis?.totalReservations ?? 0, helper: 'Orders/reservations tracked', tone: 'info' },
      { icon: 'bx-donate-heart', label: 'Donations', value: kpis?.totalDonations ?? 0, helper: `${kpis?.deliveredDonations ?? 0} delivered`, tone: 'success' },
      { icon: 'bx-message-error', label: 'Open claims', value: kpis?.openReclamations ?? 0, helper: `${kpis?.resolvedReclamations ?? 0} resolved`, tone: 'danger' },
      { icon: 'bx-recycle', label: 'Waste lots', value: kpis?.wasteLots ?? 0, helper: `${kpis?.recycledLots ?? 0} recycled`, tone: 'primary' },
      { icon: 'bx-leaf', label: 'CO2 saved', value: kpis?.estimatedCo2SavedKg ?? 0, suffix: 'kg', helper: `${kpis?.compostProducedKg ?? 0} kg compost`, tone: 'success' },
      { icon: 'bx-calendar-event', label: 'Events', value: kpis?.events ?? 0, helper: 'Community activations', tone: 'info' },
      { icon: 'bx-credit-card', label: 'Active subscriptions', value: kpis?.activeSubscriptions ?? 0, helper: 'Current paid plans', tone: 'gold' },
    ];
  });

  ngOnInit(): void {
    this.loadDashboard();
  }

  loadDashboard(): void {
    this.isLoading.set(true);
    this.errorMessage.set('');

    this.dashboardService.getOverview().subscribe({
      next: (overview) => {
        this.overview.set(overview);
        this.isLoading.set(false);
      },
      error: (error) => {
        this.errorMessage.set(error?.error?.message ?? 'Unable to load dashboard analytics.');
        this.isLoading.set(false);
      },
    });
  }

  setPeriod(period: DashboardPeriod): void {
    this.selectedPeriod.set(period);
  }

  chartTotal(items: ChartSlice[] | null | undefined): number {
    return (items ?? []).reduce((total, item) => total + item.value, 0);
  }

  maxMonthlyValue(items: MonthlyPoint[] | null | undefined): number {
    return Math.max(1, ...(items ?? []).map((item) => item.value));
  }

  monthlyBarHeight(item: MonthlyPoint, items: MonthlyPoint[]): number {
    return Math.max(8, Math.round((item.value / this.maxMonthlyValue(items)) * 100));
  }

  slicePercent(item: ChartSlice, items: ChartSlice[]): number {
    const total = this.chartTotal(items);
    return total === 0 ? 0 : Math.round((item.value / total) * 100);
  }

  rankingMax(items: RankingItem[] | null | undefined): number {
    return Math.max(1, ...(items ?? []).map((item) => item.value));
  }

  rankingPercent(item: RankingItem, items: RankingItem[]): number {
    return Math.round((item.value / this.rankingMax(items)) * 100);
  }

  healthLabel(value: string | undefined): string {
    if (value === 'OK') return 'Operational';
    if (value === 'ATTENTION') return 'Needs review';
    return 'No data yet';
  }

  formatDate(value: string | null | undefined): string {
    if (!value) {
      return 'No date';
    }

    const date = new Date(value);
    if (Number.isNaN(date.getTime())) {
      return 'No date';
    }

    return new Intl.DateTimeFormat('en-US', {
      dateStyle: 'medium',
      timeStyle: 'short',
    }).format(date);
  }
}
