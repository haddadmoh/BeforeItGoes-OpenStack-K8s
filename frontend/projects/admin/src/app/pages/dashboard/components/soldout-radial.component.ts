import { ChangeDetectionStrategy, Component, computed, input } from '@angular/core';
import {
  ApexChart,
  ApexDataLabels,
  ApexNonAxisChartSeries,
  ApexPlotOptions,
  ApexStroke,
  NgApexchartsModule,
} from 'ng-apexcharts';

import { SoldOutRateStat } from '../../../core/models/offer-stats.model';

type SoldOutRadialChartOptions = {
  chart: ApexChart;
  labels: string[];
  colors: string[];
  plotOptions: ApexPlotOptions;
  dataLabels: ApexDataLabels;
  stroke: ApexStroke;
};

@Component({
  selector: 'app-soldout-radial',
  imports: [NgApexchartsModule],
  templateUrl: './soldout-radial.component.html',
  styleUrl: './soldout-radial.component.scss',
  changeDetection: ChangeDetectionStrategy.OnPush,
})
export class SoldoutRadialComponent {
  readonly data = input<SoldOutRateStat | null>(null);
  readonly loading = input(false);

  readonly series = computed<ApexNonAxisChartSeries>(() => [
    Math.max(0, Math.min(100, this.data()?.soldOutRate ?? 0)),
  ]);

  readonly options = computed<SoldOutRadialChartOptions>(() => ({
    chart: {
      type: 'radialBar',
      height: 320,
      toolbar: { show: false },
    },
    labels: ['Sold Out Rate'],
    colors: ['#fd7e14'],
    plotOptions: {
      radialBar: {
        hollow: {
          size: '62%',
        },
        dataLabels: {
          name: {
            fontSize: '16px',
          },
          value: {
            fontSize: '24px',
            formatter: (value) => `${value}%`,
          },
        },
      },
    },
    dataLabels: {
      enabled: true,
    },
    stroke: {
      lineCap: 'round',
    },
  }));
}
