import { Injectable, inject } from '@angular/core';
import { HttpClient } from '@angular/common/http';
import { Observable, of } from 'rxjs';
import { catchError, map } from 'rxjs/operators';
import { Router } from '@angular/router';

import { environment } from '../../../environments/environment';
import {
  ChatAutocompleteRequestDto,
  ChatAutocompleteResponseDto,
  ChatAutocompleteSuggestionDto,
  ChatRequestDto,
  ChatResponseDto,
  ChatRouteSuggestionsResponseDto,
  ChatSuggestionDto,
} from '../models/chat.model';
import { AuthService } from './auth.service';

@Injectable({ providedIn: 'root' })
export class ChatService {
  private readonly http = inject(HttpClient);
  private readonly authService = inject(AuthService);
  private readonly router = inject(Router);
  private readonly assistantBaseUrl = `${environment.apiBaseUrl}/api/assistant`;
  private readonly chatUrl = `${this.assistantBaseUrl}/chat`;
  private readonly chatAutocompleteUrl = `${this.assistantBaseUrl}/autocomplete`;
  private readonly chatAutocompleteSelectionUrl = `${this.assistantBaseUrl}/autocomplete/select`;
  private readonly routeSuggestionsUrl = `${this.assistantBaseUrl}/route-suggestions`;

  sendMessage(payload: ChatRequestDto): Observable<ChatResponseDto> {
    return this.http.post<ChatResponseDto>(this.chatUrl, {
      message: payload.message,
      history: payload.history.map((message) => ({
        role: message.role,
        content: message.content,
      })),
      currentRoute: this.getCurrentRoute(),
      userRole: this.getUserRole(),
      locale: this.getLocale(),
    });
  }

  suggestPrompts(text: string, limit = 6): Observable<ChatAutocompleteSuggestionDto[]> {
    const trimmedText = text.trim();
    if (trimmedText.length < 1) {
      return of([]);
    }

    const payload: ChatAutocompleteRequestDto = {
      query: trimmedText,
      currentRoute: this.getCurrentRoute(),
      userRole: this.getUserRole(),
      locale: this.getLocale(),
      limit,
    };

    return this.http.post<ChatAutocompleteResponseDto>(this.chatAutocompleteUrl, payload).pipe(
      map((response) => this.mapAutocompleteSuggestions(response.suggestions)),
      catchError(() => of([])),
    );
  }

  recordPromptSelection(text: string): Observable<void> {
    const trimmedText = text.trim();
    if (!trimmedText) {
      return of(void 0);
    }

    return this.http.post<void>(this.chatAutocompleteSelectionUrl, {
      query: trimmedText,
      currentRoute: this.getCurrentRoute(),
      userRole: this.getUserRole(),
      locale: this.getLocale(),
    }).pipe(
      catchError(() => of(void 0)),
    );
  }

  getRouteSuggestions(message = '', limit = 4): Observable<ChatSuggestionDto[]> {
    return this.http.post<ChatRouteSuggestionsResponseDto>(this.routeSuggestionsUrl, {
      message,
      currentRoute: this.getCurrentRoute(),
      userRole: this.getUserRole(),
      locale: this.getLocale(),
      limit,
    }).pipe(
      map((response) => response.routes ?? []),
      catchError(() => of([])),
    );
  }

  private mapAutocompleteSuggestions(suggestions: string[]): ChatAutocompleteSuggestionDto[] {
    return (suggestions ?? []).map((text, index) => ({
      text,
      type: this.inferSuggestionType(text),
      score: Math.max(0.5, 1 - index * 0.08),
    }));
  }

  private inferSuggestionType(text: string): ChatAutocompleteSuggestionDto['type'] {
    const normalized = text.trim().toLowerCase();
    if (normalized.startsWith('where ') || normalized.startsWith('how ') || normalized.startsWith('what ')) {
      return 'question';
    }

    if (
      normalized.startsWith('reset') ||
      normalized.startsWith('change') ||
      normalized.startsWith('update') ||
      normalized.startsWith('create') ||
      normalized.startsWith('open') ||
      normalized.startsWith('faire') ||
      normalized.startsWith('creer') ||
      normalized.startsWith('modifier')
    ) {
      return 'action';
    }

    if (normalized.includes('profile') || normalized.includes('marketplace') || normalized.includes('recycling')) {
      return 'object';
    }

    return 'phrase';
  }

  private getCurrentRoute(): string {
    return this.router.url || '/home';
  }

  private getUserRole(): string | null {
    return this.authService.currentRole();
  }

  private getLocale(): string {
    if (typeof navigator === 'undefined' || !navigator.language) {
      return 'en';
    }

    return navigator.language;
  }
}
