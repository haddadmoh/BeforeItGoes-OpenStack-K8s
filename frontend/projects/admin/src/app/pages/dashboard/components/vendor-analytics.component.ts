import {
  ChangeDetectionStrategy,
  ChangeDetectorRef,
  Component,
  DestroyRef,
  OnInit,
  computed,
  inject,
  signal,
} from '@angular/core';
import { MatProgressSpinnerModule } from '@angular/material/progress-spinner';
import { takeUntilDestroyed } from '@angular/core/rxjs-interop';
import {
  ApexAnnotations,
  ApexAxisChartSeries,
  ApexChart,
  ApexDataLabels,
  ApexFill,
  ApexGrid,
  ApexLegend,
  ApexNonAxisChartSeries,
  ApexPlotOptions,
  ApexResponsive,
  ApexStroke,
  ApexTooltip,
  ApexXAxis,
  ApexYAxis,
  NgApexchartsModule,
} from 'ng-apexcharts';
import { finalize } from 'rxjs';

import { VendorStatsDto } from '../../../core/models/offer-stats.model';
import { NotificationService } from '../../../core/services/notification.service';
import { StatsService } from '../../../core/services/stats.service';

type VendorDistributionDonutOptions = {
  chart: ApexChart;
  labels: string[];
  colors: string[];
  legend: ApexLegend;
  dataLabels: ApexDataLabels;
  stroke: ApexStroke;
  tooltip: ApexTooltip;
  responsive: ApexResponsive[];
};

type SuccessRateBarOptions = {
  chart: ApexChart;
  colors: string[];
  plotOptions: ApexPlotOptions;
  dataLabels: ApexDataLabels;
  xaxis: ApexXAxis;
  yaxis: ApexYAxis;
  grid: ApexGrid;
  tooltip: ApexTooltip;
  annotations: ApexAnnotations;
};

@Component({
  selector: 'app-vendor-analytics',
  imports: [NgApexchartsModule, MatProgressSpinnerModule],
  templateUrl: './vendor-analytics.component.html',
  styleUrl: './vendor-analytics.component.scss',
  changeDetection: ChangeDetectionStrategy.OnPush,
})
export class VendorAnalyticsComponent implements OnInit {
  private readonly destroyRef = inject(DestroyRef);
  private readonly cdr = inject(ChangeDetectorRef);
  private readonly statsService = inject(StatsService);
  private readonly notificationService = inject(NotificationService);

  readonly loading = signal(false);
  readonly error = signal('');
  readonly vendors = signal<VendorStatsDto[]>([]);

  readonly totalVendors = computed(() => this.vendors().length);
  readonly topVendors = computed(
    () => this.vendors().filter((vendor) => vendor.successRate > 60).length,
  );
  readonly lowPerformers = computed(
    () => this.vendors().filter((vendor) => vendor.successRate < 30).length,
  );
  readonly averageSuccessRate = computed(() => {
    const allVendors = this.vendors();

    if (allVendors.length === 0) {
      return 0;
    }

    const totalRate = allVendors.reduce((sum, vendor) => sum + vendor.successRate, 0);
    return totalRate / allVendors.length;
  });

  readonly donutSeries = computed<ApexNonAxisChartSeries>(() => [
    this.topVendors(),
    this.vendors().filter((vendor) => vendor.successRate >= 30 && vendor.successRate <= 60).length,
    this.lowPerformers(),
  ]);

  readonly donutOptions = computed<VendorDistributionDonutOptions>(() => ({
    chart: {
      type: 'donut',
      height: 320,
      background: 'transparent',
      toolbar: { show: false },
    },
    labels: ['Top', 'Normal', 'Low'],
    colors: ['#22c55e', '#3b82f6', '#ef4444'],
    legend: {
      position: 'bottom',
      labels: {
        colors: '#697a8d',
      },
    },
    dataLabels: {
      enabled: true,
      style: {
        colors: ['#fff'],
      },
    },
    stroke: {
      colors: ['#fff'],
      width: 2,
    },
    tooltip: {
      y: {
        formatter: (value) => `${value} vendors`,
      },
    },
    responsive: [
      {
        breakpoint: 768,
        options: {
          chart: {
            height: 280,
          },
        },
      },
    ],
  }));

  readonly successRateSeries = computed<ApexAxisChartSeries>(() => [
    {
      name: 'Success Rate',
      data: this.vendors().map((vendor) => Number(vendor.successRate.toFixed(2))),
    },
  ]);

  readonly successRateOptions = computed<SuccessRateBarOptions>(() => ({
    chart: {
      type: 'bar',
      height: 340,
      background: 'transparent',
      toolbar: { show: false },
    },
    colors: ['#38bdf8'],
    plotOptions: {
      bar: {
        borderRadius: 6,
        columnWidth: '45%',
      },
    },
    dataLabels: {
      enabled: false,
    },
    xaxis: {
      categories: this.vendors().map((vendor) => vendor.vendorName),
      labels: {
        rotate: -35,
        trim: true,
        style: {
          colors: '#697a8d',
          fontSize: '11px',
        },
      },
      axisBorder: {
        color: 'rgba(67, 89, 113, 0.22)',
      },
      axisTicks: {
        color: 'rgba(67, 89, 113, 0.22)',
      },
    },
    yaxis: {
      min: 0,
      max: 100,
      tickAmount: 5,
      labels: {
        formatter: (value) => `${value}%`,
        style: {
          colors: '#697a8d',
        },
      },
    },
    grid: {
      borderColor: 'rgba(67, 89, 113, 0.2)',
      strokeDashArray: 4,
    },
    tooltip: {
      y: {
        formatter: (value) => `${value}%`,
      },
    },
    annotations: {
      yaxis: [
        {
          y: 60,
          borderColor: '#22c55e',
          strokeDashArray: 5,
          label: {
            text: 'Top threshold (60%)',
            style: {
              background: '#22c55e',
              color: '#0b1220',
            },
          },
        },
        {
          y: 30,
          borderColor: '#ef4444',
          strokeDashArray: 5,
          label: {
            text: 'Low threshold (30%)',
            style: {
              background: '#ef4444',
              color: '#111827',
            },
          },
        },
      ],
    },
  }));

  ngOnInit(): void {
    this.loadVendors();
  }

  loadVendors(): void {
    this.loading.set(true);
    this.error.set('');

    this.statsService
      .getTopVendors()
      .pipe(
        takeUntilDestroyed(this.destroyRef),
        finalize(() => {
          this.loading.set(false);
          this.cdr.detectChanges();
        }),
      )
      .subscribe({
        next: (vendors) => {
          this.vendors.set(vendors);
          this.cdr.detectChanges();
        },
        error: () => {
          this.error.set('Failed to load vendor analytics. Please try again.');
          this.notificationService.error('Failed to load vendor analytics.');
          this.cdr.detectChanges();
        },
      });
  }
}
