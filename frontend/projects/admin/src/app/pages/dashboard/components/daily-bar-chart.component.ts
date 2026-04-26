import { ChangeDetectionStrategy, Component, computed, input } from '@angular/core';
import {
  ApexAxisChartSeries,
  ApexChart,
  ApexDataLabels,
  ApexGrid,
  ApexPlotOptions,
  ApexStroke,
  ApexTooltip,
  ApexXAxis,
  ApexYAxis,
  NgApexchartsModule,
} from 'ng-apexcharts';

import { DailyOfferStat } from '../../../core/models/offer-stats.model';

type DailyBarChartOptions = {
  chart: ApexChart;
  plotOptions: ApexPlotOptions;
  dataLabels: ApexDataLabels;
  stroke: ApexStroke;
  colors: string[];
  xaxis: ApexXAxis;
  yaxis: ApexYAxis;
  grid: ApexGrid;
  tooltip: ApexTooltip;
};

@Component({
  selector: 'app-daily-bar-chart',
  imports: [NgApexchartsModule],
  templateUrl: './daily-bar-chart.component.html',
  styleUrl: './daily-bar-chart.component.scss',
  changeDetection: ChangeDetectionStrategy.OnPush,
})
export class DailyBarChartComponent {
  readonly data = input<DailyOfferStat[]>([]);
  readonly loading = input(false);

  readonly series = computed<ApexAxisChartSeries>(() => [
    {
      name: 'Offers',
      data: this.data().map((item) => item.count),
    },
  ]);

  readonly options = computed<DailyBarChartOptions>(() => ({
    chart: {
      type: 'bar',
      height: 320,
      toolbar: { show: false },
    },
    plotOptions: {
      bar: {
        borderRadius: 6,
        columnWidth: '55%',
      },
    },
    dataLabels: {
      enabled: false,
    },
    stroke: {
      show: true,
      width: 2,
      colors: ['transparent'],
    },
    colors: ['#0d6efd'],
    xaxis: {
      categories: this.data().map((item) => item.date),
      labels: {
        rotate: -45,
        trim: true,
      },
    },
    yaxis: {
      title: {
        text: 'Offers',
      },
    },
    grid: {
      borderColor: '#e9ecef',
      strokeDashArray: 3,
    },
    tooltip: {
      y: {
        formatter: (value) => `${value} offers`,
      },
    },
  }));
}
