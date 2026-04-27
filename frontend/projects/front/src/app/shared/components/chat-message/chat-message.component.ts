import { CommonModule } from '@angular/common';
import { Component, EventEmitter, Input, Output, inject } from '@angular/core';
import { Router } from '@angular/router';

import { environment } from '../../../../environments/environment';
import { ChatMessageDto, ChatSuggestionDto } from '../../../core/models/chat.model';

@Component({
  selector: 'app-chat-message',
  imports: [CommonModule],
  templateUrl: './chat-message.component.html',
  styleUrl: './chat-message.component.scss',
})
export class ChatMessageComponent {
  private readonly router = inject(Router);

  @Input({ required: true }) message!: ChatMessageDto;
  @Input() loading = false;
  @Output() actionTriggered = new EventEmitter<ChatSuggestionDto>();

  openSuggestion(suggestion: ChatSuggestionDto): void {
    this.emitAssistantAction(suggestion);

    if (!suggestion.route) {
      this.actionTriggered.emit(suggestion);
      return;
    }

    if (suggestion.route.startsWith('http://') || suggestion.route.startsWith('https://')) {
      window.location.assign(suggestion.route);
      this.actionTriggered.emit(suggestion);
      return;
    }

    if (suggestion.route.startsWith('/admin/')) {
      window.location.assign(`${environment.adminAppUrl}${suggestion.route}`);
      this.actionTriggered.emit(suggestion);
      return;
    }

    void this.router.navigateByUrl(suggestion.route).then(() => {
      this.actionTriggered.emit(suggestion);
    });
  }

  private emitAssistantAction(suggestion: ChatSuggestionDto): void {
    if (!suggestion.action || typeof window === 'undefined') {
      return;
    }

    window.dispatchEvent(new CustomEvent('beforeitgoes-assistant-action', {
      detail: suggestion,
    }));
  }
}
