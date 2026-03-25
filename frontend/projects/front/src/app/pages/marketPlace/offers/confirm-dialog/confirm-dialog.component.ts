import { Component, Inject }       from '@angular/core';
import { CommonModule }             from '@angular/common';
import { MatButtonModule }          from '@angular/material/button';
import { MatIconModule }            from '@angular/material/icon';
import {
  MatDialogModule,
  MatDialogRef,
  MAT_DIALOG_DATA
} from '@angular/material/dialog';

export interface ConfirmDialogData {
  title:        string;
  message:      string;
  confirmLabel: string;
  cancelLabel:  string;
}

@Component({
  selector: 'app-confirm-dialog',
  standalone: true,
  imports: [CommonModule, MatDialogModule, MatButtonModule, MatIconModule],
  template: `
    <div class="confirm-dialog">
      <div class="confirm-dialog__header">
        <div class="confirm-dialog__icon">
          <mat-icon>warning_amber</mat-icon>
        </div>
        <h2 class="confirm-dialog__title">{{ data.title }}</h2>
      </div>
      <div class="confirm-dialog__body">
        <p [innerHTML]="data.message"></p>
      </div>
      <div class="confirm-dialog__actions">
        <button mat-button class="btn-cancel" (click)="onCancel()">
          {{ data.cancelLabel }}
        </button>
        <button mat-raised-button class="btn-confirm" (click)="onConfirm()">
          <mat-icon>delete</mat-icon>
          {{ data.confirmLabel }}
        </button>
      </div>
    </div>
  `,
  styles: [`
    .confirm-dialog {
      padding: 8px;
      min-width: 320px;
    }

    .confirm-dialog__header {
      display: flex;
      align-items: center;
      gap: 14px;
      margin-bottom: 16px;
    }

    .confirm-dialog__icon {
      width: 44px; height: 44px;
      background: rgba(229,57,53,.10);
      border-radius: 10px;
      display: flex; align-items: center; justify-content: center;
      flex-shrink: 0;
      mat-icon { color: #e53935; font-size: 22px; width: 22px; height: 22px; }
    }

    .confirm-dialog__title {
      font-size: 1.1rem;
      font-weight: 700;
      color: #1a1a2e;
      margin: 0;
    }

    .confirm-dialog__body p {
      color: #4a4a6a;
      font-size: .92rem;
      line-height: 1.6;
      margin: 0 0 24px;
    }

    .confirm-dialog__actions {
      display: flex;
      justify-content: flex-end;
      gap: 10px;
    }

    .btn-cancel {
      color: #4a4a6a !important;
      border: 1.5px solid #e8e8f0 !important;
      border-radius: 8px !important;
      font-weight: 600 !important;
    }

    .btn-confirm {
      background: #e53935 !important;
      color: white !important;
      border-radius: 8px !important;
      font-weight: 700 !important;
      display: flex !important;
      align-items: center !important;
      gap: 6px !important;
      mat-icon { font-size: 16px; width: 16px; height: 16px; }
    }
  `]
})
export class ConfirmDialogComponent {
  constructor(
    public dialogRef: MatDialogRef<ConfirmDialogComponent>,
    @Inject(MAT_DIALOG_DATA) public data: ConfirmDialogData
  ) {}

  onConfirm(): void { this.dialogRef.close(true); }
  onCancel():  void { this.dialogRef.close(false); }
}