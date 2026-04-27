import {
  ChangeDetectionStrategy,
  ChangeDetectorRef,
  Component,
  OnDestroy,
  OnInit,
  Inject,
} from '@angular/core';
import { CommonModule } from '@angular/common';
import { RouterModule, ActivatedRoute, Router } from '@angular/router';
import { ReactiveFormsModule, FormBuilder, FormGroup, Validators } from '@angular/forms';
import { MatIconModule } from '@angular/material/icon';
import { MatButtonModule } from '@angular/material/button';
import { MatDividerModule } from '@angular/material/divider';
import { MatSnackBar, MatSnackBarModule } from '@angular/material/snack-bar';
import { MatDialog, MatDialogModule } from '@angular/material/dialog';
import { MatProgressSpinnerModule } from '@angular/material/progress-spinner';
import { MatNativeDateModule } from '@angular/material/core';
import { MatFormFieldModule } from '@angular/material/form-field';
import { MatInputModule } from '@angular/material/input';
import { Subscription, forkJoin, of } from 'rxjs';
import { catchError, finalize } from 'rxjs/operators';

import { OfferService } from '../services/offer.service';
import { ReviewService } from '../services/review.service';
import { AuthService } from '../../../../core/services/auth.service';
import { OfferResponseDTO } from '../models/offer.model';
import { ReviewResponseDTO, RatingSummaryDTO } from '../models/review.model';
import {
  ConfirmDialogComponent,
  ConfirmDialogData,
} from '../confirm-dialog/confirm-dialog.component';
import { ReportDialogComponent } from '../report-dialog/report-dialog.component';
import { EditOfferDialogComponent } from '../edit-offer-dialog/edit-offer-dialog.component';
import { OfferItemsComponent } from '../offer-items/offer-items.component';
import { AiPanelComponent } from '../ai-panel/ai-panel.component';
import { AiEtaRequest } from '../services/ai.service';

@Component({
  selector: 'app-offer-details',
  standalone: true,
  changeDetection: ChangeDetectionStrategy.OnPush,
  imports: [
    CommonModule,
    RouterModule,
    ReactiveFormsModule,
    MatIconModule,
    MatButtonModule,
    MatDividerModule,
    MatSnackBarModule,
    MatDialogModule,
    MatProgressSpinnerModule,
    MatNativeDateModule,
    MatFormFieldModule,
    MatInputModule,
    OfferItemsComponent,
    AiPanelComponent,
  ],
  templateUrl: './offer-details.component.html',
  styleUrls: ['./offer-details.component.scss'],
})
export class OfferDetailsComponent implements OnInit, OnDestroy {
  offer: OfferResponseDTO | null = null;
  isLoading = true;
  hasError = false;

  activeTab: 'info' | 'items' | 'reviews' = 'info';

  // ── Reviews ──────────────────────────────────────────
  reviews: ReviewResponseDTO[] = [];
  ratingSummary: RatingSummaryDTO | null = null;
  hasReviewed = false;
  reviewForm!: FormGroup;
  hoveredStar = 0;
  selectedRating = 0;
  isSubmitting = false;

  // ✅ Edit review
  isEditMode = false;
  editingReviewId: number | null = null;
  editHoveredStar = 0;
  editSelectedRating = 0;
  editReviewForm!: FormGroup;
  isUpdating = false;
  reviewSort: 'newest' | 'mostLiked' = 'newest';
  readonly reactionPending = new Set<number>();
  readonly deletePending = new Set<number>();
  reportingReviewId: number | null = null;
  readonly reportedReviewIds = new Set<number>();

  private subs = new Subscription();

  constructor(
    private route: ActivatedRoute,
    private router: Router,
    private offerService: OfferService,
    private reviewService: ReviewService,
    private authService: AuthService,
    private fb: FormBuilder,
    private cdr: ChangeDetectorRef,
    @Inject(MatDialog) private dialog: MatDialog,
    @Inject(MatSnackBar) private snackBar: MatSnackBar,
  ) {}

  // ── AI panel inputs ───────────────────────────────────

  // Tunis center (vendor area default) → Ariana (client area ~6 km north-east).
  // Used as origin/destination fallback when the offer DTO carries no coordinates.
  private static readonly DEFAULT_VENDOR = { lat: 36.8190, lng: 10.1658 };
  private static readonly DEFAULT_CLIENT = { lat: 36.8625, lng: 10.1956 };

  get aiEtaRequest(): AiEtaRequest {
    const off = (this.offer ?? {}) as any;
    return {
      originLat:        off.vendorLat  ?? OfferDetailsComponent.DEFAULT_VENDOR.lat,
      originLng:        off.vendorLng  ?? OfferDetailsComponent.DEFAULT_VENDOR.lng,
      destinationLat:   off.clientLat  ?? OfferDetailsComponent.DEFAULT_CLIENT.lat,
      destinationLng:   off.clientLng  ?? OfferDetailsComponent.DEFAULT_CLIENT.lng,
      preparationMinutes: off.preparationTimeMinutes ?? 15,
    };
  }

  // ── Role getters ─────────────────────────────────────
  get isVendor(): boolean {
    return this.authService.currentRole() === 'VENDOR';
  }
  get isClient(): boolean {
    return this.authService.currentRole() === 'CLIENT';
  }
  get isLoggedIn(): boolean {
    return this.authService.isAuthenticated();
  }
  get currentUserId(): number | null {
    return this.authService.session()?.userId ?? null;
  }

  isOwnReview(review: ReviewResponseDTO): boolean {
    return review.userId === this.currentUserId;
  }

  private prioritizeConnectedUserReview(): void {
    const connectedUserId = this.currentUserId;
    if (!connectedUserId || this.reviews.length <= 1) {
      return;
    }

    const ownReviews: ReviewResponseDTO[] = [];
    const otherReviews: ReviewResponseDTO[] = [];

    for (const review of this.reviews) {
      if (review.userId === connectedUserId) {
        ownReviews.push(review);
      } else {
        otherReviews.push(review);
      }
    }

    this.reviews = [...ownReviews, ...otherReviews];
  }

  setReviewSort(sort: 'newest' | 'mostLiked'): void {
    this.reviewSort = sort;
    this.applyReviewSorting();
    this.cdr.detectChanges();
  }

  private applyReviewSorting(): void {
    const sorted = [...this.reviews].sort((a, b) => {
      if (this.reviewSort === 'mostLiked') {
        const byLikes = (b.likes ?? 0) - (a.likes ?? 0);
        if (byLikes !== 0) {
          return byLikes;
        }
      }

      return new Date(b.createdAt).getTime() - new Date(a.createdAt).getTime();
    });

    this.reviews = sorted;
    this.prioritizeConnectedUserReview();
  }

  // ── Lifecycle ─────────────────────────────────────────
  ngOnInit(): void {
    this.reviewForm = this.fb.group({
      comment: ['', [Validators.required, Validators.minLength(5), Validators.maxLength(500)]],
    });

    this.editReviewForm = this.fb.group({
      comment: ['', [Validators.required, Validators.minLength(5), Validators.maxLength(500)]],
    });

    const id = Number(this.route.snapshot.paramMap.get('id'));
    if (!id) {
      this.router.navigate(['/offers']);
      return;
    }
    this.loadAll(id);
  }

  ngOnDestroy(): void {
    this.subs.unsubscribe();
  }

  // ── Load offer + reviews en parallèle ─────────────────
  private loadAll(id: number): void {
    this.isLoading = true;
    this.hasError = false;
    this.cdr.detectChanges();

    const sources: Record<string, any> = {
      offer: this.offerService.getOfferById(id),
      reviews: this.reviewService.getReviewsByOffer(id).pipe(catchError(() => of([]))),
      rating: this.reviewService.getRatingSummary(id).pipe(catchError(() => of(null))),
    };

    if (this.isLoggedIn) {
      sources['hasReviewed'] = this.reviewService
        .hasUserReviewed(id)
        .pipe(catchError(() => of(false)));
    }

    this.subs.add(
      forkJoin(sources).subscribe({
        next: (res: any) => {
          this.offer = { ...res['offer'] };
          this.reviews = res['reviews'] ?? [];
          this.applyReviewSorting();
          this.hydrateReactionCounts();
          if (this.isLoggedIn) {
            this.hydrateReportedState();
          }
          this.ratingSummary = res['rating'] ?? null;
          this.hasReviewed = res['hasReviewed'] ?? false;
          this.isLoading = false;
          setTimeout(() => this.cdr.detectChanges(), 0);
        },
        error: () => {
          this.hasError = true;
          this.isLoading = false;
          this.cdr.detectChanges();
        },
      }),
    );
  }

  private hydrateReactionCounts(): void {
    if (this.reviews.length === 0) {
      return;
    }

    const reactionsByReview = this.reviews.map((review) =>
      this.reviewService.getReactions(review.id).pipe(
        catchError(() =>
          of({
            reviewId: review.id,
            likes: review.likes ?? 0,
            dislikes: review.dislikes ?? 0,
          }),
        ),
      ),
    );

    this.subs.add(
      forkJoin(reactionsByReview).subscribe((reactionList) => {
        const reactionMap = new Map(reactionList.map((r) => [r.reviewId, r]));
        this.reviews = this.reviews.map((review) => {
          const counters = reactionMap.get(review.id);
          if (!counters) {
            return review;
          }

          return {
            ...review,
            likes: counters.likes,
            dislikes: counters.dislikes,
          };
        });
        this.applyReviewSorting();
        this.cdr.detectChanges();
      }),
    );
  }

  private hydrateReportedState(): void {
    if (this.reviews.length === 0) {
      return;
    }

    const reportedByReview = this.reviews.map((review) =>
      this.reviewService.hasUserReported(review.id).pipe(catchError(() => of(false))),
    );

    this.subs.add(
      forkJoin(reportedByReview).subscribe((reportedList) => {
        this.reviews.forEach((review, index) => {
          if (reportedList[index]) {
            this.reportedReviewIds.add(review.id);
          }
        });
        this.cdr.detectChanges();
      }),
    );
  }

  // ── Tab ───────────────────────────────────────────────
  setTab(tab: 'info' | 'items' | 'reviews'): void {
    this.activeTab = tab;
    setTimeout(() => this.cdr.detectChanges(), 0);
  }

  // ── Stars (create) ────────────────────────────────────
  setRating(star: number): void {
    this.selectedRating = star;
  }
  hoverStar(star: number): void {
    this.hoveredStar = star;
  }
  resetHover(): void {
    this.hoveredStar = 0;
  }

  // ── Stars (edit) ──────────────────────────────────────
  setEditRating(star: number): void {
    this.editSelectedRating = star;
  }
  hoverEditStar(star: number): void {
    this.editHoveredStar = star;
  }
  resetEditHover(): void {
    this.editHoveredStar = 0;
  }

  getStarsArray(rating: number): { full: boolean; half: boolean }[] {
    return Array.from({ length: 5 }, (_, i) => ({
      full: i + 1 <= Math.floor(rating),
      half: i + 1 > Math.floor(rating) && i < rating,
    }));
  }

  // ── Submit Review (create) ────────────────────────────
  submitReview(): void {
    if (this.reviewForm.invalid || this.selectedRating === 0) {
      this.snackBar.open('Please select a rating and write a comment.', 'Close', {
        duration: 3000,
        panelClass: ['snack-error'],
        horizontalPosition: 'right',
        verticalPosition: 'top',
      });
      return;
    }

    this.isSubmitting = true;

    this.subs.add(
      this.reviewService
        .createReview({
          offerId: this.offer!.id,
          rating: this.selectedRating,
          comment: this.reviewForm.value.comment,
        })
        .subscribe({
          next: (review) => {
            this.reviews.unshift(review);
            this.applyReviewSorting();
            this.hasReviewed = true;
            this.isSubmitting = false;
            this.reviewForm.reset();
            this.selectedRating = 0;
            this.hoveredStar = 0;
            this._recalcRating(review.rating, 1);
            this.cdr.detectChanges();
            this.snackBar.open('✅ Review submitted!', 'Close', {
              duration: 3000,
              panelClass: ['snack-success'],
              horizontalPosition: 'right',
              verticalPosition: 'top',
            });
          },
          error: (err) => {
            this.isSubmitting = false;
            this.snackBar.open(err?.error?.message || '❌ Failed to submit review.', 'Close', {
              duration: 4000,
              panelClass: ['snack-error'],
              horizontalPosition: 'right',
              verticalPosition: 'top',
            });
          },
        }),
    );
  }

  // ── ✅ Open Edit Mode ──────────────────────────────────
  openEditReview(review?: ReviewResponseDTO): void {
    if (review) {
      this.editingReviewId = review.id;
      this.editSelectedRating = review.rating;
      this.editReviewForm.patchValue({ comment: review.comment });
      this.isEditMode = true;
      this.cdr.detectChanges();
      return;
    }

    if (!this.offer) return;

    this.subs.add(
      this.reviewService.getUserReviewForOffer(this.offer.id).subscribe({
        next: (review) => {
          this.editingReviewId = review.id;
          this.editSelectedRating = review.rating;
          this.editReviewForm.patchValue({ comment: review.comment });
          this.isEditMode = true;
          this.cdr.detectChanges();
        },
        error: () => {
          this.snackBar.open('❌ Could not load your review.', 'Close', {
            duration: 3000,
            panelClass: ['snack-error'],
            horizontalPosition: 'right',
            verticalPosition: 'top',
          });
        },
      }),
    );
  }

  // ── ✅ Cancel Edit ─────────────────────────────────────
  cancelEditReview(): void {
    this.isEditMode = false;
    this.editingReviewId = null;
    this.editSelectedRating = 0;
    this.editHoveredStar = 0;
    this.editReviewForm.reset();
    this.cdr.detectChanges();
  }

  // ── ✅ Submit Edit ─────────────────────────────────────
  submitEditReview(): void {
    if (this.editReviewForm.invalid || this.editSelectedRating === 0) {
      this.snackBar.open('Please select a rating and write a comment.', 'Close', {
        duration: 3000,
        panelClass: ['snack-error'],
        horizontalPosition: 'right',
        verticalPosition: 'top',
      });
      return;
    }

    this.isUpdating = true;

    this.subs.add(
      this.reviewService
        .updateReview(this.editingReviewId!, {
          rating: this.editSelectedRating,
          comment: this.editReviewForm.value.comment,
        })
        .subscribe({
          next: (updated) => {
            // Remplacer la review dans la liste
            const idx = this.reviews.findIndex((r) => r.id === updated.id);
            if (idx !== -1) {
              const oldRating = this.reviews[idx].rating;
              this.reviews[idx] = updated;
              this.applyReviewSorting();
              // Recalcul de la moyenne
              this._updateRatingAfterEdit(oldRating, updated.rating);
            }

            this.isUpdating = false;
            this.isEditMode = false;
            this.editingReviewId = null;
            this.editSelectedRating = 0;
            this.editReviewForm.reset();
            this.cdr.detectChanges();

            this.snackBar.open('✅ Review updated successfully!', 'Close', {
              duration: 3000,
              panelClass: ['snack-success'],
              horizontalPosition: 'right',
              verticalPosition: 'top',
            });
          },
          error: (err) => {
            this.isUpdating = false;
            this.snackBar.open(err?.error?.message || '❌ Failed to update review.', 'Close', {
              duration: 4000,
              panelClass: ['snack-error'],
              horizontalPosition: 'right',
              verticalPosition: 'top',
            });
          },
        }),
    );
  }

  // ── Helpers rating ────────────────────────────────────
  private _recalcRating(newRating: number, addedCount: number): void {
    if (this.ratingSummary) {
      const total = this.ratingSummary.totalReviews + addedCount;
      const newAvg =
        (this.ratingSummary.averageRating * this.ratingSummary.totalReviews + newRating) / total;
      this.ratingSummary = {
        ...this.ratingSummary,
        averageRating: Math.round(newAvg * 10) / 10,
        totalReviews: total,
      };
    }
  }

  private _updateRatingAfterEdit(oldRating: number, newRating: number): void {
    if (this.ratingSummary && this.ratingSummary.totalReviews > 0) {
      const total = this.ratingSummary.totalReviews;
      const newAvg = (this.ratingSummary.averageRating * total - oldRating + newRating) / total;
      this.ratingSummary = {
        ...this.ratingSummary,
        averageRating: Math.round(newAvg * 10) / 10,
      };
    }
  }

  private _updateRatingAfterDelete(deletedRating: number): void {
    if (!this.ratingSummary || this.ratingSummary.totalReviews <= 0) {
      return;
    }

    const totalBeforeDelete = this.ratingSummary.totalReviews;
    const totalAfterDelete = totalBeforeDelete - 1;

    if (totalAfterDelete <= 0) {
      this.ratingSummary = {
        ...this.ratingSummary,
        averageRating: 0,
        totalReviews: 0,
      };
      return;
    }

    const totalRating = this.ratingSummary.averageRating * totalBeforeDelete;
    const nextAverage = (totalRating - deletedRating) / totalAfterDelete;

    this.ratingSummary = {
      ...this.ratingSummary,
      averageRating: Math.round(nextAverage * 10) / 10,
      totalReviews: totalAfterDelete,
    };
  }

  isReactionSelected(review: ReviewResponseDTO, type: 'LIKE' | 'DISLIKE'): boolean {
    return review.myReaction === type;
  }

  canReactToReview(review: ReviewResponseDTO): boolean {
    return this.isLoggedIn;
  }

  private openConfirmDialog(data: ConfirmDialogData) {
    return this.dialog.open(ConfirmDialogComponent, {
      width: '560px',
      maxWidth: '95vw',
      autoFocus: false,
      restoreFocus: true,
      data,
    });
  }

  onDeleteReview(review: ReviewResponseDTO): void {
    if (!this.isOwnReview(review) || this.deletePending.has(review.id)) {
      return;
    }

    const ref = this.openConfirmDialog({
      title: 'Delete Review',
      message:
        'You are about to delete your review. This action cannot be undone and the review will be removed immediately.',
      confirmLabel: 'Delete review',
      cancelLabel: 'Cancel',
      variant: 'review',
      icon: 'delete_forever',
      confirmIcon: 'delete_forever',
      tone: 'danger',
    });

    ref.afterClosed().subscribe((confirmed) => {
      if (!confirmed) {
        return;
      }

      const previousReviews = [...this.reviews];
      this.deletePending.add(review.id);
      this.reviews = this.reviews.filter((r) => r.id !== review.id);
      this._updateRatingAfterDelete(review.rating);
      this.hasReviewed = false;
      this.cdr.detectChanges();

      this.subs.add(
        this.reviewService
          .deleteReview(review.id)
          .pipe(
            finalize(() => {
              this.deletePending.delete(review.id);
              this.cdr.detectChanges();
            }),
          )
          .subscribe({
            next: () => {
              this.snackBar.open('Review deleted.', 'Close', {
                duration: 3000,
                panelClass: ['snack-success'],
                horizontalPosition: 'right',
                verticalPosition: 'top',
              });
            },
            error: (err) => {
              this.reviews = previousReviews;
              this.applyReviewSorting();
              this.hasReviewed = true;
              this.loadRatingSummary();
              this.snackBar.open(err?.error?.message || 'Failed to delete review.', 'Close', {
                duration: 3500,
                panelClass: ['snack-error'],
                horizontalPosition: 'right',
                verticalPosition: 'top',
              });
            },
          }),
      );
    });
  }

  onToggleReaction(review: ReviewResponseDTO, type: 'LIKE' | 'DISLIKE'): void {
    if (!this.canReactToReview(review) || this.reactionPending.has(review.id)) {
      return;
    }

    const previousReaction = review.myReaction ?? null;
    const previousLikes = review.likes;
    const previousDislikes = review.dislikes;

    this.reactionPending.add(review.id);

    if (previousReaction === type) {
      this.applyReactionLocally(review, null);
      this.subs.add(
        this.reviewService
          .removeReaction(review.id)
          .pipe(
            finalize(() => {
              this.reactionPending.delete(review.id);
              this.cdr.detectChanges();
            }),
          )
          .subscribe({
            next: (counts) => {
              review.likes = counts.likes;
              review.dislikes = counts.dislikes;
              this.applyReviewSorting();
            },
            error: (err) => {
              review.myReaction = previousReaction;
              review.likes = previousLikes;
              review.dislikes = previousDislikes;
              this.applyReviewSorting();
              this.snackBar.open(err?.error?.message || 'Failed to remove reaction.', 'Close', {
                duration: 3500,
                panelClass: ['snack-error'],
                horizontalPosition: 'right',
                verticalPosition: 'top',
              });
            },
          }),
      );
      return;
    }

    this.applyReactionLocally(review, type);
    this.subs.add(
      this.reviewService
        .reactToReview(review.id, { type })
        .pipe(
          finalize(() => {
            this.reactionPending.delete(review.id);
            this.cdr.detectChanges();
          }),
        )
        .subscribe({
          next: (counts) => {
            review.likes = counts.likes;
            review.dislikes = counts.dislikes;
            this.applyReviewSorting();
            this.snackBar.open('Reaction added.', 'Close', {
              duration: 2000,
              panelClass: ['snack-success'],
              horizontalPosition: 'right',
              verticalPosition: 'top',
            });
          },
          error: (err) => {
            review.myReaction = previousReaction;
            review.likes = previousLikes;
            review.dislikes = previousDislikes;
            this.applyReviewSorting();
            this.snackBar.open(err?.error?.message || 'Failed to save reaction.', 'Close', {
              duration: 3500,
              panelClass: ['snack-error'],
              horizontalPosition: 'right',
              verticalPosition: 'top',
            });
          },
        }),
    );
  }

  private applyReactionLocally(
    review: ReviewResponseDTO,
    nextReaction: 'LIKE' | 'DISLIKE' | null,
  ): void {
    const currentReaction = review.myReaction ?? null;

    if (currentReaction === 'LIKE') {
      review.likes = Math.max(0, (review.likes ?? 0) - 1);
    } else if (currentReaction === 'DISLIKE') {
      review.dislikes = Math.max(0, (review.dislikes ?? 0) - 1);
    }

    if (nextReaction === 'LIKE') {
      review.likes = (review.likes ?? 0) + 1;
    } else if (nextReaction === 'DISLIKE') {
      review.dislikes = (review.dislikes ?? 0) + 1;
    }

    review.myReaction = nextReaction;
    this.applyReviewSorting();
    this.cdr.detectChanges();
  }

  openReportDialog(review: ReviewResponseDTO): void {
    if (!this.isLoggedIn || this.isOwnReview(review)) {
      return;
    }

    const ref = this.dialog.open(ReportDialogComponent, {
      width: '560px',
      maxWidth: '95vw',
      autoFocus: false,
      restoreFocus: true,
      panelClass: 'report-dialog-panel',
      data: {},
    });

    ref.afterClosed().subscribe((result) => {
      if (!result || !result.reason) {
        return;
      }

      this.reportReview(review, result.reason);
    });
  }

  private reportReview(review: ReviewResponseDTO, reason: string): void {
    this.reportingReviewId = review.id;
    this.cdr.detectChanges();

    this.subs.add(
      this.reviewService
        .reportReview(review.id, { reason: reason as any })
        .pipe(
          finalize(() => {
            this.reportingReviewId = null;
            this.cdr.detectChanges();
          }),
        )
        .subscribe({
          next: (response) => {
            // Add to reported set
            this.reportedReviewIds.add(review.id);

            // If review is hidden, remove from list
            if (response.hidden) {
              this.reviews = this.reviews.filter((r) => r.id !== review.id);
              this._updateRatingAfterDelete(review.rating);
              this.snackBar.open('🔒 This review has been hidden by the community.', 'Close', {
                duration: 4000,
                panelClass: ['snack-info'],
                horizontalPosition: 'right',
                verticalPosition: 'top',
              });
            } else {
              // Show success message
              this.snackBar.open('✅ Report submitted. Thank you.', 'Close', {
                duration: 3000,
                panelClass: ['snack-success'],
                horizontalPosition: 'right',
                verticalPosition: 'top',
              });
            }

            this.cdr.detectChanges();
          },
          error: (err) => {
            this.snackBar.open(err?.error?.message || '❌ Failed to report review.', 'Close', {
              duration: 3500,
              panelClass: ['snack-error'],
              horizontalPosition: 'right',
              verticalPosition: 'top',
            });
          },
        }),
    );
  }

  private loadRatingSummary(): void {
    if (!this.offer) {
      return;
    }

    this.subs.add(
      this.reviewService
        .getRatingSummary(this.offer.id)
        .pipe(catchError(() => of(null)))
        .subscribe((summary) => {
          this.ratingSummary = summary;
          this.cdr.detectChanges();
        }),
    );
  }

  // ── Helpers UI ────────────────────────────────────────
  getOfferVendorBadges(): string[] {
    if (!this.offer) {
      return [];
    }

    const rawBadges = this.offer.vendorBadges;
    if (Array.isArray(rawBadges) && rawBadges.length > 0) {
      return rawBadges.filter((badge) => typeof badge === 'string' && badge.trim().length > 0);
    }

    const singleBadge = this.offer.vendorBadge;
    return typeof singleBadge === 'string' && singleBadge.trim().length > 0
      ? [singleBadge.trim()]
      : [];
  }

  formatVendorBadge(badge: string): string {
    const key = badge.trim().toUpperCase().replace(/[\s-]+/g, '_');

    switch (key) {
      case 'TOP_VENDOR':
        return 'Top Vendor';
      case 'NORMAL':
        return 'Trusted Vendor';
      case 'LOW_PERFORMER':
        return 'Needs Attention';
      default:
        return badge
          .toLowerCase()
          .replace(/_/g, ' ')
          .replace(/\b\w/g, (char) => char.toUpperCase());
    }
  }

  getVendorBadgeTone(badge: string): string {
    const key = badge.trim().toUpperCase().replace(/[\s-]+/g, '_');

    switch (key) {
      case 'TOP_VENDOR':
        return 'top';
      case 'NORMAL':
        return 'normal';
      case 'LOW_PERFORMER':
        return 'low';
      default:
        return 'default';
    }
  }

  getVendorBadgeIcon(badge: string): string {
    const key = badge.trim().toUpperCase().replace(/[\s-]+/g, '_');

    switch (key) {
      case 'TOP_VENDOR':
        return 'workspace_premium';
      case 'NORMAL':
        return 'verified';
      case 'LOW_PERFORMER':
        return 'priority_high';
      default:
        return 'military_tech';
    }
  }
  getDiscount(): number {
    if (!this.offer) return 0;
    return Math.round(
      ((this.offer.originalPrice - this.offer.discountedPrice) / this.offer.originalPrice) * 100,
    );
  }

  formatTnd(value: number): string {
    return `${Number(value)} TND`;
  }

  getStatusLabel(status: string): string {
    const map: Record<string, string> = {
      ACTIVE: 'Active',
      SOLD_OUT: 'Sold Out',
      EXPIRED: 'Expired',
    };
    return map[status] ?? status;
  }

  getCategoryIcon(category: string): string {
    const map: Record<string, string> = {
      BAKERY: 'bakery_dining',
      PASTRY: 'cake',
      RESTAURANT: 'restaurant',
      SUPERMARKET: 'local_grocery_store',
      FRUITS_VEGETABLES: 'eco',
    };
    return map[category] ?? 'category';
  }

  formatDate(dt: string): string {
    if (!dt) return '—';
    return new Date(dt).toLocaleString('fr-FR', {
      day: '2-digit',
      month: 'long',
      year: 'numeric',
      hour: '2-digit',
      minute: '2-digit',
      timeZone: 'Africa/Tunis',
    });
  }

  formatDateShort(dt: string): string {
    if (!dt) return '—';
    return new Date(dt).toLocaleDateString('fr-FR', {
      day: '2-digit',
      month: 'short',
      year: 'numeric',
      timeZone: 'Africa/Tunis',
    });
  }

  formatReactionCount(value: number): string {
    const absValue = Math.abs(value);

    if (absValue < 1000) {
      return `${value}`;
    }

    const sign = value < 0 ? '-' : '';

    if (absValue >= 1_000_000) {
      const millionValue = absValue / 1_000_000;
      const formatted = (
        millionValue >= 10 ? millionValue.toFixed(0) : millionValue.toFixed(1)
      ).replace('.', ',');
      return `${sign}${formatted}M`;
    }

    const thousandValue = absValue / 1_000;
    const formatted = (
      thousandValue >= 10 ? thousandValue.toFixed(0) : thousandValue.toFixed(1)
    ).replace('.', ',');
    return `${sign}${formatted}K`;
  }

  // ── Edit Offer ────────────────────────────────────────
  openEditDialog(): void {
    if (!this.offer) return;
    const ref = this.dialog.open(EditOfferDialogComponent, {
      width: '680px',
      maxWidth: '95vw',
      maxHeight: '90vh',
      panelClass: 'edit-offer-dialog-panel',
      data: this.offer,
      autoFocus: false,
    });
    ref.afterClosed().subscribe((updated: OfferResponseDTO | null) => {
      if (updated) {
        this.offer = { ...updated };
        this.cdr.detectChanges();
        this.snackBar.open('✅ Offer updated successfully!', 'Close', {
          duration: 4000,
          panelClass: ['snack-success'],
          horizontalPosition: 'right',
          verticalPosition: 'top',
        });
      }
    });
  }

  // ── Delete Offer ──────────────────────────────────────
  confirmDelete(): void {
    if (!this.offer) return;
    const ref = this.openConfirmDialog({
      title: 'Delete Offer',
      message: `You are about to delete <strong>${this.offer.title}</strong>. This action cannot be undone.`,
      confirmLabel: 'Delete offer',
      cancelLabel: 'Cancel',
      variant: 'offer',
      icon: 'delete_forever',
      confirmIcon: 'delete_forever',
      tone: 'danger',
    });
    ref.afterClosed().subscribe((confirmed) => {
      if (confirmed) this.deleteOffer();
    });
  }

  private deleteOffer(): void {
    if (!this.offer) return;
    this.offerService.deleteOffer(this.offer.id).subscribe({
      next: () => {
        this.snackBar.open('✅ Offer deleted successfully.', 'Close', {
          duration: 4000,
          panelClass: ['snack-success'],
          horizontalPosition: 'right',
          verticalPosition: 'top',
        });
        this.router.navigate(['/offers']);
      },
      error: () => {
        this.snackBar.open('❌ Error deleting offer. Please try again.', 'Close', {
          duration: 4000,
          panelClass: ['snack-error'],
          horizontalPosition: 'right',
          verticalPosition: 'top',
        });
      },
    });
  }
}



