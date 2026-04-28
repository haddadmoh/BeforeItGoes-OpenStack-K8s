import { ChangeDetectorRef, OnDestroy, Pipe, PipeTransform, inject } from '@angular/core';
import { Subscription } from 'rxjs';

import { SupportedLanguage, TranslationService } from '../../core/services/translation.service';

@Pipe({
  name: 'uiTranslate',
  standalone: true,
  pure: false,
})
export class UiTranslatePipe implements PipeTransform, OnDestroy {
  private readonly changeDetectorRef = inject(ChangeDetectorRef);
  private readonly translationService = inject(TranslationService);
  private translationSubscription: Subscription | null = null;
  private lastValue = '';
  private lastLanguage: SupportedLanguage | null = null;
  private translatedValue = '';

  transform(value: string | null | undefined): string {
    const nextValue = value ?? '';
    const currentLanguage = this.translationService.currentLang();
    this.translationService.languageVersion();

    if (!nextValue) {
      return '';
    }

    if (currentLanguage === 'en' || nextValue.trim().length > 300) {
      this.lastValue = nextValue;
      this.lastLanguage = currentLanguage;
      this.translatedValue = nextValue;
      return nextValue;
    }

    if (nextValue !== this.lastValue || currentLanguage !== this.lastLanguage) {
      this.lastValue = nextValue;
      this.lastLanguage = currentLanguage;
      this.translatedValue = nextValue;
      this.translationSubscription?.unsubscribe();
      this.translationSubscription = this.translationService.translate(nextValue, currentLanguage).subscribe((translated) => {
        if (this.lastValue !== nextValue || this.lastLanguage !== currentLanguage) {
          return;
        }

        this.translatedValue = translated;
        this.changeDetectorRef.markForCheck();
      });
    }

    return this.translatedValue || nextValue;
  }

  ngOnDestroy(): void {
    this.translationSubscription?.unsubscribe();
  }
}
