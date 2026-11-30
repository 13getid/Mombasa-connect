import { test } from "node:test";
import assert from "node:assert/strict";
import { readFile } from "node:fs/promises";
import ts from "typescript";

const source = await readFile(new URL("../src/guide/calendar.ts", import.meta.url), "utf8");
const javascript = ts.transpileModule(source, {
  compilerOptions: { module: ts.ModuleKind.ESNext },
}).outputText;
const { calendarDays } = await import(
  `data:text/javascript;base64,${Buffer.from(javascript).toString("base64")}`
);

test("calendar dates align with Monday-first weekdays and include each day exactly once", () => {
  for (const [year, month, length, offset] of [
    [2026, 10, 30, 6],
    [2026, 11, 31, 1],
    [2027, 1, 28, 0],
    [2028, 1, 29, 1],
    [2027, 2, 31, 0],
  ]) {
    const days = calendarDays(year, month);
    assert.equal(days.length % 7, 0);
    assert.equal(days.indexOf(1), offset);
    assert.deepEqual(days.filter((day) => day !== null), Array.from({ length }, (_, i) => i + 1));
    for (let day = 1; day <= length; day++) {
      assert.equal(days.indexOf(day) % 7, (new Date(year, month, day, 12).getDay() + 6) % 7);
    }
  }
});
