import { CommonModule } from '@angular/common';
import { takeUntilDestroyed } from '@angular/core/rxjs-interop';
import {
  AfterViewInit,
  Component,
  DestroyRef,
  ElementRef,
  EventEmitter,
  Input,
  Output,
  ViewChild,
  computed,
  inject,
  signal,
} from '@angular/core';
import { Subject, of } from 'rxjs';
import { debounceTime, finalize, switchMap } from 'rxjs/operators';

import { ChatAutocompleteSuggestionDto } from '../../../core/models/chat.model';
import { ChatService } from '../../../core/services/chat.service';
import { AutocompleteDropdownComponent } from '../autocomplete-dropdown/autocomplete-dropdown.component';
import { SuggestionPillsComponent } from '../suggestion-pills/suggestion-pills.component';

const MIN_TEXTAREA_HEIGHT = 52;
const MAX_TEXTAREA_HEIGHT = 80;

@Component({
  selector: 'app-chat-input',
  imports: [CommonModule, AutocompleteDropdownComponent, SuggestionPillsComponent],
  templateUrl: './chat-input.component.html',
  styleUrl: './chat-input.component.scss',
})
export class ChatInputComponent implements AfterViewInit {
  private readonly chatService = inject(ChatService);
  private readonly destroyRef = inject(DestroyRef);
  private readonly query$ = new Subject<string>();

  @ViewChild('textarea') private readonly textarea?: ElementRef<HTMLTextAreaElement>;

  @Input() value = '';
  @Input() disabled = false;
  @Input() placeholder = 'Ask about profile, donations, reclamations, recycling, subscriptions, or events...';
  @Input() starterSuggestions: ChatAutocompleteSuggestionDto[] = [];
  @Output() valueChange = new EventEmitter<string>();
  @Output() submitted = new EventEmitter<void>();

  readonly suggestions = signal<ChatAutocompleteSuggestionDto[]>([]);
  readonly isLoading = signal(false);
  readonly activeIndex = signal(-1);
  readonly showDropdown = computed(() => this.suggestions().length > 0 && this.value.trim().length > 0);

  constructor() {
    this.query$
      .pipe(
        debounceTime(300),
        switchMap((query) => {
          const trimmedQuery = query.trim();
          if (!trimmedQuery) {
            this.suggestions.set([]);
            this.activeIndex.set(-1);
            return of<ChatAutocompleteSuggestionDto[]>([]);
          }

          this.isLoading.set(true);
          return this.chatService.suggestPrompts(trimmedQuery, 5).pipe(
            finalize(() => this.isLoading.set(false)),
          );
        }),
        takeUntilDestroyed(this.destroyRef),
      )
      .subscribe((suggestions) => {
        const filteredSuggestions = suggestions.filter((suggestion) => suggestion.text.trim().toLowerCase() !== this.value.trim().toLowerCase());
        this.suggestions.set(filteredSuggestions);
        this.activeIndex.set(filteredSuggestions.length > 0 ? 0 : -1);
      });
  }

  ngAfterViewInit(): void {
    this.resizeTextarea();
  }

  get showQuickActions(): boolean {
    return this.value.trim().length === 0 && this.starterSuggestions.length > 0;
  }

  handleInput(event: Event): void {
    const nextValue = (event.target as HTMLTextAreaElement).value;
    this.value = nextValue;
    this.valueChange.emit(nextValue);
    this.query$.next(nextValue);
    this.resizeTextarea();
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

    if (event.key === 'Escape') {
      this.clearDropdown();
      return;
    }

    if (event.key === 'Enter' && !event.shiftKey) {
      event.preventDefault();
      const activeSuggestion = suggestions[this.activeIndex()];
      if (activeSuggestion) {
        this.applySuggestion(activeSuggestion);
        return;
      }

      this.submit();
    }
  }

  applySuggestion(suggestion: ChatAutocompleteSuggestionDto): void {
    this.value = suggestion.text;
    this.valueChange.emit(suggestion.text);
    this.clearDropdown();
    this.chatService.recordPromptSelection(suggestion.text).pipe(takeUntilDestroyed(this.destroyRef)).subscribe();
    this.resizeTextarea();
  }

  setActiveIndex(index: number): void {
    this.activeIndex.set(index);
  }

  submit(): void {
    if (this.disabled || !this.value.trim()) {
      return;
    }

    this.clearDropdown();
    this.submitted.emit();
  }

  private clearDropdown(): void {
    this.suggestions.set([]);
    this.activeIndex.set(-1);
  }

  private resizeTextarea(): void {
    queueMicrotask(() => {
      const textarea = this.textarea?.nativeElement;
      if (!textarea) {
        return;
      }

      textarea.style.height = `${MIN_TEXTAREA_HEIGHT}px`;
      const nextHeight = Math.min(Math.max(textarea.scrollHeight, MIN_TEXTAREA_HEIGHT), MAX_TEXTAREA_HEIGHT);
      textarea.style.height = `${nextHeight}px`;
      textarea.style.overflowY = textarea.scrollHeight > MAX_TEXTAREA_HEIGHT ? 'auto' : 'hidden';
    });
  }
}
