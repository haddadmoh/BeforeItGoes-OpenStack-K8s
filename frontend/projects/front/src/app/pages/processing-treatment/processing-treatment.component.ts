import { CommonModule } from '@angular/common';
import { Component, OnInit } from '@angular/core';
import { FormBuilder, FormGroup, ReactiveFormsModule, Validators } from '@angular/forms';
import { ActivatedRoute, Router, RouterModule } from '@angular/router';
import { RecyclageService } from '../../core/services/recyclage.service';
import {
  StartTreatmentRequest,
  CompleteTreatmentRequest,
  TreatmentType,
  WasteLot,
  WasteLotReport
} from '../../core/models/waste-lot.model';

@Component({
  selector: 'app-processing-treatment',
  standalone: true,
  imports: [CommonModule, ReactiveFormsModule, RouterModule],
  templateUrl: './processing-treatment.component.html',
  styleUrls: ['./processing-treatment.component.scss']
})
export class ProcessingTreatmentComponent implements OnInit {
  wasteLotId!: number;

  startForm!: FormGroup;
  completeForm!: FormGroup;

  wasteLot: WasteLot | null = null;
  report: WasteLotReport | null = null;

  loadingLot = false;
  loadingStart = false;
  loadingComplete = false;

  startSuccess = '';
  completeSuccess = '';
  errorMessage = '';

  treatmentTypes: TreatmentType[] = [
    'COMPOSTING',
    'SECONDARY_RECYCLING',
    'PARTIAL_REJECTION'
  ];

  constructor(
    private fb: FormBuilder,
    private route: ActivatedRoute,
    private router: Router,
    private recyclageService: RecyclageService
  ) {}

ngOnInit(): void {
  const id = this.route.snapshot.paramMap.get('id');

  if (!id) {
    this.errorMessage = 'No waste lot selected. Please open this page from a specific waste lot.';
    return;
  }

  this.wasteLotId = Number(id);

  this.startForm = this.fb.group({
    treatmentType: ['COMPOSTING', Validators.required],
    processingNotes: ['']
  });

  this.completeForm = this.fb.group({
    processedQuantity: [null, [Validators.required, Validators.min(0.1)]],
    actualOutputQuantity: [null, [Validators.required, Validators.min(0)]],
    processingNotes: ['']
  });

  this.loadWasteLot();
  this.loadReport();
}

  loadWasteLot(): void {
    if (!this.wasteLotId) return;

    this.loadingLot = true;
    this.recyclageService.getWasteLotById(this.wasteLotId).subscribe({
      next: (res) => {
        this.wasteLot = res;
        this.loadingLot = false;

        if ((res as any)?.recommendedTreatment) {
          this.startForm.patchValue({
            treatmentType: (res as any).recommendedTreatment
          });
        }
      },
      error: (err) => {
        this.errorMessage = err?.error?.message || 'Failed to load waste lot.';
        this.loadingLot = false;
      }
    });
  }

  loadReport(): void {
    if (!this.wasteLotId) return;

    this.recyclageService.getWasteLotReport(this.wasteLotId).subscribe({
      next: (res) => {
        this.report = res;
      },
      error: () => {}
    });
  }

  startTreatment(): void {
    if (this.startForm.invalid || !this.wasteLotId) {
      this.startForm.markAllAsTouched();
      return;
    }

    this.errorMessage = '';
    this.startSuccess = '';
    this.loadingStart = true;

    const payload: StartTreatmentRequest = {
      treatmentType: this.startForm.value.treatmentType,
      processingNotes: this.startForm.value.processingNotes || ''
    };

    this.recyclageService.startTreatment(this.wasteLotId, payload).subscribe({
      next: () => {
        this.startSuccess = 'Treatment started successfully.';
        this.loadingStart = false;
        this.loadWasteLot();
        this.loadReport();
      },
      error: (err) => {
        this.errorMessage = err?.error?.message || 'Failed to start treatment.';
        this.loadingStart = false;
      }
    });
  }

  completeTreatment(): void {
    if (this.completeForm.invalid || !this.wasteLotId) {
      this.completeForm.markAllAsTouched();
      return;
    }

    this.errorMessage = '';
    this.completeSuccess = '';
    this.loadingComplete = true;

    const payload: CompleteTreatmentRequest = {
      processedQuantity: this.completeForm.value.processedQuantity,
      actualOutputQuantity: this.completeForm.value.actualOutputQuantity,
      processingNotes: this.completeForm.value.processingNotes || ''
    };

    this.recyclageService.completeTreatment(this.wasteLotId, payload).subscribe({
      next: () => {
        this.completeSuccess = 'Treatment completed successfully.';
        this.loadingComplete = false;
        this.loadWasteLot();
        this.loadReport();
      },
      error: (err) => {
        this.errorMessage = err?.error?.message || 'Failed to complete treatment.';
        this.loadingComplete = false;
      }
    });
  }

  goToDelivery(): void {
    this.router.navigate(['/recyclage/report', this.wasteLotId]);
  }

  isInvalid(form: FormGroup, controlName: string): boolean {
    const control = form.get(controlName);
    return !!control && control.invalid && (control.dirty || control.touched);
  }
}