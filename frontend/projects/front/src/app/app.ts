import { AfterViewInit, Component, DestroyRef, effect, inject } from '@angular/core';
import { NavigationEnd, Router, RouterOutlet } from '@angular/router';
import { takeUntilDestroyed } from '@angular/core/rxjs-interop';
import { filter } from 'rxjs/operators';

import { TranslationService } from './core/services/translation.service';

@Component({
  selector: 'app-root',
  imports: [RouterOutlet],
  templateUrl: './app.html',
  styleUrl: './app.scss',
})
export class App implements AfterViewInit {
  private readonly router = inject(Router);
  private readonly destroyRef = inject(DestroyRef);
  private readonly translationService = inject(TranslationService);
  private viewInitialized = false;

  constructor() {
    this.router.events
      .pipe(
        filter((event): event is NavigationEnd => event instanceof NavigationEnd),
        takeUntilDestroyed(this.destroyRef),
      )
      .subscribe(() => {
        globalThis.setTimeout(() => this.translationService.translatePage(), 200);
      });

    effect(() => {
      this.translationService.languageVersion();

      if (!this.viewInitialized) {
        return;
      }

      globalThis.setTimeout(() => this.translationService.translatePage(), 200);
    });
  }

  ngAfterViewInit(): void {
    this.viewInitialized = true;
    globalThis.setTimeout(() => this.translationService.translatePage(), 200);
  }
}
