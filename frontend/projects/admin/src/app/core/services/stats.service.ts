import { HttpClient } from '@angular/common/http';
import { Injectable, inject } from '@angular/core';
import { Observable, map } from 'rxjs';

import { environment } from '../../../environments/environment';
import {
  DailyOfferStat,
  OffersByCategoryStat,
  OffersByStatusStat,
  OffersOverviewStats,
  OffersTimelineStat,
  PriceByCategoryStat,
  SoldOutRateStat,
  VendorStatsDto,
} from '../models/offer-stats.model';

@Injectable({ providedIn: 'root' })
export class StatsService {
  private readonly http = inject(HttpClient);
  private readonly baseUrl = `${environment.apiBaseUrl}/api/admin/offers/stats`;
  private readonly vendorsUrl = `${environment.apiBaseUrl}/api/admin/vendors`;

  getOverview(): Observable<OffersOverviewStats> {
    return this.http.get<OffersOverviewStats>(`${this.baseUrl}/overview`);
  }

  getByStatus(): Observable<OffersByStatusStat[]> {
    return this.http.get<OffersByStatusStat[]>(`${this.baseUrl}/by-status`);
  }

  getDaily(): Observable<DailyOfferStat[]> {
    return this.http.get<DailyOfferStat[]>(`${this.baseUrl}/daily`).pipe(
      map((items) => {
        const nextItems = [...items];
        return nextItems.slice(Math.max(0, nextItems.length - 30));
      }),
    );
  }

  getByCategory(): Observable<OffersByCategoryStat[]> {
    return this.http.get<OffersByCategoryStat[]>(`${this.baseUrl}/by-category`);
  }

  getTimeline(): Observable<OffersTimelineStat[]> {
    return this.http.get<OffersTimelineStat[]>(`${this.baseUrl}/timeline`);
  }

  getPriceByCategory(): Observable<PriceByCategoryStat[]> {
    return this.http.get<PriceByCategoryStat[]>(`${this.baseUrl}/price-by-category`);
  }

  getSoldOutRate(): Observable<SoldOutRateStat> {
    return this.http
      .get<SoldOutRateStat | { soldoutRate: number }>(`${this.baseUrl}/soldout-rate`)
      .pipe(
        map((response) => ({
          soldOutRate: 'soldOutRate' in response ? response.soldOutRate : response.soldoutRate,
        })),
      );
  }

  getTopVendors(): Observable<VendorStatsDto[]> {
    return this.http.get<VendorStatsDto[]>(`${this.vendorsUrl}/top`);
  }
}
