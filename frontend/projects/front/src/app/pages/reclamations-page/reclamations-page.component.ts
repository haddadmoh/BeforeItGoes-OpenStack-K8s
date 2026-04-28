import { CommonModule } from '@angular/common';
import { HttpErrorResponse } from '@angular/common/http';
import { Component, ElementRef, OnDestroy, OnInit, inject } from '@angular/core';
import { FormsModule } from '@angular/forms';
import { RouterLink } from '@angular/router';
import { Client, IMessage } from '@stomp/stompjs';
import SockJS from 'sockjs-client';

import { environment } from '../../../environments/environment';
import { UserProfileResponseDto } from '../../core/models/auth.model';
import {
  CreateReclamationDto,
  ReclamationDto,
  ReclamationHistoryDto,
  ReclamationMessageDto,
  ReclamationPriority,
  ReclamationType,
} from '../../core/models/reclamation.model';
import { OfferDto } from '../../core/models/offer.model';
import { AuthService } from '../../core/services/auth.service';
import { OfferService } from '../../core/services/offer.service';
import { ReclamationService, VendorReclamationFilters } from '../../core/services/reclamation.service';
import { TranslationService } from '../../core/services/translation.service';
import { UiTranslatePipe } from '../../shared/pipes/ui-translate.pipe';

type ReclamationModalTab = 'info' | 'history' | 'chat';

interface ReclamationFormModel extends CreateReclamationDto {
  offerId: number | null;
}

@Component({
  selector: 'app-reclamations-page',
  standalone: true,
  imports: [CommonModule, FormsModule, RouterLink, UiTranslatePipe],
  templateUrl: './reclamations-page.component.html',
  styleUrl: './reclamations-page.component.scss',
})
export class ReclamationsPageComponent implements OnInit, OnDestroy {
  private readonly host = inject(ElementRef<HTMLElement>);
  private readonly authService = inject(AuthService);
  private readonly offerService = inject(OfferService);
  private readonly reclamationService = inject(ReclamationService);
  private readonly translationService = inject(TranslationService);
  private reclamationSocket: Client | null = null;

  readonly reclamationTypes: ReclamationType[] = ['PANIER_NON_CONFORME', 'COMMERCE_ABSENT', 'FRAUDE', 'AUTRE'];
  readonly reclamationPriorities: ReclamationPriority[] = ['BASSE', 'MOYENNE', 'HAUTE'];

  profile: UserProfileResponseDto | null = null;
  offers: OfferDto[] = [];
  isLoadingProfile = true;
  isLoadingOffers = false;
  isSaving = false;
  isLoadingReclamations = false;
  isLoadingModal = false;
  isSendingMessage = false;
  successMessage = '';
  errorMessage = '';

  clientReclamations: ReclamationDto[] = [];
  vendorReclamations: ReclamationDto[] = [];
  clientReclamationPage = 0;
  vendorReclamationPage = 0;
  reclamationPageSize = 6;
  clientReclamationTotalPages = 0;
  vendorReclamationTotalPages = 0;
  vendorFilters: VendorReclamationFilters = {};
  vendorSortBy = 'createdAt';
  vendorSortDir: 'asc' | 'desc' = 'desc';

  selectedReclamation: ReclamationDto | null = null;
  activeReclamationTab: ReclamationModalTab = 'info';
  reclamationHistory: ReclamationHistoryDto[] = [];
  reclamationMessages: ReclamationMessageDto[] = [];
  chatMessage = '';
  isEditingReclamation = false;
  isSavingReclamation = false;

  form: ReclamationFormModel = {
    sujet: '',
    description: '',
    type: 'AUTRE',
    priority: 'MOYENNE',
    anonymous: false,
    offerId: null,
  };

  editReclamationForm: CreateReclamationDto = {
    sujet: '',
    description: '',
    type: 'AUTRE',
    priority: 'MOYENNE',
    anonymous: false,
  };

  ngOnInit(): void {
    this.translatePage();
    this.loadProfile();
  }

  ngOnDestroy(): void {
    this.reclamationSocket?.deactivate();
    this.reclamationSocket = null;
  }

  get isClient(): boolean {
    return this.profile?.role === 'CLIENT';
  }

  get isVendor(): boolean {
    return this.profile?.role === 'VENDOR';
  }

  get currentReclamations(): ReclamationDto[] {
    return this.isVendor ? this.vendorReclamations : this.clientReclamations;
  }

  get clientReclamationPages(): number[] {
    return Array.from({ length: this.clientReclamationTotalPages }, (_, index) => index);
  }

  get vendorReclamationPages(): number[] {
    return Array.from({ length: this.vendorReclamationTotalPages }, (_, index) => index);
  }

  loadReclamations(page = this.clientReclamationPage): void {
    const clientId = this.profile?.id ?? this.authService.session()?.userId;
    if (!clientId) return;

    this.isLoadingReclamations = true;
    this.errorMessage = '';
    this.reclamationService.getAllByClient(clientId, page, this.reclamationPageSize).subscribe({
      next: (data) => {
        this.clientReclamations = data.content ?? [];
        this.clientReclamationPage = data.number ?? page;
        this.clientReclamationTotalPages = data.totalPages ?? 0;
        this.isLoadingReclamations = false;
        this.translatePage();
      },
      error: (error) => {
        this.errorMessage = this.extractErrorMessage(error, 'Unable to load your reclamations.');
        this.isLoadingReclamations = false;
      },
    });
  }

  loadVendorReclamations(page = this.vendorReclamationPage): void {
    const vendorId = this.profile?.id ?? this.authService.session()?.userId;
    if (!vendorId) return;

    this.isLoadingReclamations = true;
    this.errorMessage = '';
    this.reclamationService
      .searchByVendor(vendorId, this.vendorFilters, page, this.reclamationPageSize, this.vendorSortBy, this.vendorSortDir)
      .subscribe({
        next: (data) => {
          this.vendorReclamations = data.content ?? [];
          this.vendorReclamationPage = data.number ?? page;
          this.vendorReclamationTotalPages = data.totalPages ?? 0;
          this.isLoadingReclamations = false;
          this.translatePage();
        },
        error: (error) => {
          this.errorMessage = this.extractErrorMessage(error, 'Unable to load reclamations on your offers.');
          this.isLoadingReclamations = false;
        },
      });
  }

  applyVendorReclamationFilters(): void {
    this.vendorReclamationPage = 0;
    this.loadVendorReclamations(0);
  }

  resetVendorReclamationFilters(): void {
    this.vendorFilters = {};
    this.vendorSortBy = 'createdAt';
    this.vendorSortDir = 'desc';
    this.loadVendorReclamations(0);
  }

  submit(): void {
    if (!this.isClient || !this.profile) return;
    if (!this.form.sujet.trim() || !this.form.description.trim() || !this.form.offerId) {
      this.errorMessage = 'Please fill in the subject, description and related offer.';
      return;
    }

    this.isSaving = true;
    this.errorMessage = '';
    this.successMessage = '';
    this.reclamationService
      .create(
        {
          sujet: this.form.sujet.trim(),
          description: this.form.description.trim(),
          type: this.form.type,
          priority: this.form.priority,
          anonymous: this.form.anonymous,
        },
        this.profile.id,
        Number(this.form.offerId),
      )
      .subscribe({
        next: () => {
          this.isSaving = false;
          this.successMessage = 'Reclamation created successfully.';
          this.form = {
            sujet: '',
            description: '',
            type: 'AUTRE',
            priority: 'MOYENNE',
            anonymous: false,
            offerId: null,
          };
          this.loadReclamations(0);
        },
        error: (error) => {
          this.isSaving = false;
          this.errorMessage = this.extractErrorMessage(error, 'Unable to submit reclamation.');
        },
      });
  }

  openModal(reclamation: ReclamationDto, tab: ReclamationModalTab = 'info'): void {
    this.selectedReclamation = reclamation;
    this.isEditingReclamation = false;
    this.switchTab(tab);
  }

  closeModal(): void {
    this.selectedReclamation = null;
    this.activeReclamationTab = 'info';
    this.reclamationHistory = [];
    this.reclamationMessages = [];
    this.chatMessage = '';
    this.isEditingReclamation = false;
  }

  switchTab(tab: ReclamationModalTab): void {
    if (tab === 'chat' && !this.isClient) {
      return;
    }

    this.activeReclamationTab = tab;
    if (!this.selectedReclamation) return;

    if (tab === 'history') {
      this.loadHistory(this.selectedReclamation.id);
    }

    if (tab === 'chat') {
      this.loadMessages(this.selectedReclamation.id);
    }
  }

  loadHistory(id: number): void {
    this.isLoadingModal = true;
    this.reclamationService.getHistory(id).subscribe({
      next: (history) => {
        this.reclamationHistory = history ?? [];
        this.isLoadingModal = false;
        this.translatePage();
      },
      error: () => {
        this.reclamationHistory = [];
        this.isLoadingModal = false;
      },
    });
  }

  loadMessages(id: number): void {
    this.isLoadingModal = true;
    this.reclamationService.getMessages(id).subscribe({
      next: (messages) => {
        this.reclamationMessages = messages ?? [];
        this.isLoadingModal = false;
        this.translatePage();
      },
      error: () => {
        this.reclamationMessages = [];
        this.isLoadingModal = false;
      },
    });
  }

  sendMessage(): void {
    const content = this.chatMessage.trim();
    const senderId = this.profile?.id ?? this.authService.session()?.userId;
    if (!this.selectedReclamation || !senderId || !content || !this.isClient) return;

    this.isSendingMessage = true;
    this.reclamationService.sendMessage(this.selectedReclamation.id, { senderId, content }).subscribe({
      next: (message) => {
        this.reclamationMessages = [...this.reclamationMessages, message];
        this.chatMessage = '';
        this.isSendingMessage = false;
      },
      error: (error) => {
        this.errorMessage = this.extractErrorMessage(error, 'Unable to send message.');
        this.isSendingMessage = false;
      },
    });
  }

  editReclamation(reclamation: ReclamationDto): void {
    if (!this.canEditReclamation(reclamation)) return;

    this.selectedReclamation = reclamation;
    this.activeReclamationTab = 'info';
    this.isEditingReclamation = true;
    this.editReclamationForm = {
      sujet: reclamation.sujet,
      description: reclamation.description,
      type: reclamation.type as ReclamationType,
      priority: reclamation.priority,
      anonymous: reclamation.anonymous,
    };
  }

  cancelReclamationEdit(): void {
    this.isEditingReclamation = false;
  }

  saveReclamationEdit(): void {
    if (!this.selectedReclamation || !this.canEditReclamation(this.selectedReclamation)) return;
    if (!this.editReclamationForm.sujet.trim() || !this.editReclamationForm.description.trim()) {
      this.errorMessage = 'Subject and description are required.';
      return;
    }

    this.isSavingReclamation = true;
    this.reclamationService.update(this.selectedReclamation.id, {
      sujet: this.editReclamationForm.sujet.trim(),
      description: this.editReclamationForm.description.trim(),
      type: this.editReclamationForm.type,
      priority: this.editReclamationForm.priority,
      anonymous: this.editReclamationForm.anonymous,
    }).subscribe({
      next: (updated) => {
        this.selectedReclamation = updated;
        this.isEditingReclamation = false;
        this.isSavingReclamation = false;
        this.loadReclamations(this.clientReclamationPage);
      },
      error: (error) => {
        this.errorMessage = this.extractErrorMessage(error, 'Unable to update reclamation.');
        this.isSavingReclamation = false;
      },
    });
  }

  deleteReclamation(reclamation: ReclamationDto): void {
    if (!this.canEditReclamation(reclamation)) return;
    if (!window.confirm(`Delete reclamation "${reclamation.sujet}"?`)) return;

    this.reclamationService.delete(reclamation.id).subscribe({
      next: () => this.loadReclamations(this.clientReclamationPage),
      error: (error) => {
        this.errorMessage = this.extractErrorMessage(error, 'Unable to delete reclamation.');
      },
    });
  }

  canEditReclamation(reclamation: ReclamationDto): boolean {
    return this.isClient && reclamation.status === 'OUVERTE';
  }

  getStatusClass(status: string): string {
    return `reclamations-badge--${status.toLowerCase().replace('_', '-')}`;
  }

  getPriorityClass(priority: string): string {
    return `reclamations-badge--priority-${priority.toLowerCase()}`;
  }

  getStatusLabel(status: string): string {
    const labels: Record<string, string> = {
      OUVERTE: 'Open',
      EN_COURS: 'In progress',
      RESOLUE: 'Resolved',
      REJETEE: 'Rejected',
    };
    return labels[status] ?? status;
  }

  getPriorityLabel(priority: string): string {
    const labels: Record<string, string> = {
      BASSE: 'Low',
      MOYENNE: 'Medium',
      HAUTE: 'High',
    };
    return labels[priority] ?? priority;
  }

  getTypeLabel(type: string): string {
    const labels: Record<string, string> = {
      PANIER_NON_CONFORME: 'Non-conforming basket',
      COMMERCE_ABSENT: 'Absent vendor',
      FRAUDE: 'Fraud',
      AUTRE: 'Other',
    };
    return labels[type] ?? type;
  }

  private loadProfile(): void {
    this.isLoadingProfile = true;
    this.authService.getProfile().subscribe({
      next: (profile) => {
        this.profile = profile;
        this.isLoadingProfile = false;

        if (this.isClient) {
          this.loadOffers();
          this.loadReclamations(0);
        } else if (this.isVendor) {
          this.loadVendorReclamations(0);
        }

        this.connectReclamationSocket();
        this.translatePage();
      },
      error: (error) => {
        this.isLoadingProfile = false;
        this.errorMessage = this.extractErrorMessage(error, 'Unable to load your profile.');
      },
    });
  }

  private loadOffers(): void {
    this.isLoadingOffers = true;
    this.offerService.getAll(0, 100).subscribe({
      next: (result) => {
        this.offers = result.content ?? [];
        this.isLoadingOffers = false;
      },
      error: () => {
        this.offers = [];
        this.isLoadingOffers = false;
      },
    });
  }

  private connectReclamationSocket(): void {
    const token = this.authService.session()?.token;
    if (!token || this.reclamationSocket?.active || (!this.isClient && !this.isVendor)) return;

    this.reclamationSocket = new Client({
      webSocketFactory: () => new SockJS(`${environment.apiBaseUrl}/ws?token=${token}`),
      reconnectDelay: 5000,
      onConnect: () => {
        this.reclamationSocket?.subscribe('/user/queue/notifications', (message: IMessage) => {
          const notification = JSON.parse(message.body) as { reclamationId?: number; type?: string };
          if (notification.reclamationId && this.selectedReclamation?.id === notification.reclamationId) {
            this.reclamationService.getById(notification.reclamationId).subscribe((reclamation) => {
              this.selectedReclamation = reclamation;
            });
            if (this.activeReclamationTab === 'chat') {
              this.loadMessages(notification.reclamationId);
            }
            if (this.activeReclamationTab === 'history') {
              this.loadHistory(notification.reclamationId);
            }
          }

          if (this.isVendor) {
            this.loadVendorReclamations(this.vendorReclamationPage);
          } else {
            this.loadReclamations(this.clientReclamationPage);
          }
        });
      },
    });

    this.reclamationSocket.activate();
  }

  private translatePage(): void {
    globalThis.setTimeout(() => this.translationService.translatePage(this.host.nativeElement), 200);
  }

  private extractErrorMessage(error: unknown, fallback: string): string {
    if (!(error instanceof HttpErrorResponse) || !error.error) {
      return fallback;
    }

    if (typeof error.error.message === 'string' && error.error.message.trim()) {
      return error.error.message;
    }

    if (typeof error.error.error === 'string' && error.error.error.trim()) {
      return error.error.error;
    }

    return fallback;
  }
}
