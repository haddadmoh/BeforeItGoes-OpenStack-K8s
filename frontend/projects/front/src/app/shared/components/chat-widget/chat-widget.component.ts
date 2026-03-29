import { CommonModule } from '@angular/common';
import { HttpErrorResponse } from '@angular/common/http';
import { AfterViewChecked, Component, ElementRef, ViewChild, inject } from '@angular/core';
import { FormsModule } from '@angular/forms';

import { ChatMessageDto } from '../../../core/models/chat.model';
import { ChatService } from '../../../core/services/chat.service';

@Component({
  selector: 'app-chat-widget',
  imports: [CommonModule, FormsModule],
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
  quickQuestions = [
    "What's the difference between Vendor and Recycle Partner?",
    'How do I create an account?',
    'How do I edit my profile?',
  ];
  messages: ChatMessageDto[] = [
    {
      role: 'assistant',
      content:
        'Hello, I am the BeforeItGoes assistant. I can help with site pages, roles, profile guidance, vendors, recycle partners, and a few safe account questions.',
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

  useQuickQuestion(question: string): void {
    if (this.isSending) {
      return;
    }

    this.draftMessage = question;
    this.send();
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
          this.messages = [...this.messages, { role: 'assistant', content: response.reply }];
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

  handleEnter(event: Event): void {
    const keyboardEvent = event as KeyboardEvent;
    if (keyboardEvent.shiftKey) {
      return;
    }

    keyboardEvent.preventDefault();
    this.send();
  }

  ngAfterViewChecked(): void {
    if (!this.shouldScrollToBottom || !this.messagesContainer) {
      return;
    }

    const container = this.messagesContainer.nativeElement;
    container.scrollTop = container.scrollHeight;
    this.shouldScrollToBottom = false;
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
