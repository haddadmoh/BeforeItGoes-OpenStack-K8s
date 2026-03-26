import { CommonModule } from '@angular/common';
import { Component, OnInit, inject } from '@angular/core';
import { FormsModule } from '@angular/forms';
import { ActivatedRoute, Router } from '@angular/router';
import {
  ReclamationService,
  ReclamationDto,
  ReclamationStatus,
} from '../../../core/services/reclamation.service';

@Component({
  selector: 'app-reclamation-detail',
  standalone: true,
  imports: [CommonModule, FormsModule],
  templateUrl: './reclamation-detail.component.html',
  styleUrl: './reclamation-detail.component.scss',
})
export class ReclamationDetailComponent implements OnInit {
  private readonly reclamationService = inject(ReclamationService);
  private readonly route = inject(ActivatedRoute);
  private readonly router = inject(Router);

  reclamation: ReclamationDto | null = null;
  isLoading = false;
  isSaving = false;
  errorMessage = '';
  successMessage = '';

  // Formulaire traitement
  selectedStatus: ReclamationStatus = 'EN_COURS';
  adminResponse = '';

  readonly statuses: ReclamationStatus[] = ['EN_COURS', 'RESOLUE', 'REJETEE'];

  ngOnInit(): void {
    const id = Number(this.route.snapshot.paramMap.get('id'));
    this.load(id);
  }

  load(id: number): void {
    this.isLoading = true;
    this.reclamationService.getById(id).subscribe({
      next: (data) => {
        this.reclamation = data;
        this.selectedStatus = data.status === 'OUVERTE' ? 'EN_COURS' : data.status;
        this.adminResponse = data.adminResponse ?? '';
        this.isLoading = false;
      },
      error: () => {
        this.errorMessage = 'Unable to load reclamation.';
        this.isLoading = false;
      },
    });
  }

  traiter(): void {
    if (!this.reclamation || !this.adminResponse.trim()) {
      this.errorMessage = 'Please provide a response before processing.';
      return;
    }

    this.isSaving = true;
    this.errorMessage = '';
    this.successMessage = '';

    this.reclamationService
      .traiter(this.reclamation.id, this.selectedStatus, this.adminResponse)
      .subscribe({
        next: (data) => {
          this.reclamation = data;
          this.successMessage = 'Reclamation processed successfully.';
          this.isSaving = false;
        },
        error: () => {
          this.errorMessage = 'Unable to process reclamation.';
          this.isSaving = false;
        },
      });
  }

  goBack(): void {
    void this.router.navigate(['/admin/reclamations']);
  }

  getStatusBadge(status: string): string {
    switch (status) {
      case 'OUVERTE': return 'bg-label-warning';
      case 'EN_COURS': return 'bg-label-info';
      case 'RESOLUE': return 'bg-label-success';
      case 'REJETEE': return 'bg-label-danger';
      default: return 'bg-label-secondary';
    }
  }

  isAlreadyProcessed(): boolean {
    return this.reclamation?.status === 'RESOLUE' ||
           this.reclamation?.status === 'REJETEE';
  }
}