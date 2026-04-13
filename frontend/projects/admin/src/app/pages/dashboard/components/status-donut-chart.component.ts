import { ChangeDetectionStrategy, Component, computed, input } from '@angular/core';
import {
  ApexChart,
  ApexDataLabels,
  ApexLegend,
  ApexNonAxisChartSeries,
  ApexResponsive,
  ApexStroke,
  ApexTooltip,
  NgApexchartsModule,
} from 'ng-apexcharts';

import { OffersByStatusStat } from '../../../core/models/offer-stats.model';

type StatusDonutChartOptions = {
  chart: ApexChart;
  labels: string[];
  colors: string[];
  dataLabels: ApexDataLabels;
  legend: ApexLegend;
  responsive: ApexResponsive[];
  stroke: ApexStroke;
  tooltip: ApexTooltip;
};

@Component({
  selector: 'app-status-donut-chart',
  imports: [NgApexchartsModule],
  templateUrl: './status-donut-chart.component.html',
  styleUrl: './status-donut-chart.component.scss',
  changeDetection: ChangeDetectionStrategy.OnPush,
})
export class StatusDonutChartComponent {
  readonly data = input<OffersByStatusStat[]>([]);
  readonly loading = input(false);

  readonly series = computed<ApexNonAxisChartSeries>(() =>
    this.data().map((item) => item.count),
  );

  readonly options = computed<StatusDonutChartOptions>(() => {
    const labels = this.data().map((item) => item.status);

    return {
      chart: {
        type: 'donut',
        height: 320,
        toolbar: { show: false },
      },
      labels,
      colors: labels.map((status) => this.resolveColor(status)),
      dataLabels: {
        enabled: false,
      },
      legend: {
        position: 'bottom',
      },
      responsive: [
        {
          breakpoint: 992,
          options: {
            chart: {
              height: 280,
            },
          },
        },
      ],
      stroke: {
        colors: ['#fff'],
      },
      tooltip: {
        y: {
          formatter: (value) => `${value} offers`,
        },
      },
    };
  });

  private resolveColor(status: string): string {
    switch (status.toUpperCase()) {
      case 'ACTIVE':
        return '#198754';
      case 'EXPIRED':
        return '#dc3545';
      case 'SOLD_OUT':
        return '#fd7e14';
      case 'ARCHIVED':
        return '#6c757d';
      default:
        return '#0d6efd';
    }
  }
}
