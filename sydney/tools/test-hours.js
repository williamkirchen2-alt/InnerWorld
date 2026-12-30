/* node sydney/tools/test-hours.js */
"use strict";
const assert = require("assert");
global.window = global;
require("../hours.js");
const H = SYD.hours;
/* a moment in Sydney: at("2026-12-29T10:00") */
const at = s => { const day = s.slice(0, 10); return new Date(s + ":00" + (H.isDst(day) ? "+11:00" : "+10:00")); };
const st = (p, when) => H.status(Object.assign({ at: [-33.86, 151.21] }, p), at(when));
let n = 0; const ok = (name, fn) => { try { fn(); n++; } catch (e) { console.log("FAILED: " + name + "\n  " + e.message); process.exitCode = 1; } };

ok("weekly hours", () => {
  const p = { hours: "Th-Sa 10:00-17:00" };
  assert.strictEqual(st(p, "2026-12-31T11:00").text, "Open until 5pm");
  assert.strictEqual(st(p, "2026-12-31T16:20").text, "Closes soon, at 5pm");
  assert.strictEqual(st(p, "2026-12-31T09:59").text, "Opens at 10am");
  assert.strictEqual(st(p, "2026-12-31T17:00").state, "closed");
  assert.strictEqual(st(p, "2026-12-29T11:00").text, "Closed now, opens Thursday 10am");
  assert.strictEqual(st(p, "2026-12-30T20:00").text, "Closed now, opens tomorrow 10am");
});
ok("two sessions a day and wrapped day ranges", () => {
  const p = { hours: "Mo-Fr 08:00-12:00,16:00-19:00; Sa,Su 08:00-19:00" };
  assert.strictEqual(st(p, "2026-11-10T13:00").text, "Opens at 4pm");
  assert.strictEqual(st(p, "2026-11-10T17:00").text, "Open until 7pm");
  assert.strictEqual(st({ hours: "Fr-Mo 10:00-16:00" }, "2026-11-09T12:00").state, "open");
  assert.strictEqual(st({ hours: "Fr-Mo 10:00-16:00" }, "2026-11-10T12:00").state, "closed");
});
ok("past midnight", () => {
  const p = { hours: "Fr,Sa 18:00-02:00" };
  assert.strictEqual(st(p, "2026-11-14T01:30").text, "Closes soon, at 2am");
  assert.strictEqual(st(p, "2026-11-14T02:30").state, "closed");
  assert.strictEqual(st({ hours: "Mo-Sa 17:00-24:00" }, "2026-11-13T23:00").text, "Closes soon, at midnight");
});
ok("daylight saving hours", () => {
  const p = { hours: "Mo-Su 07:00-17:00", dst: "Mo-Su 07:00-19:00" };
  assert.strictEqual(st(p, "2026-12-29T18:30").state, "open");
  assert.strictEqual(st(p, "2026-07-01T18:30").state, "closed");
  assert.strictEqual(H.isDst("2026-10-03"), false); assert.strictEqual(H.isDst("2026-10-04"), true);
  assert.strictEqual(H.isDst("2027-04-03"), true); assert.strictEqual(H.isDst("2027-04-04"), false);
});
ok("the clock is Sydney's, not the phone's", () => {
  const s = H.sydney(new Date("2026-12-29T13:30:00Z"));
  assert.deepStrictEqual([s.iso, s.min, s.dow, s.dst], ["2026-12-30", 30, 3, true]);
  const w = H.sydney(new Date("2026-06-30T14:05:00Z"));
  assert.deepStrictEqual([w.iso, w.min, w.dow, w.dst], ["2026-07-01", 5, 3, false]);
});
ok("sunrise and sunset", () => {
  const near = (a, h, m) => assert.ok(Math.abs(a - (h * 60 + m)) <= 3, `${H.clock(a)} should be about ${h}:${m}`);
  const s = H.sun("2026-12-29", -33.87, 151.21); near(s.rise, 5, 46); near(s.set, 20, 9);
  const j = H.sun("2026-06-21", -33.87, 151.21); near(j.rise, 7, 0); near(j.set, 16, 54);
  assert.strictEqual(st({ hours: "day" }, "2026-12-29T12:00").text, "Open until dark, about 8.10pm");
  assert.strictEqual(st({ hours: "day" }, "2026-12-29T21:00").state, "closed");
});
ok("public holidays", () => {
  const want = { "2026-04-03": "Good Friday", "2026-04-27": "Anzac Day holiday", "2026-06-08": "King's Birthday", "2026-10-05": "Labour Day", "2026-12-28": "Boxing Day holiday", "2027-01-01": "New Year's Day", "2027-01-26": "Australia Day", "2027-03-26": "Good Friday", "2027-03-29": "Easter Monday", "2027-04-26": "Anzac Day holiday", "2027-06-14": "King's Birthday", "2027-10-04": "Labour Day", "2027-12-27": "Christmas holiday", "2027-12-28": "Boxing Day holiday", "2028-01-03": "New Year holiday", "2028-04-14": "Good Friday" };
  Object.keys(want).forEach(d => assert.strictEqual(H.holiday(d), want[d], d));
  assert.strictEqual(H.holiday("2026-12-29"), null);
  assert.strictEqual(st({ hours: "Mo-Su 10:00-17:00" }, "2027-01-26T12:00").holiday, "Australia Day");
});
ok("days off and dated closures", () => {
  const p = { hours: "Mo-Su 10:00-17:00", off: "goodfri xmas" };
  assert.strictEqual(st(p, "2026-12-25T12:00").text, "Closed for Christmas Day, opens tomorrow 10am");
  assert.strictEqual(st({ hours: "Mo-Su 10:00-16:00", off: "hols" }, "2027-01-26T12:00").state, "closed");
  assert.strictEqual(st({ hours: "Fr-Su 11:00-16:00", off: "sun1" }, "2027-02-07T12:00").text, "Closed on the first Sunday of the month, opens Friday 11am");
  assert.strictEqual(st({ hours: "Fr-Su 11:00-16:00", off: "sun1" }, "2027-02-14T12:00").state, "open");
  assert.strictEqual(st({ hours: "day", off: "xmas" }, "2026-12-25T12:00").text, "Closed for Christmas Day");
  const q = { hours: "Mo-Fr 10:00-17:00", shut: [["2026-12-21", "2027-01-03", "Closed for the summer break"]] };
  assert.strictEqual(st(q, "2026-12-29T12:00").text, "Closed for the summer break");
  assert.strictEqual(st(q, "2027-01-04T12:00").state, "open");
});
ok("seasons and unknown hours", () => {
  const p = { hours: "Mo-Su 06:45-19:00", months: [10, 11, 12, 1, 2, 3, 4] };
  assert.strictEqual(st(p, "2026-07-01T12:00").text, "Out of season, runs October to April");
  assert.strictEqual(st(p, "2026-12-29T12:00").state, "open");
  assert.strictEqual(H.season([8, 9]), "August to September");
  assert.strictEqual(st({ hours: null }, "2026-12-29T12:00").state, "unknown");
  assert.strictEqual(st({ hours: "24h" }, "2026-12-29T03:00").text, "Open any time");
});
ok("how hours are written out", () => {
  assert.strictEqual(H.describe("Mo-Su 10:00-17:00"), "Daily 10am–5pm");
  assert.strictEqual(H.describe("Mo-Fr 10:00-17:00; Sa,Su 12:00-16:00"), "Mon–Fr 10am–5pm; Sat, Sun noon–4pm".replace("Mon–Fr ", "Mon–Fri "));
  assert.strictEqual(H.describe("Mo,Th-Su 10:00-16:00"), "Mon, Thu–Sun 10am–4pm");
  assert.strictEqual(H.describe("Mo-Fr 08:00-12:00,16:00-19:00"), "Mon–Fri 8am–noon and 4pm–7pm");
  assert.strictEqual(H.describe("Mo-Su 09:00-16:45"), "Daily 9am–4.45pm");
  assert.strictEqual(H.describe("24h"), "Any time");
});
ok("mistakes are caught", () => {
  ["Mon 10:00-17:00", "Mo 10-17", "Mo 10:00-25:00", "Mo", "closed", "Mo 10:00-17:70"].forEach(s => assert.ok(H.problem(s), s));
  assert.strictEqual(H.problem("Mo-Su 10:00-17:00"), null);
});
if (!process.exitCode) console.log(`All ${n} opening-hours tests passed.`);
