import { Injectable, inject } from '@angular/core';
import { HttpClient } from '@angular/common/http';
import { Observable } from 'rxjs';

import { environment } from '../../../environments/environment';
import { ChatRequestDto, ChatResponseDto } from '../models/chat.model';

@Injectable({ providedIn: 'root' })
export class ChatService {
  private readonly http = inject(HttpClient);
  private readonly chatUrl = `${environment.apiBaseUrl}/api/chat`;

  sendMessage(payload: ChatRequestDto): Observable<ChatResponseDto> {
    return this.http.post<ChatResponseDto>(this.chatUrl, payload);
  }
}
