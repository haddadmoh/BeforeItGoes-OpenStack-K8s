import { CommonModule } from '@angular/common';
import { HttpErrorResponse } from '@angular/common/http';
import { takeUntilDestroyed } from '@angular/core/rxjs-interop';
import {
  ChangeDetectionStrategy,
  Component,
  DestroyRef,
  EventEmitter,
  Input,
  Output,
  computed,
  forwardRef,
  inject,
  signal,
} from '@angular/core';
import { ControlValueAccessor, FormsModule, NG_VALUE_ACCESSOR } from '@angular/forms';
import { Subject, of } from 'rxjs';
import { debounceTime, finalize, switchMap } from 'rxjs/operators';

import { AutocompleteService } from '../../../core/services/autocomplete.service';

type HighlightSegment = {
  text: string;
  isMatch: boolean;
};

let autocompleteFieldSequence = 0;

@Component({
  selector: 'app-autocomplete-input',
  imports: [CommonModule, FormsModule],
  templateUrl: './autocomplete-input.component.html',
  styleUrl: './autocomplete-input.component.scss',
  changeDetection: ChangeDetectionStrategy.OnPush,
  providers: [
    {
      provide: NG_VALUE_ACCESSOR,
      useExisting: forwardRef(() => AutocompleteInputComponent),
      multi: true,
    },
  ],
})
export class AutocompleteInputComponent implements ControlValueAccessor {
  private readonly autocompleteService = inject(AutocompleteService);
  private readonly destroyRef = inject(DestroyRef);
  private readonly searchInput$ = new Subject<string>();

  @Input() inputId = '';
  @Input() inputType: 'text' | 'email' | 'search' = 'text';
  @Input() placeholder = '';
  @Input() rows = 4;
  @Input() multiline = false;
  @Input() disabled = false;
  @Input() maxlength: number | null = null;
  @Input() context: string | null = null;
  @Input() inputClass = '';
  @Input() suggestionLimit = 5;
  @Input() spellcheck = false;
  @Input() enableSuggestions = false;
  @Input() browserAutocomplete = 'random123';
  @Output() suggestionSelected = new EventEmitter<string>();
  @Output() enterPressed = new EventEmitter<KeyboardEvent>();

  readonly value = signal('');
  readonly suggestions = signal<string[]>([]);
  readonly activeIndex = signal(-1);
  readonly isLoading = signal(false);
  readonly errorMessage = signal('');
  readonly isDropdownOpen = computed(() => this.suggestions().length > 0);
  readonly inputName = computed(() => `${this.fieldToken}_name`);

  private onChange: (value: string) => void = () => {};
  private onTouched: () => void = () => {};
  private readonly fieldToken = `fld_${++autocompleteFieldSequence}_${Math.random().toString(36).slice(2, 8)}`;

  constructor() {
    this.searchInput$
      .pipe(
        debounceTime(300),
        switchMap((query) => {
          if (!this.enableSuggestions) {
            this.isLoading.set(false);
            this.suggestions.set([]);
            this.activeIndex.set(-1);
            return of<string[]>([]);
          }

          const trimmedQuery = query.trim();
          if (trimmedQuery.length < 2) {
            this.isLoading.set(false);
            this.suggestions.set([]);
            this.activeIndex.set(-1);
            return of<string[]>([]);
          }

          this.isLoading.set(true);
          this.errorMessage.set('');

          return this.autocompleteService.suggest(trimmedQuery, this.context, this.suggestionLimit).pipe(
            finalize(() => this.isLoading.set(false)),
          );
        }),
        takeUntilDestroyed(this.destroyRef),
      )
      .subscribe({
        next: (suggestions) => {
          const normalizedValue = this.value().trim().toLowerCase();
          const filteredSuggestions = suggestions.filter((suggestion) => suggestion.trim().toLowerCase() !== normalizedValue);
          this.suggestions.set(filteredSuggestions);
          this.activeIndex.set(filteredSuggestions.length > 0 ? 0 : -1);
        },
        error: (error: unknown) => {
          this.suggestions.set([]);
          this.activeIndex.set(-1);
          this.errorMessage.set(this.extractErrorMessage(error));
        },
      });
  }

  writeValue(value: string | null): void {
    this.value.set(value ?? '');
  }

  registerOnChange(fn: (value: string) => void): void {
    this.onChange = fn;
  }

  registerOnTouched(fn: () => void): void {
    this.onTouched = fn;
  }

  setDisabledState(isDisabled: boolean): void {
    this.disabled = isDisabled;
  }

  handleInput(event: Event): void {
    const target = event.target as HTMLInputElement | HTMLTextAreaElement;
    const nextValue = target.value;
    this.value.set(nextValue);
    this.onChange(nextValue);
    if (!this.enableSuggestions) {
      this.suggestions.set([]);
      this.activeIndex.set(-1);
      return;
    }

    this.searchInput$.next(nextValue);
  }

  handleFocus(): void {
    if (!this.enableSuggestions) {
      this.suggestions.set([]);
      this.activeIndex.set(-1);
      return;
    }

    const currentValue = this.value().trim();
    if (currentValue.length >= 2) {
      this.searchInput$.next(currentValue);
    }
  }

  handleBlur(): void {
    this.onTouched();
    window.setTimeout(() => {
      this.suggestions.set([]);
      this.activeIndex.set(-1);
    }, 140);
  }

  handleKeydown(event: KeyboardEvent): void {
    const suggestions = this.suggestions();
    if (event.key === 'ArrowDown' && suggestions.length > 0) {
      event.preventDefault();
      this.activeIndex.set((this.activeIndex() + 1) % suggestions.length);
      return;
    }

    if (event.key === 'ArrowUp' && suggestions.length > 0) {
      event.preventDefault();
      this.activeIndex.set((this.activeIndex() - 1 + suggestions.length) % suggestions.length);
      return;
    }

    if (event.key === 'Enter') {
      if (event.shiftKey) {
        return;
      }

      const activeSuggestion = suggestions[this.activeIndex()];
      if (activeSuggestion) {
        event.preventDefault();
        this.applySuggestion(activeSuggestion);
        return;
      }

      this.enterPressed.emit(event);
      return;
    }

    if (event.key === 'Escape') {
      this.suggestions.set([]);
      this.activeIndex.set(-1);
    }
  }

  applySuggestion(suggestion: string): void {
    if (!this.enableSuggestions) {
      return;
    }

    this.value.set(suggestion);
    this.onChange(suggestion);
    this.onTouched();
    this.suggestions.set([]);
    this.activeIndex.set(-1);
    this.suggestionSelected.emit(suggestion);
    this.autocompleteService.recordSelection(suggestion, this.context).pipe(takeUntilDestroyed(this.destroyRef)).subscribe();
  }

  setActiveIndex(index: number): void {
    this.activeIndex.set(index);
  }

  getHighlightSegments(suggestion: string): HighlightSegment[] {
    const query = this.value().trim();
    if (!query) {
      return [{ text: suggestion, isMatch: false }];
    }

    const lowerSuggestion = suggestion.toLowerCase();
    const lowerQuery = query.toLowerCase();
    const matchIndex = lowerSuggestion.indexOf(lowerQuery);

    if (matchIndex === -1) {
      return [{ text: suggestion, isMatch: false }];
    }

    const segments: HighlightSegment[] = [];
    if (matchIndex > 0) {
      segments.push({ text: suggestion.slice(0, matchIndex), isMatch: false });
    }

    segments.push({
      text: suggestion.slice(matchIndex, matchIndex + query.length),
      isMatch: true,
    });

    if (matchIndex + query.length < suggestion.length) {
      segments.push({
        text: suggestion.slice(matchIndex + query.length),
        isMatch: false,
      });
    }

    return segments;
  }

  trackSuggestion(_: number, suggestion: string): string {
    return suggestion;
  }

  private extractErrorMessage(error: unknown): string {
    if (!(error instanceof HttpErrorResponse)) {
      return '';
    }

    if (typeof error.error?.detail === 'string') {
      return error.error.detail;
    }

    if (typeof error.error?.message === 'string') {
      return error.error.message;
    }

    return '';
  }
}
