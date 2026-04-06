import { CommonModule } from '@angular/common';
import { Component, computed, inject, OnInit, OnDestroy, signal } from '@angular/core';
import { FormsModule } from '@angular/forms';
import { RouterLink } from '@angular/router';
import { HttpClient, HttpParams } from '@angular/common/http';
import { finalize, Subject } from 'rxjs';
import { debounceTime, distinctUntilChanged } from 'rxjs/operators';

import { AuthService } from '../../core/services/auth.service';
import { SpeechService, SpeechLang } from '../../core/services/speech.service';
import { ReclamationService } from '../../core/services/reclamation.service';
import { OfferService } from '../../core/services/offer.service';
import { CreateReclamationDto, ReclamationType, ReclamationPriority, PredictionDto } from '../../core/models/reclamation.model';
import { OfferDto } from '../../core/models/offer.model';
import { environment } from '../../../environments/environment';

interface ReclamationFormModel extends CreateReclamationDto {
  offerId: number | null;
}

interface ClassificationResult {
  type: string;
  priority: string;
  confidence: number;
  reason: string;
}

@Component({
  selector: 'app-reclamation',
  standalone: true,
  imports: [CommonModule, FormsModule, RouterLink],
  templateUrl: './reclamation.component.html',
  styleUrl: './reclamation.component.scss',
})
export class ReclamationComponent implements OnInit, OnDestroy {
  readonly reclamationTypes: ReclamationType[] = ['PANIER_NON_CONFORME', 'COMMERCE_ABSENT', 'FRAUDE', 'AUTRE'];
  readonly reclamationPriorities: ReclamationPriority[] = ['BASSE', 'MOYENNE', 'HAUTE'];

  private readonly speechService = inject(SpeechService);
  private readonly reclamationService = inject(ReclamationService);
  private readonly offerService = inject(OfferService);
  private readonly authService = inject(AuthService);
  private readonly http = inject(HttpClient);

  // ── Voice ──
  readonly isListening = computed(() => this.speechService.isListening());
  readonly isVoiceSupported = computed(() => this.speechService.isSupported());
  readonly langs = this.speechService.langs;
  readonly selectedLang = computed(() => this.speechService.selectedLang());

  // ── Auth ──
  readonly isAuthenticated = computed(() => this.authService.isAuthenticated());

  // ── Form ──
  reclamation = signal<ReclamationFormModel>({
    sujet: '',
    description: '',
    type: 'AUTRE',
    priority: 'MOYENNE',
    anonymous: false,
    offerId: null,
  });

  offers = signal<OfferDto[]>([]);
  isOffersLoading = signal(false);
  offersError = signal('');
  isSaving = signal(false);
  message = signal('');
  error = signal('');

  // ── IA Classification ──
  classification = signal<ClassificationResult | null>(null);
  isClassifying = signal(false);
  private readonly descriptionChange$ = new Subject<string>();
  private classifySub = this.descriptionChange$.pipe(
    debounceTime(800),
    distinctUntilChanged(),
  ).subscribe(desc => {
    const form = this.reclamation();
    if (!desc || desc.length < 20) {
      this.classification.set(null);
      return;
    }
    this.classify(form.sujet, desc);
  });

  // ── Prediction ──
  prediction = signal<PredictionDto | null>(null);
  isLoadingPrediction = signal(false);

  ngOnInit(): void {
    this.loadOffers();
    // ✅ Charge prediction initiale
    this.loadPrediction(
      this.reclamation().type,
      this.reclamation().priority
    );
  }

  ngOnDestroy(): void {
    this.classifySub.unsubscribe();
    this.descriptionChange$.complete();
  }

  // ── Voice ──
  setLang(lang: SpeechLang): void {
    this.speechService.setLang(lang);
  }

  toggleVoice(): void {
    if (this.speechService.isListening()) {
      this.speechService.stopListening();
    } else {
      this.speechService.startListening((text) => {
        const current = this.reclamation().description;
        const newDesc = current ? current + ' ' + text : text;
        this.reclamation.update(r => ({ ...r, description: newDesc }));
        this.descriptionChange$.next(newDesc);
      });
    }
  }

  // ── Offers ──
  private loadOffers(): void {
    this.isOffersLoading.set(true);
    this.offersError.set('');
    this.offerService.getAll(0, 100).subscribe({
      next: (result) => {
        this.offers.set(result.content ?? []);
        this.isOffersLoading.set(false);
      },
      error: () => {
        this.offersError.set('Impossible de récupérer la liste des offres pour ce formulaire.');
        this.isOffersLoading.set(false);
      },
    });
  }

  // ── IA Classification ──
  onDescriptionChange(value: string): void {
    this.descriptionChange$.next(value);
  }

  private classify(sujet: string, description: string): void {
    this.isClassifying.set(true);
    this.classification.set(null);
    this.http.post<ClassificationResult>(
      `${environment.apiBaseUrl}/api/reclamations/classify`,
      { sujet, description }
    ).subscribe({
      next: (result) => {
        this.classification.set(result);
        this.isClassifying.set(false);
        // ✅ Applique auto la prédiction si classification appliquée
        this.loadPrediction(result.type, result.priority);
      },
      error: () => {
        this.isClassifying.set(false);
      }
    });
  }

  applyClassification(): void {
    const c = this.classification();
    if (!c) return;
    this.reclamation.update(r => ({
      ...r,
      type: c.type as ReclamationType,
      priority: c.priority as ReclamationPriority,
    }));
    // ✅ Met à jour la prédiction après application
    this.loadPrediction(c.type, c.priority);
  }

  // ── Prediction ──
  onTypeOrPriorityChange(): void {
  const form = this.reclamation();
  console.log('🔄 Prediction triggered:', form.type, form.priority); // ✅ debug
  this.loadPrediction(form.type, form.priority);
}

  private loadPrediction(type: string, priority: string): void {
    if (!type || !priority) return;
    this.isLoadingPrediction.set(true);
    const params = new HttpParams()
      .set('type', type)
      .set('priority', priority);
    this.http.get<PredictionDto>(
      `${environment.apiBaseUrl}/api/reclamations/predict`,
      { params }
    ).subscribe({
      next: (result) => {
        this.prediction.set(result);
        this.isLoadingPrediction.set(false);
      },
      error: () => {
        this.isLoadingPrediction.set(false);
      }
    });
  }

  // ── Submit ──
  submit(): void {
    if (!this.isAuthenticated()) {
      this.error.set('Vous devez être connecté pour déposer une réclamation.');
      return;
    }

    const form = this.reclamation();
    const selectedOfferId = Number(form.offerId);

    if (!form.sujet || !form.description || !selectedOfferId) {
      this.error.set('Merci de remplir tous les champs (y compris une offre valide).');
      return;
    }

    const clientId = this.authService.session()?.userId;
    if (!clientId) {
      this.error.set('Impossible de récupérer votre session. Reconnectez-vous.');
      return;
    }

    this.isSaving.set(true);
    this.error.set('');
    this.message.set('');

    const payload: CreateReclamationDto = {
      sujet: form.sujet,
      description: form.description,
      type: form.type,
      priority: form.priority,
      anonymous: form.anonymous,
    };

    this.reclamationService
      .create(payload, clientId, selectedOfferId)
      .pipe(finalize(() => this.isSaving.set(false)))
      .subscribe({
        next: () => {
          this.message.set('Réclamation envoyée avec succès.');
          this.error.set('');
          this.classification.set(null);
          this.prediction.set(null);
          this.reclamation.set({
            sujet: '',
            description: '',
            type: 'AUTRE',
            priority: 'MOYENNE',
            anonymous: false,
            offerId: null,
          });
        },
        error: (err) => {
          const backend = err?.error?.message
            || err?.error?.error
            || err?.message
            || 'Unable to submit reclamation.';
          this.error.set(backend);
        },
      });
  }
}