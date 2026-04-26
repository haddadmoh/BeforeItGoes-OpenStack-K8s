import { Component, ChangeDetectionStrategy, Inject, OnInit } from '@angular/core';
import { CommonModule } from '@angular/common';
import { ReactiveFormsModule, FormBuilder, FormGroup, Validators } from '@angular/forms';
import { MatRadioModule } from '@angular/material/radio';
import { MatButtonModule } from '@angular/material/button';
import { MatDialogRef, MAT_DIALOG_DATA, MatDialogModule } from '@angular/material/dialog';
import { MatIconModule } from '@angular/material/icon';
import { ReportRequestDTO } from '../models/review.model';

export interface ReportDialogData {
  // Could be empty, or contain pre-filled data if needed
}

@Component({
  selector: 'app-report-dialog',
  standalone: true,
  changeDetection: ChangeDetectionStrategy.OnPush,
  imports: [
    CommonModule,
    ReactiveFormsModule,
    MatRadioModule,
    MatButtonModule,
    MatDialogModule,
    MatIconModule,
  ],
  templateUrl: './report-dialog.component.html',
  styleUrls: ['./report-dialog.component.scss'],
})
export class ReportDialogComponent implements OnInit {
  reportForm!: FormGroup;
  readonly reasons = [
    { value: 'SPAM', label: 'SPAM', description: 'Repeated or promotional content' },
    { value: 'ABUSE', label: 'ABUSE', description: 'Offensive or harmful language' },
    { value: 'FAKE', label: 'FAKE', description: 'Fake or misleading review' },
    {
      value: 'INAPPROPRIATE',
      label: 'INAPPROPRIATE',
      description: 'Irrelevant or off-topic content',
    },
    { value: 'OTHER', label: 'OTHER', description: 'Other reason' },
  ];

  constructor(
    private fb: FormBuilder,
    @Inject(MatDialogRef) public dialogRef: MatDialogRef<ReportDialogComponent>,
    @Inject(MAT_DIALOG_DATA) public data: ReportDialogData,
  ) {}

  ngOnInit(): void {
    this.reportForm = this.fb.group({
      reason: ['', Validators.required],
    });
  }

  onCancel(): void {
    this.dialogRef.close(null);
  }

  onReport(): void {
    if (this.reportForm.invalid) {
      return;
    }

    const reason = this.reportForm.value.reason as ReportRequestDTO['reason'];
    this.dialogRef.close({ reason });
  }
}
