import { CommonModule } from '@angular/common';
import { HttpErrorResponse } from '@angular/common/http';
import { Component, DestroyRef, OnInit, inject } from '@angular/core';
import { takeUntilDestroyed } from '@angular/core/rxjs-interop';
import { RouterLink } from '@angular/router';
import { FormBuilder, FormGroup, ReactiveFormsModule } from '@angular/forms';

import { SubscriptionPlan, SubscriptionPlanService } from '../../core/services/subscription-plan.service';

@Component({
  selector: 'app-subscriptions-plan',
  imports: [CommonModule, ReactiveFormsModule, RouterLink],
  templateUrl: './subscriptions-plan.component.html',
  styleUrls: ['./subscriptions-plan.component.scss'],
  standalone: true,
})
export class SubscriptionsPlanComponent implements OnInit {
  private readonly destroyRef = inject(DestroyRef);
  private readonly planService = inject(SubscriptionPlanService);
  private readonly formBuilder = inject(FormBuilder);

  subscriptionPlans: SubscriptionPlan[] = [];
  isLoading = true;
  errorMessage = '';
  successMessage = '';

  // Formulaire de filtre
  filterForm: FormGroup = this.formBuilder.group({
    query: [''],
    status: ['']
  });

  ngOnInit(): void {
    this.loadPlans();
  }

  // Charger tous les plans
  loadPlans(): void {
    this.isLoading = true;
    this.errorMessage = '';
    this.planService.getAll().pipe(takeUntilDestroyed(this.destroyRef)).subscribe({
      next: (plans) => {
        this.subscriptionPlans = plans;
        this.isLoading = false;
      },
      error: (error) => {
        this.errorMessage = this.extractErrorMessage(error, 'Impossible de charger les plans.');
        this.isLoading = false;
      },
    });
  }

  // Supprimer un plan
  deletePlan(plan: SubscriptionPlan): void {
    if (!window.confirm(`Supprimer le plan "${plan.name}" ?`)) return;

    this.successMessage = '';
    this.errorMessage = '';
    this.planService.delete(plan.idSubscriptionPlan!).pipe(takeUntilDestroyed(this.destroyRef)).subscribe({
      next: () => {
        this.successMessage = 'Plan supprimé avec succès.';
        this.loadPlans();
      },
      error: (error) => {
        this.errorMessage = this.extractErrorMessage(error, 'Impossible de supprimer le plan.');
      },
    });
  }

  // Getter pour les plans filtrés
  get filteredPlans(): SubscriptionPlan[] {
    const query = this.filterForm.value.query?.toLowerCase() || '';
    const status = this.filterForm.value.status || '';
    return this.subscriptionPlans.filter(plan => {
      const matchesName = plan.name.toLowerCase().includes(query);
      const matchesStatus = status ? plan.status === status : true;
      return matchesName && matchesStatus;
    });
  }

  // Reset des filtres
  clearFilters(): void {
    this.filterForm.reset({ query: '', status: '' });
  }

  private extractErrorMessage(error: unknown, fallback: string): string {
    if (!(error instanceof HttpErrorResponse) || !error.error) return fallback;
    if (typeof error.error.message === 'string' && error.error.message.trim()) return error.error.message;
    return fallback;
  }
}
