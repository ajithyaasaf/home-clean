import type { BookingStatus, UserRole } from './schemas.ts';

const ALLOWED_TRANSITIONS: Record<BookingStatus, readonly BookingStatus[]> = {
  DRAFT: ['PAYMENT_PENDING', 'CANCELLED'],
  PAYMENT_PENDING: ['CONFIRMED', 'CANCELLED'],
  CONFIRMED: ['MATCHING', 'ASSIGNED', 'CANCELLED'],
  MATCHING: ['ASSIGNED', 'REASSIGNING', 'NO_PRO_FOUND', 'CANCELLED'],
  ASSIGNED: ['EN_ROUTE', 'REASSIGNING', 'CANCELLED'],
  REASSIGNING: ['ASSIGNED', 'NO_PRO_FOUND', 'CANCELLED'],
  EN_ROUTE: ['ARRIVED', 'REASSIGNING', 'CANCELLED'],
  ARRIVED: ['IN_PROGRESS', 'REASSIGNING', 'CANCELLED'],
  IN_PROGRESS: ['COMPLETED'],
  COMPLETED: ['RATED'],
  RATED: [],
  CANCELLED: [],
  NO_PRO_FOUND: [],
};

const TERMINAL_STATUSES = new Set<BookingStatus>([
  'RATED',
  'CANCELLED',
  'NO_PRO_FOUND',
]);

export function canTransitionBooking(from: BookingStatus, to: BookingStatus): boolean {
  return ALLOWED_TRANSITIONS[from].includes(to);
}

export function isTerminalBookingStatus(status: BookingStatus): boolean {
  return TERMINAL_STATUSES.has(status);
}

export function assertBookingTransition(
  from: BookingStatus,
  to: BookingStatus,
  actorRole: UserRole
): void {
  if (!canTransitionBooking(from, to)) {
    throw new Error(`Invalid booking transition from ${from} to ${to}`);
  }
  // Only partner or admin can move active field states
  if (
    (to === 'EN_ROUTE' || to === 'ARRIVED' || to === 'IN_PROGRESS' || to === 'COMPLETED') &&
    actorRole === 'customer'
  ) {
    throw new Error(`Role ${actorRole} cannot perform transition to ${to}`);
  }
}
