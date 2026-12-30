/* Opens the real app in a browser and uses it the way a person would.
   Needs Node and Playwright:   node sydney/tools/test-app.js        (add a word to run only the tests with it in their name) */
"use strict";
const http = require("http"), fs = require("fs"), path = require("path"), assert = require("assert");
const { chromium, devices } = require("playwright");
const ROOT = path.join(__dirname, "..");
const TYPES = { ".html": "text/html", ".js": "text/javascript", ".css": "text/css", ".json": "application/json", ".svg": "image/svg+xml", ".png": "image/png" };
const WEDNESDAY = "2026-12-30T10:40:00+11:00";

const server = http.createServer((req, res) => {
  const name = decodeURIComponent(req.url.split("?")[0]).replace(/\/$/, "/index.html"), file = path.join(ROOT, name);
  if (!file.startsWith(ROOT) || !fs.existsSync(file)) { res.writeHead(404); res.end(); return; }
  res.writeHead(200, { "Content-Type": TYPES[path.extname(file)] || "text/plain" }); fs.createReadStream(file).pipe(res);
});

const tests = [];
const test = (name, opt, run) => tests.push(run ? { name, opt, run } : { name, opt: {}, run: opt });

/* ---------- finding places ---------- */
test("front page lists every area, and back returns to the same spot", async ({ page, arrive }) => {
  assert.equal(await page.locator("a.area").count(), 24);
  const total = await page.locator("a.area .count").allTextContents();
  assert.equal(total.reduce((s, t) => s + parseInt(t, 10), 0), await page.evaluate(() => SYD.app.all.length));
  await page.locator('a.area[href="#area-stgeorge"]').click(); await arrive("St George & Georges River");
  await page.goBack(); await arrive("Sydney, area by area");
  assert.ok(await page.evaluate(() => document.querySelector("#view").scrollTop) > 100, "scroll position was kept");
});

for (const part of [0, 1, 2]) test("every page opens with the right heading and nothing sticks out sideways, part " + (part + 1), { phone: { width: 360, height: 740 } }, async ({ page }) => {
  const bad = await page.evaluate(async part => {
    const out = [], view = document.querySelector("#view"), next = () => new Promise(r => setTimeout(r, 0));
    const see = async (hash, want) => {
      location.hash = hash; await new Promise(r => addEventListener("hashchange", r, { once: true })); await next();
      const h = view.querySelector("h1"), text = h ? h.textContent.replace(/\u00a0/g, " ") : "";
      if (text !== want) out.push(hash + ": heading is " + text);
      if (view.scrollWidth > view.clientWidth + 1 || document.documentElement.scrollWidth > innerWidth) out.push(hash + ": wider than the screen");
      const slip = /.{0,30}(\bundefined\b|\bnull\b|\bNaN\b|\[object).{0,20}/.exec(view.textContent); if (slip) out.push(hash + ": " + slip[0]);
      const dead = [...view.querySelectorAll('a[href^="#"]')].map(a => a.getAttribute("href")).filter(x => { const m = /^#(area|p|day)-(.+)$/.exec(x); return m && !(m[1] === "area" ? SYD.app.areas.some(a => a.id === m[2]) : m[1] === "p" ? SYD.app.by[m[2]] : SYD.days.some(d => d.id === m[2])); });
      if (dead.length) out.push(hash + ": links to nowhere " + dead);
    };
    const all = SYD.app.all, half = Math.ceil(all.length / 2);
    if (part) { for (const p of all.slice((part - 1) * half, part * half)) await see("p-" + p.id, p.name); return out; }
    for (const a of SYD.app.areas) await see("area-" + a.id, a.name);
    for (const d of SYD.days) await see("day-" + d.id, d.name);
    for (const [h, t] of [["find", "Search"], ["now", "Good right now"], ["days", "Days out"], ["plan", "Your day"], ["mine", "My list"], ["add", "Add your own place"], ["about", "About this guide"]]) await see(h, t);
    return out;
  }, part);
  assert.deepEqual(bad, []);
});

test("filters narrow an area and can be cleared", async ({ page, go }) => {
  await go("area-bondi"); await page.locator(".fold").click();
  const all = await page.locator("#list .row").count();
  await page.locator('.chip[data-id="swim"]').click();
  const swims = await page.locator("#list .row").count();
  assert.ok(swims > 0 && swims < all);
  assert.equal(await page.locator('.chip[data-id="swim"] i').textContent(), String(swims));
  await page.locator('.chip[data-id="free"]').click();
  assert.ok(await page.locator("#list .row").count() <= swims);
  assert.equal(await page.locator(".mk .pin").count(), await page.locator("#list .row").count(), "the map shows the same places as the list");
  await page.locator('[data-do="clearchips"]').click();
  assert.equal(await page.locator("#list .row").count(), all);
  assert.equal(await page.locator('.chip[aria-pressed="true"]').count(), 0);
});

test("searching by word, by suburb, and for nonsense", async ({ page, type }) => {
  await type("dumplings"); assert.equal(await page.evaluate(() => location.hash), "#find");
  assert.ok(await page.locator("#list .row").count() > 0);
  await type("marrickville"); await page.locator('[data-do="near"][data-name="Marrickville"]').click();
  const metres = await page.locator("#list .row .meta").evaluateAll(l => l.map(e => { const m = /([\d.]+) (k?m) away/.exec(e.textContent); return m[1] * (m[2] === "km" ? 1000 : 1); }));
  assert.ok(metres.length >= 40 && metres.every((m, i) => !i || m >= metres[i - 1]), "closest first");
  await page.locator('[data-do="more"]').click(); assert.ok(await page.locator("#list .row").count() > metres.length);
  await type("Oatlands"); assert.match(await page.locator("#list").textContent(), /Nothing in Oatlands itself|What’s near Oatlands/);
  assert.ok(await page.locator("#list .row").count() > 0, "offers the closest places");
  await type("zzzqqq"); assert.match(await page.locator("#list").textContent(), /Nothing fits all of that/);
  await page.locator('[data-do="clearfind"]').click(); assert.equal(await page.locator("#q").inputValue(), "");
  assert.match(await page.locator("#list").textContent(), new RegExp("^\\s*" + await page.evaluate(() => SYD.app.all.length) + " places"));
});

for (const [when, time] of [["a summer morning", WEDNESDAY], ["a summer night", "2026-12-30T21:30:00+11:00"], ["a winter dawn", "2026-07-07T06:30:00+10:00"], ["a Sunday afternoon", "2027-01-03T17:45:00+11:00"]])
  test("good right now only offers places that are open, on " + when, { hash: "#now", time }, async ({ page }) => {
    for (let i = 0; i < 6; i++) {
      const closed = await page.evaluate(() => SYD.app.S.list.map(x => [x.p.name, SYD.hours.status(x.p, SYD.clock()).state]).filter(x => x[1] !== "open"));
      assert.deepEqual(closed, []);
      const n = await page.locator("#list .row").count(); assert.ok(n >= 4 && n <= 6, "gives " + n);
      await page.locator('[data-do="reshuffle"]').click();
    }
  });

test("good right now has something to say at 3 in the morning", { hash: "#now", time: "2026-07-08T03:10:00+10:00" }, async ({ page }) => { assert.ok(await page.locator("#list .row").count() > 0); });

/* ---------- keeping a list ---------- */
test("saved places, visits and notes are still there after a reload", async ({ page, go, reload }) => {
  await go("p-wylies-baths");
  await page.locator('.btn[data-do="save"]').click(); await page.locator('[data-do="been"]').click();
  await page.locator("#note").fill("Ask for the <b>deck</b>"); await page.locator("#note").blur();
  assert.equal(await page.locator('.btn[data-do="save"] span').textContent(), "Saved");
  await go("area-bondi");
  await page.locator('.row [data-do="save"]').first().click();
  await reload(); await go("p-wylies-baths");
  assert.equal(await page.locator('.btn[data-do="save"]').getAttribute("aria-pressed"), "true");
  assert.equal(await page.locator("#note").inputValue(), "Ask for the <b>deck</b>");
  await go("mine"); assert.match(await page.locator("#list").textContent(), /Want to go/);
  assert.match(await page.locator("#list").textContent(), /1 of \d+ places so far/);
  assert.equal(await page.locator("#list .why b").count(), 0, "a note is shown as text, not markup");
  await go(""); assert.match(await page.locator('a.area[href="#area-bondi"] .count').textContent(), /1 of \d+ visited/);
});

test("a copied list can be pasted into another browser", async ({ page, go, fresh }) => {
  await page.evaluate(() => { SYD.store.toggle("wylies-baths", "s"); SYD.store.toggle("sydney-park", "b"); SYD.store.setNote("sydney-park", "Kites"); SYD.store.addOwn({ name: "Nan’s bench", at: [-33.9, 151.2] }); SYD.store.setPlan(["wylies-baths", "sydney-park"]); });
  const text = await page.evaluate(() => SYD.store.pack());
  const other = await fresh("#mine");
  await other.page.locator('[data-do="paste"]').click(); await other.page.locator("#pasted").fill("not a list"); await other.page.locator("#pasteform .main").click();
  assert.match(await other.page.locator("#toast").textContent(), /doesn’t look like/);
  await other.page.locator("#pasted").fill(text); await other.page.locator("#pasteform .main").click();
  assert.match(await other.page.locator("#toast").textContent(), /Added 3 places/);
  const got = await other.page.evaluate(() => [SYD.store.saved("wylies-baths"), SYD.store.been("sydney-park"), SYD.store.note("sydney-park"), SYD.store.own().length, SYD.store.plan()]);
  assert.deepEqual(got, [true, true, "Kites", 1, ["wylies-baths", "sydney-park"]]); await other.close();
});

test("adding, naming and removing your own place", async ({ page, go }) => {
  await go("add"); assert.ok(await page.locator("#cross").isVisible());
  await page.evaluate(() => SYD.app.M.map.setView([-33.8, 151.1], 15, { animate: false }));
  const spot = await page.evaluate(() => { const c = document.querySelector("#cross").getBoundingClientRect(), m = document.querySelector("#map").getBoundingClientRect(), p = SYD.app.M.map.containerPointToLatLng([c.left + c.width / 2 - m.left, c.top + c.height / 2 - m.top]); return [p.lat, p.lng]; });
  await page.locator("#newname").fill('<img src=x onerror="window.oops=1">Secret steps'); await page.locator("#addform .main").click();
  await page.locator('[data-do="dropown"]').waitFor();
  assert.match(await page.locator("h1").textContent(), /^<img src=x/);
  assert.equal(await page.evaluate(() => window.oops), undefined);
  const at = await page.evaluate(() => SYD.store.own()[0].at);
  assert.ok(Math.abs(at[0] - spot[0]) < 0.0001 && Math.abs(at[1] - spot[1]) < 0.0001, "it lands under the cross");
  assert.match(await page.locator(".walks").textContent(), /station|wharf|metro|light rail/);
  await page.locator('[data-do="dropown"]').click(); assert.equal(await page.evaluate(() => SYD.store.own().length), 0);
  await page.locator("#toast button").click(); assert.equal(await page.evaluate(() => SYD.store.own().length), 1);
});

test("it still works when the browser refuses to store anything", { before: () => { Storage.prototype.setItem = () => { throw new Error("no"); }; } }, async ({ page, go }) => {
  await go("p-wylies-baths"); await page.locator('.btn[data-do="save"]').click();
  await go("mine"); assert.match(await page.locator("#list").textContent(), /can’t remember your list/); assert.match(await page.locator("#list").textContent(), /Wylie/);
});

test("on a phone, messages keep clear of the buttons and go when you move on", { phone: { width: 390, height: 650 }, hash: "#p-cabbage-tree-bay" }, async ({ page, arrive }) => {
  const save = page.locator('.view .btn[data-do="save"]'), said = page.locator("#toast.on");
  await save.click(); await said.waitFor(); await page.waitForTimeout(450);
  const [a, b] = [await said.boundingBox(), await page.locator("#panel").boundingBox()]; assert.ok(a.y + a.height <= b.y, "the message is above the panel");
  await page.locator('.view .btn[data-do="addday"]').click(); await page.locator("#toast button").waitFor(); assert.ok((await said.boundingBox()).height < 60, "a short message stays on one line"); await save.click();
  await page.locator(".tabs a", { hasText: "Days out" }).click(); await arrive("Days out"); assert.equal(await said.count(), 0, "it doesn’t follow you to the next page");
});

test("a mangled link opens the front page instead of nothing", { hash: "#p-%E0%A4%A" }, async ({ h1 }) => { assert.equal(await h1(), "Sydney, area by area"); });

/* a stand-in for the private storage claude.ai gives the published copy: the first answer comes from a cache, the real one a little later */
const CLAUDE = () => {
  const T = 1790000000000, docs = { "wylies-baths": { s: 1, t: T }, "sydney-park": { b: 1, n: "from my phone", t: T + 5 }, "bad id!": { s: 1, t: T }, "may-lane": "rubbish" }, sent = window.sent = [], ears = []; let sure = false;
  const snap = () => ({ docs: Object.keys(sure ? docs : {}).map(id => ({ id, data: () => docs[id] })), metadata: { fromCache: !sure } }), tell = () => ears.forEach(f => f(snap()));
  const db = { collection: path => ({ doc: id => ({ set: async v => { sent.push([path, id, v, sure]); docs[id] = JSON.parse(JSON.stringify(v)); tell(); } }), onSnapshot: next => { ears.push(next); next(snap()); setTimeout(() => { sure = true; tell(); }, 900); return () => { }; } }) };
  window.fromPhone = (id, v) => { docs[id] = v; tell(); };
  window.claude = { use: async n => n === "db" ? db : n === "user" ? { id: async () => "me42" } : null };
};
test("published on claude.ai: the list lives in the person’s own private storage", { hash: "#mine", before: CLAUDE }, async ({ page, go }) => {
  await page.evaluate(() => SYD.store.toggle("giles-baths", "s")); /* saved before the stored list has arrived */
  assert.deepEqual(await page.evaluate(() => window.sent), [], "nothing is written until the stored list has been read");
  await page.waitForFunction(() => SYD.store.where() === "account");
  assert.match(await page.locator("#kept").textContent(), /own Claude account/);
  assert.deepEqual(await page.evaluate(() => [SYD.store.saved("wylies-baths"), SYD.store.been("sydney-park"), SYD.store.note("sydney-park"), SYD.store.saved("giles-baths")]), [true, true, "from my phone", true]);
  await page.waitForFunction(() => window.sent.length === 1);
  await page.evaluate(() => { SYD.store.toggle("big-dig", "b"); SYD.store.setPlan(["big-dig"]); }); await page.waitForFunction(() => window.sent.length === 3);
  const sent = await page.evaluate(() => window.sent.map(x => x.slice(0, 2).concat(x[3]))); assert.deepEqual(sent, [["data/users/me42", "giles-baths", true], ["data/users/me42", "big-dig", true], ["data/users/me42", "_plan", true]]);
  await page.evaluate(() => window.fromPhone("may-lane", { s: 1, t: Date.now() + 50 })); await page.locator("#list", { hasText: "May Lane" }).waitFor();
  assert.equal(await page.evaluate(() => window.sent.length), 3, "what arrives is not sent back");
});

test("published on claude.ai: an update keeps the page and what was half typed", { before: () => { window.claude = { use: async () => null, hot: { snapshot: f => { window.keep = f; }, ready: f => f({ hash: "#add", typed: [["newname", "Nan’s bench"], ["newnote", "Bring tea"]] }) } }; } }, async ({ page, h1 }) => {
  assert.equal(await h1(), "Add your own place"); assert.equal(await page.locator("#newname").inputValue(), "Nan’s bench");
  await page.locator("#newnote").fill("Bring tea and cake");
  assert.deepEqual(await page.evaluate(() => window.keep()), { hash: "#add", typed: [["newname", "Nan’s bench"], ["newnote", "Bring tea and cake"]] });
});

test("published on claude.ai without storage: it says so", { hash: "#mine", before: () => { Storage.prototype.setItem = () => { throw new Error("no"); }; window.claude = { use: async () => null }; } }, async ({ page }) => {
  await page.locator("#list", { hasText: "can’t remember your list" }).waitFor();
});

/* ---------- days out ---------- */
test("building a day: add, reorder, sort, remove, undo, clear", async ({ page, go }) => {
  const plan = () => page.evaluate(() => SYD.store.plan());
  for (const id of ["wylies-baths", "sydney-park", "giles-baths", "may-lane"]) { await go("p-" + id); await page.locator('[data-do="addday"]').click(); assert.equal(await page.locator('[data-do="addday"] span').textContent(), "In your day"); }
  await go("plan"); assert.equal(await page.locator(".stops > li").count(), 4);
  await page.locator('[data-do="dn"]').first().click(); assert.deepEqual(await plan(), ["sydney-park", "wylies-baths", "giles-baths", "may-lane"]);
  await page.locator('[data-do="bestorder"]').click();
  const best = await plan(); assert.equal(Math.abs(best.indexOf("wylies-baths") - best.indexOf("giles-baths")), 1); assert.equal(Math.abs(best.indexOf("sydney-park") - best.indexOf("may-lane")), 1);
  await page.locator('[data-do="unday"]').first().click(); assert.equal((await plan()).length, 3);
  const link = await page.locator(".btns a.main").getAttribute("href"); assert.match(link, /^https:\/\/www\.google\.com\/maps\/dir\/\?api=1&origin=-33\.\d+,151\.\d+&destination=-33\.\d+,151\.\d+&waypoints=-33/);
  await page.locator('[data-do="clearday"]').click(); assert.equal((await plan()).length, 0);
  await page.locator("#toast button").click(); assert.equal((await plan()).length, 3);
});

test("a ready-made day can be used, and a shared link opens", async ({ page, go, h1, arrive }) => {
  await go("days"); assert.equal(await page.locator("a.day").count(), await page.evaluate(() => SYD.days.length));
  await page.waitForFunction(() => { const c = document.querySelector("canvas[data-still]"); return c.getContext("2d").getImageData(20, 20, 1, 1).data[3] > 0; });
  await page.locator('a.day[href="#day-pool-crawl"]').click(); await page.locator('[data-do="useday"]').click();
  await arrive("Your day"); assert.ok(await page.locator(".stops > li").count() >= 5);
  await go("day-may-lane--sydney-park--not-a-place"); assert.equal(await h1(), "A day someone sent you"); assert.equal(await page.locator(".stops > li").count(), 2);
});

/* ---------- the map ---------- */
test("tapping the map: a number, some land, a pin", async ({ page, go, arrive }) => {
  await page.locator(".keytab", { hasText: "19" }).click(); await arrive("Cronulla & the Royal National Park");
  await go(""); await page.waitForTimeout(700); /* let the map settle */
  const xy = await page.evaluate(() => { const p = SYD.app.M.map.latLngToContainerPoint([-33.93, 150.72]), m = document.querySelector("#map").getBoundingClientRect(); return [p.x + m.left, p.y + m.top]; });
  await page.mouse.click(xy[0], xy[1]); await arrive("Penrith & Blacktown");
  await go("area-bondi"); await page.locator('.mk[aria-label$="Waverley Cemetery"]').click(); await arrive("Waverley Cemetery");
  assert.equal(await page.locator(".mk.on").count(), 1);
});

test("overlapping numbers join up, and tapping them zooms in", { phone: { width: 390, height: 844 } }, async ({ page }) => {
  const z = () => page.evaluate(() => SYD.app.M.map.getZoom()), was = await z();
  await page.locator(".keytab", { hasText: "Inner Sydney" }).click(); await page.waitForFunction(w => SYD.app.M.map.getZoom() > w, was);
});

test("the map buttons and credit can be seen and used", async ({ page, go }) => {
  for (const b of ["whole", "locate", "zoomin", "zoomout"]) {
    const top = await page.evaluate(d => { const el = document.querySelector(`[data-do="${d}"]`), r = el.getBoundingClientRect(), hit = document.elementFromPoint(r.left + r.width / 2, r.top + r.height / 2); return el.contains(hit); }, b);
    assert.ok(top, b + " is on top of the map");
  }
  assert.ok(await page.evaluate(() => { const a = document.querySelector(".credit a"), r = a.getBoundingClientRect(); return a.contains(document.elementFromPoint(r.left + 5, r.top + 5)); }), "credit is on top");
  const z = await page.evaluate(() => SYD.app.M.map.getZoom()); await page.locator('[data-do="zoomin"]').click(); await page.waitForFunction(w => SYD.app.M.map.getZoom() > w, z);
});

test("near me works, and asks for a suburb when the browser won’t say", async ({ page, context, go, arrive }) => {
  await page.locator('[data-do="locate"]').click(); await arrive("Search"); assert.match(await page.locator("#toast").textContent(), /Type your suburb/);
  assert.equal(await page.evaluate(() => document.activeElement.id), "q");
  await go(""); await context.grantPermissions(["geolocation"]); await context.setGeolocation({ latitude: -33.92, longitude: 151.255 });
  await page.locator('[data-do="locate"]').click(); await arrive("Search"); await page.locator("#list", { hasText: "away" }).waitFor();
  assert.match(await page.locator("#list").textContent(), /nearest to you first/); assert.equal(await page.locator(".me").count() > 0, true);
});

test("near me from another city asks where to start", async ({ page, context, arrive }) => {
  await context.grantPermissions(["geolocation"]); await context.setGeolocation({ latitude: -37.81, longitude: 144.96 });
  await page.locator('[data-do="locate"]').click(); await arrive("Search"); assert.match(await page.locator("#toast").textContent(), /You’re about 7\d\d km from Sydney/);
});

test("the panel on a phone drags, taps and grows", { phone: { width: 390, height: 844 } }, async ({ page, go }) => {
  const h = () => page.evaluate(() => document.querySelector("#panel").offsetHeight), full = await page.evaluate(() => document.querySelector(".mapwrap").clientHeight);
  const drag = async to => { const b = await page.locator("#grab").boundingBox(), x = b.x + b.width / 2; await page.mouse.move(x, b.y + 12); await page.mouse.down(); for (let i = 1; i <= 8; i++) { await page.mouse.move(x, b.y + 12 + (to - b.y) * i / 8); await page.waitForTimeout(16); } await page.waitForTimeout(120); await page.mouse.up(); await page.waitForTimeout(350); };
  assert.ok(Math.abs(await h() - full * 0.52) < 3, "opens half way");
  await drag(80); assert.ok(Math.abs(await h() - full) < 3, "drags up to full");
  await page.locator(".tomap").click(); await page.waitForTimeout(350); assert.ok(Math.abs(await h() - full * 0.52) < 3, "the Map button goes back to half");
  await drag(770); assert.ok(await h() < 130, "drags down out of the way");
  await page.locator("#grab").click(); await page.waitForTimeout(350); assert.ok(Math.abs(await h() - full * 0.52) < 3, "a tap brings it back");
  await go("area-city"); await page.evaluate(() => { document.querySelector("#view").scrollTop = 200; }); await page.waitForTimeout(400); assert.ok(Math.abs(await h() - full) < 3, "reading on opens it up");
});

/* ---------- everything else ---------- */
test("works without reception once it has been opened", { workers: true }, async ({ page, context }) => {
  await page.waitForFunction(() => navigator.serviceWorker.controller);
  await context.setOffline(true); await page.reload(); await page.waitForFunction(() => window.SYD && SYD.app && SYD.app.M.letters);
  await page.evaluate(() => { location.hash = "#p-wylies-baths"; }); await page.waitForFunction(() => SYD.basemap.streets());
  assert.equal(await page.locator("h1").textContent(), "Wylie's Baths");
});

test("opens as a file, straight from a folder", { file: true }, async ({ page, go, h1 }) => { await go("area-city"); assert.equal(await h1(), "City & The Rocks"); });

test("an address that isn’t there goes to the front page", { hash: "#p-atlantis" }, async ({ page, h1 }) => { assert.equal(await h1(), "Sydney, area by area"); });

test("keyboard: tab reaches the list, enter opens, focus moves to the heading", async ({ page, arrive }) => {
  const order = []; for (let i = 0; i < 9; i++) { await page.keyboard.press("Tab"); order.push(await page.evaluate(() => (document.activeElement.textContent || document.activeElement.id).trim())); }
  assert.ok(order.some(t => /Good right now/.test(t)), "the list comes before the map: " + order.join(" | "));
  await page.locator('a.area[href="#area-manly"]').focus(); await page.keyboard.press("Enter"); await arrive("Manly to Long Reef");
  assert.equal(await page.evaluate(() => document.activeElement.tagName), "H1");
});

/* ---------- running them ---------- */
(async () => {
  await new Promise(r => server.listen(0, "127.0.0.1", r));
  const base = "http://127.0.0.1:" + server.address().port + "/index.html", browser = await chromium.launch(), only = process.argv[2];
  async function start(opt, hash) {
    const phone = opt.phone ? { ...devices["Pixel 7"], viewport: opt.phone, screen: opt.phone, deviceScaleFactor: 1 } : { viewport: { width: 1280, height: 820 } };
    const context = await browser.newContext({ ...phone, serviceWorkers: opt.workers ? "allow" : "block" }), page = await context.newPage(), faults = [];
    page.on("pageerror", e => faults.push("error: " + e.message));
    page.on("console", m => { if (m.type() === "error") faults.push("console: " + m.text()); });
    page.on("request", r => { if (!/^(http:\/\/127\.0\.0\.1|file:|data:|blob:)/.test(r.url())) faults.push("asked another site for " + r.url()); });
    page.setDefaultTimeout(10000);
    if (opt.before) await page.addInitScript(opt.before);
    await page.addInitScript(t => { const from = new Date(t).getTime(), o = Date.now(); window.SYD = { areas: [], clock: () => new Date(from + Date.now() - o) }; }, opt.time || WEDNESDAY);
    const ready = () => page.waitForFunction(() => window.SYD && SYD.app && SYD.app.M.letters);
    await page.goto((opt.file ? "file://" + path.join(ROOT, "index.html") : base) + (hash || "")); await ready();
    const tools = {
      page, context, faults, close: () => context.close(),
      go: async h => { if (await page.evaluate(x => location.hash.slice(1) === x, h)) return; await page.evaluate(x => new Promise(r => { addEventListener("hashchange", () => setTimeout(r, 30), { once: true }); location.hash = x; }), h); },
      arrive: t => page.waitForFunction(t => { const h = document.querySelector("#view h1"); return h && h.textContent.replace(/\u00a0/g, " ") === t; }, t),
      h1: async () => (await page.locator("h1").textContent()).replace(/\u00a0/g, " "),
      type: async t => { await page.locator("#q").fill(t); await page.waitForTimeout(60); }, reload: async () => { await page.reload(); await ready(); }
    };
    return tools;
  }
  const chosen = tests.filter(t => !only || t.name.includes(only)); let failed = 0, i = 0;
  await Promise.all(Array.from({ length: 4 }, async () => {
    while (i < chosen.length) {
      const t = chosen[i++], from = Date.now(); let tools = null;
      try {
        tools = await start(t.opt, t.opt.hash);
        await t.run({ ...tools, fresh: h => start({}, h) });
        assert.deepEqual(tools.faults, []);
        console.log("ok    " + t.name + "  (" + ((Date.now() - from) / 1000).toFixed(1) + " s)");
      } catch (e) { failed++; console.log("FAIL  " + t.name + "\n      " + String(e.message).split("\n").slice(0, 12).join("\n      ") + "\n      line " + Array.from(String(e.stack).matchAll(/test-app\.js:(\d+)/g), m => m[1]).join(", from ")); }
      if (tools) await tools.close();
    }
  }));
  await browser.close(); server.close();
  console.log(failed ? failed + " of " + chosen.length + " tests failed." : "All " + chosen.length + " app tests passed.");
  process.exitCode = failed ? 1 : 0;
})();
