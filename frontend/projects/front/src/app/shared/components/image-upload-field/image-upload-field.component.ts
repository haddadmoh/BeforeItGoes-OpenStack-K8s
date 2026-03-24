import { CommonModule } from '@angular/common';
import { Component, ElementRef, EventEmitter, Input, Output, ViewChild } from '@angular/core';

@Component({
  selector: 'app-image-upload-field',
  imports: [CommonModule],
  templateUrl: './image-upload-field.component.html',
  styleUrl: './image-upload-field.component.scss',
})
export class ImageUploadFieldComponent {
  @ViewChild('fileInput') private readonly fileInput?: ElementRef<HTMLInputElement>;

  @Input() label = 'Store Photo';
  @Input() hint = 'Upload a JPG, PNG or WEBP image.';
  @Input() previewUrl: string | null = null;
  @Input() previewAlt = 'Selected image preview';
  @Input() emptyTitle = 'Drag and drop an image here';
  @Input() emptyDescription = 'or click to choose a file from your device';
  @Input() buttonLabel = 'Choose image';
  @Input() isBusy = false;

  @Output() fileSelected = new EventEmitter<File | null>();

  isDragging = false;

  openFilePicker(): void {
    if (this.isBusy) {
      return;
    }

    this.fileInput?.nativeElement.click();
  }

  handleFileInput(event: Event): void {
    const input = event.target as HTMLInputElement;
    const file = input.files?.[0] ?? null;
    this.fileSelected.emit(file);
    input.value = '';
  }

  handleDragOver(event: DragEvent): void {
    event.preventDefault();
    if (!this.isBusy) {
      this.isDragging = true;
    }
  }

  handleDragLeave(event: DragEvent): void {
    event.preventDefault();
    this.isDragging = false;
  }

  handleDrop(event: DragEvent): void {
    event.preventDefault();
    this.isDragging = false;

    if (this.isBusy) {
      return;
    }

    const file = event.dataTransfer?.files?.[0] ?? null;
    this.fileSelected.emit(file);
  }

  clearSelection(): void {
    if (this.isBusy) {
      return;
    }

    this.fileSelected.emit(null);
  }
}
