export interface SubscriptionPlan {
  idSubscriptionPlan: number;
  name: string;
}

export interface OfferPlan {
  id?: number;
  title: string;
  description: string;
  discountPercentage: number;
  startDate: string; // ISO string
  endDate: string;   // ISO string
  subscriptionPlan: SubscriptionPlan;
}
