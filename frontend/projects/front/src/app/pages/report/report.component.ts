import { Component, OnInit } from '@angular/core';
import { CommonModule } from '@angular/common';
import { ActivatedRoute, RouterModule } from '@angular/router';
import { RecyclageService } from '../../core/services/recyclage.service';
import { QRCodeComponent } from 'angularx-qrcode';

@Component({
  selector: 'app-report',
  standalone: true,
  imports: [CommonModule, RouterModule, QRCodeComponent],
  templateUrl: './report.component.html',
  styleUrls: ['./report.component.scss'],
})
export class ReportComponent implements OnInit {
  wasteLotId!: number;
  report: any = null;

  loading = false;
  errorMessage = '';
  qrValue = '';

  constructor(
    private route: ActivatedRoute,
    private recyclageService: RecyclageService
  ) {}

  ngOnInit(): void {
    const id = this.route.snapshot.paramMap.get('wasteLotId');

    if (!id) {
      this.errorMessage = 'Identifiant du lot introuvable.';
      return;
    }

    this.wasteLotId = Number(id);

    this.qrValue = `${window.location.origin}/recyclage/report/${this.wasteLotId}`;

    this.loadReport();
  }

  loadReport(): void {
    this.loading = true;
    this.errorMessage = '';

    this.recyclageService.getWasteLotReport(this.wasteLotId).subscribe({
      next: (data) => {
        this.report = data;
        this.loading = false;
      },
      error: (error) => {
        console.error('Report load error:', error);
        this.errorMessage =
          error?.error?.message ||
          error?.error?.error ||
          `Erreur ${error?.status || ''} lors du chargement du rapport.`;
        this.loading = false;
      },
    });
  }

  getStatusLabel(status?: string): string {
    switch (status) {
      case 'RECYCLED':
        return 'Recycled';
      case 'DELIVERED':
        return 'Delivered';
      case 'PROCESSING':
        return 'Processing';
      case 'COLLECTED':
        return 'Collected';
      case 'COLLECTION_PLANNED':
        return 'Collection Planned';
      case 'DECLARED':
        return 'Declared';
      case 'CANCELLED':
        return 'Cancelled';
      default:
        return status || '-';
    }
  }

  canShowQr(): boolean {
    return this.report?.finalStatus === 'RECYCLED' || this.report?.finalStatus === 'DELIVERED';
  }
}