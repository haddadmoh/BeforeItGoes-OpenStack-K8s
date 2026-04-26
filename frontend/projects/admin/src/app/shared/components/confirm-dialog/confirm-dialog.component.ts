import { CommonModule } from '@angular/common';
import { Component, Inject } from '@angular/core';
import { MatButtonModule } from '@angular/material/button';
import { MAT_DIALOG_DATA, MatDialogModule, MatDialogRef } from '@angular/material/dialog';
import { MatIconModule } from '@angular/material/icon';

export interface ConfirmDialogData {
  title: string;
  message: string;
  confirmLabel: string;
  cancelLabel: string;
  icon?: string;
  confirmIcon?: string;
  tone?: 'danger' | 'warning';
}

@Component({
  selector: 'app-confirm-dialog',
  imports: [CommonModule, MatDialogModule, MatButtonModule, MatIconModule],
  template: `
    <div class="confirm-dialog">
      <button type="button" class="confirm-dialog__close" aria-label="Close" (click)="onCancel()">
        <mat-icon>close</mat-icon>
      </button>

      <div
        class="confirm-dialog__icon"
        [class.confirm-dialog__icon--warning]="data.tone === 'warning'"
      >
        <mat-icon>{{ data.icon || 'delete_forever' }}</mat-icon>
      </div>

      <h2 class="confirm-dialog__title">{{ data.title }}</h2>
      <p class="confirm-dialog__subtitle">This action needs your confirmation.</p>

      <div class="confirm-dialog__body">
        <p>{{ data.message }}</p>
      </div>

      <div class="confirm-dialog__actions">
        <button mat-raised-button class="btn-cancel" (click)="onCancel()">
          {{ data.cancelLabel }}
        </button>
        <button
          mat-raised-button
          class="btn-confirm"
          [class.btn-confirm--warning]="data.tone === 'warning'"
          (click)="onConfirm()"
        >
          <mat-icon>{{ data.confirmIcon || 'delete_forever' }}</mat-icon>
          {{ data.confirmLabel }}
        </button>
      </div>
    </div>
  `,
  styles: [
    `
      .confirm-dialog {
        position: relative;
        width: min(560px, 92vw);
        padding: 28px 28px 24px;
        margin: 0 auto;
        box-sizing: border-box;
        overflow: hidden;
        text-align: center;
      }

      .confirm-dialog__close {
        position: absolute;
        top: 8px;
        right: 8px;
        width: 30px;
        height: 30px;
        border: none;
        border-radius: 50%;
        background: transparent;
        color: #667085;
        display: inline-flex;
        align-items: center;
        justify-content: center;
        cursor: pointer;
        transition:
          background 0.2s ease,
          color 0.2s ease;
        z-index: 2;

        mat-icon {
          font-size: 18px;
          width: 18px;
          height: 18px;
        }

        &:hover {
          background: rgba(15, 23, 42, 0.08);
          color: #4a4a56;
        }

        &:focus-visible {
          outline: 2px solid rgba(239, 83, 80, 0.35);
          outline-offset: 2px;
        }
      }

      .confirm-dialog__icon {
        width: 112px;
        height: 112px;
        border: 4px solid rgba(239, 83, 80, 0.96);
        border-radius: 999px;
        display: inline-flex;
        align-items: center;
        justify-content: center;
        margin: 6px auto 24px;

        mat-icon {
          color: #ef5350;
          font-size: 52px;
          width: 52px;
          height: 52px;
        }
      }

      .confirm-dialog__icon--warning {
        border-color: rgba(245, 158, 11, 0.9);

        mat-icon {
          color: #d97706;
        }
      }

      .confirm-dialog__title {
        font-size: 2.2rem;
        font-weight: 500;
        color: #556070;
        margin: 0;
        line-height: 1.15;
      }

      .confirm-dialog__subtitle {
        margin: 10px 0 26px;
        color: #8b8f98;
        font-size: 0.98rem;
        line-height: 1.45;
      }

      .confirm-dialog__body p {
        color: #7f8590;
        font-size: 1.08rem;
        line-height: 1.6;
        margin: 0 auto 30px;
        max-width: 34ch;
        overflow-wrap: anywhere;
      }

      .confirm-dialog__actions {
        display: flex;
        justify-content: center;
        gap: 14px;
      }

      .btn-cancel {
        color: #ffffff !important;
        border-radius: 4px !important;
        font-weight: 500 !important;
        background: #b8b8bd !important;
        min-width: 150px;
        height: 50px;
        font-size: 0.95rem;
        box-shadow: none !important;
      }

      .btn-confirm {
        background: #ef5b5b !important;
        color: white !important;
        border-radius: 4px !important;
        font-weight: 500 !important;
        display: flex !important;
        align-items: center !important;
        gap: 8px !important;
        justify-content: center !important;
        min-width: 150px;
        height: 50px;
        padding: 0 18px !important;
        font-size: 0.95rem;
        box-shadow: none !important;

        mat-icon {
          font-size: 20px;
          width: 20px;
          height: 20px;
        }
      }

      .btn-confirm--warning {
        background: #f59e0b !important;
      }

      @media (max-width: 768px) {
        .confirm-dialog {
          width: min(95vw, 560px);
          padding: 22px 16px 18px;
        }

        .confirm-dialog__icon {
          width: 92px;
          height: 92px;

          mat-icon {
            font-size: 42px;
            width: 42px;
            height: 42px;
          }
        }

        .confirm-dialog__title {
          font-size: 1.8rem;
        }

        .confirm-dialog__body p {
          font-size: 0.98rem;
          margin-bottom: 22px;
        }

        .btn-cancel,
        .btn-confirm {
          min-width: 128px;
          height: 46px;
          font-size: 0.98rem;
        }

        .btn-confirm mat-icon {
          font-size: 18px;
          width: 18px;
          height: 18px;
        }
      }
    `,
  ],
})
export class ConfirmDialogComponent {
  constructor(
    public dialogRef: MatDialogRef<ConfirmDialogComponent>,
    @Inject(MAT_DIALOG_DATA) public data: ConfirmDialogData,
  ) {}

  onConfirm(): void {
    this.dialogRef.close(true);
  }

  onCancel(): void {
    this.dialogRef.close(false);
  }
}
