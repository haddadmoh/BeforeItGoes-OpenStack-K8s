import { CommonModule } from '@angular/common';
import { Component, EventEmitter, Input, Output } from '@angular/core';

import { ChatAutocompleteSuggestionDto } from '../../../core/models/chat.model';

type HighlightSegment = {
  text: string;
  match: boolean;
};

@Component({
  selector: 'app-autocomplete-dropdown',
  imports: [CommonModule],
  templateUrl: './autocomplete-dropdown.component.html',
  styleUrl: './autocomplete-dropdown.component.scss',
})
export class AutocompleteDropdownComponent {
  @Input() suggestions: ChatAutocompleteSuggestionDto[] = [];
  @Input() query = '';
  @Input() activeIndex = -1;
  @Output() suggestionSelected = new EventEmitter<ChatAutocompleteSuggestionDto>();
  @Output() activeIndexChange = new EventEmitter<number>();

  trackSuggestion(_: number, suggestion: ChatAutocompleteSuggestionDto): string {
    return `${suggestion.type}:${suggestion.text}`;
  }

  selectSuggestion(suggestion: ChatAutocompleteSuggestionDto, event?: Event): void {
    event?.preventDefault();
    this.suggestionSelected.emit(suggestion);
  }

  setActiveIndex(index: number): void {
    this.activeIndexChange.emit(index);
  }

  highlightSegments(text: string): HighlightSegment[] {
    const trimmedQuery = this.query.trim().toLowerCase();
    if (!trimmedQuery) {
      return [{ text, match: false }];
    }

    const normalizedText = text.toLowerCase();
    const matchIndex = normalizedText.indexOf(trimmedQuery);
    if (matchIndex === -1) {
      return [{ text, match: false }];
    }

    const segments: HighlightSegment[] = [];
    if (matchIndex > 0) {
      segments.push({ text: text.slice(0, matchIndex), match: false });
    }

    segments.push({
      text: text.slice(matchIndex, matchIndex + trimmedQuery.length),
      match: true,
    });

    if (matchIndex + trimmedQuery.length < text.length) {
      segments.push({
        text: text.slice(matchIndex + trimmedQuery.length),
        match: false,
      });
    }

    return segments;
  }
}
