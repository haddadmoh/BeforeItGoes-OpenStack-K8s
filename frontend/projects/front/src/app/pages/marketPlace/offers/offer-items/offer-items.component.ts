import {
  Component,
  Input,
  OnInit,
  OnChanges,
  SimpleChanges,
  ChangeDetectorRef,
} from '@angular/core';
import { CommonModule } from '@angular/common';
import { ReactiveFormsModule, FormBuilder, FormGroup, Validators } from '@angular/forms';
import { MatIconModule } from '@angular/material/icon';
import { MatButtonModule } from '@angular/material/button';
import { MatProgressSpinnerModule } from '@angular/material/progress-spinner';
import { MatSnackBar, MatSnackBarModule } from '@angular/material/snack-bar';
import { MatTooltipModule } from '@angular/material/tooltip';
import { MatDialog, MatDialogModule } from '@angular/material/dialog';

import { OfferItemService } from '../services/offer-item.service';
import { OfferItemResponseDTO } from '../models/offer-item.model';
import { ConfirmDialogComponent } from '../confirm-dialog/confirm-dialog.component';

@Component({
  selector: 'app-offer-items',
  standalone: true,
  imports: [
    CommonModule,
    ReactiveFormsModule,
    MatIconModule,
    MatButtonModule,
    MatProgressSpinnerModule,
    MatSnackBarModule,
    MatTooltipModule,
    MatDialogModule,
  ],
  templateUrl: './offer-items.component.html',
  styleUrls: ['./offer-items.component.scss'],
})
export class OfferItemsComponent implements OnInit, OnChanges {
  @Input() offerId!: number;
  @Input() readOnly = false; // true si l'offre est EXPIRED/SOLD_OUT

  items: OfferItemResponseDTO[] = [];
  isLoading = false;
  showForm = false;
  editingItem: OfferItemResponseDTO | null = null;
  deletingId: number | null = null;

  form!: FormGroup;

  constructor(
    private fb: FormBuilder,
    private itemService: OfferItemService,
    private snackBar: MatSnackBar,
    private cdr: ChangeDetectorRef,
    private dialog: MatDialog,
  ) {}

  ngOnInit(): void {
    this.buildForm();
    if (this.offerId) this.loadItems();
  }

  ngOnChanges(changes: SimpleChanges): void {
    if (changes['offerId'] && !changes['offerId'].firstChange) {
      this.loadItems();
    }
  }

  // ── Form ──────────────────────────────────────────────

  private buildForm(): void {
    this.form = this.fb.group({
      name: ['', [Validators.required, Validators.minLength(2)]],
      quantity: [1, [Validators.required, Validators.min(1)]],
    });
  }

  // ── Load ──────────────────────────────────────────────

  loadItems(): void {
    this.isLoading = true;
    this.itemService.getItems(this.offerId).subscribe({
      next: (items) => {
        this.items = items;
        this.isLoading = false;
        this.cdr.detectChanges();
      },
      error: () => {
        this.isLoading = false;
        this.cdr.detectChanges();
      },
    });
  }

  // ── Show / hide form ──────────────────────────────────

  openAddForm(): void {
    this.editingItem = null;
    this.form.reset({ name: '', quantity: 1 });
    this.showForm = true;
    this.cdr.detectChanges();
  }

  openEditForm(item: OfferItemResponseDTO): void {
    this.editingItem = item;
    this.form.patchValue({ name: item.name, quantity: item.quantity });
    this.showForm = true;
    this.cdr.detectChanges();
  }

  cancelForm(): void {
    this.showForm = false;
    this.editingItem = null;
    this.form.reset({ name: '', quantity: 1 });
  }

  // ── Submit ────────────────────────────────────────────

  onSubmit(): void {
    if (this.form.invalid) {
      this.form.markAllAsTouched();
      return;
    }

    const dto = {
      name: this.form.value.name.trim(),
      quantity: +this.form.value.quantity,
    };

    if (this.editingItem) {
      // UPDATE
      this.itemService.updateItem(this.editingItem.id, dto).subscribe({
        next: () => {
          this.showSuccess('✅ Item updated successfully!');
          this.cancelForm();
          this.loadItems();
        },
        error: (err) => this.showError(err?.error?.message || 'Failed to update item.'),
      });
    } else {
      // CREATE
      this.itemService.addItem(this.offerId, dto).subscribe({
        next: () => {
          this.showSuccess('✅ Item added successfully!');
          this.cancelForm();
          this.loadItems();
        },
        error: (err) => this.showError(err?.error?.message || 'Failed to add item.'),
      });
    }
  }

  // ── Delete ────────────────────────────────────────────

  deleteItem(item: OfferItemResponseDTO): void {
    if (this.deletingId === item.id) {
      return;
    }

    const ref = this.dialog.open(ConfirmDialogComponent, {
      width: '560px',
      maxWidth: '95vw',
      autoFocus: false,
      restoreFocus: true,
      data: {
        title: 'Delete Item',
        message: `Are you sure you want to delete <strong>${item.name}</strong>? This action cannot be undone.`,
        confirmLabel: 'Delete item',
        cancelLabel: 'Cancel',
        variant: 'review',
        icon: 'delete_forever',
        confirmIcon: 'delete_forever',
        tone: 'danger',
      },
    });

    ref.afterClosed().subscribe((confirmed) => {
      if (confirmed) {
        this.performDeleteItem(item);
      }
    });
  }

  private performDeleteItem(item: OfferItemResponseDTO): void {
    this.deletingId = item.id;
    this.itemService.deleteItem(item.id).subscribe({
      next: () => {
        this.deletingId = null;
        this.showSuccess('🗑️ Item deleted.');
        this.loadItems();
      },
      error: (err) => {
        this.deletingId = null;
        this.showError(err?.error?.message || 'Failed to delete item.');
      },
    });
  }

  // ── Helpers ───────────────────────────────────────────

  get nameCtrl() {
    return this.form.get('name')!;
  }
  get quantityCtrl() {
    return this.form.get('quantity')!;
  }

  isDeleting(id: number): boolean {
    return this.deletingId === id;
  }

  private showSuccess(msg: string): void {
    this.snackBar.open(msg, 'Close', {
      duration: 3500,
      panelClass: ['snack-success'],
      horizontalPosition: 'right',
      verticalPosition: 'top',
    });
  }

  private showError(msg: string): void {
    this.snackBar.open(msg, 'Close', {
      duration: 4000,
      panelClass: ['snack-error'],
      horizontalPosition: 'right',
      verticalPosition: 'top',
    });
  }

  trackById(_: number, item: OfferItemResponseDTO): number {
    return item.id;
  }
}
