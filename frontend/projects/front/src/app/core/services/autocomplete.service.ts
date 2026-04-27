import { HttpClient } from '@angular/common/http';
import { Injectable, inject } from '@angular/core';
import { Observable, of } from 'rxjs';
import { catchError, map, tap } from 'rxjs/operators';
import { Router } from '@angular/router';

import { environment } from '../../../environments/environment';
import { AutocompleteRequestDto, AutocompleteSelectionRequestDto } from '../models/autocomplete.model';
import { AuthService } from './auth.service';

const CACHE_TTL_MS = 2 * 60 * 1000;

type CachedSuggestions = {
  expiresAt: number;
  suggestions: string[];
};

@Injectable({ providedIn: 'root' })
export class AutocompleteService {
  private readonly http = inject(HttpClient);
  private readonly authService = inject(AuthService);
  private readonly router = inject(Router);
  private readonly autocompleteUrl = `${environment.apiBaseUrl}/api/assistant/autocomplete`;
  private readonly selectionUrl = `${environment.apiBaseUrl}/api/assistant/autocomplete/select`;
  private readonly cache = new Map<string, CachedSuggestions>();

  suggest(text: string, context?: string | null, limit = 5): Observable<string[]> {
    const trimmedText = text.trim();
    if (trimmedText.length < 2) {
      return of([]);
    }

    const payload: AutocompleteRequestDto = {
      query: trimmedText,
      context: context?.trim() || null,
      currentRoute: this.getCurrentRoute(),
      userRole: this.getUserRole(),
      locale: this.getLocale(),
      limit,
    };

    const cacheKey = this.buildCacheKey(payload);
    const cachedValue = this.cache.get(cacheKey);
    if (cachedValue && cachedValue.expiresAt > Date.now()) {
      return of(cachedValue.suggestions);
    }

    return this.http.post<string[] | { suggestions?: string[] }>(this.autocompleteUrl, payload).pipe(
      map((response) => Array.isArray(response) ? response : response.suggestions ?? []),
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
      query: trimmedText,
      context: context?.trim() || null,
      currentRoute: this.getCurrentRoute(),
      userRole: this.getUserRole(),
      locale: this.getLocale(),
    };

    return this.http.post<void>(this.selectionUrl, payload).pipe(
      tap(() => this.invalidateCacheForContext(payload.context)),
      catchError(() => of(void 0)),
    );
  }

  private buildCacheKey(payload: AutocompleteRequestDto): string {
    return [
      payload.userRole ?? 'guest',
      payload.currentRoute ?? '/home',
      payload.context ?? 'global',
      payload.limit ?? 5,
      payload.query.toLowerCase(),
    ].join('::');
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
