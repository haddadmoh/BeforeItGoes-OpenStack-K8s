import { Injectable, inject } from '@angular/core';
import { HttpClient } from '@angular/common/http';
import { Observable } from 'rxjs';

import { CurrentUserWeatherDto, PickupSuggestionDto, VendorWeatherDto } from '../models/weather.model';

@Injectable({ providedIn: 'root' })
export class WeatherService {
  private readonly http = inject(HttpClient);
  private readonly weatherUrl = 'http://localhost:8089/backend/api/weather';

  getVendorsWeather(): Observable<VendorWeatherDto[]> {
    return this.http.get<VendorWeatherDto[]>(`${this.weatherUrl}/vendors`);
  }

  getVendorWeather(vendorId: number): Observable<VendorWeatherDto> {
    return this.http.get<VendorWeatherDto>(`${this.weatherUrl}/vendor/${vendorId}`);
  }

  getPickupSuggestion(vendorId: number): Observable<PickupSuggestionDto> {
    return this.http.get<PickupSuggestionDto>(`${this.weatherUrl}/pickup-suggestion/${vendorId}`);
  }

  getCurrentUserWeather(): Observable<CurrentUserWeatherDto> {
    return this.http.get<CurrentUserWeatherDto>(`${this.weatherUrl}/me`);
  }
}
