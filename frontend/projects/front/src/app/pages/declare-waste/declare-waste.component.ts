import { Component, OnInit } from '@angular/core';
import { CommonModule } from '@angular/common';
import { FormBuilder, ReactiveFormsModule, Validators } from '@angular/forms';
import { RouterModule } from '@angular/router';
import { RecyclageService } from '../../core/services/recyclage.service';
import { Router } from '@angular/router';

@Component({
  selector: 'app-declare-waste',
  standalone: true,
  imports: [CommonModule, ReactiveFormsModule, RouterModule],
  templateUrl: './declare-waste.component.html',
  styleUrls: ['./declare-waste.component.css'],
})
export class DeclareWasteComponent implements OnInit {
  loading = false;
  successMessage = '';
  errorMessage = '';

  form!: any;

  constructor(
    private fb: FormBuilder,
    private recyclageService: RecyclageService,
      private router: Router  


  ) {}

  ngOnInit(): void {
    this.form = this.fb.group({
      wasteType: ['ORGANIC_FOOD', Validators.required],
      quantity: [null, [Validators.required, Validators.min(1)]],
      description: ['', [Validators.required, Validators.minLength(3)]],
      rejectionReason: [''],
    });
  }


  
  submit(): void {
    if (this.form.invalid) {
      this.form.markAllAsTouched();
      return;
    }

    this.loading = true;
    this.successMessage = '';
    this.errorMessage = '';

    const payload = {
      wasteType: this.form.value.wasteType!,
      quantity: Number(this.form.value.quantity),
      description: this.form.value.description || '',
      rejectionReason: this.form.value.rejectionReason || '',
    };

    this.recyclageService.createWasteLot(payload as any).subscribe({
next: () => {
  this.loading = false;

  // petit message rapide (optionnel)
  this.successMessage = 'Déchet déclaré avec succès.';

  // reset form
  this.form.reset({
    wasteType: 'ORGANIC_FOOD',
    quantity: null,
    description: '',
    rejectionReason: '',
  });

  //REDIRECTION
  setTimeout(() => {
    this.router.navigate(['/recyclage/mes-dechets']);
  }, 800);
},
      error: (error) => {
        console.error(error);
        this.errorMessage =
          error?.error?.message || 'Erreur lors de la déclaration du déchet.';
        this.loading = false;
      },
    });
  }

  get wasteType() {
    return this.form.get('wasteType');
  }

  get quantity() {
    return this.form.get('quantity');
  }

  get description() {
    return this.form.get('description');
  }
}