import { Injectable, inject } from '@angular/core';
import { HttpClient } from '@angular/common/http';
import { Observable, of } from 'rxjs';
import { catchError } from 'rxjs/operators';

import { environment } from '../../../environments/environment';
import {
  ChatAutocompleteRequestDto,
  ChatAutocompleteSuggestionDto,
  ChatRequestDto,
  ChatResponseDto,
} from '../models/chat.model';
import { AuthService } from './auth.service';

const ANONYMOUS_CHAT_USER_KEY = 'beforeitgoes.front.chat.user';

@Injectable({ providedIn: 'root' })
export class ChatService {
  private readonly http = inject(HttpClient);
  private readonly authService = inject(AuthService);
  private readonly chatUrl = `${environment.aiApiBaseUrl}/chat`;
  private readonly chatAutocompleteUrl = `${environment.aiApiBaseUrl}/chat-autocomplete`;
  private readonly chatAutocompleteSelectionUrl = `${environment.aiApiBaseUrl}/chat-autocomplete/select`;

  sendMessage(payload: ChatRequestDto): Observable<ChatResponseDto> {
    return this.http.post<ChatResponseDto>(this.chatUrl, {
      ...payload,
      user_id: this.getUserId(),
    });
  }

  suggestPrompts(text: string, limit = 6): Observable<ChatAutocompleteSuggestionDto[]> {
    const trimmedText = text.trim();
    if (trimmedText.length < 1) {
      return of([]);
    }

    const payload: ChatAutocompleteRequestDto = {
      text: trimmedText,
      user_id: this.getUserId(),
      limit,
    };

    return this.http.post<ChatAutocompleteSuggestionDto[]>(this.chatAutocompleteUrl, payload).pipe(
      catchError(() => of([])),
    );
  }

  recordPromptSelection(text: string): Observable<void> {
    const trimmedText = text.trim();
    if (!trimmedText) {
      return of(void 0);
    }

    return this.http.post<void>(this.chatAutocompleteSelectionUrl, {
      text: trimmedText,
      user_id: this.getUserId(),
    }).pipe(
      catchError(() => of(void 0)),
    );
  }

  private getUserId(): string {
    const sessionUserId = this.authService.session()?.userId;
    if (sessionUserId) {
      return String(sessionUserId);
    }

    if (typeof localStorage === 'undefined') {
      return 'guest-chat-user';
    }

    const existing = localStorage.getItem(ANONYMOUS_CHAT_USER_KEY);
    if (existing) {
      return existing;
    }

    const generated = `guest-chat-${globalThis.crypto?.randomUUID?.() ?? Math.random().toString(36).slice(2)}`;
    localStorage.setItem(ANONYMOUS_CHAT_USER_KEY, generated);
    return generated;
  }
}
