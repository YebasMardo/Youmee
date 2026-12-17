import { DatePipe } from '@angular/common';
import { ChangeDetectionStrategy, Component, computed, inject } from '@angular/core';
import { RouterLink } from '@angular/router';
import { AuthService } from '@core/auth/auth.service';
import { Can } from '@shared/directives/can.directive';
import { CAR_CATEGORY_LABELS } from '@shared/models/car.model';
import { FileUrlPipe } from '@shared/pipes/file-url.pipe';
import { LabelPipe } from '@shared/pipes/label.pipe';
import { MadPipe } from '@shared/pipes/money.pipe';
import { PrimaryImagePipe } from '@shared/pipes/primary-image.pipe';
import { ApexChart } from '@shared/ui/apex-chart/apex-chart';
import { PageHeader } from '@shared/ui/page-header/page-header';
import { StatusBadge } from '@shared/ui/status-badge/status-badge';
import { DashboardStore, Series } from './dashboard.store';

/** Tiny bar chart used inside the stat cards (no axes, no grid). */
const sparkline = (name: string, series: Series, color: string) => ({
  chart: { type: 'bar', width: '100%', height: 70, toolbar: { show: false } },
  plotOptions: { bar: { horizontal: false, columnWidth: '100%' } },
  colors: [color],
  dataLabels: { enabled: false },
  stroke: { show: true, width: 2, colors: ['transparent'] },
  series: [{ name, data: series.values }],
  fill: { opacity: 1 },
  xaxis: {
    categories: series.labels,
    labels: { show: false },
    axisTicks: { show: false },
    axisBorder: { show: false },
  },
  yaxis: { labels: { show: false } },
  grid: { show: false, padding: { left: 0, right: 0, top: -15, bottom: 0 } },
});

@Component({
  selector: 'app-dashboard',
  imports: [
    RouterLink,
    DatePipe,
    Can,
    PageHeader,
    StatusBadge,
    ApexChart,
    MadPipe,
    LabelPipe,
    PrimaryImagePipe,
    FileUrlPipe,
  ],
  providers: [DashboardStore],
  templateUrl: './dashboard.html',
  changeDetection: ChangeDetectionStrategy.OnPush,
})
export class Dashboard {
  protected readonly store = inject(DashboardStore);
  protected readonly user = inject(AuthService).user;
  protected readonly categoryLabels = CAR_CATEGORY_LABELS;

  protected readonly reservationsChart = computed(() =>
    sparkline('Réservations', this.store.reservationsByMonth(), '#4361ee'),
  );

  protected readonly earningsChart = computed(() =>
    sparkline('Gains', this.store.earningsByMonth(), '#FFA633'),
  );

  protected readonly revenueChart = computed(() => {
    const week = this.store.weekRevenue();
    return {
      chart: { type: 'bar', height: 290, toolbar: { show: false } },
      colors: ['#FFA633'],
      plotOptions: { bar: { horizontal: false, columnWidth: '50%' } },
      dataLabels: { enabled: false },
      series: [{ name: 'Revenus', data: week.values }],
      xaxis: { categories: week.labels },
      yaxis: { labels: { formatter: (v: number) => `${Math.round(v)}` }, min: 0 },
      grid: { padding: { top: 5, right: 5 } },
      legend: { show: false },
      fill: { opacity: 1 },
      tooltip: { y: { formatter: (v: number) => `${v} MAD` } },
    };
  });

  protected initials(first: string, last: string): string {
    return `${first.charAt(0)}${last.charAt(0)}`.toUpperCase();
  }
}
