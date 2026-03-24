import { CommonModule } from '@angular/common';
import { Component, inject, OnInit } from '@angular/core';
import { FormBuilder, FormGroup, Validators, ReactiveFormsModule } from '@angular/forms';
import { Router } from '@angular/router';
import { SubscriptionPlan, SubscriptionPlanService } from '../../core/services/subscription-plan.service';

@Component({
  selector: 'app-subscription-add',
  standalone: true,
  imports: [CommonModule, ReactiveFormsModule],
  templateUrl: './subscription-add.component.html',
  styleUrls: ['./subscription-add.component.scss'],
})
export class SubscriptionAddComponent implements OnInit {
  private readonly router = inject(Router);
  private readonly formBuilder = inject(FormBuilder);
  private readonly planService = inject(SubscriptionPlanService);

  submitted = false;

  planForm!: FormGroup;

  ngOnInit(): void {
    this.planForm = this.formBuilder.group({
       idSubscriptionPlan: [null],
        name: ['', [Validators.required, Validators.minLength(3)]],
description: ['', [Validators.required, Validators.maxLength(100)]],        price: [0, [Validators.required, Validators.min(0)]],
        durationInDays: [0, [Validators.required, Validators.min(1)]],
        status: ['ACTIVE', Validators.required],
    });

    const statePlan = history.state.plan as SubscriptionPlan;
    if (statePlan) {
      this.planForm.patchValue(statePlan);
    }
  }

  createOrUpdatePlan(): void {
  this.submitted = true; // 🔥 IMPORTANT

  if (this.planForm.invalid) return;

  const plan: SubscriptionPlan = this.planForm.value;

  if (plan.idSubscriptionPlan) {
    this.planService.update(plan.idSubscriptionPlan, plan).subscribe(() => {
      this.router.navigate(['/admin/subscriptionsPlan']);
    });
  } else {
    this.planService.create(plan).subscribe(() => {
      this.router.navigate(['/admin/subscriptionsPlan']);
    });
  }
}

  cancel(): void {
    this.router.navigate(['/admin/subscriptionsPlan']);
  }

  get f() {
    return this.planForm.controls;
  }
}
