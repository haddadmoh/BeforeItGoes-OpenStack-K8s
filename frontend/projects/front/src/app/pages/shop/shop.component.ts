import { CommonModule } from '@angular/common';
import { Component, OnInit, inject } from '@angular/core';

import { PublicDirectoryUserDto } from '../../core/models/directory.model';
import { DirectoryService } from '../../core/services/directory.service';
import { OpeningStatus, formatOpeningRange, getOpeningStatus } from '../../core/utils/opening-hours.util';

@Component({
  selector: 'app-shop',
  imports: [CommonModule],
  templateUrl: './shop.component.html',
  styleUrl: './shop.component.scss',
})
export class ShopComponent implements OnInit {
  private readonly directoryService = inject(DirectoryService);

  isLoading = true;
  errorMessage = '';
  vendors: PublicDirectoryUserDto[] = [];

  ngOnInit(): void {
    this.directoryService.getVendors().subscribe({
      next: (vendors) => {
        this.vendors = vendors;
        this.isLoading = false;
      },
      error: () => {
        this.errorMessage = 'Unable to load vendors right now.';
        this.isLoading = false;
      },
    });
  }

  displayValue(value: string | null | undefined, fallback: string): string {
    const normalized = value?.trim();
    return normalized ? normalized : fallback;
  }

  locationLabel(vendor: PublicDirectoryUserDto): string {
    return [vendor.address, vendor.city, vendor.postalCode].filter(Boolean).join(', ');
  }

  openingStatus(vendor: PublicDirectoryUserDto): OpeningStatus {
    return getOpeningStatus(vendor.openingTime, vendor.closingTime);
  }

  formattedHours(vendor: PublicDirectoryUserDto): string | null {
    return formatOpeningRange(vendor.openingTime, vendor.closingTime);
  }
}
