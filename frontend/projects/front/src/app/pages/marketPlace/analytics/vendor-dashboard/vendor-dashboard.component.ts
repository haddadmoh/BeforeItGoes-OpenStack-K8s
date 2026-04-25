import {
  Component, OnInit, ChangeDetectionStrategy, ChangeDetectorRef
} from '@angular/core';
import { CommonModule } from '@angular/common';
import { RouterModule } from '@angular/router';
import { MatIconModule } from '@angular/material/icon';
import { MatButtonModule } from '@angular/material/button';
import { MatProgressSpinnerModule } from '@angular/material/progress-spinner';
import { MatTooltipModule } from '@angular/material/tooltip';
import { AnalyticsService, VendorAnalytics } from '../analytics.service';

@Component({
  selector: 'app-vendor-dashboard',
  standalone: true,
  changeDetection: ChangeDetectionStrategy.OnPush,
  imports: [
    CommonModule, RouterModule,
    MatIconModule, MatButtonModule,
    MatProgressSpinnerModule, MatTooltipModule,
  ],
  template: `
    <div class="dashboard">

      <!-- Header -->
      <div class="dashboard__header">
        <div>
          <p class="dashboard__eyebrow">Vendor Portal</p>
          <h1 class="dashboard__title">My Dashboard</h1>
        </div>
        <button mat-stroked-button (click)="load()" [disabled]="loading">
          <mat-icon>refresh</mat-icon> Refresh
        </button>
      </div>

      <!-- Loading -->
      <div *ngIf="loading" class="dashboard__loading">
        <mat-spinner diameter="48"></mat-spinner>
        <p>Loading analytics…</p>
      </div>

      <!-- Error -->
      <div *ngIf="error && !loading" class="dashboard__error">
        <mat-icon>error_outline</mat-icon>
        <p>{{ error }}</p>
        <button mat-raised-button color="primary" (click)="load()">Retry</button>
      </div>

      <ng-container *ngIf="stats && !loading">

        <!-- Revenue KPIs -->
        <section class="kpi-grid">
          <div class="kpi-card kpi-card--green">
            <div class="kpi-card__icon"><mat-icon>payments</mat-icon></div>
            <div class="kpi-card__body">
              <p class="kpi-card__label">Total Revenue</p>
              <p class="kpi-card__value">{{ stats.totalRevenue | currency:'TND':'symbol':'1.2-2' }}</p>
            </div>
          </div>

          <div class="kpi-card">
            <div class="kpi-card__icon"><mat-icon>trending_up</mat-icon></div>
            <div class="kpi-card__body">
              <p class="kpi-card__label">This Month</p>
              <p class="kpi-card__value">{{ stats.revenueThisMonth | currency:'TND':'symbol':'1.2-2' }}</p>
              <span class="kpi-card__badge"
                    [class.kpi-card__badge--up]="stats.revenueGrowthPercent >= 0"
                    [class.kpi-card__badge--down]="stats.revenueGrowthPercent < 0">
                <mat-icon>{{ stats.revenueGrowthPercent >= 0 ? 'arrow_upward' : 'arrow_downward' }}</mat-icon>
                {{ stats.revenueGrowthPercent | number:'1.1-1' }}% vs last month
              </span>
            </div>
          </div>

          <div class="kpi-card">
            <div class="kpi-card__icon"><mat-icon>shopping_bag</mat-icon></div>
            <div class="kpi-card__body">
              <p class="kpi-card__label">Total Orders</p>
              <p class="kpi-card__value">{{ stats.totalOrders }}</p>
              <span class="kpi-card__sub">{{ stats.ordersThisMonth }} this month</span>
            </div>
          </div>

          <div class="kpi-card">
            <div class="kpi-card__icon kpi-card__icon--star"><mat-icon>star</mat-icon></div>
            <div class="kpi-card__body">
              <p class="kpi-card__label">Avg Rating</p>
              <p class="kpi-card__value">
                {{ stats.averageRating | number:'1.1-1' }}
                <span class="kpi-card__sub--inline">/5</span>
              </p>
              <span class="kpi-card__sub">{{ stats.totalReviews }} reviews</span>
            </div>
          </div>
        </section>

        <!-- Order Status Breakdown -->
        <section class="section">
          <h2 class="section__title">
            <mat-icon>analytics</mat-icon> Order Status
          </h2>
          <div class="status-grid">
            <div class="status-tile status-tile--pending">
              <mat-icon>hourglass_empty</mat-icon>
              <span class="status-tile__value">{{ stats.pendingOrders }}</span>
              <span class="status-tile__label">Pending</span>
            </div>
            <div class="status-tile status-tile--confirmed">
              <mat-icon>check_circle</mat-icon>
              <span class="status-tile__value">{{ stats.confirmedOrders }}</span>
              <span class="status-tile__label">Confirmed</span>
            </div>
            <div class="status-tile status-tile--collected">
              <mat-icon>shopping_bag</mat-icon>
              <span class="status-tile__value">{{ stats.collectedOrders }}</span>
              <span class="status-tile__label">Collected</span>
            </div>
            <div class="status-tile status-tile--cancelled">
              <mat-icon>cancel</mat-icon>
              <span class="status-tile__value">{{ stats.cancelledOrders }}</span>
              <span class="status-tile__label">Cancelled</span>
            </div>
          </div>
        </section>

        <!-- Offer Stats -->
        <section class="section">
          <h2 class="section__title">
            <mat-icon>local_offer</mat-icon> Offers Overview
          </h2>
          <div class="offer-stats">
            <div class="offer-stat">
              <span class="offer-stat__num">{{ stats.totalOffers }}</span>
              <span class="offer-stat__label">Total</span>
            </div>
            <div class="offer-stat offer-stat--active">
              <span class="offer-stat__num">{{ stats.activeOffers }}</span>
              <span class="offer-stat__label">Active</span>
            </div>
            <div class="offer-stat offer-stat--sold">
              <span class="offer-stat__num">{{ stats.soldOutOffers }}</span>
              <span class="offer-stat__label">Sold Out</span>
            </div>
            <div class="offer-stat">
              <span class="offer-stat__num">{{ stats.averageOrderValue | currency:'TND':'symbol':'1.2-2' }}</span>
              <span class="offer-stat__label">Avg Order Value</span>
            </div>
          </div>
        </section>

        <!-- Revenue Chart (bar chart using pure CSS) -->
        <section class="section" *ngIf="stats.revenueByDay.length > 0">
          <h2 class="section__title">
            <mat-icon>bar_chart</mat-icon> Revenue — Last 30 Days
          </h2>
          <div class="bar-chart">
            <div
              *ngFor="let d of stats.revenueByDay"
              class="bar-chart__col"
              [matTooltip]="d.date + ' · ' + (d.revenue | currency:'TND':'symbol':'1.2-2') + ' · ' + d.orderCount + ' orders'">
              <div
                class="bar-chart__bar"
                [style.height.%]="barHeight(d.revenue)">
              </div>
              <span class="bar-chart__label">{{ d.date | slice:8:10 }}</span>
            </div>
          </div>
        </section>

        <!-- Top Offers -->
        <section class="section" *ngIf="stats.topOffers.length > 0">
          <h2 class="section__title">
            <mat-icon>leaderboard</mat-icon> Top Performing Offers
          </h2>
          <div class="offers-table">
            <div class="offers-table__header">
              <span>Offer</span>
              <span>Orders</span>
              <span>Revenue</span>
              <span>Rating</span>
            </div>
            <div
              *ngFor="let o of stats.topOffers; let i = index"
              class="offers-table__row">
              <div class="offers-table__offer">
                <span class="offers-table__rank">#{{ i + 1 }}</span>
                <img
                  *ngIf="o.imageUrl"
                  [src]="o.imageUrl" [alt]="o.title"
                  class="offers-table__img">
                <div *ngIf="!o.imageUrl" class="offers-table__img-placeholder">
                  <mat-icon>fastfood</mat-icon>
                </div>
                <span class="offers-table__name">{{ o.title }}</span>
              </div>
              <span class="offers-table__cell">{{ o.orderCount }}</span>
              <span class="offers-table__cell offers-table__cell--revenue">
                {{ o.revenue | currency:'TND':'symbol':'1.2-2' }}
              </span>
              <span class="offers-table__cell offers-table__cell--rating">
                <mat-icon class="star-icon">star</mat-icon>
                {{ o.averageRating ? (o.averageRating | number:'1.1-1') : '—' }}
                <span class="offers-table__review-count">({{ o.reviewCount }})</span>
              </span>
            </div>
          </div>
        </section>

      </ng-container>
    </div>
  `,
  styles: [`
    .dashboard {
      max-width: 1100px;
      margin: 0 auto;
      padding: 40px 16px 80px;
      font-family: 'Inter', sans-serif;
    }

    /* ── Header ─────────────────────────────────────────────── */
    .dashboard__header {
      display: flex;
      align-items: flex-end;
      justify-content: space-between;
      margin-bottom: 32px;
      gap: 16px;
      flex-wrap: wrap;
    }
    .dashboard__eyebrow {
      margin: 0;
      font-size: 12px;
      font-weight: 800;
      text-transform: uppercase;
      letter-spacing: .08em;
      color: #80b500;
    }
    .dashboard__title {
      margin: 4px 0 0;
      font-size: 2rem;
      font-weight: 800;
      color: #18230f;
    }

    /* ── Loading / Error ─────────────────────────────────────── */
    .dashboard__loading,
    .dashboard__error {
      display: flex;
      flex-direction: column;
      align-items: center;
      gap: 16px;
      padding: 64px 0;
      color: #64748b;
      p { margin: 0; }
    }
    .dashboard__error { color: #b91c1c; mat-icon { font-size: 3rem; width: 3rem; height: 3rem; } }

    /* ── KPI Grid ────────────────────────────────────────────── */
    .kpi-grid {
      display: grid;
      grid-template-columns: repeat(auto-fill, minmax(220px, 1fr));
      gap: 16px;
      margin-bottom: 32px;
    }
    .kpi-card {
      background: #fff;
      border: 1px solid #e2e8f0;
      border-radius: 16px;
      padding: 20px;
      display: flex;
      align-items: flex-start;
      gap: 14px;
      box-shadow: 0 1px 4px rgba(0,0,0,.06);
      transition: box-shadow .2s;
      &:hover { box-shadow: 0 4px 16px rgba(0,0,0,.10); }
    }
    .kpi-card--green { border-color: #bbf7d0; background: #f0fdf4; }
    .kpi-card__icon {
      width: 44px; height: 44px;
      border-radius: 12px;
      background: #f1f5f9;
      display: flex; align-items: center; justify-content: center;
      color: #64748b; flex-shrink: 0;
    }
    .kpi-card--green .kpi-card__icon { background: #dcfce7; color: #16a34a; }
    .kpi-card__icon--star { background: #fef9c3; color: #ca8a04; }
    .kpi-card__body { flex: 1; min-width: 0; }
    .kpi-card__label { margin: 0 0 4px; font-size: .75rem; color: #6b7280; font-weight: 600; text-transform: uppercase; letter-spacing: .05em; }
    .kpi-card__value { margin: 0; font-size: 1.5rem; font-weight: 800; color: #111827; line-height: 1.2; }
    .kpi-card__sub--inline { font-size: .875rem; color: #6b7280; font-weight: 400; }
    .kpi-card__sub { display: block; margin-top: 4px; font-size: .78rem; color: #6b7280; }
    .kpi-card__badge {
      display: inline-flex; align-items: center; gap: 2px;
      font-size: .72rem; font-weight: 700; margin-top: 6px;
      padding: 2px 8px; border-radius: 999px;
      mat-icon { font-size: .85rem; width: .85rem; height: .85rem; }
    }
    .kpi-card__badge--up { background: #dcfce7; color: #16a34a; }
    .kpi-card__badge--down { background: #fee2e2; color: #dc2626; }

    /* ── Section ─────────────────────────────────────────────── */
    .section { margin-bottom: 36px; }
    .section__title {
      display: flex; align-items: center; gap: 8px;
      margin: 0 0 16px;
      font-size: 1.1rem; font-weight: 700; color: #18230f;
      mat-icon { color: #80b500; }
    }

    /* ── Status Grid ─────────────────────────────────────────── */
    .status-grid {
      display: grid;
      grid-template-columns: repeat(auto-fill, minmax(140px, 1fr));
      gap: 12px;
    }
    .status-tile {
      display: flex; flex-direction: column; align-items: center; gap: 6px;
      padding: 20px 12px; border-radius: 14px;
      background: #f8fafc; border: 1px solid #e2e8f0;
      mat-icon { font-size: 1.75rem; width: 1.75rem; height: 1.75rem; }
    }
    .status-tile__value { font-size: 1.75rem; font-weight: 800; line-height: 1; }
    .status-tile__label { font-size: .75rem; color: #6b7280; font-weight: 600; text-transform: uppercase; letter-spacing: .05em; }
    .status-tile--pending  { mat-icon { color: #d97706; } .status-tile__value { color: #d97706; } }
    .status-tile--confirmed{ mat-icon { color: #2563eb; } .status-tile__value { color: #2563eb; } }
    .status-tile--collected{ mat-icon { color: #16a34a; } .status-tile__value { color: #16a34a; } }
    .status-tile--cancelled{ mat-icon { color: #dc2626; } .status-tile__value { color: #dc2626; } }

    /* ── Offer Stats ─────────────────────────────────────────── */
    .offer-stats {
      display: flex; gap: 16px; flex-wrap: wrap;
    }
    .offer-stat {
      flex: 1 1 120px;
      background: #f8fafc; border: 1px solid #e2e8f0;
      border-radius: 12px; padding: 16px; text-align: center;
    }
    .offer-stat--active { border-color: #86efac; background: #f0fdf4; }
    .offer-stat--sold   { border-color: #fca5a5; background: #fff1f2; }
    .offer-stat__num  { display: block; font-size: 1.5rem; font-weight: 800; color: #111827; }
    .offer-stat__label{ display: block; font-size: .75rem; color: #6b7280; font-weight: 600; text-transform: uppercase; margin-top: 4px; }

    /* ── Bar Chart ───────────────────────────────────────────── */
    .bar-chart {
      display: flex;
      align-items: flex-end;
      gap: 4px;
      height: 160px;
      background: #f8fafc;
      border: 1px solid #e2e8f0;
      border-radius: 12px;
      padding: 16px 12px 28px;
      overflow-x: auto;
    }
    .bar-chart__col {
      display: flex; flex-direction: column; align-items: center;
      gap: 4px; flex: 1 0 20px; min-width: 20px; height: 100%; cursor: pointer;
      justify-content: flex-end;
    }
    .bar-chart__bar {
      width: 100%;
      min-height: 4px;
      background: linear-gradient(180deg, #80b500, #4a7c00);
      border-radius: 4px 4px 0 0;
      transition: opacity .15s;
      &:hover { opacity: .8; }
    }
    .bar-chart__label {
      font-size: .65rem;
      color: #9ca3af;
      text-align: center;
    }

    /* ── Offers Table ────────────────────────────────────────── */
    .offers-table {
      background: #fff;
      border: 1px solid #e2e8f0;
      border-radius: 14px;
      overflow: hidden;
    }
    .offers-table__header,
    .offers-table__row {
      display: grid;
      grid-template-columns: 3fr 1fr 1.5fr 1.2fr;
      gap: 12px;
      padding: 12px 20px;
      align-items: center;
    }
    .offers-table__header {
      background: #f8fafc;
      font-size: .72rem;
      font-weight: 700;
      color: #6b7280;
      text-transform: uppercase;
      letter-spacing: .05em;
      border-bottom: 1px solid #e2e8f0;
    }
    .offers-table__row {
      border-bottom: 1px solid #f1f5f9;
      &:last-child { border-bottom: none; }
      &:hover { background: #fafafa; }
    }
    .offers-table__offer {
      display: flex; align-items: center; gap: 10px; min-width: 0;
    }
    .offers-table__rank {
      width: 28px; text-align: center;
      font-size: .8rem; font-weight: 700; color: #9ca3af; flex-shrink: 0;
    }
    .offers-table__img {
      width: 40px; height: 40px;
      border-radius: 8px; object-fit: cover; flex-shrink: 0;
    }
    .offers-table__img-placeholder {
      width: 40px; height: 40px;
      border-radius: 8px; background: #f1f5f9;
      display: flex; align-items: center; justify-content: center;
      color: #9ca3af; flex-shrink: 0;
      mat-icon { font-size: 1.25rem; width: 1.25rem; height: 1.25rem; }
    }
    .offers-table__name {
      font-weight: 600; font-size: .9rem; color: #111827;
      overflow: hidden; text-overflow: ellipsis; white-space: nowrap;
    }
    .offers-table__cell {
      font-size: .875rem; color: #374151;
    }
    .offers-table__cell--revenue { font-weight: 700; color: #16a34a; }
    .offers-table__cell--rating  {
      display: flex; align-items: center; gap: 4px;
      font-weight: 600; color: #92400e;
    }
    .star-icon { font-size: 1rem; width: 1rem; height: 1rem; color: #f59e0b; }
    .offers-table__review-count { font-size: .75rem; color: #9ca3af; font-weight: 400; }

    @media (max-width: 640px) {
      .kpi-grid { grid-template-columns: repeat(2, 1fr); }
      .offers-table__header,
      .offers-table__row { grid-template-columns: 2fr 1fr 1.2fr; }
      .offers-table__cell--rating { display: none; }
    }
  `],
})
export class VendorDashboardComponent implements OnInit {

  stats: VendorAnalytics | null = null;
  loading = false;
  error: string | null = null;

  constructor(
    private analyticsService: AnalyticsService,
    private cdr: ChangeDetectorRef,
  ) {}

  ngOnInit(): void {
    this.load();
  }

  load(): void {
    this.loading = true;
    this.error = null;
    this.cdr.markForCheck();

    this.analyticsService.getVendorAnalytics().subscribe({
      next: data => {
        this.stats = data;
        this.loading = false;
        this.cdr.markForCheck();
      },
      error: err => {
        this.error = err?.error?.message ?? 'Failed to load analytics.';
        this.loading = false;
        this.cdr.markForCheck();
      },
    });
  }

  barHeight(revenue: number): number {
    if (!this.stats?.revenueByDay.length) return 0;
    const max = Math.max(...this.stats.revenueByDay.map(d => d.revenue));
    return max > 0 ? (revenue / max) * 100 : 0;
  }
}
