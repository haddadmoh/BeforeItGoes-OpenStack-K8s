import { CommonModule } from '@angular/common';
import { Component, OnInit } from '@angular/core';
import { FormBuilder, FormGroup, ReactiveFormsModule, Validators } from '@angular/forms';
import { ActivatedRoute, RouterModule } from '@angular/router';
import { RecyclageService } from '../../core/services/recyclage.service';
import { DeliverWasteLotRequest, WasteLotReport } from '../../core/models/waste-lot.model';

@Component({
  selector: 'app-report',
  standalone: true,
  imports: [CommonModule, ReactiveFormsModule, RouterModule],
  templateUrl: './report.component.html',
  styleUrls: ['./report.component.scss']
})
export class ReportComponent implements OnInit {
  wasteLotId!: number;
  report: WasteLotReport | null = null;

  loading = false;
  delivering = false;
  errorMessage = '';
  successMessage = '';

  deliverForm!: FormGroup;

  constructor(
    private route: ActivatedRoute,
    private fb: FormBuilder,
    private recyclageService: RecyclageService
  ) {}

  ngOnInit(): void {
    const id = this.route.snapshot.paramMap.get('id');

    if (!id) {
      this.errorMessage = 'No waste lot selected. Please open this report from a specific waste lot.';
      return;
    }

    this.wasteLotId = Number(id);

    this.deliverForm = this.fb.group({
      deliveryDestination: ['', Validators.required]
    });

    this.loadReport();
  }

  loadReport(): void {
    if (!this.wasteLotId) return;

    this.loading = true;
    this.errorMessage = '';

    this.recyclageService.getWasteLotReport(this.wasteLotId).subscribe({
      next: (res) => {
        this.report = res;
        this.loading = false;

        if (res?.deliveryDestination) {
          this.deliverForm.patchValue({
            deliveryDestination: res.deliveryDestination
          });
        }

        if (this.isDelivered()) {
          this.deliverForm.disable();
        } else {
          this.deliverForm.enable();
        }
      },
      error: (err) => {
        this.errorMessage = err?.error?.message || 'Failed to load report.';
        this.loading = false;
      }
    });
  }

  deliverWasteLot(): void {
    if (this.isDelivered()) {
      this.successMessage = 'Delivery already confirmed.';
      return;
    }

    if (this.report?.finalStatus !== 'RECYCLED') {
      this.errorMessage = 'This waste lot is not ready for delivery.';
      return;
    }

    if (this.deliverForm.invalid || !this.wasteLotId) {
      this.deliverForm.markAllAsTouched();
      return;
    }

    this.delivering = true;
    this.errorMessage = '';
    this.successMessage = '';

    const payload: DeliverWasteLotRequest = {
      deliveryDestination: this.deliverForm.value.deliveryDestination
    };

    this.recyclageService.deliverWasteLot(this.wasteLotId, payload).subscribe({
      next: () => {
        this.successMessage = 'Waste lot delivered successfully.';
        this.delivering = false;
        this.loadReport();
      },
      error: (err) => {
        this.errorMessage = err?.error?.message || 'Failed to deliver waste lot.';
        this.delivering = false;
      }
    });
  }

  isDelivered(): boolean {
    return this.report?.finalStatus === 'DELIVERED';
  }

  canDeliver(): boolean {
    return this.report?.finalStatus === 'RECYCLED' && !this.delivering;
  }

  getDeliveryButtonLabel(): string {
    if (this.isDelivered()) return 'Already delivered';
    if (this.delivering) return 'Delivering...';
    return 'Confirm Delivery';
  }

  getDifference(): number {
    const estimated = this.report?.estimatedOutputQuantity ?? 0;
    const actual = this.report?.actualOutputQuantity ?? 0;
    return +(actual - estimated).toFixed(2);
  }

  isInvalid(controlName: string): boolean {
    const control = this.deliverForm.get(controlName);
    return !!control && control.invalid && (control.dirty || control.touched);
  }
}