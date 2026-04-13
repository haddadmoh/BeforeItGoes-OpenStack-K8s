import { CommonModule } from '@angular/common';
import { HttpClient } from '@angular/common/http';
import { Component, OnInit, inject } from '@angular/core';
import { ActivatedRoute } from '@angular/router';

import { environment } from '../../../environments/environment';

interface CheckInResult {
  success: boolean;
  reason?: string;
  participantName?: string;
  eventTitle?: string;
  eventLocation?: string;
}

@Component({
  selector: 'app-checkin',
  imports: [CommonModule],
  templateUrl: './checkin.component.html',
  styleUrl: './checkin.component.scss',
})
export class CheckinComponent implements OnInit {
  private readonly route  = inject(ActivatedRoute);
  private readonly http   = inject(HttpClient);

  state: 'locating' | 'checking' | 'success' | 'error' = 'locating';
  result: CheckInResult | null = null;
  errorMessage = '';

  ngOnInit(): void {
    const token = this.route.snapshot.queryParamMap.get('token');
    if (!token) {
      this.state = 'error';
      this.errorMessage = 'Invalid or missing QR code token.';
      return;
    }

    this.getLocationAndCheckIn(token);
  }

  private getLocationAndCheckIn(token: string): void {
    if (!navigator.geolocation) {
      this.state = 'error';
      this.errorMessage = 'Geolocation is not supported by this browser.';
      return;
    }

    navigator.geolocation.getCurrentPosition(
      (pos) => {
        this.state = 'checking';
        const { latitude, longitude } = pos.coords;
        this.callBackend(token, latitude, longitude);
      },
      (err) => {
        this.state = 'error';
        this.errorMessage = err.code === 1
          ? 'Location access denied. Please allow location access and try again.'
          : 'Unable to get your location. Please try again.';
      },
      { enableHighAccuracy: true, timeout: 10000 }
    );
  }

  private callBackend(token: string, lat: number, lng: number): void {
    const url = `${environment.apiBaseUrl}/checkin?token=${token}&lat=${lat}&lng=${lng}`;
    this.http.get<CheckInResult>(url).subscribe({
      next: (res) => {
        this.result = res;
        this.state = res.success ? 'success' : 'error';
        if (!res.success) this.errorMessage = res.reason ?? 'Check-in failed.';
      },
      error: (err) => {
        this.state = 'error';
        this.errorMessage = err.error?.reason ?? 'Check-in failed. Please try again.';
      },
    });
  }
}