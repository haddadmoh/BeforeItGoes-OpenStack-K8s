import { CommonModule } from '@angular/common';
import { Component, computed, inject, OnInit, signal } from '@angular/core';
import { FormsModule } from '@angular/forms';
import { RouterLink } from '@angular/router';
import { finalize } from 'rxjs';

import { AuthService } from '../../core/services/auth.service';
import { SpeechService, SpeechLang } from '../../core/services/speech.service';
import { ReclamationService } from '../../core/services/reclamation.service';
import { OfferService } from '../../core/services/offer.service';
import { CreateReclamationDto, ReclamationType, ReclamationPriority } from '../../core/models/reclamation.model';
import { OfferDto } from '../../core/models/offer.model';

interface ReclamationFormModel extends CreateReclamationDto {
  offerId: number | null;
  
}

@Component({
  selector: 'app-reclamation',
  standalone: true,
  imports: [CommonModule, FormsModule, RouterLink],
  templateUrl: './reclamation.component.html',
  styleUrl: './reclamation.component.scss',
})
export class ReclamationComponent implements OnInit {
  readonly reclamationTypes: ReclamationType[] = ['PANIER_NON_CONFORME', 'COMMERCE_ABSENT', 'FRAUDE', 'AUTRE'];
  readonly reclamationPriorities: ReclamationPriority[] = ['BASSE', 'MOYENNE', 'HAUTE'];
  private readonly speechService = inject(SpeechService);

readonly isListening = computed(() => this.speechService.isListening());
readonly isVoiceSupported = computed(() => this.speechService.isSupported());
readonly langs = this.speechService.langs;
readonly selectedLang = computed(() => this.speechService.selectedLang());

  reclamation = signal<ReclamationFormModel>({
    sujet: '',
    description: '',
    type: 'AUTRE',
    priority: 'MOYENNE', // ✅
    anonymous: false,
    offerId: null,
  });

  offers = signal<OfferDto[]>([]);
  isOffersLoading = signal(false);
  offersError = signal('');
  isSaving = signal(false);
  message = signal('');
  error = signal('');

  private readonly reclamationService = inject(ReclamationService);
  private readonly offerService = inject(OfferService);
  private readonly authService = inject(AuthService);

  readonly isAuthenticated = computed(() => this.authService.isAuthenticated());


  setLang(lang: SpeechLang): void {
  this.speechService.setLang(lang);
}

toggleVoice(): void {
  if (this.speechService.isListening()) {
    this.speechService.stopListening();
  } else {
    this.speechService.startListening((text) => {
      // ✅ Ajoute le texte reconnu dans la description
      const current = this.reclamation().description;
      this.reclamation.update(r => ({
        ...r,
        description: current ? current + ' ' + text : text,
      }));
    });
  }
}
  ngOnInit(): void {
    this.loadOffers();
  }

  private loadOffers(): void {
    this.isOffersLoading.set(true);
    this.offersError.set('');

    this.offerService.getAll(0, 100).subscribe({
      next: (result) => {
        this.offers.set(result.content ?? []);
        this.isOffersLoading.set(false);
      },
      error: (error) => {
        console.error('Unable to load offers for reclamation select', error);
        this.offersError.set('Impossible de récupérer la liste des offres pour ce formulaire.');
        this.isOffersLoading.set(false);
      },
    });
  }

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
      priority: form.priority, // 
      anonymous: form.anonymous,
    };

    this.reclamationService
      .create(payload, clientId, selectedOfferId)
      .pipe(finalize(() => this.isSaving.set(false)))
      .subscribe({
        next: () => {
          this.message.set('Réclamation envoyée avec succès.');
          this.error.set('');
          this.reclamation.set({
            sujet: '',
            description: '',
            type: 'AUTRE',
            priority: 'MOYENNE', // ✅
            anonymous: false,
            offerId: null,
          });
        },
        error: (err) => {
          console.error('Reclamation create error', err);
          const backend = err?.error?.message || err?.error?.error || err?.message || 'Erreur serveur';
          this.error.set(`Erreur envoi : ${backend}`);
        },
      });
  }
}