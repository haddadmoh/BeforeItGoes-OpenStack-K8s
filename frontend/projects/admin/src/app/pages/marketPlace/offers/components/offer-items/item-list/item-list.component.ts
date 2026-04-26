import { CommonModule } from '@angular/common';
import { HttpErrorResponse } from '@angular/common/http';
import {
  ChangeDetectionStrategy,
  Component,
  DestroyRef,
  effect,
  inject,
  input,
  signal,
} from '@angular/core';
import { takeUntilDestroyed } from '@angular/core/rxjs-interop';
import { MatDialog, MatDialogModule } from '@angular/material/dialog';

import { OfferItem, OfferItemFormValue } from '../../../../models/offer-item.model';
import { NotificationService } from '../../../../../../core/services/notification.service';
import { OfferItemService } from '../../../../services/offer-item.service';
import { ItemFormComponent } from '../item-form/item-form.component';
import { ConfirmDialogComponent } from '../../../../../../shared/components/confirm-dialog/confirm-dialog.component';

@Component({
  selector: 'app-item-list',
  imports: [CommonModule, ItemFormComponent, MatDialogModule],
  templateUrl: './item-list.component.html',
  styleUrl: './item-list.component.scss',
  changeDetection: ChangeDetectionStrategy.OnPush,
})
export class ItemListComponent {
  private readonly destroyRef = inject(DestroyRef);
  private readonly offerItemService = inject(OfferItemService);
  private readonly notificationService = inject(NotificationService);
  private readonly dialog = inject(MatDialog);

  readonly offerId = input.required<number>();
  readonly canManage = input<boolean>(false);

  readonly items = signal<OfferItem[]>([]);
  readonly isLoading = signal(false);
  readonly isSaving = signal(false);
  readonly errorMessage = signal('');
  readonly showCreateForm = signal(false);
  readonly editingItem = signal<OfferItem | null>(null);
  readonly activeDeleteItemId = signal<number | null>(null);

  constructor() {
    effect(() => {
      const id = this.offerId();
      if (id > 0) {
        this.loadItems(id);
      }
    });
  }

  openCreateForm(): void {
    this.editingItem.set(null);
    this.showCreateForm.set(true);
  }

  openEditForm(item: OfferItem): void {
    this.showCreateForm.set(false);
    this.editingItem.set(item);
  }

  cancelForm(): void {
    this.showCreateForm.set(false);
    this.editingItem.set(null);
  }

  createItem(payload: OfferItemFormValue): void {
    this.isSaving.set(true);

    this.offerItemService
      .createItem(this.offerId(), payload)
      .pipe(takeUntilDestroyed(this.destroyRef))
      .subscribe({
        next: () => {
          this.notificationService.success('Item added successfully.');
          this.isSaving.set(false);
          this.showCreateForm.set(false);
          this.loadItems(this.offerId());
        },
        error: (error) => {
          this.errorMessage.set(this.extractErrorMessage(error, 'Unable to add this item.'));
          this.isSaving.set(false);
        },
      });
  }

  updateItem(payload: OfferItemFormValue): void {
    const target = this.editingItem();
    if (!target) {
      return;
    }

    this.isSaving.set(true);

    this.offerItemService
      .updateItem(target.id, payload)
      .pipe(takeUntilDestroyed(this.destroyRef))
      .subscribe({
        next: () => {
          this.notificationService.success('Item updated successfully.');
          this.isSaving.set(false);
          this.editingItem.set(null);
          this.loadItems(this.offerId());
        },
        error: (error) => {
          this.errorMessage.set(this.extractErrorMessage(error, 'Unable to update this item.'));
          this.isSaving.set(false);
        },
      });
  }

  deleteItem(item: OfferItem): void {
    const ref = this.dialog.open(ConfirmDialogComponent, {
      width: '560px',
      maxWidth: '95vw',
      autoFocus: false,
      restoreFocus: true,
      data: {
        title: 'Delete Item',
        message: `You are about to delete "${item.name}". This action cannot be undone.`,
        confirmLabel: 'Delete item',
        cancelLabel: 'Cancel',
        icon: 'delete_forever',
        confirmIcon: 'delete_forever',
        tone: 'danger',
      },
    });

    ref
      .afterClosed()
      .pipe(takeUntilDestroyed(this.destroyRef))
      .subscribe((confirmed) => {
        if (confirmed) {
          this.performDeleteItem(item);
        }
      });
  }

  private performDeleteItem(item: OfferItem): void {
    if (!this.canManage()) {
      return;
    }

    this.activeDeleteItemId.set(item.id);

    this.offerItemService
      .deleteItem(item.id)
      .pipe(takeUntilDestroyed(this.destroyRef))
      .subscribe({
        next: () => {
          this.notificationService.success('Item deleted successfully.');
          this.activeDeleteItemId.set(null);
          this.loadItems(this.offerId());
        },
        error: (error) => {
          this.errorMessage.set(this.extractErrorMessage(error, 'Unable to delete this item.'));
          this.activeDeleteItemId.set(null);
        },
      });
  }

  private loadItems(offerId: number): void {
    this.isLoading.set(true);
    this.errorMessage.set('');

    this.offerItemService
      .getItemsByOfferId(offerId)
      .pipe(takeUntilDestroyed(this.destroyRef))
      .subscribe({
        next: (items) => {
          this.items.set(items);
          this.isLoading.set(false);
        },
        error: (error) => {
          this.errorMessage.set(this.extractErrorMessage(error, 'Unable to load offer items.'));
          this.isLoading.set(false);
        },
      });
  }

  private extractErrorMessage(error: unknown, fallback: string): string {
    if (!(error instanceof HttpErrorResponse) || !error.error) {
      return fallback;
    }

    if (typeof error.error.message === 'string' && error.error.message.trim()) {
      return error.error.message;
    }

    return fallback;
  }
}
