import { CommonModule } from '@angular/common';
import { AfterViewInit, Component, ElementRef, EventEmitter, Input, OnDestroy, Output, ViewChild } from '@angular/core';

type CameraState = 'requesting' | 'ready' | 'captured' | 'denied' | 'unavailable' | 'unsupported' | 'error';

@Component({
  selector: 'app-face-capture',
  standalone: true,
  imports: [CommonModule],
  templateUrl: './face-capture.component.html',
  styleUrl: './face-capture.component.scss',
})
export class FaceCaptureComponent implements AfterViewInit, OnDestroy {
  @ViewChild('videoElement') private readonly videoElement?: ElementRef<HTMLVideoElement>;
  @ViewChild('canvasElement') private readonly canvasElement?: ElementRef<HTMLCanvasElement>;

  @Input() eyebrow = 'Face ID';
  @Input() title = 'Use Face ID';
  @Input() description = 'Center your face in the frame, then capture a clear image.';
  @Input() helperText = 'You can still use your password anytime.';
  @Input() submitLabel = 'Continue';
  @Input() busy = false;
  @Input() errorMessage = '';
  @Input() successMessage = '';
  @Input() alternateActionLabel = 'Cancel';

  @Output() submitted = new EventEmitter<string>();
  @Output() cancelled = new EventEmitter<void>();

  cameraState: CameraState = 'requesting';
  stateMessage = 'Requesting access to your camera...';
  capturedImage = '';

  private mediaStream: MediaStream | null = null;

  get isCameraReady(): boolean {
    return this.cameraState === 'ready';
  }

  get isCaptureReady(): boolean {
    return this.cameraState === 'captured';
  }

  get canRetry(): boolean {
    return this.cameraState === 'denied' || this.cameraState === 'unavailable' || this.cameraState === 'unsupported' || this.cameraState === 'error';
  }

  ngAfterViewInit(): void {
    void this.startCamera();
  }

  ngOnDestroy(): void {
    this.stopCamera();
  }

  async startCamera(): Promise<void> {
    this.stopCamera();
    this.capturedImage = '';

    if (typeof window === 'undefined' || typeof navigator === 'undefined' || !navigator.mediaDevices?.getUserMedia) {
      this.cameraState = 'unsupported';
      this.stateMessage = 'This browser cannot access a camera for Face ID.';
      return;
    }

    if (!window.isSecureContext && !this.isLocalHost()) {
      this.cameraState = 'unsupported';
      this.stateMessage = 'Camera access requires a secure browser context such as HTTPS or localhost.';
      return;
    }

    this.cameraState = 'requesting';
    this.stateMessage = 'Requesting access to your camera...';

    try {
      const stream = await navigator.mediaDevices.getUserMedia({
        audio: false,
        video: {
          facingMode: 'user',
          width: { ideal: 1280 },
          height: { ideal: 720 },
        },
      });

      this.mediaStream = stream;

      const video = this.videoElement?.nativeElement;
      if (!video) {
        this.cameraState = 'error';
        this.stateMessage = 'The camera preview could not be started.';
        return;
      }

      video.srcObject = stream;
      video.muted = true;
      video.playsInline = true;
      await video.play();

      this.cameraState = 'ready';
      this.stateMessage = 'Align your face inside the frame and capture a clear image.';
    } catch (error) {
      this.stopCamera();

      if (error instanceof DOMException && error.name === 'NotAllowedError') {
        this.cameraState = 'denied';
        this.stateMessage = 'Camera access was denied. Allow camera access to continue with Face ID.';
        return;
      }

      if (error instanceof DOMException && (error.name === 'NotFoundError' || error.name === 'OverconstrainedError')) {
        this.cameraState = 'unavailable';
        this.stateMessage = 'No compatible camera was found on this device.';
        return;
      }

      this.cameraState = 'error';
      this.stateMessage = 'The camera could not be started. Please try again or use your password instead.';
    }
  }

  capture(): void {
    const video = this.videoElement?.nativeElement;
    const canvas = this.canvasElement?.nativeElement;

    if (!video || !canvas || !video.videoWidth || !video.videoHeight) {
      this.cameraState = 'error';
      this.stateMessage = 'The capture could not be completed. Please retry.';
      return;
    }

    canvas.width = video.videoWidth;
    canvas.height = video.videoHeight;

    const context = canvas.getContext('2d');
    if (!context) {
      this.cameraState = 'error';
      this.stateMessage = 'The capture could not be completed. Please retry.';
      return;
    }

    context.drawImage(video, 0, 0, canvas.width, canvas.height);
    this.capturedImage = canvas.toDataURL('image/jpeg', 0.92);
    this.cameraState = 'captured';
    this.stateMessage = 'Review the capture and continue when you are ready.';
    this.stopCamera();
  }

  retake(): void {
    void this.startCamera();
  }

  submit(): void {
    if (!this.capturedImage || this.busy) {
      return;
    }

    this.submitted.emit(this.extractBase64Payload(this.capturedImage));
  }

  cancel(): void {
    this.stopCamera();
    this.cancelled.emit();
  }

  private stopCamera(): void {
    this.mediaStream?.getTracks().forEach((track) => track.stop());
    this.mediaStream = null;

    const video = this.videoElement?.nativeElement;
    if (video) {
      video.pause();
      video.srcObject = null;
    }
  }

  private extractBase64Payload(dataUrl: string): string {
    const separatorIndex = dataUrl.indexOf('base64,');
    return separatorIndex >= 0 ? dataUrl.slice(separatorIndex + 'base64,'.length) : dataUrl;
  }

  private isLocalHost(): boolean {
    if (typeof window === 'undefined') {
      return false;
    }

    const { hostname } = window.location;
    return hostname === 'localhost' || hostname === '127.0.0.1';
  }
}
