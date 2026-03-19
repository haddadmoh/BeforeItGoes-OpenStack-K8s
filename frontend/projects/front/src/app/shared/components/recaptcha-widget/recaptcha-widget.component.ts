import { CommonModule } from '@angular/common';
import {
  AfterViewInit,
  Component,
  ElementRef,
  EventEmitter,
  Input,
  OnChanges,
  Output,
  SimpleChanges,
  ViewChild,
  inject,
} from '@angular/core';

import { Grecaptcha, RecaptchaLoaderService } from '../../../core/services/recaptcha-loader.service';

@Component({
  selector: 'app-recaptcha-widget',
  imports: [CommonModule],
  templateUrl: './recaptcha-widget.component.html',
  styleUrl: './recaptcha-widget.component.scss',
})
export class RecaptchaWidgetComponent implements AfterViewInit, OnChanges {
  private readonly recaptchaLoaderService = inject(RecaptchaLoaderService);

  @Input() siteKey = '';
  @Output() tokenChange = new EventEmitter<string>();
  @ViewChild('recaptchaHost', { static: true }) private readonly recaptchaHost?: ElementRef<HTMLDivElement>;

  isLoading = false;
  loadError = '';

  private viewReady = false;
  private widgetId: number | null = null;
  private grecaptcha: Grecaptcha | null = null;

  ngAfterViewInit(): void {
    this.viewReady = true;
    this.ensureRendered();
  }

  ngOnChanges(changes: SimpleChanges): void {
    if (changes['siteKey'] && !changes['siteKey'].firstChange) {
      this.reset();
      this.widgetId = null;
      this.ensureRendered();
    }
  }

  reset(): void {
    if (this.grecaptcha && this.widgetId !== null) {
      this.grecaptcha.reset(this.widgetId);
    }

    this.tokenChange.emit('');
  }

  private ensureRendered(): void {
    if (!this.viewReady || !this.siteKey || !this.recaptchaHost || this.widgetId !== null) {
      return;
    }

    this.isLoading = true;
    this.loadError = '';

    this.recaptchaLoaderService
      .loadApi()
      .then((grecaptcha) => {
        this.grecaptcha = grecaptcha;
        if (!this.recaptchaHost || this.widgetId !== null) {
          return;
        }

        this.widgetId = grecaptcha.render(this.recaptchaHost.nativeElement, {
          sitekey: this.siteKey,
          callback: (token) => this.tokenChange.emit(token),
          'expired-callback': () => this.tokenChange.emit(''),
          'error-callback': () => {
            this.loadError = 'Unable to load the captcha challenge.';
            this.tokenChange.emit('');
          },
        });
      })
      .catch(() => {
        this.loadError = 'Unable to load the captcha challenge.';
      })
      .finally(() => {
        this.isLoading = false;
      });
  }
}
