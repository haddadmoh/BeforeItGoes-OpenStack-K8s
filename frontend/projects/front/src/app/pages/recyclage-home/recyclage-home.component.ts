import { Component, OnInit, computed, inject } from '@angular/core';
import { CommonModule } from '@angular/common';
import { RouterModule } from '@angular/router';
import { AuthService } from '../../core/services/auth.service';

@Component({
  selector: 'app-recyclage-home',
  standalone: true,
  imports: [CommonModule, RouterModule],
  templateUrl: './recyclage-home.component.html',
  styleUrls: ['./recyclage-home.component.scss']
})
export class RecyclageHomeComponent implements OnInit {
  private readonly authService = inject(AuthService);

  userRole = computed(() => this.authService.currentRole() ?? '');

  userStats = {
    recycledKg: 128,
    analyses: 24,
    collections: 18
  };

  recyclingTip =
    'Séparez les déchets organiques des plastiques avant la collecte pour améliorer la qualité du traitement.';

  ngOnInit(): void {
    console.log('recyclage-home detected role =>', this.userRole());
  }

  isVendor(): boolean {
    return this.userRole() === 'VENDOR';
  }

  isPartner(): boolean {
    return this.userRole() === 'RECYCLE_PARTNER';
  }

  isAdmin(): boolean {
    return this.userRole() === 'ADMIN';
  }

  showVendorSection(): boolean {
    return this.isVendor() || this.isAdmin();
  }

  showPartnerSection(): boolean {
    return this.isPartner() || this.isAdmin();
  }
}