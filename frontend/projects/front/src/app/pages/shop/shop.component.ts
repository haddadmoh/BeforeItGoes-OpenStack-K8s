import { CommonModule } from '@angular/common';
import { Component, ElementRef, OnInit, inject } from '@angular/core';

import { PublicDirectoryUserDto } from '../../core/models/directory.model';
import { VendorWeatherDto } from '../../core/models/weather.model';
import { DirectoryService } from '../../core/services/directory.service';
import { TranslationService } from '../../core/services/translation.service';
import { WeatherService } from '../../core/services/weather.service';
import { OpeningStatus, formatOpeningRange, getOpeningStatus } from '../../core/utils/opening-hours.util';

@Component({
  selector: 'app-shop',
  imports: [CommonModule],
  templateUrl: './shop.component.html',
  styleUrl: './shop.component.scss',
})
export class ShopComponent implements OnInit {
  private readonly host = inject(ElementRef<HTMLElement>);
  private readonly directoryService = inject(DirectoryService);
  private readonly weatherService = inject(WeatherService);
  private readonly translationService = inject(TranslationService);

  isLoading = true;
  errorMessage = '';
  vendors: PublicDirectoryUserDto[] = [];
  vendorWeather = new Map<number, VendorWeatherDto>();

  ngOnInit(): void {
    this.translatePage();

    this.directoryService.getVendors().subscribe({
      next: (vendors) => {
        this.vendors = vendors;
        this.isLoading = false;
        this.loadVendorWeather();
      },
      error: () => {
        this.errorMessage = 'Unable to load vendors right now.';
        this.isLoading = false;
      },
    });
  }

  private translatePage(): void {
    globalThis.setTimeout(() => this.translationService.translatePage(this.host.nativeElement), 200);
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

  weatherFor(vendorId: number): VendorWeatherDto | undefined {
    return this.vendorWeather.get(vendorId);
  }

  weatherSummary(vendorId: number): string {
    const vendorWeather = this.weatherFor(vendorId);
    if (!this.hasWeather(vendorId)) {
      return 'Weather unavailable';
    }

    return `${this.temperatureLabel(vendorWeather?.weather.temperature)} - ${vendorWeather?.weather.conditionLabel ?? 'Weather update'}`;
  }

  windLabel(vendorId: number): string {
    const windSpeed = this.weatherFor(vendorId)?.weather.windSpeed;
    return windSpeed == null ? 'Wind unavailable' : `${this.formatNumber(windSpeed)} m/s`;
  }

  conditionLabel(vendorId: number): string {
    return this.weatherFor(vendorId)?.weather.conditionLabel ?? 'Weather unavailable';
  }

  pickupLabel(vendorId: number): string {
    return this.weatherFor(vendorId)?.weather.favorable ? 'Favorable' : 'Not favorable';
  }

  pickupBadgeStyle(vendorId: number): Record<string, string> {
    const color = this.weatherFor(vendorId)?.weather.favorable ? '#2e9e5a' : '#d64545';
    return {
      '--pickup-color': color,
    };
  }

  bestPickupLabel(vendorId: number): string {
    const bestPickupTime = this.weatherFor(vendorId)?.weather.bestPickupTime;
    return bestPickupTime ?? 'Best pickup time unavailable';
  }

  weatherStateClass(vendorId: number): string {
    if (this.weatherFor(vendorId)?.weather.favorable) {
      return 'is-favorable';
    }
    if (this.hasWeather(vendorId)) {
      return 'is-unfavorable';
    }
    return 'is-unavailable';
  }

  hasWeather(vendorId: number): boolean {
    const weather = this.weatherFor(vendorId)?.weather;
    return weather?.temperature != null && weather.windSpeed != null;
  }

  private loadVendorWeather(): void {
    this.weatherService.getVendorsWeather().subscribe({
      next: (weatherList) => {
        this.vendorWeather = new Map(weatherList.map((entry) => [entry.vendorId, entry]));
      },
      error: () => {
        this.vendorWeather = new Map();
      },
    });
  }

  private temperatureLabel(value: number | null | undefined): string {
    return value == null ? 'Temp unavailable' : `${this.formatNumber(value)}\u00B0C`;
  }

  private formatNumber(value: number): string {
    return Number.isInteger(value) ? String(value) : value.toFixed(1);
  }
}
