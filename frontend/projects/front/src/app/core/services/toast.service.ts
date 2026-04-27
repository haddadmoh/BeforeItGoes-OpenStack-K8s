import { Injectable, signal } from '@angular/core';

export interface Toast {
  id: number;
  type: 'success' | 'info' | 'warning' | 'danger';
  message: string;
  duration?: number;
}

@Injectable({ providedIn: 'root' })
export class ToastService {
  readonly toasts = signal<Toast[]>([]);
  private counter = 0;

  show(message: string, type: Toast['type'] = 'info', duration = 5000): void {
    const id = ++this.counter;
    this.toasts.update((list) => [...list, { id, type, message, duration }]);
    setTimeout(() => this.remove(id), duration);
  }

  success(message: string): void { this.show(message, 'success'); }
  info(message: string): void    { this.show(message, 'info'); }
  warning(message: string): void { this.show(message, 'warning'); }
  danger(message: string): void  { this.show(message, 'danger'); }

  remove(id: number): void {
    this.toasts.update((list) => list.filter((t) => t.id !== id));
  }
}