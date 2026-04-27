export interface AutocompleteRequestDto {
  text: string;
  user_id: string;
  context?: string | null;
  limit?: number;
}

export interface AutocompleteSelectionRequestDto {
  text: string;
  user_id: string;
  context?: string | null;
}
