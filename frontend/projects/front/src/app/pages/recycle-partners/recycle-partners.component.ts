import { CommonModule } from '@angular/common';
import { Component, OnInit, inject } from '@angular/core';

import { PublicDirectoryUserDto } from '../../core/models/directory.model';
import { DirectoryService } from '../../core/services/directory.service';
import { OpeningStatus, formatOpeningRange, getOpeningStatus } from '../../core/utils/opening-hours.util';

@Component({
  selector: 'app-recycle-partners',
  imports: [CommonModule],
  templateUrl: './recycle-partners.component.html',
  styleUrl: './recycle-partners.component.scss',
})
export class RecyclePartnersComponent implements OnInit {
  private readonly directoryService = inject(DirectoryService);

  isLoading = true;
  errorMessage = '';
  partners: PublicDirectoryUserDto[] = [];

  ngOnInit(): void {
    this.directoryService.getRecyclePartners().subscribe({
      next: (partners) => {
        this.partners = partners;
        this.isLoading = false;
      },
      error: () => {
        this.errorMessage = 'Unable to load recycle partners right now.';
        this.isLoading = false;
      },
    });
  }

  displayValue(value: string | null | undefined, fallback: string): string {
    const normalized = value?.trim();
    return normalized ? normalized : fallback;
  }

  locationLabel(partner: PublicDirectoryUserDto): string {
    return [partner.address, partner.city, partner.postalCode].filter(Boolean).join(', ');
  }

  openingStatus(partner: PublicDirectoryUserDto): OpeningStatus {
    return getOpeningStatus(partner.openingTime, partner.closingTime);
  }

  formattedHours(partner: PublicDirectoryUserDto): string | null {
    return formatOpeningRange(partner.openingTime, partner.closingTime);
  }
}
