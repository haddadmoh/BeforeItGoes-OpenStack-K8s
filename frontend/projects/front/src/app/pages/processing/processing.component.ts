import { Component, OnInit } from '@angular/core';
import { CommonModule } from '@angular/common';
import { FormsModule } from '@angular/forms';
import { RouterModule } from '@angular/router';
import { RecyclageService } from '../../core/services/recyclage.service';
import { WasteLot } from '../../core/models/waste-lot.model';

@Component({
  selector: 'app-processing',
  standalone: true,
  imports: [CommonModule, FormsModule, RouterModule],
  templateUrl: './processing.component.html',
  styleUrls: ['./processing.component.css'],
})
export class ProcessingComponent implements OnInit {
  wasteLots: WasteLot[] = [];
  processingLots: WasteLot[] = [];
  loading = false;
  errorMessage = '';
  successMessage = '';

  formData: Record<number, { outputQuantity: number | null; processType: string }> = {};

  constructor(private recyclageService: RecyclageService) {}

  ngOnInit(): void {
    this.loadProcessingLots();
  }

  loadProcessingLots(): void {
    this.loading = true;
    this.errorMessage = '';
    this.successMessage = '';

    this.recyclageService.getProcessableWasteLots().subscribe({
      next: (data) => {
        this.wasteLots = data ?? [];

        this.processingLots = this.wasteLots.filter(
  (lot) =>
    lot.status === 'COLLECTED' ||
    lot.status === 'PROCESSING' ||
    lot.status === 'RECYCLED'
);

        this.processingLots.forEach((lot) => {
          if (lot.id && !this.formData[lot.id]) {
            this.formData[lot.id] = {
              outputQuantity: lot.compostProduced ?? null,
              processType: 'COMPOST',
            };
          }
        });

        this.loading = false;
      },
      error: (error) => {
        console.error('Processing load error:', error);
        this.errorMessage =
          error?.error?.message ||
          error?.error?.error ||
          `Erreur ${error?.status || ''} lors du chargement des lots à traiter.`;
        this.loading = false;
      },
    });
  }


  submitProcessing(lot: WasteLot): void {
    this.errorMessage = '';
    this.successMessage = '';

    const lotId = lot.id!;
    const currentForm = this.formData[lotId];

    if (!currentForm || !currentForm.outputQuantity || currentForm.outputQuantity <= 0) {
      this.errorMessage = 'Veuillez saisir une quantité de sortie valide.';
      return;
    }

    if (!currentForm.processType || !currentForm.processType.trim()) {
      this.errorMessage = 'Veuillez saisir un type de traitement.';
      return;
    }

    this.recyclageService
      .processWaste(lotId, currentForm.outputQuantity, currentForm.processType)
      .subscribe({
        next: () => {
          this.successMessage = `Le lot #${lotId} a été traité avec succès.`;
          this.loadProcessingLots();
        },
        error: (error) => {
          console.error('Process waste error:', error);
          this.errorMessage =
            error?.error?.message ||
            error?.error?.error ||
            `Erreur ${error?.status || ''} lors du traitement du lot #${lotId}.`;
        },
      });
  }

  getStatusClass(status?: string): string {
    switch (status) {
      case 'COLLECTED':
        return 'status-badge collected';
      case 'PROCESSING':
        return 'status-badge processing';
      case 'RECYCLED':
        return 'status-badge recycled';
      default:
        return 'status-badge';
    }
  }
}