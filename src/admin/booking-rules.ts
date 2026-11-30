import type { BookingRecord } from "./BookingsManagement";
import type { GuideRecord } from "./guides";
import type { AdminSettings } from "./settings";

type BookingStatus = BookingRecord["status"];
type BookingChange = { booking: BookingRecord; error: null } | { booking: null; error: string };

const transitions: Record<BookingStatus, readonly BookingStatus[]> = {
  Pending: ["Confirmed", "Cancelled"],
  Confirmed: ["Completed", "Cancelled"],
  Completed: [],
  Cancelled: [],
  Rejected: [],
};

export function canTransitionBookingStatus(from: BookingStatus, to: BookingStatus): boolean {
  return transitions[from].includes(to);
}

export function changeBookingStatus(
  booking: BookingRecord,
  nextStatus: BookingStatus,
  guides: GuideRecord[],
  settings: AdminSettings,
): BookingChange {
  if (!canTransitionBookingStatus(booking.status, nextStatus)) {
    return { booking: null, error: `Cannot change booking ${booking.ref} from ${booking.status} to ${nextStatus}.` };
  }
  if (nextStatus === "Confirmed" && settings.requireGuideBeforeConfirmation
    && !guides.some((guide) => guide.id === booking.assignedGuideId)) {
    return { booking: null, error: `Assign a guide with an existing guide record to ${booking.ref} before confirming this demo booking.` };
  }
  return { booking: { ...booking, status: nextStatus }, error: null };
}

export function canEditGuideAssignment(booking: BookingRecord): boolean {
  return booking.status === "Pending" || booking.status === "Confirmed";
}

export function guideAssignmentError(booking: BookingRecord, guideId: string | null, guides: GuideRecord[]): string | null {
  if (!canEditGuideAssignment(booking)) {
    return `Guide assignment is locked for ${booking.status.toLowerCase()} bookings.`;
  }
  if (guideId !== null) {
    const guide = guides.find((item) => item.id === guideId);
    if (!guide) return "Select a guide with an existing guide record.";
    if (guide.status !== "Approved") return "Only approved guides can be assigned. Select another guide.";
  }
  return null;
}

export function changeBookingGuide(booking: BookingRecord, guideId: string | null, guides: GuideRecord[]): BookingChange {
  const error = guideAssignmentError(booking, guideId, guides);
  if (error) return { booking: null, error };
  if (guideId === booking.assignedGuideId) {
    return { booking: null, error: guideId ? "This guide is already assigned to the booking." : "This booking has no guide assignment to remove." };
  }
  return { booking: { ...booking, assignedGuideId: guideId }, error: null };
}
