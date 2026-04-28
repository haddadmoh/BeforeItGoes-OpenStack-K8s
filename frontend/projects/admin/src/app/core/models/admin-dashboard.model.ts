export interface DashboardKpis {
  totalUsers: number;
  totalVendors: number;
  totalClients: number;
  totalRecyclePartners: number;
  activeOffers: number;
  totalReservations: number;
  totalDonations: number;
  pendingDonations: number;
  deliveredDonations: number;
  totalAssociations: number;
  openReclamations: number;
  resolvedReclamations: number;
  wasteLots: number;
  recycledLots: number;
  collections: number;
  events: number;
  activeSubscriptions: number;
  estimatedCo2SavedKg: number;
  compostProducedKg: number;
}

export interface ChartSlice {
  label: string;
  value: number;
}

export interface MonthlyPoint {
  label: string;
  value: number;
}

export interface RankingItem {
  label: string;
  detail: string | null;
  value: number;
}

export interface DashboardCharts {
  usersByRole: ChartSlice[];
  offersByStatus: ChartSlice[];
  donationsByStatus: ChartSlice[];
  reclamationsByStatus: ChartSlice[];
  wasteLotsByStatus: ChartSlice[];
  monthlyReservations: MonthlyPoint[];
  monthlyDonations: MonthlyPoint[];
  monthlyReclamations: MonthlyPoint[];
  monthlyWasteLots: MonthlyPoint[];
  monthlyActivity: MonthlyPoint[];
  topVendorsByOffers: RankingItem[];
  topAssociationsByDonations: RankingItem[];
}

export interface RecentActivity {
  type: string;
  title: string;
  description: string;
  date: string | null;
  route: string;
}

export interface AdminDashboardOverview {
  kpis: DashboardKpis;
  charts: DashboardCharts;
  recentActivity: RecentActivity[];
  health: Record<string, 'OK' | 'EMPTY' | 'ATTENTION' | string>;
  generatedAt: string;
}
