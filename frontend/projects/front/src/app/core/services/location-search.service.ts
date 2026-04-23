import { HttpClient, HttpParams } from '@angular/common/http';
import { Injectable, inject } from '@angular/core';
import { map, Observable } from 'rxjs';

export type ReverseGeocodeResult = {
  city: string;
  postalCode: string;
  address: string;
  displayName: string;
  latitude: number;
  longitude: number;
};

type NominatimReverseResponse = {
  lat: string;
  lon: string;
  display_name?: string;
  address?: {
    city?: string;
    town?: string;
    village?: string;
    municipality?: string;
    state_district?: string;
    postcode?: string;
    road?: string;
    house_number?: string;
    suburb?: string;
    county?: string;
  };
};

@Injectable({ providedIn: 'root' })
export class LocationSearchService {
  private readonly http = inject(HttpClient);
  private readonly reverseGeocodeUrl = 'https://nominatim.openstreetmap.org/reverse';

  reverseGeocode(latitude: number, longitude: number): Observable<ReverseGeocodeResult> {
    const params = new HttpParams()
      .set('format', 'jsonv2')
      .set('lat', latitude.toString())
      .set('lon', longitude.toString())
      .set('zoom', '18')
      .set('addressdetails', '1');

    return this.http.get<NominatimReverseResponse>(this.reverseGeocodeUrl, { params }).pipe(
      map((response) => {
        const address = response.address ?? {};
        const city =
          address.city ??
          address.town ??
          address.village ??
          address.municipality ??
          address.state_district ??
          address.county ??
          '';
        const postalCode = address.postcode ?? '';
        const addressLine = [address.house_number, address.road, address.suburb].filter(Boolean).join(', ');

        return {
          city,
          postalCode,
          address: addressLine || response.display_name || '',
          displayName: response.display_name || city || 'Selected location',
          latitude: Number.parseFloat(response.lat || latitude.toString()),
          longitude: Number.parseFloat(response.lon || longitude.toString()),
        };
      }),
    );
  }
}
