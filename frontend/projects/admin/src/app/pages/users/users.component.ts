import { CommonModule } from '@angular/common';
import { HttpErrorResponse } from '@angular/common/http';
import { Component, DestroyRef, OnInit, inject } from '@angular/core';
import { takeUntilDestroyed } from '@angular/core/rxjs-interop';
import { FormBuilder, ReactiveFormsModule } from '@angular/forms';
import { RouterLink } from '@angular/router';
import jsPDF from 'jspdf';
import autoTable from 'jspdf-autotable';
import { debounceTime } from 'rxjs';

import { UserListResponseDto, UserRole, UserStatus } from '../../core/models/user.model';
import { UserApiService } from '../../core/services/user-api.service';

@Component({
  selector: 'app-users',
  imports: [CommonModule, ReactiveFormsModule, RouterLink],
  templateUrl: './users.component.html',
  styleUrl: './users.component.scss',
})
export class UsersComponent implements OnInit {
  private readonly destroyRef = inject(DestroyRef);
  private readonly formBuilder = inject(FormBuilder);
  private readonly userApiService = inject(UserApiService);

  readonly roles = ['ADMIN', 'CLIENT', 'VENDOR', 'RECYCLE_PARTNER'];
  readonly statuses = ['ACTIVE', 'BLOCKED', 'SUSPENDED'];

  users: UserListResponseDto[] = [];
  isLoading = true;
  isExportingPdf = false;
  activeActionUserId: number | null = null;
  errorMessage = '';
  successMessage = '';

  readonly filterForm = this.formBuilder.group({
    query: [''],
    role: [''],
    status: [''],
  });

  ngOnInit(): void {
    this.loadUsers();

    this.filterForm.valueChanges
      .pipe(debounceTime(250), takeUntilDestroyed(this.destroyRef))
      .subscribe(() => this.loadUsers());
  }

  loadUsers(): void {
    this.isLoading = true;
    this.errorMessage = '';

    this.userApiService
      .getUsers({
        query: this.filterForm.controls.query.value ?? '',
        role: ((this.filterForm.controls.role.value ?? '') as UserRole | '') ?? '',
        status: ((this.filterForm.controls.status.value ?? '') as UserStatus | '') ?? '',
      })
      .pipe(takeUntilDestroyed(this.destroyRef))
      .subscribe({
        next: (users) => {
          this.users = users;
          this.isLoading = false;
        },
        error: (error) => {
          this.errorMessage = this.extractErrorMessage(error, 'Unable to load users from the backend.');
          this.isLoading = false;
        },
      });
  }

  blockUser(user: UserListResponseDto): void {
    if (!window.confirm(`Block user "${user.fullName}"?`)) {
      return;
    }

    this.resetAlerts();
    this.activeActionUserId = user.id;

    this.userApiService
      .blockUser(user.id)
      .pipe(takeUntilDestroyed(this.destroyRef))
      .subscribe({
        next: (response) => {
          this.successMessage = response.message;
          this.activeActionUserId = null;
          this.loadUsers();
        },
        error: (error) => {
          this.errorMessage = this.extractErrorMessage(error, 'Unable to block the user.');
          this.activeActionUserId = null;
        },
      });
  }

  unblockUser(user: UserListResponseDto): void {
    this.resetAlerts();
    this.activeActionUserId = user.id;

    this.userApiService
      .unblockUser(user.id)
      .pipe(takeUntilDestroyed(this.destroyRef))
      .subscribe({
        next: (response) => {
          this.successMessage = response.message;
          this.activeActionUserId = null;
          this.loadUsers();
        },
        error: (error) => {
          this.errorMessage = this.extractErrorMessage(error, 'Unable to unblock the user.');
          this.activeActionUserId = null;
        },
      });
  }

  clearFilters(): void {
    this.filterForm.reset({
      query: '',
      role: '',
      status: '',
    });
  }

  exportUsersPdf(): void {
    this.resetAlerts();

    if (this.users.length === 0) {
      this.errorMessage = 'No users match the current filters, so there is nothing to export.';
      return;
    }

    this.isExportingPdf = true;

    try {
      const doc = new jsPDF({
        orientation: 'portrait',
        unit: 'pt',
        format: 'a4',
      });

      const generatedAt = new Date();
      const reportDateTime = this.formatDateTime(generatedAt);
      const fileDate = this.formatFileDate(generatedAt);
      const filters = this.getAppliedFilterSummary();

      doc.setFillColor(17, 121, 92);
      doc.roundedRect(40, 36, 515, 72, 14, 14, 'F');

      doc.setTextColor(255, 255, 255);
      doc.setFont('helvetica', 'bold');
      doc.setFontSize(20);
      doc.text('Users Report', 56, 64);

      doc.setFont('helvetica', 'normal');
      doc.setFontSize(10);
      doc.text(`Generated on ${reportDateTime}`, 56, 84);

      doc.setTextColor(34, 51, 59);
      doc.setFont('helvetica', 'bold');
      doc.setFontSize(11);
      doc.text('Applied filters', 40, 136);

      doc.setFont('helvetica', 'normal');
      doc.setFontSize(10);
      doc.text(filters, 40, 154, { maxWidth: 515 });

      doc.setFont('helvetica', 'bold');
      doc.text(`Total users exported: ${this.users.length}`, 40, 180);

      autoTable(doc, {
        startY: 198,
        head: [['ID', 'Full Name', 'Email', 'Role', 'Status']],
        body: this.users.map((user) => [String(user.id), user.fullName, user.email, this.formatRole(user.role), user.status]),
        margin: { left: 40, right: 40, bottom: 32 },
        theme: 'grid',
        headStyles: {
          fillColor: [17, 121, 92],
          textColor: [255, 255, 255],
          fontStyle: 'bold',
          halign: 'left',
        },
        styles: {
          font: 'helvetica',
          fontSize: 9,
          textColor: [44, 62, 80],
          cellPadding: { top: 6, right: 8, bottom: 6, left: 8 },
          lineColor: [222, 232, 226],
          lineWidth: 0.6,
          overflow: 'linebreak',
          valign: 'middle',
        },
        alternateRowStyles: {
          fillColor: [247, 251, 249],
        },
        bodyStyles: {
          minCellHeight: 22,
        },
        columnStyles: {
          0: { cellWidth: 42 },
          1: { cellWidth: 118 },
          2: { cellWidth: 175 },
          3: { cellWidth: 92 },
          4: { cellWidth: 78 },
        },
        didDrawPage: (data) => {
          const pageSize = doc.internal.pageSize;
          const pageHeight = pageSize.getHeight();
          const pageWidth = pageSize.getWidth();

          doc.setFontSize(9);
          doc.setTextColor(120, 136, 143);
          doc.text(`BeforeItGoes Admin`, data.settings.margin.left, pageHeight - 14);
          doc.text(`Page ${data.pageNumber}`, pageWidth - data.settings.margin.right, pageHeight - 14, { align: 'right' });
        },
      });

      doc.save(`users-report-${fileDate}.pdf`);
      this.successMessage = `PDF report downloaded successfully (${this.users.length} users).`;
    } catch (error) {
      console.error('Failed to export users PDF', error);
      this.errorMessage = 'Unable to generate the PDF report right now.';
    } finally {
      this.isExportingPdf = false;
    }
  }

  private extractErrorMessage(error: unknown, fallback: string): string {
    if (!(error instanceof HttpErrorResponse) || !error.error) {
      return fallback;
    }

    if (typeof error.error.message === 'string' && error.error.message.trim()) {
      return error.error.message;
    }

    if (error.error.fields && typeof error.error.fields === 'object') {
      const messages = Object.values(error.error.fields).filter(
        (value): value is string => typeof value === 'string',
      );

      if (messages.length > 0) {
        return messages.join(' ');
      }
    }

    return fallback;
  }

  private resetAlerts(): void {
    this.errorMessage = '';
    this.successMessage = '';
  }

  private getAppliedFilterSummary(): string {
    const filters: string[] = [];
    const query = (this.filterForm.controls.query.value ?? '').trim();
    const role = this.filterForm.controls.role.value ?? '';
    const status = this.filterForm.controls.status.value ?? '';

    if (query) {
      filters.push(`Search: ${query}`);
    }

    if (role) {
      filters.push(`Role: ${this.formatRole(role as UserRole)}`);
    }

    if (status) {
      filters.push(`Status: ${status}`);
    }

    return filters.length > 0 ? filters.join(' | ') : 'None';
  }

  private formatRole(role: UserRole): string {
    return role
      .split('_')
      .map((segment) => segment.charAt(0) + segment.slice(1).toLowerCase())
      .join(' ');
  }

  private formatDateTime(value: Date): string {
    return new Intl.DateTimeFormat('en-GB', {
      dateStyle: 'medium',
      timeStyle: 'short',
    }).format(value);
  }

  private formatFileDate(value: Date): string {
    const year = value.getFullYear();
    const month = String(value.getMonth() + 1).padStart(2, '0');
    const day = String(value.getDate()).padStart(2, '0');
    return `${year}-${month}-${day}`;
  }
}
