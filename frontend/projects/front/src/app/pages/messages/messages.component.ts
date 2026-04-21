import {
  Component,
  OnInit,
  OnDestroy,
  NgZone
} from '@angular/core';
import { CommonModule } from '@angular/common';
import { FormsModule } from '@angular/forms';
import { ActivatedRoute, RouterModule } from '@angular/router';

import { RecyclageService } from '../../core/services/recyclage.service';
import { AuthService } from '../../core/services/auth.service';
import { FirebaseChatService } from '../../core/services/firebase-chat.service';
import { FirebaseAuthService } from '../../core/services/firebase-auth.service';

@Component({
  selector: 'app-messages',
  standalone: true,
  imports: [CommonModule, FormsModule, RouterModule],
  templateUrl: './messages.component.html',
  styleUrls: ['./messages.component.scss'],
})
export class MessagesComponent implements OnInit, OnDestroy {

  wasteLotId!: number;

  messages: any[] = [];
  loading = false;
  errorMessage = '';
  successMessage = '';
  messageContent = '';

  currentUserEmail: string | null = null;
  currentUserRole: string | null = null;
  currentUserId: number | null = null;
  currentUserName: string | null = null;

  backLink = '/recyclage';

  private stopFirebaseListener: (() => void) | null = null;

  constructor(
    private route: ActivatedRoute,
    private recyclageService: RecyclageService,
    private authService: AuthService,
    private firebaseChat: FirebaseChatService,
    private firebaseAuth: FirebaseAuthService,
    private ngZone: NgZone
  ) {}

  async ngOnInit(): Promise<void> {

    const session = this.authService.session();
    this.currentUserEmail = session?.email ?? null;
    this.currentUserRole = session?.role ?? null;

    // pas d'id dans ton DTO → pas grave
    this.currentUserId = null;
    this.currentUserName = session?.email ?? 'Utilisateur';

    this.backLink = this.resolveBackLink();

    const id = this.route.snapshot.paramMap.get('wasteLotId');
    if (id) {
      this.wasteLotId = Number(id);

      // 🔥 init Firebase
      await this.firebaseAuth.init();

      // historique backend
      this.loadMessagesFromApi();

      // temps réel
      this.listenRealtime();
    }
  }

  ngOnDestroy(): void {
    if (this.stopFirebaseListener) {
      this.stopFirebaseListener();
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

  // 🔹 backend
  loadMessagesFromApi(): void {
    this.loading = true;
    this.errorMessage = '';

    this.recyclageService.getWasteLotConversation(this.wasteLotId).subscribe({
      next: (data) => {
        this.messages = data ?? [];
        this.loading = false;
        this.scrollToBottom();
      },
      error: (error) => {
        console.error('Conversation load error:', error);
        this.errorMessage =
          error?.error?.message ||
          error?.error?.error ||
          `Erreur ${error?.status || ''}`;
        this.loading = false;
      },
    });
  }

  // 🔥 Firebase realtime FIXED
  listenRealtime(): void {
    this.stopFirebaseListener = this.firebaseChat.listen(
      this.wasteLotId,
      (msgs) => {
        this.ngZone.run(() => {
          if (!msgs || msgs.length === 0) return;

          this.messages = msgs.map((m) => ({
            ...m,
            sentAt: new Date(m.sentAt),
          }));

          this.scrollToBottom();
        });
      }
    );
  }

  // 🔥 Envoi message FIXED
  async sendMessage(): Promise<void> {

    const content = this.messageContent.trim();

    if (!content) {
      this.errorMessage = 'Veuillez saisir un message.';
      return;
    }

    this.errorMessage = '';

    // 🔥 vider instantanément textarea
    this.ngZone.run(() => {
      this.messageContent = '';
    });

    try {
      // Firebase
      await this.firebaseChat.send({
        wasteLotId: this.wasteLotId,
        senderId: this.currentUserId,
        senderName: this.currentUserName,
        senderEmail: this.currentUserEmail,
        content,
        sentAt: Date.now(),
        isRead: false,
      });

      // backend SQL (optionnel mais conseillé)
      this.recyclageService
        .sendWasteLotMessage(this.wasteLotId, content)
        .subscribe({
          error: (err) => console.error('Backend save error', err),
        });

    } catch (error) {
      console.error('Firebase send error:', error);
      this.errorMessage = 'Erreur envoi message.';

      // remettre le texte si erreur
      this.ngZone.run(() => {
        this.messageContent = content;
      });
    }
  }

  isOwnMessage(message: any): boolean {
    return (
      !!this.currentUserEmail &&
      message?.senderEmail === this.currentUserEmail
    );
  }

  getSenderLabel(message: any): string {
    if (this.isOwnMessage(message)) return 'Vous';
    return message?.senderName || message?.senderEmail || 'Utilisateur';
  }

  private scrollToBottom(): void {
    setTimeout(() => {
      const el = document.querySelector('.chat-body');
      if (el) el.scrollTop = el.scrollHeight;
    }, 0);
  }
}