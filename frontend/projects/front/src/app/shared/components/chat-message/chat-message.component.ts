import { CommonModule } from '@angular/common';
import { Component, EventEmitter, Input, Output, inject } from '@angular/core';
import { Router } from '@angular/router';

import { ChatMessageDto } from '../../../core/models/chat.model';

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
  @Output() actionTriggered = new EventEmitter<string>();

  navigate(route: string): void {
    void this.router.navigateByUrl(route).then(() => {
      this.actionTriggered.emit(route);
    });
  }
}
