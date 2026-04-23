export type ChatRole = 'user' | 'assistant';

export interface ChatMessageDto {
  role: ChatRole;
  content: string;
  actions?: ChatActionDto[];
}

export interface ChatRequestDto {
  message: string;
  history: ChatMessageDto[];
  user_id?: string | null;
}

export interface ChatResponseDto {
  message: string;
  intent: string;
  actions: ChatActionDto[];
}

export interface ChatActionDto {
  label: string;
  route: string;
}

export type ChatAutocompleteSuggestionType = 'action' | 'object' | 'phrase' | 'question';

export interface ChatAutocompleteRequestDto {
  text: string;
  user_id: string;
  limit?: number;
}

export interface ChatAutocompleteSuggestionDto {
  text: string;
  type: ChatAutocompleteSuggestionType;
  score: number;
}
