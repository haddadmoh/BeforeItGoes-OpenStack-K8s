export interface OffersOverviewStats {
  totalOffers: number;
  activeOffers: number;
  expiredOffers: number;
  soldOutOffers: number;
  archivedOffers: number;
  avgDiscount: number;
}

export interface OffersByStatusStat {
  status: string;
  count: number;
}

export interface DailyOfferStat {
  date: string;
  count: number;
}

export interface OffersByCategoryStat {
  category: string;
  count: number;
}

export interface OffersTimelineStat {
  month: string;
  active: number;
  expired: number;
  soldOut: number;
  archived: number;
}

export interface PriceByCategoryStat {
  category: string;
  avgOriginalPrice: number;
  avgDiscountedPrice: number;
}

export interface SoldOutRateStat {
  soldOutRate: number;
}

export interface VendorStatsDto {
  vendorId: number;
  vendorName: string;
  totalOffers: number;
  soldOutOffers: number;
  successRate: number;
}
