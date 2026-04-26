import { ChangeDetectionStrategy, Component, computed, input } from '@angular/core';
import { DecimalPipe } from '@angular/common';

import { OffersOverviewStats } from '../../../core/models/offer-stats.model';

interface KpiCard {
  label: string;
  value: number;
  icon: string;
  colorClass: string;
}

@Component({
  selector: 'app-kpi-cards',
  imports: [DecimalPipe],
  templateUrl: './kpi-cards.component.html',
  styleUrl: './kpi-cards.component.scss',
  changeDetection: ChangeDetectionStrategy.OnPush,
})
export class KpiCardsComponent {
  readonly overview = input<OffersOverviewStats | null>(null);
  readonly loading = input(false);

  readonly cards = computed<KpiCard[]>(() => {
    const metrics = this.overview();

    return [
      {
        label: 'Total Offers',
        value: metrics?.totalOffers ?? 0,
        icon: 'bx bx-grid-alt',
        colorClass: 'bg-label-primary',
      },
      {
        label: 'Active Offers',
        value: metrics?.activeOffers ?? 0,
        icon: 'bx bx-check-circle',
        colorClass: 'bg-label-success',
      },
      {
        label: 'Expired Offers',
        value: metrics?.expiredOffers ?? 0,
        icon: 'bx bx-x-circle',
        colorClass: 'bg-label-danger',
      },
      {
        label: 'Sold Out Offers',
        value: metrics?.soldOutOffers ?? 0,
        icon: 'bx bx-package',
        colorClass: 'bg-label-warning',
      },
      {
        label: 'Archived Offers',
        value: metrics?.archivedOffers ?? 0,
        icon: 'bx bx-archive-in',
        colorClass: 'bg-label-secondary',
      },
      {
        label: 'Avg Discount',
        value: metrics?.avgDiscount ?? 0,
        icon: 'bx bx-purchase-tag-alt',
        colorClass: 'bg-label-info',
      },
    ];
  });
}
