import { ChangeDetectionStrategy, Component, computed, input } from '@angular/core';
import {
  ApexAxisChartSeries,
  ApexChart,
  ApexDataLabels,
  ApexGrid,
  ApexPlotOptions,
  ApexTooltip,
  ApexXAxis,
  NgApexchartsModule,
} from 'ng-apexcharts';

import { OffersByCategoryStat } from '../../../core/models/offer-stats.model';

type CategoryBarChartOptions = {
  chart: ApexChart;
  plotOptions: ApexPlotOptions;
  dataLabels: ApexDataLabels;
  colors: string[];
  xaxis: ApexXAxis;
  grid: ApexGrid;
  tooltip: ApexTooltip;
};

@Component({
  selector: 'app-category-bar-chart',
  imports: [NgApexchartsModule],
  templateUrl: './category-bar-chart.component.html',
  styleUrl: './category-bar-chart.component.scss',
  changeDetection: ChangeDetectionStrategy.OnPush,
})
export class CategoryBarChartComponent {
  readonly data = input<OffersByCategoryStat[]>([]);
  readonly loading = input(false);

  readonly series = computed<ApexAxisChartSeries>(() => [
    {
      name: 'Offers',
      data: this.data().map((item) => item.count),
    },
  ]);

  readonly options = computed<CategoryBarChartOptions>(() => ({
    chart: {
      type: 'bar',
      height: 320,
      toolbar: { show: false },
    },
    plotOptions: {
      bar: {
        horizontal: true,
        borderRadius: 4,
      },
    },
    dataLabels: {
      enabled: false,
    },
    colors: ['#20c997'],
    xaxis: {
      categories: this.data().map((item) => item.category),
      title: {
        text: 'Offers Count',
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
