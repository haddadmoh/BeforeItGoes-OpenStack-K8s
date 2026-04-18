import { HttpClient } from '@angular/common/http';
import { Injectable, inject } from '@angular/core';
import { Observable, of } from 'rxjs';
import { catchError, tap } from 'rxjs/operators';

import { environment } from '../../../environments/environment';
import { AutocompleteRequestDto, AutocompleteSelectionRequestDto } from '../models/autocomplete.model';
import { AuthService } from './auth.service';

const ANONYMOUS_STORAGE_KEY = 'beforeitgoes.front.autocomplete.user';
const CACHE_TTL_MS = 2 * 60 * 1000;

type CachedSuggestions = {
  expiresAt: number;
  suggestions: string[];
};

@Injectable({ providedIn: 'root' })
export class AutocompleteService {
  private readonly http = inject(HttpClient);
  private readonly authService = inject(AuthService);
  private readonly autocompleteUrl = `${environment.aiApiBaseUrl}/autocomplete`;
  private readonly selectionUrl = `${environment.aiApiBaseUrl}/autocomplete/select`;
  private readonly cache = new Map<string, CachedSuggestions>();

  suggest(text: string, context?: string | null, limit = 5): Observable<string[]> {
    const trimmedText = text.trim();
    if (trimmedText.length < 2) {
      return of([]);
    }

    const payload: AutocompleteRequestDto = {
      text: trimmedText,
      user_id: this.getUserId(),
      context: context?.trim() || null,
      limit,
    };

    const cacheKey = this.buildCacheKey(payload);
    const cachedValue = this.cache.get(cacheKey);
    if (cachedValue && cachedValue.expiresAt > Date.now()) {
      return of(cachedValue.suggestions);
    }

    return this.http.post<string[]>(this.autocompleteUrl, payload).pipe(
      tap((suggestions) => {
        this.cache.set(cacheKey, {
          suggestions,
          expiresAt: Date.now() + CACHE_TTL_MS,
        });
      }),
      catchError(() => of([])),
    );
  }

  recordSelection(text: string, context?: string | null): Observable<void> {
    const trimmedText = text.trim();
    if (!trimmedText) {
      return of(void 0);
    }

    const payload: AutocompleteSelectionRequestDto = {
      text: trimmedText,
      user_id: this.getUserId(),
      context: context?.trim() || null,
    };

    return this.http.post<void>(this.selectionUrl, payload).pipe(
      tap(() => this.invalidateCacheForContext(payload.context)),
      catchError(() => of(void 0)),
    );
  }

  private getUserId(): string {
    const sessionUserId = this.authService.session()?.userId;
    if (sessionUserId) {
      return String(sessionUserId);
    }

    if (typeof localStorage === 'undefined') {
      return 'guest-user';
    }

    const existing = localStorage.getItem(ANONYMOUS_STORAGE_KEY);
    if (existing) {
      return existing;
    }

    const generated = `guest-${globalThis.crypto?.randomUUID?.() ?? Math.random().toString(36).slice(2)}`;
    localStorage.setItem(ANONYMOUS_STORAGE_KEY, generated);
    return generated;
  }

  private buildCacheKey(payload: AutocompleteRequestDto): string {
    return [payload.user_id, payload.context ?? 'global', payload.limit ?? 5, payload.text.toLowerCase()].join('::');
  }

  private invalidateCacheForContext(context?: string | null): void {
    if (!context) {
      this.cache.clear();
      return;
    }

    for (const key of this.cache.keys()) {
      if (key.includes(`::${context}::`)) {
        this.cache.delete(key);
      }
    }
  }
}
