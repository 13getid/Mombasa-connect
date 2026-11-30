import { test } from "node:test";
import assert from "node:assert/strict";
import { readFile } from "node:fs/promises";
import ts from "typescript";

async function moduleUrl(name, dependencies = {}) {
  const source = await readFile(new URL(`../src/admin/${name}.ts`, import.meta.url), "utf8");
  let code = ts.transpileModule(source, { compilerOptions: { module: ts.ModuleKind.ESNext, target: ts.ScriptTarget.ES2020 } }).outputText;
  for (const [specifier, url] of Object.entries(dependencies)) code = code.replace(`"${specifier}"`, JSON.stringify(url));
  return `data:text/javascript;base64,${Buffer.from(code).toString("base64")}`;
}

const csv = await moduleUrl("csv");
const guidesModule = await moduleUrl("guides");
const { bookingCsv } = await import(await moduleUrl("bookings-export", { "./csv": csv, "./guides": guidesModule }));

const booking = {
  ref: "MTD-1", customer: "Amina", phone: "0712345678", experience: "Old Town",
  date: "2026-11-14", guests: 2, source: "Website", amount: 3000,
  payment: "Paid", status: "Confirmed", assignedGuideId: "G-1",
};
const guides = [{ id: "G-1", name: "Ali" }];
const header = '"Booking Reference","Customer","Phone","Experience","Experience Date","Guests","Source","Amount (KES)","Payment","Status","Assigned Guide"';

test("booking CSV preserves column order, normal values and selected records", () => {
  const records = [booking, { ...booking, ref: "MTD-2", source: "USSD" }];
  const selected = records.filter((record) => record.source === "Website");
  const original = JSON.stringify({ records, guides });
  assert.equal(bookingCsv(selected, guides), `${header}\r\n"MTD-1","Amina","0712345678","Old Town","2026-11-14","2","Website","3000","Paid","Confirmed","Ali"`);
  assert.ok(!bookingCsv(selected, guides).includes("MTD-2"));
  assert.equal(bookingCsv([], guides), header);
  assert.equal(JSON.stringify({ records, guides }), original);
});

test("booking CSV quotes commas, quotes, multiline text and Unicode", () => {
  const csvText = bookingCsv([{ ...booking, customer: 'Mwanaisha, "Juma"', experience: "Fort\nJésus" }], guides);
  assert.ok(csvText.includes('"Mwanaisha, ""Juma""","0712345678","Fort\nJésus"'));
});

test("booking CSV protects formula-like text including whitespace and controls", () => {
  for (const value of ["=1+1", "+254 123", "-10", "@command", "  =1+1", "\t+command", "\u0001 @command", "\rtext"]) {
    const csvText = bookingCsv([{ ...booking, customer: value }], guides);
    assert.ok(csvText.includes(`"'${value}"`), `unsafe value ${JSON.stringify(value)}`);
  }
  const csvText = bookingCsv([{ ...booking, amount: -10, assignedGuideId: "G-1" }], [{ id: "G-1", name: "=guide" }]);
  assert.ok(csvText.includes('"Website","-10","Paid","Confirmed","\'=guide"'));
});

test("booking CSV preserves empty fields and missing guide labels", () => {
  const unassigned = bookingCsv([{ ...booking, customer: "", phone: "", assignedGuideId: null }], []);
  assert.ok(unassigned.includes('"MTD-1","","","Old Town"'));
  assert.ok(unassigned.endsWith('"Unassigned"'));
  assert.ok(bookingCsv([{ ...booking, assignedGuideId: "missing" }], []).endsWith('"Unknown guide"'));
});
