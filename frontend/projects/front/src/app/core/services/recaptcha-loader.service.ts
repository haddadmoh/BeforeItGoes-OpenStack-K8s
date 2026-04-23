import { Injectable } from '@angular/core';

declare global {
  interface Window {
    grecaptcha?: Grecaptcha;
  }
}

export interface Grecaptcha {
  ready(callback: () => void): void;
  render(
    container: HTMLElement,
    parameters: {
      sitekey: string;
      callback: (token: string) => void;
      'expired-callback': () => void;
      'error-callback': () => void;
    },
  ): number;
  reset(widgetId?: number): void;
}

@Injectable({ providedIn: 'root' })
export class RecaptchaLoaderService {
  private scriptPromise: Promise<Grecaptcha> | null = null;

  loadApi(): Promise<Grecaptcha> {
    if (typeof window === 'undefined' || typeof document === 'undefined') {
      return Promise.reject(new Error('reCAPTCHA is only available in the browser.'));
    }

    if (window.grecaptcha) {
      return new Promise((resolve) => window.grecaptcha?.ready(() => resolve(window.grecaptcha as Grecaptcha)));
    }

    if (this.scriptPromise) {
      return this.scriptPromise;
    }

    this.scriptPromise = new Promise<Grecaptcha>((resolve, reject) => {
      const existingScript = document.querySelector<HTMLScriptElement>('script[data-recaptcha-script="true"]');
      if (existingScript) {
        existingScript.addEventListener('load', () => this.resolveWhenReady(resolve), { once: true });
        existingScript.addEventListener('error', () => reject(new Error('Unable to load reCAPTCHA.')), { once: true });
        return;
      }

      const script = document.createElement('script');
      script.src = 'https://www.google.com/recaptcha/api.js?render=explicit';
      script.async = true;
      script.defer = true;
      script.dataset['recaptchaScript'] = 'true';
      script.onload = () => this.resolveWhenReady(resolve);
      script.onerror = () => reject(new Error('Unable to load reCAPTCHA.'));
      document.head.appendChild(script);
    });

    return this.scriptPromise;
  }

  private resolveWhenReady(resolve: (grecaptcha: Grecaptcha) => void): void {
    if (!window.grecaptcha) {
      return;
    }

    window.grecaptcha.ready(() => resolve(window.grecaptcha as Grecaptcha));
  }
}
