import { CommonModule } from '@angular/common';
import { Component, OnInit, inject } from '@angular/core';
import { FormsModule } from '@angular/forms';
import { Router } from '@angular/router';
import {
  DonationService,
  DonationDto,
  DonationStatus,
} from '../../../core/services/donation.service';

@Component({
  selector: 'app-donation-list',
  standalone: true,
  imports: [CommonModule, FormsModule],
  templateUrl: './donation-list.component.html',
  styleUrl: './donation-list.component.scss',
})
export class DonationListComponent implements OnInit {
  private readonly donationService = inject(DonationService);
  private readonly router = inject(Router);

  donations: DonationDto[] = [];
  isLoading = false;
  errorMessage = '';
  page = 0;
  size = 10;
  totalElements = 0;
  totalPages = 0;
  selectedStatus = '';

  readonly statuses: DonationStatus[] = ['EN_ATTENTE', 'ACCEPTEE', 'LIVREE', 'ANNULEE'];

  ngOnInit(): void {
    this.load();
  }

  load(): void {
    this.isLoading = true;
    this.errorMessage = '';
    this.donationService.getAll(this.page, this.size, this.selectedStatus).subscribe({
      next: (data) => {
        this.donations = data.content;
        this.totalElements = data.totalElements;
        this.totalPages = data.totalPages;
        this.isLoading = false;
      },
      error: () => {
        this.errorMessage = 'Unable to load donations.';
        this.isLoading = false;
      },
    });
  }

  applyFilter(): void {
    this.page = 0;
    this.load();
  }

  resetFilter(): void {
    this.selectedStatus = '';
    this.page = 0;
    this.load();
  }

  goToPage(p: number): void {
    this.page = p;
    this.load();
  }

  viewDetail(id: number): void {
    void this.router.navigate(['/admin/donations', id]);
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

  get pages(): number[] {
    return Array.from({ length: this.totalPages }, (_, i) => i);
  }
}