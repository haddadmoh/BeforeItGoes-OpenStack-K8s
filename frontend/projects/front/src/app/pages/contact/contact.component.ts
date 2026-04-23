import { CommonModule } from '@angular/common';
import { Component, ElementRef, OnInit, inject } from '@angular/core';
import { FormBuilder, ReactiveFormsModule, Validators } from '@angular/forms';

import { TranslationService } from '../../core/services/translation.service';
import { AutocompleteInputComponent } from '../../shared/components/autocomplete-input/autocomplete-input.component';

@Component({
  selector: 'app-contact',
  imports: [CommonModule, ReactiveFormsModule, AutocompleteInputComponent],
  templateUrl: './contact.component.html',
  styleUrl: './contact.component.scss',
})
export class ContactComponent implements OnInit {
  private readonly host = inject(ElementRef<HTMLElement>);
  private readonly formBuilder = inject(FormBuilder);
  private readonly translationService = inject(TranslationService);

  successMessage = '';

  readonly contactForm = this.formBuilder.group({
    name: ['', [Validators.required, Validators.maxLength(120)]],
    email: ['', [Validators.required, Validators.email, Validators.maxLength(190)]],
    message: ['', [Validators.required, Validators.maxLength(1500)]],
  });

  ngOnInit(): void {
    this.translatePage();
  }

  submit(): void {
    if (this.contactForm.invalid) {
      this.contactForm.markAllAsTouched();
      return;
    }

    this.successMessage = 'Your message is ready. Hook this form to your preferred support workflow when the backend endpoint is available.';
    this.contactForm.reset();
  }

  private translatePage(): void {
    globalThis.setTimeout(() => this.translationService.translatePage(this.host.nativeElement), 200);
  }
}
