import { CommonModule } from '@angular/common';
import { Component, OnInit } from '@angular/core';
import { FormBuilder, FormGroup, ReactiveFormsModule, Validators } from '@angular/forms';
import { ActivatedRoute, RouterModule } from '@angular/router';
import { RecyclageService } from '../../core/services/recyclage.service';
import {
  CollectionConfirmationRequest,
  MoistureLevel,
  TreatmentEstimateResponse,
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

  collectForm!: FormGroup;
  sortForm!: FormGroup;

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
    this.errorMessage = 'No waste lot selected. Please open this page from a specific waste lot.';
    return;
  }

  this.wasteLotId = Number(id);
  console.log('processing wasteLotId =>', this.wasteLotId);

  this.collectForm = this.fb.group({
    collectedQuantity: [null, [Validators.required, Validators.min(0.1)]],
    collectionNotes: ['']
  });

  this.sortForm = this.fb.group({
    contaminationRate: [null, [Validators.required, Validators.min(0), Validators.max(1)]],
    moistureLevel: ['MEDIUM', Validators.required],
    sortingNotes: ['']
  });
}

confirmCollection(): void {
  console.log('confirmCollection called');
  console.log('confirmCollection wasteLotId =>', this.wasteLotId);
console.log('collectForm valid =>', this.collectForm.valid);
console.log('collectForm value =>', this.collectForm.value);

  if (this.collectForm.invalid || !this.wasteLotId) {
    console.log('FORM INVALID OR NO ID', this.collectForm.value, this.wasteLotId);
    this.collectForm.markAllAsTouched();
    return;
  }

  this.errorMessage = '';
  this.collectSuccess = '';
  this.loadingCollect = true;

  const payload = {
    collectedQuantity: this.collectForm.value.collectedQuantity,
    collectionNotes: this.collectForm.value.collectionNotes || ''
  };

  console.log('CONFIRM COLLECTION payload =>', payload);

  this.recyclageService.confirmCollection(this.wasteLotId, payload).subscribe({
    next: (res) => {
      console.log('CONFIRM COLLECTION success =>', res);
      this.collectSuccess = 'Collection confirmed successfully.';
      this.loadingCollect = false;
    },
    error: (err) => {
      console.error('CONFIRM COLLECTION error =>', err);
      this.errorMessage = err?.error?.message || 'Failed to confirm collection.';
      this.loadingCollect = false;
    }
  });
}

sortWasteLot(): void {
  console.log('sortWasteLot called');

  if (this.sortForm.invalid || !this.wasteLotId) {
    console.log('FORM INVALID OR NO ID', this.sortForm.value, this.wasteLotId);
    this.sortForm.markAllAsTouched();
    return;
  }

  this.errorMessage = '';
  this.sortSuccess = '';
  this.loadingSort = true;

  const payload = {
    contaminationRate: this.sortForm.value.contaminationRate,
    moistureLevel: this.sortForm.value.moistureLevel,
    sortingNotes: this.sortForm.value.sortingNotes || ''
  };

  console.log('SORT payload =>', payload);

  this.recyclageService.sortWasteLot(this.wasteLotId, payload).subscribe({
    next: (res) => {
      console.log('SORT success =>', res);
      this.sortSuccess = 'Waste lot sorted successfully.';
      this.loadingSort = false;
    },
    error: (err) => {
      console.error('SORT error =>', err);
      this.errorMessage = err?.error?.message || 'Failed to sort waste lot.';
      this.loadingSort = false;
    }
  });
}

estimateTreatment(): void {
  console.log('estimateTreatment called');

  if (!this.wasteLotId) return;

  this.errorMessage = '';
  this.loadingEstimate = true;

  this.recyclageService.estimateTreatment(this.wasteLotId).subscribe({
    next: (res) => {
      console.log('ESTIMATE success =>', res);
      this.estimateResult = res;
      this.loadingEstimate = false;
    },
    error: (err) => {
      console.error('ESTIMATE error =>', err);
      this.errorMessage = err?.error?.message || 'Failed to estimate treatment.';
      this.loadingEstimate = false;
    }
  });
}

  isInvalid(form: FormGroup, controlName: string): boolean {
    const control = form.get(controlName);
    return !!control && control.invalid && (control.dirty || control.touched);
  }
}