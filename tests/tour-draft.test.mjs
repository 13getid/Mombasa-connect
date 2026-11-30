import { test } from "node:test";
import assert from "node:assert/strict";
import { readFile } from "node:fs/promises";
import ts from "typescript";

const source = await readFile(new URL("../src/admin/tours.ts", import.meta.url), "utf8");
const code = ts.transpileModule(source, { compilerOptions: { module: ts.ModuleKind.ESNext, target: ts.ScriptTarget.ES2020 } }).outputText;
const { tourDraft, isTourDraftDirty, initialTours, validateTour } =
  await import(`data:text/javascript;base64,${Buffer.from(code).toString("base64")}`);

test("new and existing drafts are clean until a field changes, and clean again when reverted", () => {
  for (const original of [tourDraft(undefined), tourDraft(initialTours[0])]) {
    assert.equal(isTourDraftDirty({ ...original }, original), false);
    for (const [field, value] of Object.entries({ name: "Changed", category: "Coastal Activities", location: "Changed", duration: "Changed", price: "99", shortDescription: "Changed", fullDescription: "Changed", image: "/changed" })) {
      const changed = { ...original, [field]: value };
      assert.equal(isTourDraftDirty(changed, original), true, field);
      assert.equal(isTourDraftDirty({ ...changed, [field]: original[field] }, original), false, field);
    }
  }
});

test("invalid drafts remain dirty and saved normalized values form a clean baseline", () => {
  const saved = tourDraft(initialTours[0]);
  const invalid = { ...saved, name: "" };
  assert.ok(validateTour(invalid, initialTours, initialTours[0].id).name);
  assert.equal(isTourDraftDirty(invalid, saved), true);
  const updated = { ...initialTours[0], name: "Updated tour", price: 2000 };
  const newBaseline = tourDraft(updated);
  assert.equal(isTourDraftDirty(tourDraft(updated), newBaseline), false);
  assert.equal(isTourDraftDirty({ ...newBaseline, price: "2001" }, newBaseline), true);
});
