import { Injectable } from '@angular/core';
import { HttpClient } from '@angular/common/http';
import { Observable } from 'rxjs';
import { environment } from '../../../../environments/environment';

export interface TopOffer {
  offerId: number;
  title: string;
  imageUrl?: string;
  orderCount: number;
  revenue: number;
  averageRating?: number;
  reviewCount: number;
}

export interface RevenueByDay {
  date: string;
  revenue: number;
  orderCount: number;
}

export interface VendorAnalytics {
  totalRevenue: number;
  revenueThisMonth: number;
  revenueLastMonth: number;
  revenueGrowthPercent: number;
  totalOrders: number;
  ordersThisMonth: number;
  pendingOrders: number;
  confirmedOrders: number;
  collectedOrders: number;
  cancelledOrders: number;
  totalOffers: number;
  activeOffers: number;
  soldOutOffers: number;
  averageOrderValue: number;
  averageRating: number;
  totalReviews: number;
  topOffers: TopOffer[];
  revenueByDay: RevenueByDay[];
}

export interface TopVendor {
  vendorId: number;
  vendorName: string;
  orderCount: number;
  revenue: number;
  averageRating?: number;
}

export interface AdminAnalytics {
  totalUsers: number;
  totalClients: number;
  totalVendors: number;
  totalDeliveryMen: number;
  newUsersThisMonth: number;
  totalOrders: number;
  ordersThisMonth: number;
  totalRevenue: number;
  revenueThisMonth: number;
  totalOffers: number;
  activeOffers: number;
  totalDeliveries: number;
  deliveredSuccessfully: number;
  failedDeliveries: number;
  deliverySuccessRate: number;
  platformAverageRating: number;
  totalReviews: number;
  topVendors: TopVendor[];
}

@Injectable({ providedIn: 'root' })
export class AnalyticsService {
  private readonly base = `${environment.apiBaseUrl}/analytics`;

  constructor(private http: HttpClient) {}

  getVendorAnalytics(): Observable<VendorAnalytics> {
    return this.http.get<VendorAnalytics>(`${this.base}/vendor`);
  }

  getAdminAnalytics(): Observable<AdminAnalytics> {
    return this.http.get<AdminAnalytics>(`${this.base}/admin`);
  }
}
