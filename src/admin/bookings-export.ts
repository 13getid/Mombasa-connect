import type { BookingRecord } from "./BookingsManagement";
import { csvRows } from "./csv";
import { findGuide, type GuideRecord } from "./guides";

export function bookingCsv(records: BookingRecord[], guides: GuideRecord[]): string {
  return csvRows([
    ["Booking Reference", "Customer", "Phone", "Experience", "Experience Date", "Guests", "Source", "Amount (KES)", "Payment", "Status", "Assigned Guide"],
    ...records.map((record) => [
      record.ref, record.customer, record.phone, record.experience, record.date, record.guests,
      record.source, record.amount, record.payment, record.status,
      record.assignedGuideId ? findGuide(guides, record.assignedGuideId)?.name ?? "Unknown guide" : "Unassigned",
    ]),
  ]);
}
