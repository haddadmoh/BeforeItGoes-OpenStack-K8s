import { CommonModule } from '@angular/common';
import { Component, OnInit, inject } from '@angular/core';
import { RouterLink } from '@angular/router';
import { HttpClient } from '@angular/common/http';
import { environment } from '../../../../environments/environment';
import {
  NgApexchartsModule,
  ApexChart,
  ApexNonAxisChartSeries,
  ApexAxisChartSeries,
  ApexXAxis,
  ApexYAxis,
  ApexDataLabels,
  ApexTooltip,
  ApexPlotOptions,
  ApexFill,
  ApexStroke,
  ApexGrid,
  ApexLegend,
  ApexResponsive,
} from 'ng-apexcharts';

// ✅ Interface Association
interface TopAssociationDto {
  name: string;
  domain: string;
  count: number;
}

interface DonationStatsDto {
  total: number;
  byStatus: { [key: string]: number };
  topVendors: { fullName: string; email: string; count: number }[];
  monthlyEvolution: { year: number; month: number; count: number }[];
  topAssociations: TopAssociationDto[]; // ✅
}

@Component({
  selector: 'app-donation-stats',
  standalone: true,
  imports: [CommonModule, RouterLink, NgApexchartsModule],
  templateUrl: './donation-stats.component.html',
  styleUrl: './donation-stats.component.scss',
})
export class DonationStatsComponent implements OnInit {
  private readonly http = inject(HttpClient);

  stats: DonationStatsDto | null = null;
  isLoading = true;
  errorMessage = '';

  readonly monthNames = ['', 'Jan', 'Feb', 'Mar', 'Apr', 'May', 'Jun',
                         'Jul', 'Aug', 'Sep', 'Oct', 'Nov', 'Dec'];

  // ── Donut Chart ──
  donutSeries: ApexNonAxisChartSeries = [];
  donutChart: ApexChart = {
    type: 'donut',
    height: 280,
    fontFamily: 'Public Sans, sans-serif',
    animations: { enabled: true, speed: 800 },
  };
  donutLabels: string[] = [];
  donutColors = ['#3B6D11', '#185FA5', '#BA7517', '#A32D2D'];
  donutDataLabels: ApexDataLabels = { enabled: false };
  donutLegend: ApexLegend = { show: false };
  donutTooltip: ApexTooltip = {
    y: { formatter: (val) => `${val} donations` }
  };
  donutPlotOptions: ApexPlotOptions = {
    pie: { donut: { size: '68%', labels: {
      show: true,
      total: {
        show: true,
        label: 'Total',
        fontSize: '13px',
        fontWeight: 600,
        color: '#8592a3',
        formatter: () => String(this.stats?.total ?? 0),
      }
    }}}
  };
  donutResponsive: ApexResponsive[] = [{ breakpoint: 480, options: { chart: { height: 220 } } }];

  // ── Bar Chart (Top Vendors) ──
  barSeries: ApexAxisChartSeries = [];
  barChart: ApexChart = {
    type: 'bar',
    height: 280,
    fontFamily: 'Public Sans, sans-serif',
    toolbar: { show: false },
    animations: { enabled: true, speed: 800 },
  };
  barXAxis: ApexXAxis = {
    categories: [],
    labels: { style: { colors: '#8592a3', fontSize: '12px' } },
    axisBorder: { show: false },
    axisTicks: { show: false },
  };
  barYAxis: ApexYAxis = {
    labels: {
      style: { colors: '#8592a3', fontSize: '11px' },
      formatter: (val) => Math.round(val).toString(),
    }
  };
  barColors = ['#185FA5'];
  barDataLabels: ApexDataLabels = { enabled: false };
  barPlotOptions: ApexPlotOptions = {
    bar: { borderRadius: 6, columnWidth: '50%', distributed: true }
  };
  barGrid: ApexGrid = {
    borderColor: 'rgba(0,0,0,0.06)',
    strokeDashArray: 4,
    yaxis: { lines: { show: true } },
    xaxis: { lines: { show: false } },
  };
  barTooltip: ApexTooltip = {
    y: { formatter: (val) => `${val} donations` }
  };
  barFill: ApexFill = {
    type: 'gradient',
    gradient: {
      shade: 'light',
      type: 'vertical',
      shadeIntensity: 0.3,
      gradientToColors: ['#B5D4F4'],
      stops: [0, 100],
    }
  };
  barLegend: ApexLegend = { show: false };

  // ── Line Chart (Monthly) ──
  lineSeries: ApexAxisChartSeries = [];
  lineChart: ApexChart = {
    type: 'area',
    height: 300,
    fontFamily: 'Public Sans, sans-serif',
    toolbar: { show: false },
    zoom: { enabled: false },
    animations: { enabled: true, speed: 900 },
  };
  lineXAxis: ApexXAxis = {
    categories: [],
    labels: { style: { colors: '#8592a3', fontSize: '11px' } },
    axisBorder: { show: false },
    axisTicks: { show: false },
  };
  lineYAxis: ApexYAxis = {
    min: 0,
    labels: {
      style: { colors: '#8592a3', fontSize: '11px' },
      formatter: (val) => Math.round(val).toString(),
    }
  };
  lineColors = ['#185FA5', '#3B6D11'];
  lineStroke: ApexStroke = { curve: 'smooth', width: 2.5 };
  lineFill: ApexFill = {
    type: 'gradient',
    gradient: {
      shadeIntensity: 1,
      opacityFrom: 0.3,
      opacityTo: 0.05,
      stops: [0, 100],
    }
  };
  lineDataLabels: ApexDataLabels = { enabled: false };
  lineGrid: ApexGrid = {
    borderColor: 'rgba(0,0,0,0.06)',
    strokeDashArray: 4,
    yaxis: { lines: { show: true } },
    xaxis: { lines: { show: false } },
  };
  lineTooltip: ApexTooltip = {
    shared: true,
    intersect: false,
    y: { formatter: (val) => `${val} donations` }
  };
  lineLegend: ApexLegend = { show: false };

  // ✅ Bar Chart Associations
  assocBarSeries: ApexAxisChartSeries = [];
  assocBarChart: ApexChart = {
    type: 'bar',
    height: 280,
    fontFamily: 'Public Sans, sans-serif',
    toolbar: { show: false },
    animations: { enabled: true, speed: 800 },
  };
  assocBarXAxis: ApexXAxis = {
    categories: [],
    labels: { style: { colors: '#8592a3', fontSize: '12px' } },
    axisBorder: { show: false },
    axisTicks: { show: false },
  };
  assocBarYAxis: ApexYAxis = {
    labels: {
      style: { colors: '#8592a3', fontSize: '11px' },
      formatter: (val) => Math.round(val).toString(),
    }
  };
  assocBarColors = ['#3B6D11'];
  assocBarDataLabels: ApexDataLabels = { enabled: false };
  assocBarPlotOptions: ApexPlotOptions = {
    bar: { borderRadius: 6, columnWidth: '50%', distributed: true }
  };
  assocBarGrid: ApexGrid = {
    borderColor: 'rgba(0,0,0,0.06)',
    strokeDashArray: 4,
    yaxis: { lines: { show: true } },
    xaxis: { lines: { show: false } },
  };
  assocBarTooltip: ApexTooltip = {
    y: { formatter: (val) => `${val} donations` }
  };
  assocBarLegend: ApexLegend = { show: false };

  ngOnInit(): void {
    this.http.get<DonationStatsDto>(`${environment.apiBaseUrl}/api/donations/stats`)
      .subscribe({
        next: (data) => {
          this.stats = data;
          this.isLoading = false;
          this.buildCharts();
        },
        error: () => {
          this.errorMessage = 'Unable to load statistics.';
          this.isLoading = false;
        },
      });
  }

  private buildCharts(): void {
    if (!this.stats) return;
    this.buildDonut();
    this.buildBar();
    this.buildLine();
    this.buildAssocChart(); // ✅
  }

  private buildDonut(): void {
    const statuses = ['LIVREE', 'ACCEPTEE', 'EN_ATTENTE', 'ANNULEE'];
    const labels   = ['Delivered', 'Accepted', 'Pending', 'Cancelled'];
    this.donutSeries = statuses.map(s => this.stats?.byStatus[s] || 0);
    this.donutLabels = labels;
  }

  private buildBar(): void {
    const vendors = this.stats!.topVendors.slice(0, 6);
    this.barSeries = [{
      name: 'Donations',
      data: vendors.map(v => v.count),
    }];
    this.barXAxis = {
      ...this.barXAxis,
      categories: vendors.map(v => v.fullName.split(' ')[0]),
    };
    this.barColors = vendors.map((_, i) =>
      ['#185FA5', '#3B6D11', '#BA7517', '#A32D2D', '#533AB7', '#0F6E56'][i] || '#185FA5'
    );
  }

  private buildLine(): void {
    const evolution = this.stats!.monthlyEvolution;
    this.lineSeries = [{
      name: 'Donations',
      data: evolution.map(m => m.count),
    }];
    this.lineXAxis = {
      ...this.lineXAxis,
      categories: evolution.map(m => `${this.monthNames[m.month]} ${m.year}`),
    };
  }

  // ✅ Build Associations Chart
  private buildAssocChart(): void {
    if (!this.stats?.topAssociations?.length) return;
    const assocs = this.stats.topAssociations.slice(0, 6);
    this.assocBarSeries = [{
      name: 'Donations',
      data: assocs.map(a => a.count),
    }];
    this.assocBarXAxis = {
      ...this.assocBarXAxis,
      categories: assocs.map(a => a.name),
    };
    this.assocBarColors = assocs.map((_, i) =>
      ['#3B6D11', '#185FA5', '#BA7517', '#A32D2D', '#533AB7', '#0F6E56'][i] || '#3B6D11'
    );
  }

  // ── Helpers ──
  getStatusEntries(): { key: string; value: number }[] {
    if (!this.stats) return [];
    return Object.entries(this.stats.byStatus).map(([key, value]) => ({ key, value }));
  }

  getStatusPercent(count: number): number {
    if (!this.stats || this.stats.total === 0) return 0;
    return Math.round((count / this.stats.total) * 100);
  }

  getStatusColor(key: string): string {
    const map: { [k: string]: string } = {
      'LIVREE':     '#3B6D11',
      'ACCEPTEE':   '#185FA5',
      'EN_ATTENTE': '#BA7517',
      'ANNULEE':    '#A32D2D',
    };
    return map[key] || '#8592a3';
  }

  getStatusLabel(key: string): string {
    const map: { [k: string]: string } = {
      'LIVREE':     'Delivered',
      'ACCEPTEE':   'Accepted',
      'EN_ATTENTE': 'Pending',
      'ANNULEE':    'Cancelled',
    };
    return map[key] || key;
  }

  // ✅ Association percent basé sur le max
  getAssociationPercent(count: number): number {
    if (!this.stats?.topAssociations?.length) return 0;
    const max = Math.max(...this.stats.topAssociations.map(a => a.count));
    if (max === 0) return 0;
    return Math.round((count / max) * 100);
  }
}