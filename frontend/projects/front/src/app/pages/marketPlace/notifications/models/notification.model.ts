export type NotificationType =
  | 'RESERVATION_CREATED'
  | 'RESERVATION_CONFIRMED'
  | 'RESERVATION_CANCELLED'
  | 'RESERVATION_COLLECTED';

export interface NotificationDTO {
  id:            number;
  userId:        number;
  message:       string;
  type:          NotificationType;
  reservationId: number;
  isRead:        boolean;
  createdAt:     string;
}

export const NOTIFICATION_ICONS: Record<NotificationType, string> = {
  RESERVATION_CREATED:   'shopping_cart',
  RESERVATION_CONFIRMED: 'check_circle',
  RESERVATION_CANCELLED: 'cancel',
  RESERVATION_COLLECTED: 'shopping_bag',
};

export const NOTIFICATION_LABELS: Record<NotificationType, string> = {
  RESERVATION_CREATED:   'New Reservation',
  RESERVATION_CONFIRMED: 'Reservation Confirmed',
  RESERVATION_CANCELLED: 'Reservation Cancelled',
  RESERVATION_COLLECTED: 'Order Collected',
};