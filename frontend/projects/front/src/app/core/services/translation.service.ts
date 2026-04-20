import { DOCUMENT } from '@angular/common';
import { HttpClient } from '@angular/common/http';
import { Injectable, computed, effect, inject, signal } from '@angular/core';
import { Observable, of } from 'rxjs';
import { catchError, finalize, map, shareReplay, tap } from 'rxjs/operators';

export type SupportedLanguage = 'en' | 'fr' | 'ar';

type TranslationResponse = {
  translatedText?: string;
};

const LANGUAGE_STORAGE_KEY = 'beforeitgoes.front.language';
const TRANSLATION_CACHE_STORAGE_KEY = 'beforeitgoes.front.translation.cache.v1';
const TRANSLATION_API_URL = 'http://127.0.0.1:5000/translate';
const MAX_PERSISTED_TRANSLATIONS = 250;
const MAX_TRANSLATABLE_LENGTH = 50;
const MAX_CONCURRENT_REQUESTS = 12;

@Injectable({ providedIn: 'root' })
export class TranslationService {
  private readonly http = inject(HttpClient);
  private readonly document = inject(DOCUMENT);
  private readonly cache = new Map<string, string>();
  private readonly inFlight = new Map<string, Observable<string>>();
  private readonly originalContent = new WeakMap<HTMLElement, string>();

  readonly supportedLanguages: SupportedLanguage[] = ['en', 'fr', 'ar'];
  readonly currentLang = signal<SupportedLanguage>(this.resolveInitialLanguage());
  readonly languageVersion = signal(0);
  readonly isRtl = computed(() => this.currentLang() === 'ar');

  constructor() {
    this.restorePersistedCache();

    effect(() => {
      const lang = this.currentLang();
      this.persistLanguage(lang);

      this.document.documentElement.lang = lang;
      this.document.documentElement.dir = lang === 'ar' ? 'rtl' : 'ltr';
    });
  }

  setLanguage(language: string | null | undefined): void {
    const normalized = this.normalizeLanguage(language);
    if (!normalized || normalized === this.currentLang()) {
      return;
    }

    this.currentLang.set(normalized);
    this.languageVersion.update((version) => version + 1);
  }

  translate(text: string, target = this.currentLang()): Observable<string> {
    const original = text ?? '';
    const normalizedText = original.trim();

    if (!normalizedText || target === 'en' || normalizedText.length > MAX_TRANSLATABLE_LENGTH || this.inFlight.size >= MAX_CONCURRENT_REQUESTS) {
      return of(text);
    }

    const cacheKey = `${target}::${normalizedText}`;
    const cached = this.cache.get(cacheKey);
    if (cached) {
      return of(this.reapplyWhitespace(original, cached));
    }

    const pending = this.inFlight.get(cacheKey);
    if (pending) {
      return pending.pipe(map((translated) => this.reapplyWhitespace(original, translated)));
    }

    const request$ = this.http.post<TranslationResponse>(TRANSLATION_API_URL, {
      q: normalizedText,
      source: 'en',
      target,
      format: 'text',
    }).pipe(
      tap(() => console.log('TEXT:', normalizedText)),
      map((response) => {
        const translatedText = response?.translatedText?.trim();
        const nextText = translatedText || normalizedText;
        console.log('TRANSLATED:', nextText);
        return nextText;
      }),
      catchError(() => of(normalizedText)),
      tap((translated) => this.persistTranslation(cacheKey, translated)),
      finalize(() => this.inFlight.delete(cacheKey)),
      shareReplay({ bufferSize: 1, refCount: false }),
    );

    this.inFlight.set(cacheKey, request$);
    return request$.pipe(map((translated) => this.reapplyWhitespace(original, translated)));
  }

  translatePage(root: ParentNode | null | undefined = this.document): void {
    if (!root) {
      return;
    }

    const targetLanguage = this.currentLang();
    const elements = Array.from(root.querySelectorAll('[data-i18n]')) as HTMLElement[];

    for (const element of elements) {
      if (this.shouldSkipElement(element) || element.children.length > 0) {
        continue;
      }

      const originalText = this.getOriginalText(element);
      if (!originalText) {
        continue;
      }

      if (targetLanguage === 'en') {
        if (element.textContent !== originalText) {
          element.textContent = originalText;
        }
        continue;
      }

      this.translate(originalText, targetLanguage).subscribe((translated) => {
        if (!element.isConnected) {
          return;
        }

        if (element.textContent !== translated) {
          element.textContent = translated;
        }
      });
    }
  }

  private normalizeLanguage(language: string | null | undefined): SupportedLanguage | null {
    const normalized = (language ?? '').trim().toLowerCase();
    return this.supportedLanguages.find((candidate) => candidate === normalized) ?? null;
  }

  private resolveInitialLanguage(): SupportedLanguage {
    const persisted = this.normalizeLanguage(this.safeLocalStorageGet(LANGUAGE_STORAGE_KEY));
    if (persisted) {
      return persisted;
    }

    const browserLanguage = typeof navigator !== 'undefined' ? navigator.language.toLowerCase() : '';
    if (browserLanguage.startsWith('fr')) {
      return 'fr';
    }

    if (browserLanguage.startsWith('ar')) {
      return 'ar';
    }

    return 'en';
  }

  private reapplyWhitespace(original: string, translated: string): string {
    const leadingWhitespace = original.match(/^\s*/)?.[0] ?? '';
    const trailingWhitespace = original.match(/\s*$/)?.[0] ?? '';
    return `${leadingWhitespace}${translated}${trailingWhitespace}`;
  }

  private getOriginalText(element: HTMLElement): string {
    if (!this.originalContent.has(element)) {
      const attributeText = element.getAttribute('data-i18n')?.trim();
      const sourceText = attributeText || element.textContent?.trim() || '';
      this.originalContent.set(element, sourceText);
    }

    return this.originalContent.get(element) ?? '';
  }

  private shouldSkipElement(element: HTMLElement): boolean {
    return !!element.closest(
      'input, textarea, [data-no-translate], app-chat-widget, .chat-widget, .chat-input, .chat-message, .chat-widget__messages, .chat-input__suggestions',
    );
  }

  private persistLanguage(language: SupportedLanguage): void {
    this.safeLocalStorageSet(LANGUAGE_STORAGE_KEY, language);
  }

  private restorePersistedCache(): void {
    const rawCache = this.safeLocalStorageGet(TRANSLATION_CACHE_STORAGE_KEY);
    if (!rawCache) {
      return;
    }

    try {
      const parsed = JSON.parse(rawCache) as Record<string, string>;
      for (const [cacheKey, translation] of Object.entries(parsed)) {
        if (typeof translation === 'string' && translation.trim()) {
          this.cache.set(cacheKey, translation);
        }
      }
    } catch {
      this.safeLocalStorageRemove(TRANSLATION_CACHE_STORAGE_KEY);
    }
  }

  private persistTranslation(cacheKey: string, translation: string): void {
    this.cache.set(cacheKey, translation);

    if (typeof localStorage === 'undefined') {
      return;
    }

    const serializedEntries = Array.from(this.cache.entries()).slice(-MAX_PERSISTED_TRANSLATIONS);
    this.safeLocalStorageSet(TRANSLATION_CACHE_STORAGE_KEY, JSON.stringify(Object.fromEntries(serializedEntries)));
  }

  private safeLocalStorageGet(key: string): string | null {
    if (typeof localStorage === 'undefined') {
      return null;
    }

    try {
      return localStorage.getItem(key);
    } catch {
      return null;
    }
  }

  private safeLocalStorageSet(key: string, value: string): void {
    if (typeof localStorage === 'undefined') {
      return;
    }

    try {
      localStorage.setItem(key, value);
    } catch {
      // Ignore persistence failures and keep the in-memory state.
    }
  }

  private safeLocalStorageRemove(key: string): void {
    if (typeof localStorage === 'undefined') {
      return;
    }

    try {
      localStorage.removeItem(key);
    } catch {
      // Ignore persistence failures and keep the in-memory state.
    }
  }
}
