import { Component, ElementRef, OnInit, inject } from '@angular/core';
import { TranslationService } from '../../core/services/translation.service';

@Component({
  selector: 'app-about',
  templateUrl: './about.component.html',
  styleUrl: './about.component.scss',
})
export class AboutComponent implements OnInit {
  private readonly host = inject(ElementRef<HTMLElement>);
  private readonly translationService = inject(TranslationService);

  ngOnInit(): void {
    this.translatePage();
  }

  private translatePage(): void {
    globalThis.setTimeout(() => this.translationService.translatePage(this.host.nativeElement), 200);
  }
}
