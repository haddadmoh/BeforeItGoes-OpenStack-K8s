import { Injectable, signal } from '@angular/core';

export type NotificationType = 'success' | 'error' | 'info';

export interface NotificationMessage {
  id: number;
  type: NotificationType;
  text: string;
}

@Injectable({ providedIn: 'root' })
export class NotificationService {
  readonly messages = signal<NotificationMessage[]>([]);
  private nextId = 1;

  success(text: string): void {
    this.push('success', text);
  }

  error(text: string): void {
    this.push('error', text);
  }

  info(text: string): void {
    this.push('info', text);
  }

  dismiss(id: number): void {
    this.messages.update((items) => items.filter((item) => item.id !== id));
  }

  private push(type: NotificationType, text: string): void {
    const message: NotificationMessage = {
      id: this.nextId++,
      type,
      text,
    };

    this.messages.update((items) => [message, ...items]);
    setTimeout(() => this.dismiss(message.id), 4000);
  }
}
