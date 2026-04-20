import { AfterViewInit, DestroyRef, Directive, effect, inject } from '@angular/core';

import { TranslationService } from '../../core/services/translation.service';

@Directive({
  selector: '[appAutoTranslate]',
  standalone: true,
})
export class AutoTranslateDirective implements AfterViewInit {
  private readonly destroyRef = inject(DestroyRef);
  private readonly translationService = inject(TranslationService);

  constructor() {
    effect(() => {
      this.translationService.currentLang();
      this.translationService.languageVersion();
    });

    this.destroyRef.onDestroy(() => {
      // Intentionally empty: directive is a safe compatibility stub.
    });
  }

  ngAfterViewInit(): void {}
}
