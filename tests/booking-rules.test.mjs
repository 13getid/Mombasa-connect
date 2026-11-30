import { test } from "node:test";
import assert from "node:assert/strict";
import { readFile } from "node:fs/promises";
import ts from "typescript";

async function moduleUrl(path, dependencies = {}) {
  const source = await readFile(new URL(path, import.meta.url), "utf8");
  let code = ts.transpileModule(source, { compilerOptions: { module: ts.ModuleKind.ESNext, target: ts.ScriptTarget.ES2020 } }).outputText;
  for (const [specifier, url] of Object.entries(dependencies)) code = code.replace(`"${specifier}"`, JSON.stringify(url));
  return `data:text/javascript;base64,${Buffer.from(code).toString("base64")}`;
}

const { canTransitionBookingStatus, canEditGuideAssignment, guideAssignmentError, changeBookingStatus, changeBookingGuide } =
  await import(await moduleUrl("../src/admin/booking-rules.ts"));
const csv = await moduleUrl("../src/admin/csv.ts");
const { bookingActivities } = await import(await moduleUrl("../src/admin/activity.ts", { "./csv": csv }));
const settings = { requireGuideBeforeConfirmation: false, showInAppNotifications: true, showBookingNotifications: true };
const booking = { ref: "B-1", status: "Pending", payment: "Failed", assignedGuideId: null };
const guides = [
  { id: "approved", status: "Approved" },
  { id: "pending", status: "Pending Verification" },
  { id: "rejected", status: "Rejected" },
  { id: "suspended", status: "Suspended" },
];

test("only permitted booking status transitions succeed, without changing payment", () => {
  const allowed = { Pending: ["Confirmed", "Cancelled"], Confirmed: ["Completed", "Cancelled"], Completed: [], Cancelled: [], Rejected: [] };
  for (const [from, destinations] of Object.entries(allowed)) {
    for (const to of Object.keys(allowed)) {
      const current = { ...booking, status: from };
      const result = changeBookingStatus(current, to, guides, settings);
      assert.equal(canTransitionBookingStatus(from, to), destinations.includes(to), `${from} -> ${to}`);
      if (destinations.includes(to)) {
        assert.equal(result.error, null);
        assert.equal(result.booking.status, to);
        assert.equal(result.booking.payment, "Failed");
      } else {
        assert.equal(result.booking, null);
        assert.match(result.error, /Cannot change booking/);
      }
      assert.equal(current.status, from);
    }
  }
});

test("guide requirement applies only to confirmation and accepts an existing suspended assignment", () => {
  const required = { ...settings, requireGuideBeforeConfirmation: true };
  assert.equal(changeBookingStatus(booking, "Confirmed", guides, settings).error, null);
  assert.match(changeBookingStatus(booking, "Confirmed", guides, required).error, /Assign a guide/);
  assert.match(changeBookingStatus({ ...booking, assignedGuideId: "missing" }, "Confirmed", guides, required).error, /Assign a guide/);
  for (const id of ["approved", "suspended"]) {
    const assigned = { ...booking, assignedGuideId: id };
    const result = changeBookingStatus(assigned, "Confirmed", guides, required);
    assert.equal(result.error, null);
    assert.equal(result.booking.assignedGuideId, id);
    assert.equal(assigned.status, "Pending");
  }
  assert.equal(changeBookingStatus(booking, "Cancelled", guides, required).error, null);
});

test("only existing approved guides can receive assignments, and active assignments can be removed", () => {
  assert.equal(guideAssignmentError(booking, "approved", guides), null);
  assert.equal(changeBookingGuide(booking, "approved", guides).booking.assignedGuideId, "approved");
  for (const id of ["pending", "rejected", "suspended"]) {
    assert.match(changeBookingGuide(booking, id, guides).error, /Only approved guides/);
  }
  assert.match(changeBookingGuide(booking, "missing", guides).error, /existing guide/);
  assert.equal(changeBookingGuide({ ...booking, assignedGuideId: "suspended" }, null, guides).booking.assignedGuideId, null);
  assert.equal(changeBookingGuide({ ...booking, assignedGuideId: "missing" }, null, guides).booking.assignedGuideId, null);
  assert.match(changeBookingGuide(booking, null, guides).error, /no guide assignment/);
  assert.match(changeBookingGuide({ ...booking, assignedGuideId: "approved" }, "approved", guides).error, /already assigned/);
});

test("terminal bookings cannot change assignments and status changes do not remove historical assignments", () => {
  for (const status of ["Completed", "Cancelled", "Rejected"]) {
    const current = { ...booking, status, assignedGuideId: "suspended" };
    assert.equal(canEditGuideAssignment(current), false);
    assert.match(changeBookingGuide(current, "approved", guides).error, /locked/);
    assert.match(changeBookingGuide(current, null, guides).error, /locked/);
    assert.equal(current.assignedGuideId, "suspended");
  }
  const current = { ...booking, assignedGuideId: "approved" };
  const suspendedGuides = guides.map((guide) => guide.id === "approved" ? { ...guide, status: "Suspended" } : guide);
  assert.equal(current.assignedGuideId, "approved");
  assert.equal(changeBookingStatus(current, "Confirmed", suspendedGuides, { ...settings, requireGuideBeforeConfirmation: true }).booking.assignedGuideId, "approved");
});

test("rejected and no-op changes leave inputs unchanged; successful changes produce activity", () => {
  const before = [{ ...booking }];
  const snapshot = JSON.stringify({ before, guides });
  for (const result of [
    changeBookingStatus(before[0], "Completed", guides, settings),
    changeBookingStatus(before[0], "Confirmed", guides, { ...settings, requireGuideBeforeConfirmation: true }),
    changeBookingGuide(before[0], "suspended", guides),
    changeBookingGuide(before[0], null, guides),
  ]) {
    assert.ok(result.error);
    assert.equal(result.booking, null);
  }
  const assigned = changeBookingGuide(before[0], "approved", guides);
  assert.equal(bookingActivities(before, [assigned.booking]).length, 1);
  const confirmed = changeBookingStatus(before[0], "Confirmed", guides, settings);
  assert.equal(bookingActivities(before, [confirmed.booking]).length, 1);
  assert.equal(JSON.stringify({ before, guides }), snapshot);
});
