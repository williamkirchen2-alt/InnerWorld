#!/usr/bin/env node
/* Checks the places files for mistakes. Run it after you edit them:
     node sydney/tools/check.js
   It prints what is wrong and where, or says everything is fine. */
"use strict";
const fs = require("fs"), path = require("path");
const root = path.join(__dirname, ".."), dir = path.join(root, "data");
global.window = global;
const load = f => require(path.join(root, f));
load("hours.js");
const files = fs.readdirSync(dir).filter(f => /^\d+-.*\.js$/.test(f)).sort((a, b) => parseInt(a) - parseInt(b));
files.forEach(f => load("data/" + f));
["days.js", "nearest.js"].forEach(f => load("data/" + f));

const KINDS = "swim walk view garden art history food boat odd".split(" ");
const TAGS = "free kids dogs rain night nocar flat".split(" ");
const KNOWN = "id name suburb kind at why tip best cost mins hours dst off open note shut months get tags link checked warn".split(" ");
const errors = [], warnings = [], ids = new Map();
const err = (p, m) => errors.push(`${p}: ${m}`), warn = (p, m) => warnings.push(`${p}: ${m}`);
const words = s => s.trim().split(/\s+/).length;

const nos = new Set(), areaIds = new Set();
SYD.areas.forEach(a => {
  if (areaIds.has(a.id)) err(a.id, "area id used twice"); areaIds.add(a.id);
  if (nos.has(a.no)) err(a.id, "area number used twice"); nos.add(a.no);
  if (!/^[a-z0-9-]+$/.test(a.id)) err(a.id, "area id may only use small letters, numbers and hyphens");
  ["name", "short", "intro", "getting"].forEach(k => a[k] || err(a.id, "area is missing " + k));
  a.places.forEach(p => {
    const w = `${a.id} / ${p.id || p.name}`;
    Object.keys(p).forEach(k => KNOWN.includes(k) || err(w, `unknown line "${k}"`));
    ["id", "name", "suburb", "kind", "at", "why", "tip", "best", "cost", "mins", "get"].forEach(k => p[k] || err(w, "missing " + k));
    if (!("hours" in p)) err(w, "missing hours (use null if you don't know)");
    if (!/^[a-z0-9-]+$/.test(p.id)) err(w, "id may only use small letters, numbers and hyphens");
    if (ids.has(p.id)) err(w, "id already used in " + ids.get(p.id)); ids.set(p.id, a.id);
    if (!KINDS.includes(p.kind)) err(w, `kind "${p.kind}" is not one of ${KINDS.join(", ")}`);
    const [la, lo] = p.at || [];
    if (!(la < -33.2 && la > -34.4 && lo > 150.1 && lo < 151.6)) err(w, `position ${la}, ${lo} is not in greater Sydney`);
    const t = (p.tags || "").split(" ").filter(Boolean);
    t.forEach(x => TAGS.includes(x) || err(w, `tag "${x}" is not one of ${TAGS.join(", ")}`));
    if (new Set(t).size !== t.length) err(w, "same tag twice");
    const free = /^free\b/i.test(p.cost), tagged = t.includes("free");
    if (free && !tagged && p.kind !== "food" && !/weekday|when|on foot/i.test(p.cost)) warn(w, `cost says "${p.cost}" but the free tag is missing`);
    if (!free && tagged && !/free|donation/i.test(p.cost)) warn(w, `tagged free but cost says "${p.cost}"`);
    for (const k of ["hours", "dst"]) if (p[k]) { const e = SYD.hours.problem(p[k]); if (e) err(w, `${k} "${p[k]}": ${e}`); }
    (p.off || "").split(" ").filter(Boolean).forEach(o => /^(goodfri|xmas|boxing|newyear|hols|sun1|\d\d-\d\d)$/.test(o) || err(w, `off "${o}" is not known`));
    if (p.link && !/^https:\/\/[^\s"]+$/.test(p.link)) err(w, "link must start with https://");
    (p.shut || []).forEach(s => (/^\d{4}-\d\d-\d\d$/.test(s[0]) && /^\d{4}-\d\d-\d\d$/.test(s[1]) && s[0] <= s[1] && s[2]) || err(w, "shut needs a first day, a last day and a reason"));
    (p.months || []).forEach(m => (Number.isInteger(m) && m >= 1 && m <= 12) || err(w, "months must be numbers from 1 to 12"));
    if (words(p.why) > 62) warn(w, `why is long (${words(p.why)} words)`);
    if (words(p.why) < 20) warn(w, `why is short (${words(p.why)} words)`);
    if (words(p.tip) > 44) warn(w, `tip is long (${words(p.tip)} words)`);
    for (const k of ["why", "tip", "warn", "note", "best", "cost", "get", "open"]) {
      const s = p[k]; if (!s) continue;
      if (/\s{2,}|^\s|\s$/.test(s)) err(w, k + " has stray spaces");
      if (/hidden gem|must-see|must-visit|nestled|boasts|vibrant|bustling|breathtaking|oasis|stunning|iconic/i.test(s)) warn(w, `${k} uses a worn-out word: ${s.match(/hidden gem|must-see|must-visit|nestled|boasts|vibrant|bustling|breathtaking|oasis|stunning|iconic/i)[0]}`);
      if (/—/.test(s)) warn(w, k + " has a long dash");
    }
    for (const k of ["why", "tip"]) if (p[k] && !/[.!?)]$/.test(p[k])) err(w, k + " should end with a full stop");
  });
});
const all = SYD.areas.flatMap(a => a.places);
all.forEach((p, i) => all.slice(i + 1).forEach(q => {
  const m = Math.hypot((p.at[0] - q.at[0]) * 110900, (p.at[1] - q.at[1]) * 92400);
  if (m < 12) warn(p.id, `is within ${Math.round(m)} m of ${q.id}`);
}));
const dayIds = new Set();
SYD.days.forEach(d => {
  if (dayIds.has(d.id)) err("day " + d.id, "id used twice"); dayIds.add(d.id);
  d.stops.forEach(s => { if (!ids.has(s[0])) err("day " + d.id, `no place called "${s[0]}"`); if (!s[1] || !s[2]) err("day " + d.id, `stop ${s[0]} needs a time and a note`); });
});
Object.keys(SYD.nearest).forEach(k => ids.has(k) || warn("nearest.js", `no place called "${k}"`));

if (warnings.length) console.log("Worth a look:\n  " + warnings.join("\n  "));
if (errors.length) { console.log("\nNeeds fixing:\n  " + errors.join("\n  ")); process.exitCode = 1; }
else console.log(`\nAll good: ${all.length} places in ${SYD.areas.length} areas, ${SYD.days.length} ready-made days.`);
