export interface WeatherSummaryDto {
  city: string | null;
  temperature: number | null;
  windSpeed: number | null;
  conditionLabel: string | null;
  favorable: boolean;
  bestPickupTime: string | null;
}

export interface PickupSuggestionDto {
  bestPickupTime: string | null;
  score: number | null;
  conditionLabel: string | null;
  conditionColor: string | null;
  favorable: boolean;
  available: boolean;
}

export interface VendorWeatherDto {
  vendorId: number;
  vendorName: string;
  weather: WeatherSummaryDto;
  pickupSuggestion: PickupSuggestionDto;
}

export interface CurrentUserWeatherDto {
  userId: number;
  city: string | null;
  weather: WeatherSummaryDto;
}
