import { CommonModule } from '@angular/common';
import { Component, OnInit, inject } from '@angular/core';
import { FormsModule } from '@angular/forms';
import { ActivatedRoute, Router } from '@angular/router';
import {
  DonationService,
  DonationDto,
  DonationStatus,
} from '../../../core/services/donation.service';

@Component({
  selector: 'app-donation-detail',
  standalone: true,
  imports: [CommonModule, FormsModule],
  templateUrl: './donation-detail.component.html',
  styleUrl: './donation-detail.component.scss',
})
export class DonationDetailComponent implements OnInit {
  private readonly donationService = inject(DonationService);
  private readonly route = inject(ActivatedRoute);
  private readonly router = inject(Router);

  donation: DonationDto | null = null;
  isLoading = false;
  isSaving = false;
  errorMessage = '';
  successMessage = '';
  selectedStatus: DonationStatus = 'ACCEPTEE';

  readonly adminStatuses: DonationStatus[] = ['ACCEPTEE', 'LIVREE', 'ANNULEE'];

  ngOnInit(): void {
    const id = Number(this.route.snapshot.paramMap.get('id'));
    this.load(id);
  }

  load(id: number): void {
    this.isLoading = true;
    this.donationService.getById(id).subscribe({
      next: (data) => {
        this.donation = data;
        this.selectedStatus = data.status === 'EN_ATTENTE' ? 'ACCEPTEE' : data.status;
        this.isLoading = false;
      },
      error: () => {
        this.errorMessage = 'Unable to load donation.';
        this.isLoading = false;
      },
    });
  }

  changerStatus(): void {
    if (!this.donation) return;
    this.isSaving = true;
    this.errorMessage = '';
    this.successMessage = '';

    this.donationService.changerStatus(this.donation.id, this.selectedStatus).subscribe({
      next: (data) => {
        this.donation = data;
        this.successMessage = 'Status updated successfully.';
        this.isSaving = false;
      },
      error: () => {
        this.errorMessage = 'Unable to update status.';
        this.isSaving = false;
      },
    });
  }

  goBack(): void {
    void this.router.navigate(['/admin/donations']);
  }

  getStatusBadge(status: string): string {
    switch (status) {
      case 'EN_ATTENTE': return 'bg-label-warning';
      case 'ACCEPTEE':   return 'bg-label-info';
      case 'LIVREE':     return 'bg-label-success';
      case 'ANNULEE':    return 'bg-label-danger';
      default:           return 'bg-label-secondary';
    }
  }

  isFinalized(): boolean {
    return this.donation?.status === 'LIVREE' ||
           this.donation?.status === 'ANNULEE';
  }
}