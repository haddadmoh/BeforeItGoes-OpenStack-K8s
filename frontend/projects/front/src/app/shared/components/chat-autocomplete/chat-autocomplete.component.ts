import { CommonModule } from '@angular/common';
import { takeUntilDestroyed } from '@angular/core/rxjs-interop';
import { Component, DestroyRef, EventEmitter, Input, Output, inject, signal } from '@angular/core';
import { FormsModule } from '@angular/forms';
import { Subject, of } from 'rxjs';
import { debounceTime, finalize, switchMap } from 'rxjs/operators';

import { ChatAutocompleteSuggestionDto } from '../../../core/models/chat.model';
import { ChatService } from '../../../core/services/chat.service';
import { SuggestionPillsComponent } from '../suggestion-pills/suggestion-pills.component';

@Component({
  selector: 'app-chat-autocomplete',
  imports: [CommonModule, FormsModule, SuggestionPillsComponent],
  templateUrl: './chat-autocomplete.component.html',
  styleUrl: './chat-autocomplete.component.scss',
})
export class ChatAutocompleteComponent {
  private readonly chatService = inject(ChatService);
  private readonly destroyRef = inject(DestroyRef);
  private readonly query$ = new Subject<string>();

  @Input() value = '';
  @Input() disabled = false;
  @Input() placeholder = 'Ask about profile, donations, reclamations, recycling, subscriptions, or events...';
  @Input() starterSuggestions: ChatAutocompleteSuggestionDto[] = [];
  @Output() valueChange = new EventEmitter<string>();
  @Output() submitted = new EventEmitter<void>();

  readonly suggestions = signal<ChatAutocompleteSuggestionDto[]>([]);
  readonly isLoading = signal(false);

  constructor() {
    this.query$
      .pipe(
        debounceTime(220),
        switchMap((query) => {
          if (query.trim().length < 1) {
            this.suggestions.set([]);
            return of<ChatAutocompleteSuggestionDto[]>([]);
          }

          this.isLoading.set(true);
          return this.chatService.suggestPrompts(query).pipe(
            finalize(() => this.isLoading.set(false)),
          );
        }),
        takeUntilDestroyed(this.destroyRef),
      )
      .subscribe((suggestions) => {
        this.suggestions.set(suggestions);
      });
  }

  get visibleSuggestions(): ChatAutocompleteSuggestionDto[] {
    if (this.value.trim().length === 0) {
      return this.starterSuggestions;
    }

    return this.suggestions();
  }

  handleInput(event: Event): void {
    const nextValue = (event.target as HTMLTextAreaElement).value;
    this.value = nextValue;
    this.valueChange.emit(nextValue);
    this.query$.next(nextValue);
  }

  applySuggestion(suggestion: ChatAutocompleteSuggestionDto): void {
    this.value = suggestion.text;
    this.valueChange.emit(suggestion.text);
    this.suggestions.set([]);
    this.chatService.recordPromptSelection(suggestion.text).pipe(takeUntilDestroyed(this.destroyRef)).subscribe();
  }

  submit(): void {
    if (this.disabled || !this.value.trim()) {
      return;
    }

    this.submitted.emit();
  }

  handleKeydown(event: KeyboardEvent): void {
    if (event.key !== 'Enter' || event.shiftKey) {
      return;
    }

    event.preventDefault();
    this.submit();
  }
}
