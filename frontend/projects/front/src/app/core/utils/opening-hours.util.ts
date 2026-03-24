export type OpeningStatusState = 'open' | 'closed' | 'unknown';

export interface OpeningStatus {
  label: 'Open' | 'Closed' | 'Hours unavailable';
  state: OpeningStatusState;
}

export function getTimeValueInMinutes(value: string | null | undefined): number | null {
  const normalized = value?.trim();
  if (!normalized) {
    return null;
  }

  const match = normalized.match(/^([01]\d|2[0-3]):([0-5]\d)$/);
  if (!match) {
    return null;
  }

  return Number(match[1]) * 60 + Number(match[2]);
}

export function isOpeningRangeValid(openingTime: string | null | undefined, closingTime: string | null | undefined): boolean {
  const openingMinutes = getTimeValueInMinutes(openingTime);
  const closingMinutes = getTimeValueInMinutes(closingTime);
  return openingMinutes !== null && closingMinutes !== null && closingMinutes > openingMinutes;
}

export function getOpeningStatus(openingTime: string | null | undefined, closingTime: string | null | undefined, now = new Date()): OpeningStatus {
  const openingMinutes = getTimeValueInMinutes(openingTime);
  const closingMinutes = getTimeValueInMinutes(closingTime);

  if (openingMinutes === null || closingMinutes === null || closingMinutes <= openingMinutes) {
    return { label: 'Hours unavailable', state: 'unknown' };
  }

  const currentMinutes = now.getHours() * 60 + now.getMinutes();
  const isOpen = currentMinutes >= openingMinutes && currentMinutes < closingMinutes;
  return isOpen ? { label: 'Open', state: 'open' } : { label: 'Closed', state: 'closed' };
}

export function formatOpeningRange(openingTime: string | null | undefined, closingTime: string | null | undefined): string | null {
  const openingMinutes = getTimeValueInMinutes(openingTime);
  const closingMinutes = getTimeValueInMinutes(closingTime);

  if (openingMinutes === null || closingMinutes === null || closingMinutes <= openingMinutes) {
    return null;
  }

  return `${openingTime} - ${closingTime}`;
}
