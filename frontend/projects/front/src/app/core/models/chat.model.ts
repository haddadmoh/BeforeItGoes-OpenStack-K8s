export type ChatRole = 'user' | 'assistant';

export interface ChatMessageDto {
  role: ChatRole;
  content: string;
  suggestions?: ChatSuggestionDto[];
}

export interface ChatRequestDto {
  message: string;
  history: ChatMessageDto[];
}

export interface ChatResponseDto {
  reply: string;
  suggestions: ChatSuggestionDto[];
  confidence: number;
  source: 'fallback' | 'huggingface' | 'rules';
}

export interface ChatSuggestionDto {
  label: string;
  route: string;
  action?: string | null;
  reason?: string | null;
}

export interface ChatRouteSuggestionsResponseDto {
  routes: ChatSuggestionDto[];
}

export type ChatAutocompleteSuggestionType = 'action' | 'object' | 'phrase' | 'question';

export interface ChatAutocompleteRequestDto {
  query: string;
  currentRoute?: string | null;
  userRole?: string | null;
  locale?: string | null;
  limit?: number;
}

export interface ChatAutocompleteResponseDto {
  suggestions: string[];
}

export interface ChatAutocompleteSuggestionDto {
  text: string;
  type: ChatAutocompleteSuggestionType;
  score: number;
}
