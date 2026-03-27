import { Component, DestroyRef, inject } from '@angular/core';
import { NavigationEnd, Router, RouterOutlet } from '@angular/router';
import { filter } from 'rxjs/operators';
import { takeUntilDestroyed } from '@angular/core/rxjs-interop';

import { FrontLayoutService } from '../../core/services/front-layout.service';
import { FooterComponent } from '../footer/footer.component';
import { HeaderComponent } from '../header/header.component';
import { ToastContainerComponent } from '../../shared/components/toast-container/toast-container.component'; // ✅

@Component({
  selector: 'app-front-layout',
  imports: [HeaderComponent, FooterComponent, RouterOutlet, ToastContainerComponent], // ✅
  templateUrl: './front-layout.component.html',
  styleUrl: './front-layout.component.scss',
})
export class FrontLayoutComponent {
  private readonly router = inject(Router);
  private readonly destroyRef = inject(DestroyRef);
  readonly layoutService = inject(FrontLayoutService);

  constructor() {
    this.router.events
      .pipe(
        filter((event): event is NavigationEnd => event instanceof NavigationEnd),
        takeUntilDestroyed(this.destroyRef),
      )
      .subscribe(() => this.layoutService.closeMobileMenu());
  }
}