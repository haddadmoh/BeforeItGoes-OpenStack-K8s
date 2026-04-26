import { ChangeDetectionStrategy, Component, computed, input } from '@angular/core';
import {
  ApexAxisChartSeries,
  ApexChart,
  ApexDataLabels,
  ApexGrid,
  ApexLegend,
  ApexPlotOptions,
  ApexTooltip,
  ApexXAxis,
  ApexYAxis,
  NgApexchartsModule,
} from 'ng-apexcharts';

import { PriceByCategoryStat } from '../../../core/models/offer-stats.model';

type PriceChartOptions = {
  chart: ApexChart;
  plotOptions: ApexPlotOptions;
  dataLabels: ApexDataLabels;
  colors: string[];
  legend: ApexLegend;
  xaxis: ApexXAxis;
  yaxis: ApexYAxis;
  grid: ApexGrid;
  tooltip: ApexTooltip;
};

@Component({
  selector: 'app-price-chart',
  imports: [NgApexchartsModule],
  templateUrl: './price-chart.component.html',
  styleUrl: './price-chart.component.scss',
  changeDetection: ChangeDetectionStrategy.OnPush,
})
export class PriceChartComponent {
  readonly data = input<PriceByCategoryStat[]>([]);
  readonly loading = input(false);

  readonly series = computed<ApexAxisChartSeries>(() => [
    {
      name: 'Avg Original Price',
      data: this.data().map((item) => item.avgOriginalPrice),
    },
    {
      name: 'Avg Discounted Price',
      data: this.data().map((item) => item.avgDiscountedPrice),
    },
  ]);

  readonly options = computed<PriceChartOptions>(() => ({
    chart: {
      type: 'bar',
      height: 320,
      toolbar: { show: false },
    },
    plotOptions: {
      bar: {
        borderRadius: 4,
        columnWidth: '45%',
      },
    },
    dataLabels: {
      enabled: false,
    },
    colors: ['#0d6efd', '#20c997'],
    legend: {
      position: 'top',
    },
    xaxis: {
      categories: this.data().map((item) => item.category),
    },
    yaxis: {
      title: {
        text: 'Price',
      },
    },
    grid: {
      borderColor: '#e9ecef',
      strokeDashArray: 3,
    },
    tooltip: {
      y: {
        formatter: (value) => `$${value.toFixed(2)}`,
      },
    },
  }));
}
