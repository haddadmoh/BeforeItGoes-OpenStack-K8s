import { CommonModule } from '@angular/common';
import { Component, OnDestroy, OnInit, inject } from '@angular/core';
import { FormsModule } from '@angular/forms';
import { ActivatedRoute, Router } from '@angular/router';
import { Subscription } from 'rxjs';

import {
  ReclamationService,
  ReclamationDto,
  ReclamationStatus,
  ResponseSuggestionDto,
} from '../../../core/services/reclamation.service';
import { AuthService } from '../../../core/services/auth.service';

export interface ReclamationHistoryDto {
  id: number;
  oldStatus: string;
  newStatus: string;
  changedBy: string;
  changedAt: string;
  note: string | null;
}

export interface ReclamationMessageDto {
  id: number;
  reclamationId: number;
  content: string;
  senderEmail: string;
  senderFullName: string;
  senderRole: string;
  sentAt: string;
}

@Component({
  selector: 'app-reclamation-detail',
  standalone: true,
  imports: [CommonModule, FormsModule],
  templateUrl: './reclamation-detail.component.html',
  styleUrl: './reclamation-detail.component.scss',
})
export class ReclamationDetailComponent implements OnInit, OnDestroy {
  private readonly reclamationService = inject(ReclamationService);
  private readonly route = inject(ActivatedRoute);
  private readonly router = inject(Router);
  private readonly authService = inject(AuthService);

  reclamation: ReclamationDto | null = null;
  isLoading = false;
  isSaving = false;
  errorMessage = '';
  successMessage = '';

  // Formulaire traitement
  selectedStatus: ReclamationStatus = 'EN_COURS';
  adminResponse = '';

  readonly statuses: ReclamationStatus[] = ['EN_COURS', 'RESOLUE', 'REJETEE'];

  // ── Historique ──
  history: ReclamationHistoryDto[] = [];
  isLoadingHistory = false;
  showHistory = false;

  // ── Chat ──
  messages: ReclamationMessageDto[] = [];
  isLoadingMessages = false;
  newMessage = '';
  isSendingMessage = false;
  showChat = false;

  // ── ✅ IA Suggestion ──
  isSuggesting = false;
  suggestionTone: string | null = null;
  suggestionConfidence: number | null = null;
  suggestionError = '';

  ngOnInit(): void {
    const id = Number(this.route.snapshot.paramMap.get('id'));
    this.load(id);
  }

  ngOnDestroy(): void {}

  load(id: number): void {
    this.isLoading = true;
    this.reclamationService.getById(id).subscribe({
      next: (data) => {
        this.reclamation = data;
        this.selectedStatus = data.status === 'OUVERTE' ? 'EN_COURS' : data.status;
        this.adminResponse = data.adminResponse ?? '';
        this.isLoading = false;
      },
      error: () => {
        this.errorMessage = 'Unable to load reclamation.';
        this.isLoading = false;
      },
    });
  }

  traiter(): void {
    if (!this.reclamation || !this.adminResponse.trim()) {
      this.errorMessage = 'Please provide a response before processing.';
      return;
    }

    this.isSaving = true;
    this.errorMessage = '';
    this.successMessage = '';

    this.reclamationService
      .traiter(this.reclamation.id, this.selectedStatus, this.adminResponse)
      .subscribe({
        next: (data) => {
          this.reclamation = data;
          this.successMessage = 'Reclamation processed successfully.';
          this.isSaving = false;
          if (this.showHistory) this.loadHistory(data.id);
        },
        error: () => {
          this.errorMessage = 'Unable to process reclamation.';
          this.isSaving = false;
        },
      });
  }

  // ── Historique ──
  toggleHistory(): void {
    this.showHistory = !this.showHistory;
    if (this.showHistory && this.reclamation && this.history.length === 0) {
      this.loadHistory(this.reclamation.id);
    }
  }

  loadHistory(id: number): void {
    this.isLoadingHistory = true;
    this.reclamationService.getHistory(id).subscribe({
      next: (data) => {
        this.history = data;
        this.isLoadingHistory = false;
      },
      error: () => this.isLoadingHistory = false,
    });
  }

  // ── Chat ──
  toggleChat(): void {
    this.showChat = !this.showChat;
    if (this.showChat && this.reclamation && this.messages.length === 0) {
      this.loadMessages(this.reclamation.id);
    }
  }

  loadMessages(id: number): void {
    this.isLoadingMessages = true;
    this.reclamationService.getMessages(id).subscribe({
      next: (data: ReclamationMessageDto[]) => {
        this.messages = data;
        this.isLoadingMessages = false;
        this.scrollToBottom();
      },
      error: () => this.isLoadingMessages = false,
    });
  }

  sendMessage(): void {
    if (!this.newMessage.trim() || !this.reclamation) return;

    const adminId = this.authService.session()?.userId;
    if (!adminId) return;

    this.isSendingMessage = true;
    this.reclamationService.sendMessage(this.reclamation.id, {
      content: this.newMessage.trim(),
      senderId: adminId,
    }).subscribe({
      next: (msg: ReclamationMessageDto) => {
        this.messages.push(msg);
        this.newMessage = '';
        this.isSendingMessage = false;
        this.scrollToBottom();
      },
      error: () => this.isSendingMessage = false,
    });
  }

  isMyMessage(msg: ReclamationMessageDto): boolean {
    return msg.senderRole === 'ADMIN';
  }

  // ── ✅ IA Suggestion ──
  suggestResponse(): void {
    if (!this.reclamation) return;

    this.isSuggesting = true;
    this.suggestionError = '';
    this.suggestionTone = null;
    this.suggestionConfidence = null;

    this.reclamationService.suggestResponse(this.reclamation.id).subscribe({
      next: (data: ResponseSuggestionDto) => {
        this.adminResponse = data.suggestion;
        this.suggestionTone = data.tone;
        this.suggestionConfidence = data.confidence;
        this.isSuggesting = false;
      },
      error: () => {
        this.suggestionError = 'Unable to generate suggestion. Please try again.';
        this.isSuggesting = false;
      },
    });
  }

  regenerateSuggestion(): void {
    this.suggestResponse();
  }

  clearSuggestion(): void {
    this.suggestionTone = null;
    this.suggestionConfidence = null;
    this.suggestionError = '';
  }

  getToneBadgeClass(tone: string | null): string {
    switch (tone) {
      case 'empathetic':   return 'bg-label-success';
      case 'professional': return 'bg-label-info';
      case 'firm':         return 'bg-label-danger';
      default:             return 'bg-label-secondary';
    }
  }

  getToneIcon(tone: string | null): string {
    switch (tone) {
      case 'empathetic':   return 'bx-heart';
      case 'professional': return 'bx-briefcase';
      case 'firm':         return 'bx-shield';
      default:             return 'bx-message';
    }
  }

  // ── Helpers ──
  goBack(): void {
    void this.router.navigate(['/admin/reclamations']);
  }

  getStatusBadge(status: string): string {
    switch (status) {
      case 'OUVERTE': return 'bg-label-warning';
      case 'EN_COURS': return 'bg-label-info';
      case 'RESOLUE': return 'bg-label-success';
      case 'REJETEE': return 'bg-label-danger';
      default: return 'bg-label-secondary';
    }
  }

  getPriorityBadge(priority: string): string {
    switch (priority) {
      case 'HAUTE': return 'bg-label-danger';
      case 'MOYENNE': return 'bg-label-warning';
      case 'BASSE': return 'bg-label-success';
      default: return 'bg-label-secondary';
    }
  }

  getStatusIcon(status: string): string {
    switch (status) {
      case 'OUVERTE': return 'bx-envelope-open';
      case 'EN_COURS': return 'bx-loader-circle';
      case 'RESOLUE': return 'bx-check-circle';
      case 'REJETEE': return 'bx-x-circle';
      default: return 'bx-circle';
    }
  }

  isAlreadyProcessed(): boolean {
    return this.reclamation?.status === 'RESOLUE' ||
           this.reclamation?.status === 'REJETEE';
  }

  private scrollToBottom(): void {
    setTimeout(() => {
      const el = document.querySelector('.admin-chat__messages');
      if (el) el.scrollTop = el.scrollHeight;
    }, 100);
  }
}