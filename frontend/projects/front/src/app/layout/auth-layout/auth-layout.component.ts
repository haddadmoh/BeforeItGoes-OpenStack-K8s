import { DOCUMENT } from '@angular/common';
import { Component, DestroyRef, RendererFactory2, inject } from '@angular/core';
import { RouterOutlet } from '@angular/router';
import { ChatWidgetComponent } from '../../shared/components/chat-widget/chat-widget.component';

@Component({
  selector: 'app-auth-layout',
  imports: [RouterOutlet, ChatWidgetComponent],
  templateUrl: './auth-layout.component.html',
  styleUrl: './auth-layout.component.scss',
})
export class AuthLayoutComponent {
  private readonly document = inject(DOCUMENT);
  private readonly renderer = inject(RendererFactory2).createRenderer(null, null);
  private readonly destroyRef = inject(DestroyRef);

  constructor() {
    this.renderer.addClass(this.document.documentElement, 'auth-layout-active');
    this.renderer.addClass(this.document.body, 'auth-layout-active');

    this.destroyRef.onDestroy(() => {
      this.renderer.removeClass(this.document.documentElement, 'auth-layout-active');
      this.renderer.removeClass(this.document.body, 'auth-layout-active');
    });
  }
}
