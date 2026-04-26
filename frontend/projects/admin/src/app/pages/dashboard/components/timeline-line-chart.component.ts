import { ChangeDetectionStrategy, Component, computed, input } from '@angular/core';
import {
  ApexAxisChartSeries,
  ApexChart,
  ApexDataLabels,
  ApexGrid,
  ApexLegend,
  ApexStroke,
  ApexTooltip,
  ApexXAxis,
  NgApexchartsModule,
} from 'ng-apexcharts';

import { OffersTimelineStat } from '../../../core/models/offer-stats.model';

type TimelineLineChartOptions = {
  chart: ApexChart;
  stroke: ApexStroke;
  dataLabels: ApexDataLabels;
  colors: string[];
  legend: ApexLegend;
  xaxis: ApexXAxis;
  grid: ApexGrid;
  tooltip: ApexTooltip;
};

@Component({
  selector: 'app-timeline-line-chart',
  imports: [NgApexchartsModule],
  templateUrl: './timeline-line-chart.component.html',
  styleUrl: './timeline-line-chart.component.scss',
  changeDetection: ChangeDetectionStrategy.OnPush,
})
export class TimelineLineChartComponent {
  readonly data = input<OffersTimelineStat[]>([]);
  readonly loading = input(false);

  readonly series = computed<ApexAxisChartSeries>(() => [
    {
      name: 'Active',
      data: this.data().map((item) => item.active),
    },
    {
      name: 'Expired',
      data: this.data().map((item) => item.expired),
    },
    {
      name: 'Sold Out',
      data: this.data().map((item) => item.soldOut),
    },
    {
      name: 'Archived',
      data: this.data().map((item) => item.archived),
    },
  ]);

  readonly options = computed<TimelineLineChartOptions>(() => ({
    chart: {
      type: 'line',
      height: 320,
      toolbar: { show: false },
    },
    stroke: {
      curve: 'smooth',
      width: 3,
    },
    dataLabels: {
      enabled: false,
    },
    colors: ['#198754', '#dc3545', '#fd7e14', '#6c757d'],
    legend: {
      position: 'top',
    },
    xaxis: {
      categories: this.data().map((item) => item.month),
    },
    grid: {
      borderColor: '#e9ecef',
      strokeDashArray: 3,
    },
    tooltip: {
      shared: true,
    },
  }));
}
