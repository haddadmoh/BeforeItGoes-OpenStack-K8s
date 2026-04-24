import { CommonModule } from '@angular/common';
import { Component, OnInit } from '@angular/core';
import { FormBuilder, FormGroup, ReactiveFormsModule, Validators } from '@angular/forms';
import { Router, RouterModule } from '@angular/router';
import { RecyclageService } from '../../core/services/recyclage.service';

@Component({
  selector: 'app-declare-waste',
  standalone: true,
  imports: [CommonModule, ReactiveFormsModule, RouterModule],
  templateUrl: './declare-waste.component.html',
  styleUrls: ['./declare-waste.component.scss']
})
export class DeclareWasteComponent implements OnInit {
  wasteForm!: FormGroup;

  submitting = false;
  errorMessage = '';
  successMessage = '';

  constructor(
    private fb: FormBuilder,
    private recyclageService: RecyclageService,
    private router: Router
  ) {}

  ngOnInit(): void {
    this.wasteForm = this.fb.group({
      wasteType: ['ORGANIC_FOOD', Validators.required],
      quantity: [null, [Validators.required, Validators.min(1)]],
      rejectionReason: [''],
      description: ['', Validators.required]
    });
  }

  submitWaste(): void {
    if (this.wasteForm.invalid) {
      this.wasteForm.markAllAsTouched();
      return;
    }

    this.submitting = true;
    this.errorMessage = '';
    this.successMessage = '';

    const payload = {
      wasteType: this.wasteForm.value.wasteType,
      quantity: Number(this.wasteForm.value.quantity),
      rejectionReason: this.wasteForm.value.rejectionReason || '',
      description: this.wasteForm.value.description || ''
    };

    this.recyclageService.createWasteLot(payload as any).subscribe({
      next: () => {
        this.successMessage = 'Déchet déclaré avec succès.';
        this.submitting = false;
        this.wasteForm.reset({
          wasteType: 'ORGANIC_FOOD',
          quantity: null,
          rejectionReason: '',
          description: ''
        });

        setTimeout(() => {
          this.router.navigate(['/recyclage/mes-dechets']);
        }, 1000);
      },
      error: (error) => {
        console.error('Declare waste error:', error);
        this.errorMessage =
          error?.error?.message ||
          error?.error?.error ||
          'Erreur lors de la déclaration du déchet.';
        this.submitting = false;
      }
    });
  }

  isInvalid(controlName: string): boolean {
    const control = this.wasteForm.get(controlName);
    return !!control && control.invalid && (control.dirty || control.touched);
  }
}