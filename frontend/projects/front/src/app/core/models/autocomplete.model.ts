export interface AutocompleteRequestDto {
  query: string;
  context?: string | null;
  currentRoute?: string | null;
  userRole?: string | null;
  locale?: string | null;
  limit?: number;
}

export interface AutocompleteSelectionRequestDto {
  query: string;
  context?: string | null;
  currentRoute?: string | null;
  userRole?: string | null;
  locale?: string | null;
}
