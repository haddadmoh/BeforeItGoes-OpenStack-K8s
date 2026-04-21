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

    this.wasteAiService.analyze(this.selectedFile).subscribe({
      next: (res: AiWasteResponse) => {
        this.analysisResult = res;
        this.loading = false;
      },
      error: () => {
        this.errorMessage = "Erreur lors de l’analyse";
        this.loading = false;
      }
    });
  }

  get confidencePercent(): string {
    if (!this.analysisResult) return '0%';
    return `${Math.round(this.analysisResult.confidence * 100)}%`;
  }
}