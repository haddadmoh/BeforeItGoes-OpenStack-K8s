import { CommonModule } from '@angular/common';
import { Component, OnInit } from '@angular/core';
import { FormBuilder, FormGroup, ReactiveFormsModule, Validators } from '@angular/forms';
import { ActivatedRoute, RouterModule } from '@angular/router';
import { RecyclageService } from '../../core/services/recyclage.service';
import {
  CollectionConfirmationRequest,
  MoistureLevel,
  TreatmentEstimateResponse,
  WasteLot,
  WasteSortingRequest
} from '../../core/models/waste-lot.model';

@Component({
  selector: 'app-processing',
  standalone: true,
  imports: [CommonModule, ReactiveFormsModule, RouterModule],
  templateUrl: './processing.component.html',
  styleUrls: ['./processing.component.scss']
})
export class ProcessingComponent implements OnInit {

  wasteLotId!: number;
  wasteLot!: WasteLot; // 🔥 plus de null => pas de ?. dans HTML

  collectForm!: FormGroup;
  sortForm!: FormGroup;

  loadingLot = true;
  loadingCollect = false;
  loadingSort = false;
  loadingEstimate = false;

  collectSuccess = '';
  sortSuccess = '';
  errorMessage = '';

  estimateResult: TreatmentEstimateResponse | null = null;

  moistureLevels: MoistureLevel[] = ['LOW', 'MEDIUM', 'HIGH'];

  constructor(
    private fb: FormBuilder,
    private route: ActivatedRoute,
    private recyclageService: RecyclageService
  ) {}

  ngOnInit(): void {
    const id = this.route.snapshot.paramMap.get('id');

    if (!id) {
      this.errorMessage = 'No waste lot selected.';
      return;
    }

    this.wasteLotId = Number(id);

    this.collectForm = this.fb.group({
      collectedQuantity: [null, [Validators.required, Validators.min(0.1)]],
      collectionNotes: ['']
    });

    this.sortForm = this.fb.group({
      contaminationRate: [null, [Validators.required, Validators.min(0), Validators.max(1)]],
      moistureLevel: ['MEDIUM', Validators.required],
      sortingNotes: ['']
    });

    this.loadWasteLot();
  }

  // =========================
  // LOAD DATA
  // =========================
  loadWasteLot(): void {
    this.loadingLot = true;
    this.errorMessage = '';

    this.recyclageService.getWasteLotById(this.wasteLotId).subscribe({
      next: (lot) => {
        this.wasteLot = lot;
        this.loadingLot = false;
        this.prefillFormsFromLot();
      },
      error: (err) => {
        this.loadingLot = false;
        this.errorMessage = err?.error?.message || 'Failed to load waste lot.';
      }
    });
  }

  prefillFormsFromLot(): void {
    this.collectForm.patchValue({
      collectedQuantity: this.wasteLot.collectedQuantity ?? null,
      collectionNotes: this.wasteLot.collectionNotes ?? ''
    });

    this.sortForm.patchValue({
      contaminationRate: this.wasteLot.contaminationRate ?? null,
      moistureLevel: this.wasteLot.moistureLevel ?? 'MEDIUM',
      sortingNotes: this.wasteLot.sortingNotes ?? ''
    });
  }

  // =========================
  // STATE LOGIC
  // =========================
  get shouldShowCollectionForm(): boolean {
    return (
      this.wasteLot.status === 'COLLECTION_PLANNED' &&
      (this.wasteLot.collectedQuantity == null || this.wasteLot.collectedQuantity <= 0)
    );
  }

  get shouldShowCollectedSummary(): boolean {
    return (
      this.wasteLot.status !== 'COLLECTION_PLANNED'
    );
  }

  get shouldShowSortForm(): boolean {
    return (
      this.wasteLot.status === 'COLLECTED' ||
      this.wasteLot.status === 'SORTED'
    );
  }

  get shouldShowEstimateButton(): boolean {
    return this.wasteLot.status === 'SORTED';
  }

  get shouldShowContinueToTreatment(): boolean {
    return this.wasteLot.status === 'ESTIMATED';
  }

  // =========================
  // ACTIONS
  // =========================
  confirmCollection(): void {
    if (this.collectForm.invalid) {
      this.collectForm.markAllAsTouched();
      return;
    }

    this.resetMessages();
    this.loadingCollect = true;

    const payload: CollectionConfirmationRequest = {
      collectedQuantity: this.collectForm.value.collectedQuantity,
      collectionNotes: this.collectForm.value.collectionNotes ?? ''
    };

    this.recyclageService.confirmCollection(this.wasteLotId, payload).subscribe({
      next: () => {
        this.collectSuccess = 'Collection confirmed successfully.';
        this.loadingCollect = false;
        this.loadWasteLot();
      },
      error: (err) => {
        this.errorMessage = err?.error?.message || 'Failed to confirm collection.';
        this.loadingCollect = false;
      }
    });
  }

  sortWasteLot(): void {
    if (this.sortForm.invalid) {
      this.sortForm.markAllAsTouched();
      return;
    }

    this.resetMessages();
    this.loadingSort = true;

    const payload: WasteSortingRequest = {
      contaminationRate: this.sortForm.value.contaminationRate,
      moistureLevel: this.sortForm.value.moistureLevel,
      sortingNotes: this.sortForm.value.sortingNotes ?? ''
    };

    this.recyclageService.sortWasteLot(this.wasteLotId, payload).subscribe({
      next: () => {
        this.sortSuccess = 'Waste lot sorted successfully.';
        this.loadingSort = false;
        this.loadWasteLot();
      },
      error: (err) => {
        this.errorMessage = err?.error?.message || 'Failed to sort waste lot.';
        this.loadingSort = false;
      }
    });
  }

  estimateTreatment(): void {
    this.resetMessages();
    this.loadingEstimate = true;

    this.recyclageService.estimateTreatment(this.wasteLotId).subscribe({
      next: (res) => {
        this.estimateResult = res;
        this.loadingEstimate = false;
        this.loadWasteLot();
      },
      error: (err) => {
        this.errorMessage = err?.error?.message || 'Failed to estimate treatment.';
        this.loadingEstimate = false;
      }
    });
  }

  // =========================
  // HELPERS
  // =========================
  isInvalid(form: FormGroup, controlName: string): boolean {
    const control = form.get(controlName);
    return !!control && control.invalid && (control.dirty || control.touched);
  }

  private resetMessages(): void {
    this.errorMessage = '';
    this.collectSuccess = '';
    this.sortSuccess = '';
  }
}