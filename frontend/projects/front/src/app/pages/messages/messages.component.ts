import { Component, OnInit } from '@angular/core';
import { CommonModule } from '@angular/common';
import { FormsModule } from '@angular/forms';
import { ActivatedRoute, RouterModule } from '@angular/router';
import { RecyclageService } from '../../core/services/recyclage.service';
import { AuthService } from '../../core/services/auth.service';

@Component({
  selector: 'app-messages',
  standalone: true,
  imports: [CommonModule, FormsModule, RouterModule],
  templateUrl: './messages.component.html',
  styleUrls: ['./messages.component.scss'],
})
export class MessagesComponent implements OnInit {
  wasteLotId!: number;
  messages: any[] = [];
  loading = false;
  errorMessage = '';
  successMessage = '';
  messageContent = '';
  currentUserEmail: string | null = null;
  currentUserRole: string | null = null;
  backLink = '/recyclage';

  constructor(
    private route: ActivatedRoute,
    private recyclageService: RecyclageService,
    private authService: AuthService
  ) {}

  ngOnInit(): void {
    const session = this.authService.session();
    this.currentUserEmail = session?.email ?? null;
    this.currentUserRole = session?.role ?? null;
    this.backLink = this.resolveBackLink();

    const id = this.route.snapshot.paramMap.get('wasteLotId');
    if (id) {
      this.wasteLotId = Number(id);
      this.loadMessages();
    }
  }

  resolveBackLink(): string {
    if (this.currentUserRole === 'VENDOR') {
      return '/recyclage/mes-dechets';
    }

    if (this.currentUserRole === 'RECYCLE_PARTNER') {
      return '/recyclage/available-waste';
    }

    return '/recyclage';
  }

  loadMessages(): void {
    this.loading = true;
    this.errorMessage = '';
    this.successMessage = '';

    this.recyclageService.getWasteLotConversation(this.wasteLotId).subscribe({
      next: (data) => {
        this.messages = data ?? [];
        this.loading = false;

        setTimeout(() => {
          const el = document.querySelector('.chat-body');
          if (el) {
            el.scrollTop = el.scrollHeight;
          }
        }, 0);
      },
      error: (error) => {
        console.error('Conversation load error:', error);
        this.errorMessage =
          error?.error?.message ||
          error?.error?.error ||
          `Erreur ${error?.status || ''} lors du chargement de la conversation.`;
        this.loading = false;
      },
    });
  }

  sendMessage(): void {
    if (!this.messageContent.trim()) {
      this.errorMessage = 'Veuillez saisir un message.';
      return;
    }

    this.errorMessage = '';
    this.successMessage = '';

    this.recyclageService.sendWasteLotMessage(this.wasteLotId, this.messageContent).subscribe({
      next: () => {
        this.messageContent = '';
        this.successMessage = '';
        this.loadMessages();
      },
      error: (error) => {
        console.error('Send message error:', error);
        this.errorMessage =
          error?.error?.message ||
          error?.error?.error ||
          `Erreur ${error?.status || ''} lors de l’envoi du message.`;
      },
    });
  }

  isOwnMessage(message: any): boolean {
    return !!this.currentUserEmail && message?.senderEmail === this.currentUserEmail;
  }

  getSenderLabel(message: any): string {
    if (this.isOwnMessage(message)) return 'Vous';
    return message?.senderName || message?.senderEmail || 'Utilisateur';
  }
}