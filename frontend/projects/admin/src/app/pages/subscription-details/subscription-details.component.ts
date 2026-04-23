import { CommonModule } from '@angular/common';
import { HttpErrorResponse } from '@angular/common/http';
import { Component, DestroyRef, OnInit, inject } from '@angular/core';
import { ActivatedRoute, Router, RouterLink } from '@angular/router';
import { takeUntilDestroyed } from '@angular/core/rxjs-interop';

import { SubscriptionPlan, SubscriptionPlanService } from '../../core/services/subscription-plan.service';

@Component({
  selector: 'app-subscription-details',
  imports: [CommonModule, RouterLink],
  templateUrl: './subscription-details.component.html',
  styleUrls: ['./subscription-details.component.scss'],
  standalone: true,
})
export class SubscriptionDetailsComponent implements OnInit {
  private readonly destroyRef = inject(DestroyRef);
  private readonly planService = inject(SubscriptionPlanService);
  private readonly route = inject(ActivatedRoute);
  private readonly router = inject(Router);

  plan?: SubscriptionPlan;
  isLoading = true;
  errorMessage = '';
  successMessage = '';

  ngOnInit(): void {
    const id = Number(this.route.snapshot.paramMap.get('id'));
    if (id) this.loadPlan(id);
  }

  loadPlan(id: number): void {
    this.isLoading = true;
    this.errorMessage = '';
    this.planService.getById(id).pipe(takeUntilDestroyed(this.destroyRef)).subscribe({
      next: (plan) => {
        this.plan = plan;
        this.isLoading = false;
      },
      error: (error) => {
        this.errorMessage = this.extractErrorMessage(error, 'Impossible de charger le plan.');
        this.isLoading = false;
      },
    });
  }

  deletePlan(): void {
  if (!this.plan || !window.confirm(`Supprimer le plan "${this.plan.name}" ?`)) return;

  this.errorMessage = '';
  this.successMessage = '';

  this.planService.delete(this.plan.idSubscriptionPlan!)
    .pipe(takeUntilDestroyed(this.destroyRef))
    .subscribe({
      next: () => {
        this.successMessage = 'Plan supprimé avec succès.';
        this.router.navigate(['/admin/subscriptionsPlan']);
      },
      error: (error) => {
        this.errorMessage = this.extractErrorMessage(
          error,
          'Impossible de supprimer le plan.'
        );
      },
    });
}

 toggleStatus(): void {
  if (!this.plan) return;

  this.errorMessage = '';
  this.successMessage = '';

  const newStatus = this.plan.status === 'ACTIVE' ? 'INACTIVE' : 'ACTIVE';
  this.planService.update(this.plan.idSubscriptionPlan!, { ...this.plan, status: newStatus })
    .pipe(takeUntilDestroyed(this.destroyRef))
    .subscribe({
      next: (updatedPlan) => {
        this.plan!.status = updatedPlan.status as 'ACTIVE' | 'INACTIVE';
        this.successMessage = `Status mis à jour en "${updatedPlan.status}".`;
        this.errorMessage = '';
      },
      error: (error) => {
        this.errorMessage = this.extractErrorMessage(error, 'Impossible de changer le status.');
      },
    });
}

 editPlan(): void {
  if (!this.plan) return;
  this.router.navigate(['/admin/subscriptions/add'], { state: { plan: this.plan } });
}

 private extractErrorMessage(error: unknown, fallback: string): string {
    if (!(error instanceof HttpErrorResponse) || !error.error) return fallback;

    if (typeof error.error === 'string' && error.error.trim()) {
      return error.error;
    }

    if (typeof error.error.message === 'string' && error.error.message.trim()) {
      return error.error.message;
    }

    if (typeof error.error.detail === 'string' && error.error.detail.trim()) {
      return error.error.detail;
    }

    return fallback;
  }

}
