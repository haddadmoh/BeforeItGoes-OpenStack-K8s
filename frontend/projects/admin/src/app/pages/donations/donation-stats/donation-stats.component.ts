import { CommonModule } from '@angular/common';
import { Component, OnInit, inject } from '@angular/core';
import { RouterLink } from '@angular/router';
import { HttpClient } from '@angular/common/http';
import { environment } from '../../../../environments/environment';

interface DonationStatsDto {
  total: number;
  byStatus: { [key: string]: number };
  topVendors: { fullName: string; email: string; count: number }[];
  monthlyEvolution: { year: number; month: number; count: number }[];
}

@Component({
  selector: 'app-donation-stats',
  standalone: true,
  imports: [CommonModule, RouterLink],
  templateUrl: './donation-stats.component.html',
  styleUrl: './donation-stats.component.scss',
})
export class DonationStatsComponent implements OnInit {
  private readonly http = inject(HttpClient);

  stats: DonationStatsDto | null = null;
  isLoading = true;
  errorMessage = '';

  readonly statusColors: { [key: string]: string } = {
    EN_ATTENTE: '#f0ad4e',
    ACCEPTEE:   '#5bc0de',
    LIVREE:     '#5cb85c',
    ANNULEE:    '#d9534f',
  };

  readonly monthNames = [
    '', 'Jan', 'Feb', 'Mar', 'Apr', 'May', 'Jun',
    'Jul', 'Aug', 'Sep', 'Oct', 'Nov', 'Dec'
  ];

  ngOnInit(): void {
    this.http.get<DonationStatsDto>(`${environment.apiBaseUrl}/api/donations/stats`)
      .subscribe({
        next: (data) => {
          this.stats = data;
          this.isLoading = false;
        },
        error: () => {
          this.errorMessage = 'Unable to load statistics.';
          this.isLoading = false;
        },
      });
  }

  getStatusEntries(): { key: string; value: number }[] {
    if (!this.stats) return [];
    return Object.entries(this.stats.byStatus).map(([key, value]) => ({ key, value }));
  }

  getStatusPercent(count: number): number {
    if (!this.stats || this.stats.total === 0) return 0;
    return Math.round((count / this.stats.total) * 100);
  }

  getMonthLabel(year: number, month: number): string {
    return `${this.monthNames[month]} ${year}`;
  }

  getMaxMonthly(): number {
    if (!this.stats) return 1;
    return Math.max(...this.stats.monthlyEvolution.map(m => m.count), 1);
  }

  getBarHeight(count: number): number {
    return Math.round((count / this.getMaxMonthly()) * 100);
  }
}