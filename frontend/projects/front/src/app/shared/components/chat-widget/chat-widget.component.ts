import { CommonModule } from '@angular/common';
import { HttpErrorResponse } from '@angular/common/http';
import { AfterViewChecked, Component, ElementRef, ViewChild, inject } from '@angular/core';

import { ChatAutocompleteSuggestionDto, ChatMessageDto } from '../../../core/models/chat.model';
import { ChatService } from '../../../core/services/chat.service';
import { UiTranslatePipe } from '../../pipes/ui-translate.pipe';
import { ChatInputComponent } from '../chat-input/chat-input.component';
import { ChatMessageComponent } from '../chat-message/chat-message.component';

@Component({
  selector: 'app-chat-widget',
  imports: [CommonModule, ChatInputComponent, ChatMessageComponent, UiTranslatePipe],
  templateUrl: './chat-widget.component.html',
  styleUrl: './chat-widget.component.scss',
})
export class ChatWidgetComponent implements AfterViewChecked {
  private readonly chatService = inject(ChatService);
  @ViewChild('messagesContainer') private readonly messagesContainer?: ElementRef<HTMLDivElement>;

  isOpen = false;
  isSending = false;
  draftMessage = '';
  errorMessage = '';
  starterSuggestions: ChatAutocompleteSuggestionDto[] = [
    { text: 'reset password', type: 'action', score: 0.94 },
    { text: 'modifier mon avatar', type: 'action', score: 0.9 },
    { text: 'faire un don', type: 'action', score: 0.88 },
    { text: 'creer une reclamation', type: 'action', score: 0.85 },
    { text: 'analyser un dechet', type: 'action', score: 0.82 },
    { text: 'mes commandes', type: 'question', score: 0.79 },
  ];
  messages: ChatMessageDto[] = [
    {
      role: 'assistant',
      content:
        'Hello, I am the BeforeItGoes assistant. I can help with profile settings, subscriptions, recycling, donations, reclamations, marketplace navigation, events, and account access.',
    },
  ];
  private shouldScrollToBottom = false;
  private activeRequestId = 0;

  toggle(): void {
    this.isOpen = !this.isOpen;
    this.errorMessage = '';
    this.shouldScrollToBottom = true;
  }

  clearConversation(): void {
    if (this.isSending) {
      return;
    }

    this.messages = [
      {
        role: 'assistant',
        content:
          'Conversation cleared. I can still help you with BeforeItGoes, its pages, its roles, and your safe account context.',
      },
    ];
    this.errorMessage = '';
    this.shouldScrollToBottom = true;
  }

  send(): void {
    const message = this.draftMessage.trim();
    if (!message || this.isSending) {
      return;
    }

    const history = this.messages.slice(-8);
    const requestId = ++this.activeRequestId;
    this.messages = [...this.messages, { role: 'user', content: message }];
    this.draftMessage = '';
    this.errorMessage = '';
    this.isSending = true;
    this.shouldScrollToBottom = true;

    this.chatService
      .sendMessage({
        message,
        history,
      })
      .subscribe({
        next: (response) => {
          if (requestId != this.activeRequestId) {
            return;
          }

          this.isSending = false;
          this.messages = [...this.messages, { role: 'assistant', content: response.reply, suggestions: response.suggestions }];
          this.shouldScrollToBottom = true;
        },
        error: (error) => {
          if (requestId != this.activeRequestId) {
            return;
          }

          this.isSending = false;
          this.errorMessage = this.extractErrorMessage(error);
          this.messages = [
            ...this.messages,
            {
              role: 'assistant',
              content: 'I am unable to answer right now. Please try again in a moment.',
            },
          ];
          this.shouldScrollToBottom = true;
        },
      });
  }

  ngAfterViewChecked(): void {
    if (!this.shouldScrollToBottom || !this.messagesContainer) {
      return;
    }

    const container = this.messagesContainer.nativeElement;
    container.scrollTop = container.scrollHeight;
    this.shouldScrollToBottom = false;
  }

  handleActionTriggered(): void {
    this.isOpen = false;
  }

  private extractErrorMessage(error: unknown): string {
    if (!(error instanceof HttpErrorResponse) || !error.error) {
      return 'The BeforeItGoes assistant is temporarily unavailable.';
    }

    if (typeof error.error.message === 'string' && error.error.message.trim()) {
      return error.error.message;
    }

    return 'The BeforeItGoes assistant is temporarily unavailable.';
  }
}
