import { CommonModule } from '@angular/common';
import { HttpErrorResponse } from '@angular/common/http';
import { AfterViewChecked, Component, ElementRef, ViewChild, inject } from '@angular/core';

import { ChatAutocompleteSuggestionDto, ChatMessageDto } from '../../../core/models/chat.model';
import { ChatService } from '../../../core/services/chat.service';
import { ChatInputComponent } from '../chat-input/chat-input.component';
import { ChatMessageComponent } from '../chat-message/chat-message.component';

@Component({
  selector: 'app-chat-widget',
  imports: [CommonModule, ChatInputComponent, ChatMessageComponent],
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
    { text: 'update profile', type: 'action', score: 0.9 },
    { text: 'account settings', type: 'object', score: 0.88 },
    { text: 'modifier mon avatar', type: 'phrase', score: 0.87 },
    { text: 'reset password', type: 'action', score: 0.84 },
  ];
  messages: ChatMessageDto[] = [
    {
      role: 'assistant',
      content:
        'Hello, I am the BeforeItGoes assistant. I can help you update your profile, tune your avatar, manage account settings, and answer product questions in a more natural way.',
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
          this.messages = [...this.messages, { role: 'assistant', content: response.message, actions: response.actions }];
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
