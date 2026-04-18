import { CommonModule } from '@angular/common';
import { Component, EventEmitter, Input, Output } from '@angular/core';

import { ChatAutocompleteSuggestionDto } from '../../../core/models/chat.model';

@Component({
  selector: 'app-suggestion-pills',
  imports: [CommonModule],
  templateUrl: './suggestion-pills.component.html',
  styleUrl: './suggestion-pills.component.scss',
})
export class SuggestionPillsComponent {
  @Input() suggestions: ChatAutocompleteSuggestionDto[] = [];
  @Input() disabled = false;
  @Input() compact = false;
  @Output() suggestionSelected = new EventEmitter<ChatAutocompleteSuggestionDto>();

  trackSuggestion(_: number, suggestion: ChatAutocompleteSuggestionDto): string {
    return `${suggestion.type}:${suggestion.text}`;
  }

  selectSuggestion(suggestion: ChatAutocompleteSuggestionDto): void {
    if (this.disabled) {
      return;
    }

    this.suggestionSelected.emit(suggestion);
  }
}
