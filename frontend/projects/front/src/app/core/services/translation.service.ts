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
const MAX_TRANSLATABLE_LENGTH = 300;
const MAX_CONCURRENT_REQUESTS = 12;
const LOCAL_TRANSLATIONS: Record<SupportedLanguage, Record<string, string>> = {
  en: {},
  fr: {
    'Home': 'Accueil',
    'Events': 'Evenements',
    'Shop': 'Boutique',
    'Subscriptions': 'Abonnements',
    'Profile': 'Profil',
    'Account': 'Compte',
    'Sign In': 'Connexion',
    'Sign Up': 'Inscription',
    'Logout': 'Deconnexion',
    'Switch Account': 'Changer de compte',
    'Choose account': 'Choisir un compte',
    'Continue': 'Continuer',
    'Remove': 'Supprimer',
    'Current plan': 'Plan actuel',
    'Subscribe': 'S’abonner',
    'Upgrade': 'Mettre a niveau',
    'Cancel plan': 'Annuler le plan',
    'Test AI recommendation': 'Tester la recommandation IA',
    'Recommended plan': 'Plan recommande',
    'Available plans': 'Plans disponibles',
    'Subscription history': 'Historique des abonnements',
    'Loading subscription plans...': 'Chargement des plans...',
    'No subscription plans are available right now.': 'Aucun plan disponible pour le moment.',
    'No subscription history yet.': 'Aucun historique d’abonnement.',
    'Open': 'Ouverte',
    'In progress': 'En cours',
    'Resolved': 'Resolue',
    'Rejected': 'Rejetee',
    'Active': 'Actif',
    'Inactive': 'Inactif',
    'Expired': 'Expire',
    'Cancelled': 'Annule',
    'Sold out': 'Epuise',
    'Low': 'Basse',
    'Medium': 'Moyenne',
    'High': 'Haute',
    'Loading...': 'Chargement...',
    'Save': 'Enregistrer',
    'Cancel': 'Annuler',
    'Delete': 'Supprimer',
    'Edit': 'Modifier',
    'Send': 'Envoyer',
  },
  ar: {
    'Home': 'الرئيسية',
    'Events': 'الفعاليات',
    'Shop': 'المتجر',
    'Subscriptions': 'الاشتراكات',
    'Profile': 'الملف الشخصي',
    'Account': 'الحساب',
    'Sign In': 'تسجيل الدخول',
    'Sign Up': 'إنشاء حساب',
    'Logout': 'تسجيل الخروج',
    'Switch Account': 'تبديل الحساب',
    'Choose account': 'اختر الحساب',
    'Continue': 'متابعة',
    'Remove': 'إزالة',
    'Current plan': 'الخطة الحالية',
    'Subscribe': 'اشترك',
    'Upgrade': 'ترقية',
    'Cancel plan': 'إلغاء الخطة',
    'Test AI recommendation': 'اختبار توصية الذكاء الاصطناعي',
    'Recommended plan': 'الخطة الموصى بها',
    'Available plans': 'الخطط المتاحة',
    'Subscription history': 'سجل الاشتراكات',
    'Loading subscription plans...': 'جار تحميل خطط الاشتراك...',
    'No subscription plans are available right now.': 'لا توجد خطط اشتراك متاحة حاليا.',
    'No subscription history yet.': 'لا يوجد سجل اشتراكات بعد.',
    'Open': 'مفتوحة',
    'In progress': 'قيد المعالجة',
    'Resolved': 'تم الحل',
    'Rejected': 'مرفوضة',
    'Active': 'نشط',
    'Inactive': 'غير نشط',
    'Expired': 'منتهي',
    'Cancelled': 'ملغي',
    'Sold out': 'نفدت الكمية',
    'Low': 'منخفضة',
    'Medium': 'متوسطة',
    'High': 'عالية',
    'Loading...': 'جار التحميل...',
    'Save': 'حفظ',
    'Cancel': 'إلغاء',
    'Delete': 'حذف',
    'Edit': 'تعديل',
    'Send': 'إرسال',
  },
};

Object.assign(LOCAL_TRANSLATIONS.fr, {
  'Recycling': 'Recyclage',
  'Donations': 'Dons',
  'Registrations': 'Inscriptions',
  'Collections': 'Collectes',
  'Subscribe': 'S abonner',
  'No subscription history yet.': 'Aucun historique d abonnement.',
  'Opening...': 'Ouverture...',
  'Use another account': 'Utiliser un autre compte',
  'Clear': 'Effacer',
  'Close': 'Fermer',
  'Ask BeforeItGoes': 'Demander a BeforeItGoes',
  'BeforeItGoes Assistant': 'Assistant BeforeItGoes',
  'AI Help': 'Aide IA',
  'Ask about routes, settings, donations, reclamations, recycling, subscriptions, events, and account help.':
    'Posez une question sur les routes, parametres, dons, reclamations, recyclage, abonnements, evenements et le compte.',
  'Type for live suggestions': 'Tapez pour voir des suggestions',
  'Updating suggestions...': 'Mise a jour des suggestions...',
  'Circular Marketplace': 'Marketplace circulaire',
  'BeforeItGoes: Reduce, Reuse, Recycle.': 'BeforeItGoes : reduire, reutiliser, recycler.',
  'Move surplus products into better paths before they become waste: sell what can still be used, donate what can help, and recycle what needs recovery.':
    'Orientez les surplus avant qu ils deviennent des dechets : vendre ce qui peut servir, donner ce qui aide, recycler ce qui doit etre recupere.',
  'Browse offers': 'Parcourir les offres',
  'Donate': 'Donner',
  'Join': 'Rejoindre',
  'Smart recovery': 'Recuperation intelligente',
  'Offers, donations and recycling in one flow': 'Offres, dons et recyclage dans un meme flux',
  'Active vendors': 'Vendeurs actifs',
  'Available offers': 'Offres disponibles',
  'Units ready to move': 'Unites disponibles',
  'Recycling partners': 'Partenaires recyclage',
  'How it works': 'Comment ca marche',
  'A cleaner path for every product': 'Un meilleur parcours pour chaque produit',
  'Publish surplus': 'Publier les surplus',
  'Vendors list near-expiry or overstock products with quantity, price and pickup windows.':
    'Les vendeurs publient les produits proches de l expiration ou en surplus avec quantite, prix et horaires de collecte.',
  'Reuse or donate': 'Reutiliser ou donner',
  'Clients buy discounted products and associations receive useful donations before waste happens.':
    'Les clients achetent a prix reduit et les associations recoivent des dons utiles avant le gaspillage.',
  'Recover the rest': 'Recuperer le reste',
  'Recycle partners handle remaining waste operations with traceable collections.':
    'Les partenaires recyclage gerent les operations restantes avec des collectes tracables.',
  'Featured offers': 'Offres en avant',
  'Fresh chances to save products': 'Nouvelles occasions de sauver des produits',
  'View all offers': 'Voir toutes les offres',
  'Loading featured offers...': 'Chargement des offres en avant...',
  'No featured offers are available right now.': 'Aucune offre en avant pour le moment.',
  'Featured offers could not be loaded right now.': 'Les offres en avant ne peuvent pas etre chargees pour le moment.',
  'available': 'disponible',
  'Ready to act?': 'Pret a agir ?',
  'Turn surplus into value before it goes.': 'Transformez le surplus en valeur avant qu il ne parte.',
  'Join BeforeItGoes': 'Rejoindre BeforeItGoes',
});

Object.assign(LOCAL_TRANSLATIONS.ar, {
  'Home': 'الرئيسية',
  'Events': 'الفعاليات',
  'Shop': 'المتجر',
  'Subscriptions': 'الاشتراكات',
  'Profile': 'الملف الشخصي',
  'Recycling': 'إعادة التدوير',
  'Donations': 'التبرعات',
  'Registrations': 'التسجيلات',
  'Collections': 'الجمعيات',
  'Account': 'الحساب',
  'Sign In': 'تسجيل الدخول',
  'Sign Up': 'إنشاء حساب',
  'Logout': 'تسجيل الخروج',
  'Switch Account': 'تبديل الحساب',
  'Choose account': 'اختيار الحساب',
  'Continue': 'متابعة',
  'Opening...': 'جار الفتح...',
  'Remove': 'إزالة',
  'Use another account': 'استخدام حساب آخر',
  'Current plan': 'الخطة الحالية',
  'Subscribe': 'اشترك',
  'Upgrade': 'ترقية',
  'Cancel plan': 'إلغاء الخطة',
  'Test AI recommendation': 'اختبار توصية الذكاء الاصطناعي',
  'Recommended plan': 'الخطة الموصى بها',
  'Available plans': 'الخطط المتاحة',
  'Subscription history': 'سجل الاشتراكات',
  'Loading subscription plans...': 'جار تحميل خطط الاشتراك...',
  'No subscription plans are available right now.': 'لا توجد خطط اشتراك متاحة حاليا.',
  'No subscription history yet.': 'لا يوجد سجل اشتراكات بعد.',
  'Open': 'مفتوحة',
  'In progress': 'قيد المعالجة',
  'Resolved': 'تم الحل',
  'Rejected': 'مرفوضة',
  'Active': 'نشط',
  'Inactive': 'غير نشط',
  'Expired': 'منتهي',
  'Cancelled': 'ملغى',
  'Sold out': 'نفدت الكمية',
  'Low': 'منخفضة',
  'Medium': 'متوسطة',
  'High': 'عالية',
  'Loading...': 'جار التحميل...',
  'Save': 'حفظ',
  'Cancel': 'إلغاء',
  'Delete': 'حذف',
  'Edit': 'تعديل',
  'Send': 'إرسال',
  'Clear': 'مسح',
  'Close': 'إغلاق',
  'Ask BeforeItGoes': 'اسأل BeforeItGoes',
  'BeforeItGoes Assistant': 'مساعد BeforeItGoes',
  'AI Help': 'مساعدة الذكاء الاصطناعي',
  'Ask about routes, settings, donations, reclamations, recycling, subscriptions, events, and account help.':
    'اسأل عن المسارات والإعدادات والتبرعات والشكاوى وإعادة التدوير والاشتراكات والفعاليات ومساعدة الحساب.',
  'Type for live suggestions': 'اكتب لعرض اقتراحات فورية',
  'Updating suggestions...': 'جار تحديث الاقتراحات...',
  'Circular Marketplace': 'سوق دائري',
  'BeforeItGoes: Reduce, Reuse, Recycle.': 'BeforeItGoes: قلل، أعد الاستخدام، أعد التدوير.',
  'Move surplus products into better paths before they become waste: sell what can still be used, donate what can help, and recycle what needs recovery.':
    'وجه المنتجات الفائضة إلى مسارات أفضل قبل أن تصبح نفايات: بع ما يمكن استخدامه، وتبرع بما يفيد، وأعد تدوير ما يحتاج إلى استرجاع.',
  'Browse offers': 'تصفح العروض',
  'Donate': 'تبرع',
  'Join': 'انضم',
  'Smart recovery': 'استرجاع ذكي',
  'Offers, donations and recycling in one flow': 'العروض والتبرعات وإعادة التدوير في مسار واحد',
  'Active vendors': 'البائعون النشطون',
  'Available offers': 'العروض المتاحة',
  'Units ready to move': 'وحدات جاهزة للنقل',
  'Recycling partners': 'شركاء إعادة التدوير',
  'How it works': 'كيف يعمل',
  'A cleaner path for every product': 'مسار أنظف لكل منتج',
  'Publish surplus': 'نشر الفائض',
  'Vendors list near-expiry or overstock products with quantity, price and pickup windows.':
    'ينشر البائعون المنتجات القريبة من انتهاء الصلاحية أو الزائدة مع الكمية والسعر ومواعيد الاستلام.',
  'Reuse or donate': 'أعد الاستخدام أو تبرع',
  'Clients buy discounted products and associations receive useful donations before waste happens.':
    'يشتري العملاء منتجات مخفضة وتتلقى الجمعيات تبرعات مفيدة قبل حدوث الهدر.',
  'Recover the rest': 'استرجاع الباقي',
  'Recycle partners handle remaining waste operations with traceable collections.':
    'يتولى شركاء إعادة التدوير العمليات المتبقية من خلال جمعيات قابلة للتتبع.',
  'Featured offers': 'عروض مميزة',
  'Fresh chances to save products': 'فرص جديدة لإنقاذ المنتجات',
  'View all offers': 'عرض كل العروض',
  'Loading featured offers...': 'جار تحميل العروض المميزة...',
  'No featured offers are available right now.': 'لا توجد عروض مميزة حاليا.',
  'Featured offers could not be loaded right now.': 'تعذر تحميل العروض المميزة حاليا.',
  'available': 'متاح',
  'Ready to act?': 'هل أنت جاهز؟',
  'Turn surplus into value before it goes.': 'حول الفائض إلى قيمة قبل أن يذهب.',
  'Join BeforeItGoes': 'انضم إلى BeforeItGoes',
});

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
      this.document.body.dir = lang === 'ar' ? 'rtl' : 'ltr';
      this.document.body.classList.toggle('is-rtl', lang === 'ar');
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

    if (!normalizedText || target === 'en') {
      return of(text);
    }

    const localTranslation = LOCAL_TRANSLATIONS[target]?.[normalizedText];
    if (localTranslation) {
      return of(this.reapplyWhitespace(original, localTranslation));
    }

    if (normalizedText.length > MAX_TRANSLATABLE_LENGTH || this.inFlight.size >= MAX_CONCURRENT_REQUESTS) {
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
      map((response) => {
        const translatedText = response?.translatedText?.trim();
        return translatedText || normalizedText;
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
        this.restoreTranslatedAttributes(element);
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

    this.translateAttributes(root, targetLanguage);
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
      'input, textarea, [data-no-translate], .chat-message, .chat-widget__messages, .chat-input__suggestions',
    );
  }

  private translateAttributes(root: ParentNode, targetLanguage: SupportedLanguage): void {
    const elements = Array.from(root.querySelectorAll('[placeholder], [title], [aria-label]')) as HTMLElement[];

    for (const element of elements) {
      if (this.shouldSkipElement(element) && !element.matches('input, textarea')) {
        continue;
      }

      for (const attributeName of ['placeholder', 'title', 'aria-label']) {
        const value = element.getAttribute(attributeName);
        if (!value?.trim()) {
          continue;
        }

        const originalKey = `data-i18n-original-${attributeName}`;
        if (!element.getAttribute(originalKey)) {
          element.setAttribute(originalKey, value);
        }

        const originalValue = element.getAttribute(originalKey) ?? value;
        if (targetLanguage === 'en') {
          element.setAttribute(attributeName, originalValue);
          continue;
        }

        this.translate(originalValue, targetLanguage).subscribe((translated) => {
          if (element.isConnected) {
            element.setAttribute(attributeName, translated);
          }
        });
      }
    }
  }

  private restoreTranslatedAttributes(element: HTMLElement): void {
    for (const attributeName of ['placeholder', 'title', 'aria-label']) {
      const original = element.getAttribute(`data-i18n-original-${attributeName}`);
      if (original) {
        element.setAttribute(attributeName, original);
      }
    }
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
