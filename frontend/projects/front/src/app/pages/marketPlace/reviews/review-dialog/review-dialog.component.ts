import { Component, Inject, OnInit } from '@angular/core';
import { CommonModule } from '@angular/common';
import { ReactiveFormsModule, FormBuilder, FormGroup, Validators } from '@angular/forms';
import { MatDialogRef, MAT_DIALOG_DATA, MatDialogModule } from '@angular/material/dialog';
import { MatButtonModule } from '@angular/material/button';
import { MatIconModule } from '@angular/material/icon';
import { MatInputModule } from '@angular/material/input';
import { MatFormFieldModule } from '@angular/material/form-field';
import { MatSnackBar, MatSnackBarModule } from '@angular/material/snack-bar';
import { ReviewService, OfferReviewResponse } from '../review.service';

export interface ReviewDialogData {
  reservationId: number;
  offerTitle: string;
}

@Component({
  selector: 'app-review-dialog',
  standalone: true,
  imports: [
    CommonModule, ReactiveFormsModule,
    MatDialogModule, MatButtonModule, MatIconModule,
    MatInputModule, MatFormFieldModule, MatSnackBarModule,
  ],
  template: `
    <div class="review-dialog">
      <div class="review-dialog__header">
        <mat-icon class="review-dialog__star-icon">star</mat-icon>
        <h2 class="review-dialog__title">Rate your order</h2>
        <p class="review-dialog__subtitle">{{ data.offerTitle }}</p>
      </div>

      <form [formGroup]="form" (ngSubmit)="submit()" class="review-dialog__body">

        <!-- Star selector -->
        <div class="stars-row">
          <button
            *ngFor="let s of [1,2,3,4,5]"
            type="button"
            class="star-btn"
            [class.star-btn--active]="s <= (hoveredStar || selectedRating)"
            (mouseenter)="hoveredStar = s"
            (mouseleave)="hoveredStar = 0"
            (click)="selectRating(s)"
            [attr.aria-label]="s + ' stars'">
            <mat-icon>{{ s <= (hoveredStar || selectedRating) ? 'star' : 'star_border' }}</mat-icon>
          </button>
        </div>
        <p class="rating-label">{{ ratingLabel }}</p>

        <!-- Comment -->
        <mat-form-field appearance="outline" class="full-width">
          <mat-label>Comment (optional)</mat-label>
          <textarea matInput formControlName="comment" rows="3"
                    placeholder="Share your experience…" maxlength="1000"></textarea>
          <mat-hint align="end">{{ form.value.comment?.length ?? 0 }}/1000</mat-hint>
        </mat-form-field>

        <div class="review-dialog__actions">
          <button mat-stroked-button type="button" (click)="close()">Cancel</button>
          <button mat-raised-button color="primary" type="submit"
                  [disabled]="!selectedRating || submitting">
            <mat-icon>send</mat-icon>
            {{ submitting ? 'Submitting…' : 'Submit Review' }}
          </button>
        </div>
      </form>
    </div>
  `,
  styles: [`
    .review-dialog {
      min-width: 360px;
      max-width: 480px;
      padding: 0;
    }

    .review-dialog__header {
      background: linear-gradient(135deg, #80b500, #4a7c00);
      color: #fff;
      padding: 28px 28px 20px;
      text-align: center;
      border-radius: 4px 4px 0 0;
    }
    .review-dialog__star-icon {
      font-size: 2.5rem;
      width: 2.5rem;
      height: 2.5rem;
      color: #ffd700;
    }
    .review-dialog__title {
      margin: 8px 0 4px;
      font-size: 1.25rem;
      font-weight: 700;
    }
    .review-dialog__subtitle {
      margin: 0;
      font-size: .875rem;
      opacity: .85;
      white-space: nowrap;
      overflow: hidden;
      text-overflow: ellipsis;
    }

    .review-dialog__body {
      padding: 24px 28px 20px;
      display: flex;
      flex-direction: column;
      gap: 16px;
    }

    .stars-row {
      display: flex;
      justify-content: center;
      gap: 4px;
    }
    .star-btn {
      background: none;
      border: none;
      cursor: pointer;
      padding: 4px;
      border-radius: 50%;
      transition: transform .15s;
      color: #d1d5db;
      &:hover { transform: scale(1.2); }
    }
    .star-btn mat-icon { font-size: 2.2rem; width: 2.2rem; height: 2.2rem; }
    .star-btn--active { color: #f59e0b; }

    .rating-label {
      text-align: center;
      margin: -8px 0 0;
      font-size: .875rem;
      font-weight: 600;
      color: #374151;
      min-height: 20px;
    }

    .full-width { width: 100%; }

    .review-dialog__actions {
      display: flex;
      justify-content: flex-end;
      gap: 10px;
      padding-top: 4px;
    }
    .review-dialog__actions button { gap: 6px; display: flex; align-items: center; }
  `],
})
export class ReviewDialogComponent implements OnInit {

  form!: FormGroup;
  selectedRating = 0;
  hoveredStar = 0;
  submitting = false;

  readonly ratingLabels = ['', 'Poor', 'Fair', 'Good', 'Very Good', 'Excellent'];

  get ratingLabel(): string {
    return this.ratingLabels[this.hoveredStar || this.selectedRating] ?? '';
  }

  constructor(
    private fb: FormBuilder,
    private reviewService: ReviewService,
    private snackBar: MatSnackBar,
    private dialogRef: MatDialogRef<ReviewDialogComponent, OfferReviewResponse | null>,
    @Inject(MAT_DIALOG_DATA) public data: ReviewDialogData,
  ) {}

  ngOnInit(): void {
    this.form = this.fb.group({
      comment: ['', [Validators.maxLength(1000)]],
    });
  }

  selectRating(star: number): void {
    this.selectedRating = star;
  }

  submit(): void {
    if (!this.selectedRating) return;
    this.submitting = true;

    this.reviewService.createReview({
      reservationId: this.data.reservationId,
      rating: this.selectedRating,
      comment: this.form.value.comment?.trim() || undefined,
    }).subscribe({
      next: review => {
        this.submitting = false;
        this.snackBar.open('Thank you for your review!', 'Close', {
          duration: 4000, panelClass: ['snack-success'],
          horizontalPosition: 'right', verticalPosition: 'bottom',
        });
        this.dialogRef.close(review);
      },
      error: err => {
        this.submitting = false;
        this.snackBar.open(err?.error?.message ?? 'Failed to submit review.', 'Close', {
          duration: 5000, panelClass: ['snack-error'],
          horizontalPosition: 'right', verticalPosition: 'bottom',
        });
      },
    });
  }

  close(): void {
    this.dialogRef.close(null);
  }
}
