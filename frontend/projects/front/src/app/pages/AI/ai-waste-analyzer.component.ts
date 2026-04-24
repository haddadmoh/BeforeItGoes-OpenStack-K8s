import { Component } from '@angular/core';
import { CommonModule } from '@angular/common';
import { WasteAiService, AiWasteResponse } from '../../core/services/waste-ai.service';

@Component({
  selector: 'app-ai-waste-analyzer',
  standalone: true,
  imports: [CommonModule],
  templateUrl: './ai-waste-analyzer.component.html',
  styleUrls: ['./ai-waste-analyzer.component.scss']
})
export class AiWasteAnalyzerComponent {

  selectedFile: File | null = null;
  previewUrl: string | null = null;

  loading = false;
  analysisResult: AiWasteResponse | null = null;
  errorMessage: string | null = null;

  constructor(private wasteAiService: WasteAiService) {}

  onFileSelected(event: Event): void {
    const input = event.target as HTMLInputElement;
    const file = input.files?.[0] ?? null;

    this.selectedFile = file;
    this.analysisResult = null;
    this.errorMessage = null;

    if (this.previewUrl) {
      URL.revokeObjectURL(this.previewUrl);
      this.previewUrl = null;
    }

    if (file) {
      this.previewUrl = URL.createObjectURL(file);
    }
  }

  analyzeImage(): void {
    if (!this.selectedFile) {
      this.errorMessage = 'Veuillez sélectionner une image.';
      return;
    }

    this.loading = true;
    this.errorMessage = null;
    this.analysisResult = null;

    this.wasteAiService.analyze(this.selectedFile).subscribe({
      next: (res: AiWasteResponse) => {
        this.analysisResult = res;
        this.loading = false;
      },
      error: () => {
        this.errorMessage = "Erreur lors de l’analyse. Vérifiez que Spring Boot et l’API Python sont lancés.";
        this.loading = false;
      }
    });
  }

  get confidencePercent(): string {
    if (!this.analysisResult) return '0%';
    return `${Math.round(this.analysisResult.confidence * 100)}%`;
  }

  get confidenceValue(): number {
    if (!this.analysisResult) return 0;
    return Math.round(this.analysisResult.confidence * 100);
  }

  get confidenceClass(): string {
    if (!this.analysisResult) return 'red';

    if (this.analysisResult.confidence >= 0.75) return 'green';
    if (this.analysisResult.confidence >= 0.5) return 'orange';
    return 'red';
  }

  get readableType(): string {
    if (!this.analysisResult) return '';

    switch (this.analysisResult.predictedType) {
      case 'ORGANIC_FOOD':
        return 'Déchet organique';
      case 'NON_ORGANIC':
        return 'Déchet recyclable non organique';
      case 'OTHER':
        return 'Autre / non recyclable';
      default:
        return this.analysisResult.predictedType;
    }
  }

  get readableTreatment(): string {
    if (!this.analysisResult) return '';

    switch (this.analysisResult.recommendedTreatment) {
      case 'COMPOSTING':
        return 'Compostage';
      case 'SECONDARY_RECYCLING':
        return 'Recyclage secondaire';
      case 'PARTIAL_REJECTION':
        return 'Rejet partiel / vérification manuelle';
      default:
        return this.analysisResult.recommendedTreatment;
    }
  }
}