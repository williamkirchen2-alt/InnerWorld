/* The Back Way: the app.
   Pages are chosen by the part of the address after #:
     (nothing) areas · area-bondi · p-wylies-baths · find · now · days · day-free-city · plan · mine · add · about */
(function () {
  "use strict";
  const SYD = window.SYD, H = SYD.hours, store = SYD.store, maps = SYD.basemap;
  const $ = (s, r) => (r || document).querySelector(s), $$ = (s, r) => Array.from((r || document).querySelectorAll(s));
  const view = $("#view"), panel = $("#panel"), app = $("#app"), field = $("#q");
  const published = !!window.claude;                       /* the copy on claude.ai, not the website */
  const calm = window.matchMedia && matchMedia("(prefers-reduced-motion: reduce)").matches;
  const wideQuery = matchMedia("(min-width: 860px), (min-width: 640px) and (max-height: 520px)");
  const wide = () => wideQuery.matches;
  const now = () => (SYD.clock ? SYD.clock() : new Date());

  /* ---------- places ---------- */
  const KINDS = { swim: "Swim", walk: "Walk", view: "View", garden: "Garden", art: "Art", history: "History", food: "Food and drink", boat: "On the water", odd: "Curiosity" };
  const CONDS = { open: "Open now", free: "Free", rain: "Rainy day", kids: "Good with kids", dogs: "Dogs allowed", night: "After dark", nocar: "No car needed", flat: "Mostly flat", fresh: "Not been yet" };
  const SUITS = { kids: "good with kids", dogs: "dogs allowed on a lead", rain: "fine in the rain", night: "good after dark", nocar: "no car needed", flat: "mostly flat" };
  const ALSO = {
    swim: "swim swimming pool pools beach beaches baths water snorkel dip", walk: "walk walks walking bushwalk hike hiking track trail stroll", view: "view views lookout lookouts sunset sunrise",
    garden: "garden gardens park parks nature flowers trees", art: "art arts gallery galleries sculpture mural murals street", history: "history historic heritage museum museums old", food: "food eat eating drink drinks coffee cafe cafes restaurant restaurants bar bars pub pubs beer lunch dinner breakfast",
    boat: "boat boats ferry ferries island islands harbour", odd: "odd weird strange unusual curious curiosity quirky",
    free: "free cheap", rain: "rain rainy wet indoor indoors inside", kids: "kids kid children child family families toddler", dogs: "dog dogs", night: "night evening late dark", nocar: "train public transport", flat: "flat pram wheelchair easy"
  };
  const REGIONS = [["The city and the east", 1, 7], ["The inner west", 8, 10], ["The north", 11, 15], ["The west and south", 16, 19], ["Further out", 20, 23], ["On the water", 24, 24]];
  const areas = SYD.areas, areaBy = {}, all = [], by = {};
  areas.forEach((a, i) => {
    a.i = i; areaBy[a.id] = a;
    a.places.forEach((p, n) => {
      p.area = a; p.n = n + 1; p.has = new Set((p.tags || "").split(" ").filter(Boolean));
      const extra = [ALSO[p.kind]].concat(Array.from(p.has, t => ALSO[t] || "")).join(" ");
      p.find = { name: plainText(p.name), place: plainText(p.suburb + " " + a.name), kind: plainText(KINDS[p.kind] + " " + extra), text: plainText([p.why, p.tip, p.best, p.get, p.note].join(" ")) };
      all.push(p); by[p.id] = p;
    });
  });
  function own(o) { return { id: o.id, name: o.name, suburb: o.suburb || "Your own place", kind: "own", at: o.at, own: true, has: new Set(), hours: null }; }
  function get(id) { return by[id] || store.own().filter(o => o.id === id).map(own)[0] || null; }
  function plainText(s) { return " " + String(s).toLowerCase().normalize("NFD").replace(/[\u0300-\u036f]/g, "").replace(/[’'ʼ]/g, "").replace(/[^a-z0-9]+/g, " ").trim() + " "; }

  /* ---------- building pages: everything put into a page this way is escaped ---------- */
  class Safe { constructor(s) { this.s = s; } }
  const esc = s => String(s).replace(/[&<>"']/g, c => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" }[c]));
  const put = v => v == null || v === false ? "" : v instanceof Safe ? v.s : Array.isArray(v) ? v.map(put).join("") : esc(v);
  const html = (t, ...v) => new Safe(t.reduce((s, part, i) => s + part + (i < v.length ? put(v[i]) : ""), ""));
  const icon = (n, c) => new Safe(`<svg class="ic${c ? " " + c : ""}" aria-hidden="true"><use href="#i-${n}"/></svg>`);
  const count = (n, one, many) => n + " " + (n === 1 ? one : many || one + "s");
  const cap = s => s.charAt(0).toUpperCase() + s.slice(1);
  const nice = s => s.replace(/ \/ /g, "\u00a0/ ");          /* a slash stays with the word before it */

  /* ---------- distance and time ---------- */
  function metres(a, b) { const k = Math.PI / 180, x = (b[1] - a[1]) * Math.cos((a[0] + b[0]) / 2 * k), y = b[0] - a[0]; return Math.hypot(x, y) * 111195; }
  function far(m) { return m < 975 ? Math.max(50, Math.round(m / 50) * 50) + " m" : (m < 9500 ? (Math.round(m / 100) / 10).toFixed(1).replace(".0", "") : Math.round(m / 1000)) + " km"; }
  const minutes = m => Math.max(1, Math.round(m / 80));
  function spend(m) {
    if (m < 60) return m + " min";
    if (m >= 240) return "Half a day";
    const h = Math.round(m / 30) / 2; return (h % 1 ? Math.floor(h) + "½" : h) + (h === 1 ? " hour" : " hours");
  }
  function brief(p) {
    const s = H.status(p, now());
    if (p.own) return html``;
    let t = s.text.replace(/^Closed now, o/, "O").replace(" for the summer break", "");
    if (s.state === "unknown") t = "Check times";
    else if (p.hours === "24h" && s.state === "open") t = "Any time";
    else if (p.hours === "day") t = s.state === "open" ? "Until dark" : /^Closed|^No |^Out/.test(s.text) ? s.text : "Daylight only";
    return html`<span class="st ${s.soon ? "soon" : s.state === "open" && p.hours !== "24h" && p.hours !== "day" ? "open" : ""}" data-brief="${p.id}">${t}</span>`;
  }
  const gmap = p => "https://www.google.com/maps/dir/?api=1&destination=" + p.at.join(",");
  const amap = p => "https://maps.apple.com/?daddr=" + p.at.join(",");
  const photos = p => "https://www.google.com/maps/search/?api=1&query=" + encodeURIComponent(p.name + ", " + p.suburb + " NSW");
  function route(ps) {
    const len = ps.reduce((s, p, i) => s + (i ? metres(ps[i - 1].at, p.at) : 0), 0) * 1.3, at = p => p.at.join(",");
    if (ps.length < 2) return gmap(ps[0]);
    const mid = ps.slice(1, -1).map(at).join("|");
    return "https://www.google.com/maps/dir/?api=1&origin=" + at(ps[0]) + "&destination=" + at(ps[ps.length - 1]) + (mid ? "&waypoints=" + encodeURIComponent(mid) : "") + "&travelmode=" + (len < 9000 ? "walking" : "driving");
  }

  /* ---------- what is on screen ---------- */
  const S = { name: "", arg: "", list: [], from: null, focus: null, line: null, hot: null, sheet: "half", grown: false, key: true };
  const Q = { q: "", kinds: new Set(), conds: new Set(), near: null, shown: 40 };
  const A = { id: "", kinds: new Set(), conds: new Set() };
  let picks = null;

  function fits(p, f) {
    if (f.kinds.size && !f.kinds.has(p.kind)) return false;
    for (const c of f.conds) {
      if (c === "open") { if (H.status(p, now()).state !== "open") return false; }
      else if (c === "fresh") { if (store.been(p.id)) return false; }
      else if (!p.has.has(c)) return false;
    }
    return true;
  }
  function score(p, words) {
    let sum = 0;
    for (const w of words) {
      const f = p.find, start = " " + w; let s = 0;
      if (f.name.includes(start + " ")) s = 14; else if (f.name.includes(start)) s = 11; else if (f.place.includes(start)) s = 8;
      else if (f.kind.includes(start + " ") || (w.length > 3 && f.kind.includes(start))) s = 6; else if (f.text.includes(start)) s = 3; else if (w.length > 3 && f.name.includes(w)) s = 3;
      if (!s) return 0; sum += s;
    }
    return sum;
  }
  function suburbs(q) {
    const t = plainText(q).trim(); if (t.length < 2 || !SYD.map) return [];
    const list = SYD.map.suburbs.filter(s => s[3] >= 0).map(s => ({ name: s[0] === "City" ? "Sydney city" : s[0], at: [s[2], s[1]], key: plainText(s[0]).trim() }));
    const hit = list.filter(s => s.key === t || (t.length > 2 && s.key.startsWith(t))).sort((a, b) => (b.key === t) - (a.key === t) || a.key.length - b.key.length);
    return hit.slice(0, 3);
  }
  function results() {
    const words = plainText(Q.q).trim().split(" ").filter(w => w && !/^(the|a|in|at|of|and|to|near|for|with|on)$/.test(w));
    let list = all.filter(p => fits(p, Q));
    if (words.length) list = list.map(p => [p, score(p, words)]).filter(x => x[1]).sort((a, b) => b[1] - a[1]).map(x => x[0]);
    if (Q.near) list = list.slice().sort((a, b) => metres(a.at, Q.near.at) - metres(b.at, Q.near.at));
    return list;
  }

  /* ---------- pieces used on several pages ---------- */
  const crumb = (href, text) => html`<a class="crumb" href="${href}">${icon("back")}<span>${text}</span></a>`;
  const chip = (group, id, label, on, extra) => html`<button type="button" class="chip" data-do="chip" data-group="${group}" data-id="${id}" aria-pressed="${on}">${group === "kinds" ? icon("k-" + id) : ""}${label}${extra ? html` <i>${extra}</i>` : ""}</button>`;
  const saveButton = p => html`<button type="button" class="savebtn" data-do="save" data-id="${p.id}" data-save="${p.id}" aria-pressed="${store.saved(p.id)}" aria-label="Save ${p.name}">${icon("save")}</button>`;
  function row(p, n, o) {
    o = o || {};
    return html`<li class="row ${store.been(p.id) ? "been" : ""}" data-row="${p.id}">${n ? html`<span class="num" aria-hidden="true">${n}</span>` : html`<span class="kindmark">${icon("k-" + p.kind)}</span>`}<a href="#p-${p.id}"><b>${nice(p.name)}</b><span class="meta dots">${o.away ? html`<span>${far(metres(p.at, o.away))} away</span>` : ""}<span>${p.suburb}</span>${p.own ? "" : html`<span>${KINDS[p.kind]}</span>`}${brief(p)}</span>${o.why === false ? "" : html`<span class="why">${o.why || p.why}</span>`}</a>${saveButton(p)}</li>`;
  }
  const rows = (list, numbered, o) => html`<ol class="rows">${list.map((p, i) => row(p, numbered === "own" ? p.n : numbered ? i + 1 : 0, o))}</ol>`;
  const done = a => a.places.filter(p => store.been(p.id)).length;
  function areaCount(a) { const d = done(a); return d ? d + " of " + a.places.length + " visited" : count(a.places.length, "place"); }

  /* ---------- pages ---------- */
  const pages = {
    home() {
      return {
        title: "", key: true, sheet: "half", html: html`
        <h1 tabindex="-1">Sydney, area by area</h1>
        <p class="lead">${all.length} places worth the detour, sorted into ${areas.length} areas. Tap a number on the map, or pick one here.</p>
        <div class="btns"><a class="btn" href="#now">${icon("clock")}Good right now</a><button type="button" class="btn" data-do="surprise">${icon("shuffle")}Surprise me</button></div>
        <div class="chips" role="group" aria-label="Find by kind">${Object.keys(KINDS).map(k => html`<a class="chip" href="#find" data-do="kind" data-id="${k}">${icon("k-" + k)}${KINDS[k]}</a>`)}</div>
        ${REGIONS.map(r => html`<h2 class="group">${r[0]}</h2><ul class="rows">${areas.filter(a => a.no >= r[1] && a.no <= r[2]).map(a => html`<li><a class="area" href="#area-${a.id}" data-area="${a.i}"><span class="no">${a.no}</span><b>${a.name}</b><span class="count">${areaCount(a)}</span></a></li>`)}</ul>`)}`
      };
    },

    area(id) {
      const a = areaBy[id]; if (!a) return null;
      if (A.id !== id) { A.id = id; A.kinds.clear(); A.conds.clear(); }
      const kinds = Object.keys(KINDS).map(k => [k, a.places.filter(p => p.kind === k).length]).filter(x => x[1]);
      const conds = Object.keys(CONDS).filter(c => c === "open" || a.places.some(p => p.has.has(c)) || (c === "fresh" && done(a)));
      const before = areas[a.i - 1], after = areas[a.i + 1];
      return {
        title: a.name, sheet: "half", from: { type: "area", id }, html: html`
        ${crumb("#", "All areas")}
        <div class="headed"><span class="no">${a.no}</span><h1 tabindex="-1">${a.name}</h1></div>
        <p class="lead">${a.intro}</p>
        <div class="bartop"><p class="small" id="tally" aria-live="polite"></p><button type="button" class="fold" data-do="fold" aria-expanded="${!!(A.kinds.size || A.conds.size)}" aria-controls="filters">${icon("filter")}Filter</button></div>
        <div id="filters" ${A.kinds.size || A.conds.size ? "" : new Safe("hidden")}>
        <div class="chips" role="group" aria-label="Show only">${kinds.map(k => chip("kinds", k[0], KINDS[k[0]], A.kinds.has(k[0]), k[1]))}</div>
        <div class="chips" role="group" aria-label="And only">${conds.map(c => chip("conds", c, CONDS[c], A.conds.has(c)))}</div></div>
        <div id="list"></div>
        <h2>Getting there</h2><p>${a.getting}</p>
        <nav class="pager" aria-label="Neighbouring areas">${before ? html`<a href="#area-${before.id}">${icon("back")}<span>${before.no}. ${before.name}</span></a>` : ""}${after ? html`<a href="#area-${after.id}"><span>${after.no}. ${after.name}</span>${icon("next")}</a>` : ""}</nav>`,
        fill() {
          const list = a.places.filter(p => fits(p, A));
          S.list = list.map(p => ({ p, n: p.n }));
          const cut = list.length < a.places.length;
          $("#tally").innerHTML = put(cut ? html`${list.length} of ${a.places.length} places. <button type="button" class="plain" data-do="clearchips">Show them all</button>` : html`${areaCount(a)}`);
          $("#list").innerHTML = put(html`${list.length ? rows(list, "own") : html`<div class="empty"><p>Nothing in this area fits all of that.</p></div>`}`);
        }
      };
    },

    p(id) {
      const p = get(id); if (!p) return null;
      const mine = S.from && S.from.type === "mine" && (p.own || store.saved(id) || store.been(id) || store.note(id));
      const from = mine || (S.from && S.list.some(x => x.p.id === id)) ? S.from : p.own ? null : { type: "area", id: p.area.id };
      if (from !== S.from && from) S.list = p.area.places.map(q => ({ p: q, n: q.n }));
      if (!from) S.list = [];
      const list = S.list.map(x => x.p), i = list.findIndex(q => q.id === id), prev = list[i - 1], next = i < 0 ? null : list[i + 1];
      const back = !from ? ["#mine", "My list"] : from.type === "area" ? ["#area-" + from.id, areaBy[from.id].name] : from.type === "find" ? ["#find", "Search results"] : from.type === "plan" ? ["#plan", "Your day"] : from.type === "day" ? ["#day-" + from.id, "The day"] : from.type === "now" ? ["#now", "Good right now"] : ["#mine", "My list"];
      const s = H.status(p, now()), walk = p.own ? guess(p.at) : (SYD.nearest[p.id] || []), handy = SYD.handy[p.id];
      const close = all.filter(q => q.id !== id).map(q => [q, metres(p.at, q.at)]).sort((a, b) => a[1] - b[1]).slice(0, 4);
      const inDay = store.plan().includes(id), goodTo = Object.keys(SUITS).filter(t => p.has.has(t)).map(t => SUITS[t]);
      return {
        title: p.name, sheet: "half", from, focus: id, html: html`
        ${crumb(back[0], back[1])}
        <h1 tabindex="-1">${nice(p.name)}</h1>
        <p class="where"><span>${icon("k-" + p.kind)}${p.own ? "Your own place" : KINDS[p.kind]}</span>${p.own ? "" : html`<span>${p.suburb}</span>`}</p>
        ${p.own ? "" : html`<p class="status ${s.soon ? "soon" : s.state}" data-status="${id}">${statusText(p, s)}</p>`}
        <div class="btns">
          <a class="btn main" href="${gmap(p)}" target="_blank" rel="noopener">${icon("go")}Directions</a>
          <button type="button" class="btn" data-do="save" data-id="${id}" data-save="${id}" aria-pressed="${store.saved(id)}">${icon("save", "fillable")}<span>${store.saved(id) ? "Saved" : "Save"}</span></button>
          <button type="button" class="btn" data-do="been" data-id="${id}" data-been="${id}" aria-pressed="${store.been(id)}">${icon("check")}<span>Been here</span></button>
          <button type="button" class="btn" data-do="addday" data-id="${id}" data-inday="${id}" aria-pressed="${inDay}">${icon("days")}<span>${inDay ? "In your day" : "Add to day"}</span></button>
        </div>
        ${p.why ? html`<p class="lead" style="margin-top:18px">${p.why}</p>` : ""}
        ${p.tip ? html`<p class="box"><b>Tip:</b> ${p.tip}</p>` : ""}
        ${p.warn ? html`<p class="box care">${icon("warn")}<span>${p.warn}</span></p>` : ""}
        <dl class="facts">
          ${p.best ? html`<div><dt>Best time</dt><dd>${p.best}</dd></div>` : ""}
          ${p.own ? "" : html`<div><dt>Open</dt><dd>${hoursText(p)}</dd></div>`}
          ${p.cost ? html`<div><dt>Cost</dt><dd>${p.cost}</dd></div>` : ""}
          ${p.mins ? html`<div><dt>Allow</dt><dd>${spend(p.mins)}</dd></div>` : ""}
          <div><dt>Getting there</dt><dd>${p.get || ""}${walk.length ? html`<ul class="walks">${walk.slice(0, 3).map(w => html`<li>${icon(w[0])}<span>${stopName(w)}, ${far(w[2])}${w[2] < 6000 ? html` (${p.own ? "about " : ""}${minutes(w[2])}\u00a0min\u00a0walk)` : ""}</span></li>`)}</ul>` : ""}</dd></div>
          ${goodTo.length ? html`<div><dt>Good to know</dt><dd>${cap(goodTo.join(", "))}</dd></div>` : ""}
          ${handy ? html`<div><dt>Close by</dt><dd>${cap([handy[0] ? "toilets about " + far(handy[0]) + " away" : "", handy[1] ? "drinking water about " + far(handy[1]) : ""].filter(Boolean).join(", "))}</dd></div>` : ""}
        </dl>
        <p class="links">${p.link ? html`<a class="plain" href="${p.link}" target="_blank" rel="noopener">Official page${icon("out")}</a>` : ""}${p.own ? "" : html`<a class="plain" href="${photos(p)}" target="_blank" rel="noopener">Photos on Google Maps${icon("out")}</a>`}<a class="plain" href="${amap(p)}" target="_blank" rel="noopener">Apple Maps${icon("out")}</a></p>
        ${p.own ? "" : html`<p class="small" style="margin-top:8px">${p.checked ? "Details looked up in " + SYD.checked + ". Hours and prices change, so check before a long trip." : "The spot was checked on the map in " + SYD.checked + ", but not every detail could be confirmed. Look it up before a long trip."}</p>`}
        <label class="field" for="note">Your notes</label>
        <textarea id="note" data-id="${id}" placeholder="Who told you about it, what to order, where to park">${store.note(id)}</textarea>
        ${p.own ? html`<p><button type="button" class="plain" data-do="dropown" data-id="${id}">${icon("bin")}Remove this place</button></p>` : ""}
        <h2>Nearby</h2>
        <ul class="rows">${close.map(c => row(c[0], 0, { why: false, away: p.at }))}</ul>
        ${prev || next ? html`<nav class="pager" aria-label="Neighbouring places">${prev ? html`<a href="#p-${prev.id}">${icon("back")}<span>${prev.name}</span></a>` : ""}${next ? html`<a href="#p-${next.id}"><span>${next.name}</span>${icon("next")}</a>` : ""}</nav>` : ""}`
      };
    },

    find() {
      return {
        title: "Search", sheet: "full", from: { type: "find" }, html: html`
        <h1 tabindex="-1" class="vh">Search</h1>
        <div class="chips" role="group" aria-label="Kind of place" style="margin-top:6px">${Object.keys(KINDS).map(k => chip("kinds", k, KINDS[k], Q.kinds.has(k)))}</div>
        <div class="chips" role="group" aria-label="Good for">${Object.keys(CONDS).map(c => chip("conds", c, CONDS[c], Q.conds.has(c)))}</div>
        <div id="list"></div>`,
        fill() {
          let list = results(), away = Q.near && Q.near.at, none = "";
          const subs = suburbs(Q.q), any = !!(Q.kinds.size || Q.conds.size || Q.near || Q.q.trim());
          if (!list.length && subs.length) { /* a suburb we have nothing in: show what is closest instead */
            away = subs[0].at; list = all.filter(p => fits(p, Q)).sort((a, b) => metres(a.at, away) - metres(b.at, away)).slice(0, 10);
            if (list.length) none = subs[0].name;
          }
          const show = list.slice(0, Q.shown);
          S.key = !any; S.list = any ? show.map((p, i) => ({ p, n: i + 1 })) : [];
          $("#list").innerHTML = put(html`
            <p class="small" style="margin-top:12px" aria-live="polite">${none ? html`Nothing in ${none} itself. These are the closest.` : html`${count(list.length, "place")}${Q.near ? html`, nearest to ${Q.near.name} first` : ""}.`} ${any ? html`<button type="button" class="plain" data-do="clearfind">Start again</button>` : ""}</p>
            ${subs.length && !none ? html`<ul class="rows">${subs.map(s => html`<li><button type="button" class="area" data-do="near" data-name="${s.name}" data-at="${s.at.join(",")}" style="width:100%;text-align:left">${icon("k-own")}<b>What’s near ${s.name}</b>${icon("next")}</button></li>`)}</ul>` : ""}
            ${list.length ? rows(show, any, { away }) : html`<div class="empty"><p><b>Nothing fits all of that.</b></p><p>Try a suburb, a kind of thing (“pool”, “museum”, “dumplings”), or fewer filters.</p></div>`}
            ${list.length > show.length ? html`<div class="btns"><button type="button" class="btn" data-do="more">Show more (${list.length - show.length} left)</button></div>` : ""}`);
        }
      };
    },

    now() {
      if (!picks) picks = goodNow();
      const t = H.sydney(now()), z = H.sun(t.iso, -33.87, 151.21), hol = H.holiday(t.iso), sun = t.min < z.rise ? "The sun comes up about " + H.clock(z.rise) : t.min < z.set ? "The sun goes down about " + H.clock(z.set) : "It’s dark until about " + H.clock(H.sun(H.addDays(t.iso, 1), -33.87, 151.21).rise);
      return {
        title: "Good right now", sheet: "half", from: { type: "now" }, html: html`
        ${crumb("#", "All areas")}
        <h1 tabindex="-1">Good right now</h1>
        <p class="lead">It’s ${H.clock(t.min)} on ${H.days[t.dow]} in Sydney. ${sun}.${hol ? html` Today is ${/holiday$/.test(hol) ? "the " + hol : hol}, so ring ahead.` : ""}</p>
        ${picks.quiet ? html`<p class="box">Not much is open at this hour. These suit an early start instead.</p>` : ""}
        <div id="list"></div>
        <div class="btns"><button type="button" class="btn" data-do="reshuffle">${icon("shuffle")}Show me others</button><a class="btn" href="#find" data-do="cond" data-id="open">Everything open now</a></div>`,
        fill() { S.list = picks.list.map((p, i) => ({ p, n: i + 1 })); $("#list").innerHTML = put(rows(picks.list, true)); }
      };
    },

    days() {
      const mine = store.plan().map(get).filter(Boolean);
      return {
        title: "Days out", sheet: "full", key: true, html: html`
        <h1 tabindex="-1">Days out</h1>
        ${mine.length ? html`<a class="day" href="#plan"><canvas data-still="${mine.map(p => p.id).join(" ")}" aria-hidden="true"></canvas><span class="txt"><b>Your day</b><span class="meta">${count(mine.length, "stop")}: ${mine.map(p => p.name).join(", ")}</span></span></a>`
          : html`<div class="empty"><p><b>Plan your own.</b> Open any place and choose “Add to day”. You can put the stops in order and send the route to Google Maps.</p></div>`}
        <h2>Ready-made</h2>
        ${SYD.days.map(d => html`<a class="day" href="#day-${d.id}"><canvas data-still="${d.stops.map(s => s[0]).join(" ")}" aria-hidden="true"></canvas><span class="txt"><b>${d.name}</b><span class="meta">${d.when}. ${d.how}. ${count(d.stops.length, "stop")}.</span></span></a>`)}`
      };
    },

    day(id) {
      const d = SYD.days.find(x => x.id === id), stops = d ? d.stops : id.split("--").map(x => [x]);
      const list = stops.map(s => get(s[0])).filter(Boolean); if (!list.length) return null;
      return {
        title: d ? d.name : "A day out", sheet: "half", from: { type: "day", id }, line: true, html: html`
        ${crumb("#days", "Days out")}
        <h1 tabindex="-1">${d ? d.name : "A day someone sent you"}</h1>
        ${d ? html`<p class="lead">${d.why}</p><p class="small" style="margin-top:8px">${d.when}. ${d.how}.</p>` : ""}
        <div class="btns"><button type="button" class="btn main" data-do="useday" data-ids="${list.map(p => p.id).join(" ")}">Use this day</button><a class="btn" href="${route(list)}" target="_blank" rel="noopener">${icon("go")}Route</a><button type="button" class="btn" data-do="copyday" data-ids="${list.map(p => p.id).join(" ")}">${icon("copy")}Copy</button></div>
        <ol class="stops">${list.map((p, i) => stop(p, i, list, d && d.stops.find(s => s[0] === p.id)))}</ol>
        <p class="small">Times are a suggestion. Check each place is open on the day you go.</p>`,
        fill() { S.list = list.map((p, i) => ({ p, n: i + 1 })); }
      };
    },

    plan() {
      return {
        title: "Your day", sheet: "half", from: { type: "plan" }, line: true, html: html`${crumb("#days", "Days out")}<h1 tabindex="-1">Your day</h1><div id="list"></div>`,
        fill() {
          const list = store.plan().map(get).filter(Boolean); S.list = list.map((p, i) => ({ p, n: i + 1 }));
          const gaps = list.reduce((s, p, i) => s + (i ? metres(list[i - 1].at, p.at) * 1.3 : 0), 0), time = list.reduce((s, p) => s + (p.mins || 30), 0);
          $("#list").innerHTML = put(!list.length ? html`<div class="empty"><p>Nothing here yet. Open any place and choose “Add to day”, or start from a <a href="#days">ready-made one</a>.</p></div>` : html`
            <p class="lead">${count(list.length, "stop")}. About ${time < 240 ? spend(time) : (Math.round(time / 30) / 2 + " hours").replace(".5", "½")} at the stops${list.length > 1 ? html`, and roughly ${far(gaps)} between them` : ""}.</p>
            <div class="btns"><a class="btn main" href="${route(list)}" target="_blank" rel="noopener">${icon("go")}Route</a>${list.length > 2 ? html`<button type="button" class="btn" data-do="bestorder">Shortest order</button>` : ""}<button type="button" class="btn" data-do="copyday" data-ids="${list.map(p => p.id).join(" ")}">${icon("copy")}Copy</button>${published || location.protocol === "file:" ? "" : html`<button type="button" class="btn" data-do="linkday">${icon("share")}Link</button>`}</div>
            <ol class="stops">${list.map((p, i) => stop(p, i, list, null, true))}</ol>
            <button type="button" class="plain" data-do="clearday">Clear this day</button>`);
        }
      };
    },

    mine() {
      return {
        title: "My list", sheet: "full", from: { type: "mine" }, html: html`<h1 tabindex="-1">My list</h1><div id="list"></div>
        <h2>Keep a copy</h2>
        <p class="small" id="kept"></p>
        <div class="btns"><button type="button" class="btn" data-do="copylist">${icon("copy")}Copy my list</button><button type="button" class="btn" data-do="paste">Paste a list</button></div>
        <form id="pasteform" hidden><label class="field" for="pasted">Paste the copied list here</label><textarea id="pasted" spellcheck="false"></textarea><div class="btns"><button class="btn main">Add it to mine</button></div></form>`,
        fill() {
          const order = p => p.own ? 9e6 : p.area.no * 100 + p.n, sort = ids => ids.map(get).filter(Boolean).sort((a, b) => order(a) - order(b));
          const saved = sort(store.ids("s")).filter(p => !store.been(p.id)), been = sort(store.ids("b")), noted = sort(store.ids("n")).filter(p => !store.saved(p.id) && !store.been(p.id));
          const started = areas.filter(a => done(a)), show = p => ({ why: store.note(p.id) || (p.own ? false : undefined) });
          S.list = saved.map((p, i) => ({ p, n: i + 1 }));
          $("#kept").textContent = {
            account: "Your list is kept privately in your own Claude account. Nobody else who opens this page can see it.",
            browser: "Your list is kept in this browser and isn’t sent anywhere. If you clear your browsing data it goes too, so keep a copy.",
            waiting: "Looking for the list you saved before.", nowhere: "Copy your list before you close this window."
          }[store.where()];
          $("#list").innerHTML = put(html`
            ${store.where() !== "nowhere" ? "" : html`<p class="box care">${icon("warn")}<span>This window can’t remember your list once you close it. Use “Copy my list” below to keep it.</span></p>`}
            ${saved.length || been.length || noted.length ? "" : html`<div class="empty"><p>Nothing saved yet. Tap ${icon("save")} on a place to keep it here, and “Been here” once you’ve gone. Each area fills in yellow on the big map as you go.</p></div>`}
            ${saved.length ? html`<h2>Want to go</h2><ol class="rows">${saved.map((p, i) => row(p, i + 1, show(p)))}</ol>` : ""}
            ${been.length ? html`<h2>Been</h2><p class="small">${been.filter(p => !p.own).length} of ${all.length} places so far.</p><ul class="out">${started.map(a => html`<li class="area"><span class="no">${a.no}</span><b><a href="#area-${a.id}" style="color:inherit;text-decoration:none">${a.name}</a></b><span class="count meter"><i style="--p:${Math.round(done(a) / a.places.length * 100)}%"></i>${done(a)}/${a.places.length}</span></li>`)}</ul><ul class="rows">${been.map(p => row(p, 0, show(p)))}</ul>` : ""}
            ${noted.length ? html`<h2>Notes</h2><ul class="rows">${noted.map(p => row(p, 0, show(p)))}</ul>` : ""}
            <h2>Your own places</h2><p class="small">Know one that isn’t here? Put it on your map. Only you will see it.</p><div class="btns"><a class="btn" href="#add">${icon("pin")}Add a place</a></div>`);
        }
      };
    },

    add() {
      return {
        title: "Add a place", sheet: "half", cross: true, html: html`
        ${crumb("#mine", "My list")}
        <h1 tabindex="-1">Add your own place</h1>
        <p class="lead">Move the map until the red cross is on the spot.</p>
        <form id="addform"><label class="field" for="newname">What’s it called?</label><input class="text" id="newname" maxlength="120" autocomplete="off" required><label class="field" for="newnote">Notes</label><textarea id="newnote" maxlength="4000"></textarea><div class="btns"><button class="btn main">Add it</button><a class="btn" href="#mine">Cancel</a></div></form>`
      };
    },

    about() {
      const sure = all.filter(p => p.checked).length;
      return {
        title: "About", sheet: "full", key: true, html: html`
        <div class="prose"><h1 tabindex="-1">About this guide</h1>${published ? new Safe("<claude-share></claude-share>") : ""}
        <p class="lead">The Back Way covers Sydney’s smaller, older, quieter and odder places. It’s laid out like the street directory that used to live in every glovebox: by area, with a number for each place.</p>
        <p>These places are on the Country of the Gadigal, Cammeraygal, Wangal, Bidjigal and other clans of the Sydney coast, and of the Dharug, Dharawal, Gundungurra and Darkinjung peoples. Many of the stories, engravings and gathering places here are theirs, and far older than anything else in this guide.</p>
        <h2>Before you go</h2>
        <ul>
          <li>After heavy rain, keep out of the ocean for a day and out of the harbour for three. <a href="https://www.beachwatch.nsw.gov.au/" target="_blank" rel="noopener">Beachwatch</a> has today’s water quality.</li>
          <li>Tracks in national parks close for fire danger, storms and repairs. Check <a href="https://www.nationalparks.nsw.gov.au/alerts" target="_blank" rel="noopener">park alerts</a> that morning.</li>
          <li>On rock shelves, watch the sea for a good while before you go near the edge, and don’t turn your back on it.</li>
          <li>Rock engravings wear away under feet and hands. Stay on the boardwalk, and don’t touch, chalk or wet them.</li>
          <li>Phones drop out in the bush. Tell someone where you’re going. In an emergency call 000.</li>
        </ul>
        <h2>How it was checked</h2>
        <p>Every place was matched to open map data. For ${sure} of the ${all.length}, hours, prices and access were also looked up in ${SYD.checked}. The other ${all.length - sure} are mostly parks, streets and beaches where not every detail could be confirmed, and their pages say so. Walking times are measured along real streets and paths.</p>
        <h2>Left out on purpose</h2>
        <p>Other lists still send people to these.</p></div>
        <dl class="out">${SYD.leftOut.map(x => html`<div><dt>${x[0]}</dt><dd>${x[1]}</dd></div>`)}</dl>
        <div class="prose">
        ${published ? "" : html`<h2>Keep it on your phone</h2><p>In your browser’s menu, choose “Add to Home Screen”. After you’ve opened it once, it works without reception, map and all.</p>`}
        <h2>Credits</h2>
        <p>Map data © <a href="https://www.openstreetmap.org/copyright" target="_blank" rel="noopener">OpenStreetMap contributors</a>, through the <a href="https://overturemaps.org/" target="_blank" rel="noopener">Overture Maps Foundation</a>, with some roads from TomTom and boundaries from Esri Community Maps. Lettering in Archivo by Omnibus-Type, icons by Lucide, map controls by Leaflet.</p></div>`
      };
    }
  };

  function statusText(p, s) { return html`${s.text}${s.holiday ? html`<span class="hol">Today is a public holiday (${s.holiday}), so check first.</span>` : ""}`; }
  function hoursText(p) {
    if (!p.hours) return html`${p.open || "Varies, so check first"}${p.note ? html`<small>${p.note}</small>` : ""}`;
    const dst = p.dst && H.isDst(H.sydney(now()).iso), text = p.open || H.describe(dst ? p.dst : p.hours);
    return html`${text}${p.dst && !p.open ? html`<small>${dst ? "From April to October: " + H.describe(p.hours) : "In daylight saving time: " + H.describe(p.dst)}</small>` : ""}${p.months && !/October|April|August|September/.test(p.open || "") ? html`<small>${H.season(p.months)} only</small>` : ""}${p.note ? html`<small>${p.note}</small>` : ""}`;
  }
  const stopName = w => w[1] + { train: " station", metro: " metro", tram: " light rail", ferry: /wharf/i.test(w[1]) ? "" : " wharf" }[w[0]];
  function guess(at) { /* closest stops to somewhere we have no measured walk for */
    if (!SYD.map) return [];
    const best = {}; SYD.map.stops.forEach(s => { const m = metres(at, [s[2], s[1]]) * 1.3, k = ["train", "metro", "tram", "ferry"][s[3]]; if (m < 4000 && (!best[k] || m < best[k][2])) best[k] = [k, s[0], m]; });
    return Object.values(best).sort((a, b) => a[2] - b[2]).slice(0, 2);
  }
  function stop(p, i, list, given, edit) {
    const next = list[i + 1], m = next ? metres(p.at, next.at) * 1.3 : 0;
    return html`<li data-row="${p.id}"><span class="num" aria-hidden="true">${i + 1}</span><a href="#p-${p.id}"><b>${p.name}</b>${given && given[2] ? html`<span class="say">${given[1] ? html`<span class="when">${given[1]}</span>. ` : ""}${given[2]}</span>` : ""}<span class="meta dots"><span>${p.suburb}</span>${brief(p)}</span></a>
      ${edit ? html`<span class="shift"><button type="button" data-do="up" data-i="${i}" aria-label="Move ${p.name} earlier" ${i ? "" : new Safe("disabled")}>${icon("up")}</button><button type="button" data-do="dn" data-i="${i}" aria-label="Move ${p.name} later" ${next ? "" : new Safe("disabled")}>${icon("dn")}</button></span>` : html`<span></span>`}
      <span class="leg">${edit ? html`<button type="button" class="plain" data-do="unday" data-id="${p.id}" aria-label="Take ${p.name} out of the day">Remove</button>${next ? " · " : ""}` : ""}${next ? (m < 2600 ? html`Then about ${far(m)}, ${minutes(m)} min on foot` : html`Then about ${far(m)} to the next stop`) : ""}</span></li>`;
  }

  /* ---------- good right now ---------- */
  function goodNow() {
    const d = now(), t = H.sydney(d), z = H.sun(t.iso, -33.87, 151.21), dark = t.min > z.set + 15 || t.min < z.rise - 15, early = !dark && t.min < 540, late = !dark && t.min > z.set - 130, warm = t.m >= 11 || t.m <= 4;
    const pool = [];
    all.forEach(p => {
      if (store.been(p.id)) return; const s = H.status(p, d); if (s.state !== "open" || s.soon) return;
      if (dark && !p.has.has("night")) return;
      let w = 1; const k = p.kind;
      if (early) w = { swim: warm ? 4 : 0.6, walk: 3, view: 3, garden: 2, food: 1.5 }[k] || 0.4;
      else if (late) w = { view: 4, walk: 2, swim: warm ? 2.5 : 0.3, boat: 3, food: 1.5 }[k] || 0.7;
      else if (!dark) w = { swim: warm ? 1.6 : 0.4, history: 1.3, art: 1.5, garden: 1.3 }[k] || 1;
      if (s.holiday) w *= 0.4; if (p.months) w *= 3; if (p.checked) w *= 1.4;
      pool.push([p, w]);
    });
    let quiet = false;
    if (pool.length < 4) { quiet = true; all.forEach(p => { if (/sunrise|early|dawn|before 9|7am|6am/i.test(p.best || "") && !store.been(p.id)) pool.push([p, 1]); }); }
    const out = [], kinds = {}, seen = {};
    while (out.length < 6 && pool.length) {
      let r = Math.random() * pool.reduce((s, x) => s + x[1], 0), i = 0; while (i < pool.length - 1 && (r -= pool[i][1]) > 0) i++;
      const p = pool.splice(i, 1)[0][0]; if ((kinds[p.kind] || 0) >= 2 || seen[p.area.id]) continue;
      kinds[p.kind] = (kinds[p.kind] || 0) + 1; seen[p.area.id] = 1; out.push(p);
    }
    return { list: out, quiet };
  }

  /* ---------- moving between pages ---------- */
  const scrolls = {}; let here = null, clicked = false, page = null, timer = 0;
  function read() {
    let h = location.hash.slice(1); try { h = decodeURIComponent(h); } catch (e) { /* a mangled link: use it as it is */ }
    const m = /^(area|p|day)-(.+)$/.exec(h);
    return m ? [m[1], m[2]] : [h && pages[h] && !/^(area|p|day)$/.test(h) ? h : "home", ""];
  }
  const prompt = () => { field.placeholder = wide() ? "Search a place, suburb or idea" : "Search"; };
  function open(first) {
    const [name, arg] = read(), key = name + "-" + arg, same = here === key;
    if (saidOn !== location.hash && !$("#toast button")) hush(); /* a message stays with its page, unless it offers an undo */
    if (here) scrolls[here] = view.scrollTop;
    let made = pages[name](arg);
    if (!made) { made = pages.home(); S.name = "home"; S.arg = ""; if (!first) toast("That page isn’t here any more."); } else { S.name = name; S.arg = arg; }
    page = made; here = key; panel.dataset.page = S.name;
    S.focus = made.focus || null; S.line = !!made.line; S.key = !!made.key || (!made.from && !made.cross); S.hot = null;
    if (S.name !== "p") { S.from = made.from || null; S.list = []; } else S.from = made.from;
    view.innerHTML = put(made.html);
    if (made.fill) made.fill();
    if (S.name !== "find" && document.activeElement !== field) { field.value = ""; Q.q = ""; }
    $("#clear").hidden = !field.value;
    $("#cross").hidden = !made.cross;
    document.title = (made.title ? made.title + " · " : "") + "The Back Way";
    const tab = { days: "days", day: "days", plan: "days", mine: "mine", add: "mine", about: "about" }[S.name] || "home";
    $$(".tabs a").forEach(a => a.dataset.tab === tab ? a.setAttribute("aria-current", "page") : a.removeAttribute("aria-current"));
    if (!same) { S.grown = false; setSheet(made.sheet || "half"); }
    view.scrollTop = clicked || first ? 0 : scrolls[key] || 0; clicked = false;
    if (!first && document.activeElement !== field) { const h = $("h1", view); if (h) h.focus({ preventScroll: true }); }
    stills();
    if (M.map) { aim(first); draw(); }
  }
  function refresh() { /* same page, new numbers */ if (page && page.fill) page.fill(); stills(); draw(); }
  window.addEventListener("hashchange", () => open(false));

  /* ---------- the sliding panel on phones ---------- */
  function sizes() { const h = $(".mapwrap").clientHeight; return { peek: Math.min(116, h), half: Math.round(h * 0.52), full: h }; }
  function setSheet(to) {
    S.sheet = to; panel.classList.remove("drag"); panel.dataset.sheet = to;
    panel.style.setProperty("--sheet", sizes()[to] + "px");
    $("#grab").setAttribute("aria-label", to === "full" ? "Show more of the map" : "Show more of the list");
  }
  const cover = () => wide() ? 0 : Math.min(sizes()[S.sheet], sizes().half);
  (function () {
    const g = $("#grab"); let y0 = 0, h0 = 0, moved = false, on = false, last = 0, speed = 0;
    g.addEventListener("pointerdown", e => { on = true; moved = false; y0 = last = e.clientY; speed = 0; h0 = panel.offsetHeight; g.setPointerCapture(e.pointerId); });
    g.addEventListener("pointermove", e => {
      if (!on) return; const dy = e.clientY - y0; if (Math.abs(dy) > 5) moved = true; if (!moved) return;
      speed = speed * 0.6 + (e.clientY - last) * 0.4; last = e.clientY; const z = sizes();
      panel.classList.add("drag"); panel.style.setProperty("--sheet", Math.max(z.peek, Math.min(z.full, h0 - dy)) + "px");
    });
    const end = () => {
      if (!on) return; on = false; if (!moved) return;
      const z = sizes(), h = panel.offsetHeight - speed * 14, to = ["peek", "half", "full"].sort((a, b) => Math.abs(z[a] - h) - Math.abs(z[b] - h))[0];
      S.grown = true; setSheet(to);
    };
    g.addEventListener("pointerup", end); g.addEventListener("pointercancel", end);
    g.addEventListener("click", () => { if (moved) { moved = false; return; } S.grown = true; setSheet(S.sheet === "half" ? "full" : "half"); });
    /* reading on past the first lines opens the panel up, once per page */
    view.addEventListener("scroll", () => { if (!wide() && S.sheet === "half" && !S.grown && view.scrollTop > 40) { S.grown = true; setSheet("full"); } }, { passive: true });
  })();

  /* ---------- the map ---------- */
  const M = { map: null, marks: {}, grid: null, letters: null, asked: false };
  const NEAR = 11.75;                                        /* closer than this, every place can be tapped */
  const whole = () => SYD.map ? L.latLngBounds(SYD.map.spots.map(s => [s[1], s[0]])).pad(0.06) : L.latLngBounds([[-34.21, 150.4], [-33.52, 151.36]]);
  function pads(extra) { const b = cover(), e = extra || 34; return { paddingTopLeft: [e, e], paddingBottomRight: [wide() ? e : e, b + e] }; }
  const EDGE = [[-35.33, 148.97], [-32.27, 152.73]];         /* where the coast and bush around the detailed map stop */
  const fence = () => M.map.setMinZoom(Math.max(8, M.map.getBoundsZoom(EDGE, true)));
  function startMap() {
    if (!window.L) { loading("The map couldn’t start. The lists still work."); return; }
    M.map = L.map("map", {
      zoomControl: false, attributionControl: false, zoomSnap: 0.5, zoomDelta: 1, wheelPxPerZoomLevel: 110, minZoom: 8, maxZoom: 17, maxBounds: EDGE, maxBoundsViscosity: 0.9, zoomAnimation: !calm, fadeAnimation: false, markerZoomAnimation: !calm, inertia: !calm
    });
    fence(); M.map.on("resize", fence);
    M.map.createPane("letters").classList.add("leaflet-letters-pane");
    aim(true);
    M.map.on("moveend zoomend", draw);
    M.map.on("click", e => { if (S.key && M.map.getZoom() < NEAR) { const i = maps.areaAt(e.latlng.lat, e.latlng.lng); if (i >= 0) go("#area-" + areas[i].id); } });
    if (window.matchMedia && matchMedia("(hover: hover)").matches) M.map.on("mousemove", e => { if (!S.key || M.map.getZoom() >= NEAR) return; hover(maps.areaAt(e.latlng.lat, e.latlng.lng)); }).on("mouseout", () => hover(-1));
    draw(); loading("Drawing the map");
    fetchScript("data/map.js").then(() => {
      setTimeout(() => {
        maps.load();
        const fonts = document.fonts && document.fonts.load ? Promise.all([document.fonts.load('500 13px "Archivo Map"'), document.fonts.load('700 13px "Archivo Map"')]) : Promise.resolve();
        M.grid = new (maps.makeGrid(L))(); M.grid.addTo(M.map);
        const letters = () => { if (M.letters) return; M.letters = new (maps.makeLetters(L))(); M.letters.addTo(M.map); draw(); };
        fonts.then(letters, letters); setTimeout(letters, 1500);
        loading(""); stills(); streets();
        if (S.name === "find") refresh(); else if (S.name === "p" && get(S.arg) && get(S.arg).own) open(false);
      }, 20);
    }, () => loading("The map didn’t load. The lists still work, so try again when you have reception."));
  }
  function loading(text) { let el = $("#loading"); if (!el) { el = document.createElement("p"); el.id = "loading"; el.className = "credit"; el.style.cssText = "top:auto;bottom:auto;left:50%;top:12px;transform:translateX(-50%);border-radius:6px;padding:6px 12px;font-size:15px;z-index:7"; $(".mapwrap").appendChild(el); } el.textContent = text; el.hidden = !text; }
  const fetched = {};
  function fetchScript(src) { return fetched[src] || (fetched[src] = new Promise((yes, no) => { const s = document.createElement("script"); s.src = src; s.onload = yes; s.onerror = () => { delete fetched[src]; s.remove(); no(); }; document.body.appendChild(s); })); }
  function streets() {
    if (M.asked || !maps.ready() || M.map.getZoom() < 13.4) return; M.asked = true;
    fetchScript("data/map-streets.js").then(() => { maps.loadStreets(); M.grid.repaint(); draw(); }, () => { M.asked = false; });
  }
  let hovered = -1;
  function hover(i) { if (i === hovered) return; hovered = i; $("#map").style.cursor = i >= 0 ? "pointer" : ""; $$(".area.hot", view).forEach(a => a.classList.remove("hot")); draw(); }

  /* point the map at whatever the page is about */
  function aim(first) {
    const map = M.map;
    if (map._animatingZoom) { /* the map ignores a new move while it is zooming, so wait for it to finish */
      if (!M.waiting) { M.waiting = true; map.once("zoomend", () => setTimeout(() => { M.waiting = false; aim(false); }, 0)); }
      return;
    }
    const o = Object.assign({ animate: !first && !calm }, pads());
    if (S.focus) {
      const p = get(S.focus), z = first || map.getZoom() < 13 ? 15 : Math.min(map.getZoom(), 16.5), size = map.getSize ? map.getSize() : null, box = size && map._loaded ? map.latLngToContainerPoint(p.at) : null;
      const bottom = size ? size.y - cover() : 0;
      if (box && !first && map.getZoom() >= 13 && box.x > 50 && box.y > 60 && box.x < size.x - 60 && box.y < bottom - 50) return;
      const c = map.unproject(map.project(p.at, z).add([0, cover() / 2]), z);
      map.setView(c, z, { animate: !first && !calm }); return;
    }
    if (S.name === "add") { if (first || map.getZoom() < 11) map.setView(map.unproject(map.project([-33.87, 151.2], 12).add([0, cover() / 2]), 12), 12); return cross(); }
    if (S.name === "find" && !Q.near && !Q.q && !Q.kinds.size && !Q.conds.size) { if (first) map.fitBounds(whole(), o); return; }
    const pts = S.name === "find" && Q.near ? [Q.near.at].concat(S.list.slice(0, 8).map(x => x.p.at)) : S.list.map(x => x.p.at);
    if (pts.length && S.name !== "mine") { o.maxZoom = 15.5; map.fitBounds(L.latLngBounds(pts), o); return; }
    if (first || S.name === "home") map.fitBounds(whole(), Object.assign(o, pads(wide() ? 24 : 12)));
  }
  function cross() { const c = $("#cross"), m = $(".mapwrap"); c.style.left = m.clientWidth / 2 + "px"; c.style.top = (m.clientHeight - cover()) / 2 + "px"; }

  function draw() {
    const map = M.map; if (!map || !map._loaded) return;
    const z = map.getZoom(), want = {}, keep = [], dots = [], names = [], close = z >= NEAR, box = map.getBounds().pad(0.3), numbered = {};
    S.list.forEach(x => { numbered[x.p.id] = 1; want["p:" + x.p.id] = [x.p, x.n]; });
    if (S.focus && !numbered[S.focus]) { const p = get(S.focus); if (p) want["p:" + p.id] = [p, ""]; }
    if (S.name !== "add") all.concat(store.own().map(own)).forEach(p => { if (want["p:" + p.id]) return; if (!close) dots.push(p.at); else if (box.contains(p.at)) want["p:" + p.id] = [p, null]; });
    const tint = [];
    if (S.key && !close) {
      areas.forEach(a => { const f = done(a) / a.places.length; if (f) tint.push([a.i, "rgba(255,209,0," + (0.22 + f * 0.6).toFixed(2) + ")"]); });
      if (hovered >= 0) tint.push([hovered, maps.dark() ? "rgba(255,255,255,.16)" : "rgba(20,22,26,.12)"]);
      tabs(want, keep);
    }
    if (Q.near && Q.near.name === "you" && S.name === "find") want.me = ["me"];
    Object.keys(M.marks).forEach(k => { if (!want[k]) { M.marks[k].m.remove(); delete M.marks[k]; } });
    Object.keys(want).forEach(k => {
      const w = want[k];
      if (k === "me") { mark(k, Q.near.at, "me", '<div class="me"></div>', 18, "You are here", null, 400); return; }
      if (k[0] === "k") { mark(k, w[0], "keytab" + (w[4].includes(hovered) ? " hot" : ""), w[1], [w[2], 26], w[3], w[5], 300); return; }
      const p = w[0], on = p.id === S.focus, been = store.been(p.id), num = w[1] !== null, r = on ? 25 : num ? 16 : 8;
      mark(k, p.at, "mk" + (on ? " on" : "") + (been ? " been" : ""), num || on ? `<span class="pin">${w[1] || put(icon("k-" + p.kind))}</span>` : '<span class="spot"></span>', num || on ? 34 : 30, (w[1] ? w[1] + ". " : "") + p.name, () => go("#p-" + p.id), on ? 1000 : num ? 500 : 0);
      keep.push([p.at[0], p.at[1], -r, -r, r, r]);
      if (z >= 13.5) names.push([p.at[0], p.at[1], nice(p.name), r, on ? 0 : num ? 1 : 2]);
    });
    names.sort((a, b) => a[4] - b[4]);
    if (M.letters) M.letters.show({ keep, dots, names, tint, bare: S.key && !close, route: S.line ? S.list.map(x => x.p.at) : null });
    streets();
  }
  function mark(k, at, cls, inner, size, label, act, up) {
    const was = M.marks[k], sig = cls + "|" + inner + "|" + size; if (was && was.sig === sig) return;
    if (was) was.m.remove();
    const m = L.marker(at, { icon: L.divIcon({ className: cls, html: inner, iconSize: Array.isArray(size) ? size : [size, size] }), keyboard: !!act, interactive: !!act, title: label, zIndexOffset: up, riseOnHover: true, bubblingMouseEvents: false }).addTo(M.map);
    const el = m.getElement(); if (el) el.setAttribute("aria-label", label); if (act) m.on("click", act);
    M.marks[k] = { m, sig };
  }
  /* yellow area numbers. Ones that would sit on top of each other share a tab, and tapping it zooms in */
  function tabs(want, keep) {
    const map = M.map, z = map.getZoom(), spots = SYD.map ? SYD.map.spots.map(s => [s[1], s[0]]) : areas.map(a => L.latLngBounds(a.places.map(p => p.at)).getCenter()).map(c => [c.lat, c.lng]);
    let groups = areas.map(a => { const q = map.project(spots[a.i], z); return { ids: [a.i], x: q.x, y: q.y }; });
    for (let again = true; again;) {
      again = false;
      outer: for (let i = 0; i < groups.length; i++) for (let j = i + 1; j < groups.length; j++) {
        const a = groups[i], b = groups[j]; if (Math.abs(a.x - b.x) > (tabWidth(a) + tabWidth(b)) / 2 + 3 || Math.abs(a.y - b.y) > 31) continue;
        const n = a.ids.length, m = b.ids.length; a.x = (a.x * n + b.x * m) / (n + m); a.y = (a.y * n + b.y * m) / (n + m); a.ids = a.ids.concat(b.ids).sort((p, q) => p - q); groups.splice(j, 1); again = true; break outer;
      }
    }
    const room = groups.map(g => [g.x - tabWidth(g) / 2, g.y - 15, g.x + tabWidth(g) / 2, g.y + 15]);
    groups.forEach((g, i) => {
      const a = areas[g.ids[0]], one = g.ids.length === 1; let w = tabWidth(g), label = tabText(g), named = "";
      const word = one ? a.short : g.ids[0] === 0 && label !== "Inner Sydney" ? "Inner Sydney" : "";
      if (word && z >= 9.4) { const nw = w + word.length * 7.4 + 8, b = [g.x - nw / 2, g.y - 15, g.x + nw / 2, g.y + 15]; if (!room.some((r, j) => j !== i && b[0] < r[2] && b[2] > r[0] && b[1] < r[3] && b[3] > r[1])) { named = ` <em>${esc(word)}</em>`; w = nw; room[i] = b; } }
      const at = map.unproject([g.x, g.y], z);
      want["k:" + g.ids.join("-")] = [at, `<span>${label}${named}</span>`, Math.round(w), (label + (named ? " " + word : "") + ", ") + (one ? a.name : "areas " + ranges(g.ids) + ". Zoom in"), g.ids, one ? () => go("#area-" + a.id) : () => map.fitBounds(L.latLngBounds(g.ids.map(k => spots[k])), Object.assign({ maxZoom: Math.max(z + 1, 11.5), animate: !calm }, pads(46)))];
      keep.push([at.lat, at.lng, -w / 2 - 2, -15, w / 2 + 2, 15]);
    });
  }
  function ranges(ids) { const n = ids.map(i => areas[i].no), out = []; n.forEach(x => { const r = out[out.length - 1]; if (r && x === r[1] + 1) r[1] = x; else out.push([x, x]); }); return out.map(r => r[0] === r[1] ? r[0] : r[1] === r[0] + 1 ? r[0] + ", " + r[1] : r[0] + "–" + r[1]).join(", "); }
  function tabText(g) { const r = String(ranges(g.ids)); return r.length < 9 ? r : g.ids[0] === 0 ? "Inner Sydney" : g.ids.length + " areas"; }
  const tabWidth = g => 14 + Math.max(1.6, tabText(g).length) * 7.4;

  /* little maps on the day cards, drawn as they come into view */
  let watcher = null;
  function stills() {
    if (watcher) watcher.disconnect(); watcher = null; if (!maps.ready()) return;
    const paint = el => { const ps = el.dataset.still.split(" ").map(get).filter(Boolean).map(p => p.at); if (ps.length) maps.still(el, ps, el.clientWidth || 340, el.clientHeight || 132); };
    const list = $$("canvas[data-still]", view); if (!list.length) return;
    const start = () => { if (!window.IntersectionObserver) return list.forEach(paint); watcher = new IntersectionObserver(es => es.forEach(e => { if (e.isIntersecting) { watcher.unobserve(e.target); paint(e.target); } }), { root: view, rootMargin: "200px" }); list.forEach(c => watcher.observe(c)); };
    if (document.fonts && document.fonts.load) document.fonts.load('700 11px "Archivo Map"').then(start, start); else start();
  }

  /* ---------- small helpers ---------- */
  function go(hash) { clicked = true; if (location.hash === hash || (hash === "#" && !location.hash)) open(false); else location.hash = hash; }
  let toastTimer = 0, saidOn = "";
  function hush() { $("#toast").classList.remove("on"); }
  function toast(text, label, act) {
    const t = $("#toast"); t.textContent = ""; const s = document.createElement("span"); s.textContent = text; t.appendChild(s);
    if (label) { const b = document.createElement("button"); b.type = "button"; b.textContent = label; b.onclick = () => { hush(); act(); }; t.appendChild(b); }
    t.classList.add("on"); saidOn = location.hash; clearTimeout(toastTimer); toastTimer = setTimeout(hush, label ? 7000 : 3200);
  }
  function copy(text, said) {
    const old = () => { const a = document.createElement("textarea"); a.value = text; a.style.cssText = "position:fixed;opacity:0"; document.body.appendChild(a); a.select(); let ok = false; try { ok = document.execCommand("copy"); } catch (e) { ok = false; } a.remove(); toast(ok ? said : "This browser won’t let the page copy"); };
    if (navigator.clipboard && navigator.clipboard.writeText) navigator.clipboard.writeText(text).then(() => toast(said), old); else old();
  }
  function dayText(ps) {
    return ps.map((p, i) => (i + 1) + ". " + p.name + (p.own ? "" : ", " + p.suburb) + (p.best ? "\n   Best time: " + p.best : "")).join("\n") + "\n\nRoute: " + route(ps);
  }
  function shortest(ps) {
    const D = ps.map(a => ps.map(b => metres(a.at, b.at))), n = ps.length, len = o => o.reduce((s, x, i) => s + (i ? D[o[i - 1]][x] : 0), 0); let best = null;
    for (let s = 0; s < n; s++) {
      const o = [s], left = new Set(ps.map((_, i) => i)); left.delete(s);
      while (left.size) { const c = o[o.length - 1]; let b = -1; left.forEach(x => { if (b < 0 || D[c][x] < D[c][b]) b = x; }); o.push(b); left.delete(b); }
      for (let better = true; better;) { better = false; for (let i = 0; i < n - 1; i++) for (let j = i + 1; j < n; j++) { const t = o.slice(0, i).concat(o.slice(i, j + 1).reverse(), o.slice(j + 1)); if (len(t) < len(o) - 1) { o.splice(0, n, ...t); better = true; } } }
      if (!best || len(o) < len(best) - 1) best = o;
    }
    /* keep the end closest to where the day already started */
    return (metres(ps[best[0]].at, ps[0].at) <= metres(ps[best[n - 1]].at, ps[0].at) ? best : best.slice().reverse()).map(i => ps[i]);
  }

  /* ---------- taps ---------- */
  const acts = {
    save(b) { const on = store.toggle(b.dataset.id, "s"); toast(on ? "Saved to your list" : "Taken off your list"); },
    been(b) { const on = store.toggle(b.dataset.id, "b"), p = by[b.dataset.id]; if (on && p) { const d = done(p.area), n = p.area.places.length; toast(d === n ? "That’s all of " + p.area.short + " done" : d + " of " + n + " in " + p.area.short); } },
    addday(b) {
      const id = b.dataset.id, was = store.plan();
      if (was.includes(id)) { store.setPlan(was.filter(x => x !== id)); toast("Taken out of your day"); return; }
      if (was.length >= 30) { toast("That’s a full day already: 30 stops"); return; }
      store.setPlan(was.concat(id)); toast("Added to your day", "See it", () => go("#plan"));
    },
    chip(b) {
      const f = S.name === "area" ? A : Q, set = f[b.dataset.group], id = b.dataset.id; if (set.has(id)) set.delete(id); else set.add(id);
      b.setAttribute("aria-pressed", set.has(id)); Q.shown = 40; refresh(); aim(false);
    },
    fold(b) { const f = $("#filters"); f.hidden = !f.hidden; b.setAttribute("aria-expanded", !f.hidden); },
    clearchips() { A.kinds.clear(); A.conds.clear(); $$(".chip", view).forEach(c => c.setAttribute("aria-pressed", "false")); refresh(); aim(false); },
    clearfind() { reset(); field.value = ""; $("#clear").hidden = true; $$(".chip", view).forEach(c => c.setAttribute("aria-pressed", "false")); refresh(); aim(false); field.focus(); },
    kind(b) { reset(); Q.kinds.add(b.dataset.id); }, cond(b) { reset(); Q.conds.add(b.dataset.id); },
    near(b) { reset(true); Q.near = { name: b.dataset.name, at: b.dataset.at.split(",").map(Number) }; field.value = ""; $("#clear").hidden = true; refresh(); setSheet("half"); aim(false); view.scrollTop = 0; },
    more() { Q.shown += 40; refresh(); },
    surprise() { const fresh = all.filter(p => !store.been(p.id) && p.id !== S.arg), open = fresh.filter(p => H.status(p, now()).state === "open"), from = open.length > 12 ? open : fresh; S.from = null; S.list = []; if (from.length) go("#p-" + from[Math.floor(Math.random() * from.length)].id); },
    reshuffle() { picks = goodNow(); refresh(); aim(false); view.scrollTop = 0; },
    useday(b) { const was = store.plan(); store.setPlan(b.dataset.ids.split(" ")); go("#plan"); if (was.length) toast("Replaced the day you had", "Undo", () => { store.setPlan(was); }); },
    copyday(b) { copy(dayText(b.dataset.ids.split(" ").map(get).filter(Boolean)), "Day copied, ready to paste into a message"); },
    linkday() { const ids = store.plan().filter(id => by[id]); copy(location.href.split("#")[0] + "#day-" + ids.join("--"), "Link copied"); },
    bestorder() { const was = store.plan(), ps = shortest(was.map(get).filter(Boolean)).map(p => p.id); if (ps.join() === was.join()) { toast("That’s already the shortest order"); return; } store.setPlan(ps); toast("Put in the shortest order", "Undo", () => store.setPlan(was)); },
    clearday() { const was = store.plan(); store.setPlan([]); toast("Day cleared", "Undo", () => store.setPlan(was)); },
    up(b) { shift(+b.dataset.i, -1); }, dn(b) { shift(+b.dataset.i, 1); },
    unday(b) { store.setPlan(store.plan().filter(x => x !== b.dataset.id)); },
    copylist() { copy(store.pack(), "List copied. Paste it somewhere safe, or into this page on another device"); },
    paste() { const f = $("#pasteform"); f.hidden = !f.hidden; if (!f.hidden) $("#pasted").focus(); },
    dropown(b) { const id = b.dataset.id, was = store.removeOwn(id); store.setPlan(store.plan().filter(x => x !== id)); go("#mine"); toast("Removed", "Undo", () => store.restore(id, was)); },
    tomap() { S.grown = true; setSheet("half"); aim(false); },
    whole() { M.map && M.map.fitBounds(whole(), Object.assign({ animate: !calm }, pads(wide() ? 24 : 12))); },
    zoomin() { M.map && M.map.zoomIn(); }, zoomout() { M.map && M.map.zoomOut(); },
    locate() {
      const no = why => { reset(); if (S.name !== "find") go("#find"); else { field.value = ""; refresh(); } field.focus(); toast(why || "Type your suburb to see what’s closest"); };
      if (!navigator.geolocation) return no();
      toast("Finding you");
      navigator.geolocation.getCurrentPosition(g => {
        const at = [g.coords.latitude, g.coords.longitude], d = metres(at, [-33.87, 151.21]);
        if (d > 130000) return no("You’re about " + far(d) + " from Sydney. Type a suburb to start from.");
        reset(); Q.near = { name: "you", at }; hush(); if (S.name === "find") { refresh(); aim(false); } else go("#find"); setSheet("half");
      }, () => no(), { enableHighAccuracy: true, timeout: 9000, maximumAge: 60000 });
    }
  };
  function reset(keepFilters) { Q.q = ""; Q.near = null; Q.shown = 40; if (!keepFilters) { Q.kinds.clear(); Q.conds.clear(); } }
  function shift(i, by1) { const l = store.plan(), x = l.splice(i, 1)[0]; l.splice(i + by1, 0, x); store.setPlan(l); const b = $(`[data-do="${by1 < 0 ? "up" : "dn"}"][data-i="${i + by1}"]`, view); if (b && !b.disabled) b.focus(); }

  document.addEventListener("click", e => {
    const b = e.target.closest("[data-do]"); if (b && acts[b.dataset.do]) acts[b.dataset.do](b);
    const a = e.target.closest('a[href^="#"]'); if (a) { clicked = true; if (a.getAttribute("href") === "#") { e.preventDefault(); if (location.hash) location.hash = ""; else open(false); } }
  });
  const heat = id => { if (id === S.hot) return; S.hot = id; Object.keys(M.marks).forEach(k => { if (k[0] === "p") { const el = M.marks[k].m.getElement(); if (el) el.classList.toggle("hot", k === "p:" + id); } }); };
  view.addEventListener("mouseover", e => { const r = e.target.closest("[data-row]"), a = e.target.closest("[data-area]"); heat(r ? r.dataset.row : null); hover(a ? +a.dataset.area : -1); });
  view.addEventListener("mouseleave", () => { heat(null); hover(-1); });
  view.addEventListener("input", e => { if (e.target.id === "note") { clearTimeout(timer); const el = e.target; timer = setTimeout(() => store.setNote(el.dataset.id, el.value), 500); } });
  view.addEventListener("change", e => { if (e.target.id === "note") { clearTimeout(timer); store.setNote(e.target.dataset.id, e.target.value); } });
  view.addEventListener("submit", e => {
    e.preventDefault();
    if (e.target.id === "pasteform") { const n = store.unpack($("#pasted").value.trim()); toast(n < 0 ? "That doesn’t look like a copied list" : n ? "Added " + count(n, "place") : "You already had all of those"); if (n > 0) { $("#pasteform").hidden = true; refresh(); } }
    if (e.target.id === "addform") {
      const name = $("#newname").value.trim(); if (!name) { $("#newname").focus(); return; }
      const c = M.map ? M.map.containerPointToLatLng([$(".mapwrap").clientWidth / 2, ($(".mapwrap").clientHeight - cover()) / 2]) : { lat: -33.87, lng: 151.21 };
      const id = store.addOwn({ name, at: [c.lat, c.lng], note: $("#newnote").value.trim() }); S.from = null; go("#p-" + id); toast("On your map");
    }
  });

  field.addEventListener("input", () => {
    Q.q = field.value; Q.shown = 40; $("#clear").hidden = !field.value;
    if (S.name !== "find") { if (!field.value) return; const q = Q.q; reset(); Q.q = q; clicked = true; location.hash = "#find"; } else { if (Q.near && Q.q) Q.near = null; refresh(); clearTimeout(timer); timer = setTimeout(() => aim(false), 350); }
  });
  field.addEventListener("focus", () => { if (S.name === "find") setSheet("full"); });
  $("#search").addEventListener("submit", e => { e.preventDefault(); if (S.name !== "find") go("#find"); field.blur(); });
  $("#clear").addEventListener("click", () => { field.value = ""; Q.q = ""; $("#clear").hidden = true; field.focus(); if (S.name === "find") { refresh(); aim(false); } });

  /* ---------- keeping the page right as things change ---------- */
  store.on(id => {
    const mark = (attr, on, words) => $$("[" + attr + "]").forEach(b => { const v = on(b.getAttribute(attr)); b.setAttribute("aria-pressed", v); const s = $("span", b); if (words && s) s.textContent = v ? words[0] : words[1]; });
    mark("data-save", store.saved, ["Saved", "Save"]); mark("data-been", store.been); mark("data-inday", x => store.plan().includes(x), ["In your day", "Add to day"]);
    $$("[data-row]").forEach(r => r.classList.toggle("been", store.been(r.dataset.row)));
    if (id === null && S.name === "p" && document.activeElement !== $("#note")) { const n = $("#note"); if (n) n.value = store.note(S.arg); }
    if (id === "_plan" && S.name === "plan") { const was = S.list.length; page.fill(); if (M.map && S.list.length !== was) aim(false); }
    else if (S.name === "mine" || S.name === "plan" || (id === null && page && page.fill)) { const y = view.scrollTop; if (page.fill) page.fill(); view.scrollTop = y; }
    draw();
  });
  function tick() {
    if (document.hidden) return;
    $$("[data-brief]", view).forEach(el => { const p = get(el.dataset.brief); if (p) { const n = document.createElement("div"); n.innerHTML = put(brief(p)); if (n.firstChild && n.textContent !== el.textContent) el.replaceWith(n.firstChild); } });
    const s = $("[data-status]", view); if (s) { const p = get(s.dataset.status), v = H.status(p, now()); s.className = "status " + (v.soon ? "soon" : v.state); s.innerHTML = put(statusText(p, v)); }
  }
  setInterval(tick, 60000); document.addEventListener("visibilitychange", tick);
  let width = wide();
  window.addEventListener("resize", () => { if (!wide()) setSheet(S.sheet); if (width !== wide()) { width = wide(); prompt(); setTimeout(() => { if (M.map) { M.map.invalidateSize(); aim(true); draw(); } }, 60); } if (S.name === "add") cross(); });
  const repaint = () => { if (M.grid) M.grid.repaint(); draw(); stills(); };
  if (window.matchMedia) { const q = matchMedia("(prefers-color-scheme: dark)"); if (q.addEventListener) q.addEventListener("change", repaint); }
  new MutationObserver(repaint).observe(document.documentElement, { attributes: true, attributeFilter: ["data-theme"] });

  /* ---------- start ---------- */
  function start(saved) {
    if (saved && saved.hash && !location.hash) try { history.replaceState(null, "", saved.hash); } catch (e) { /* start at the front page instead */ }
    prompt(); open(true);
    if (saved && saved.typed) { saved.typed.forEach(x => { const el = document.getElementById(x[0]); if (el) el.value = x[1]; }); Q.q = field.value; $("#clear").hidden = !field.value; if (S.name === "find") page.fill(); }
    if (published) { const b = $('[data-do="locate"]'); b.title = "Find places near a suburb"; b.setAttribute("aria-label", b.title); } /* claude.ai doesn't let pages ask where you are */
    startMap(); store.connect();
    if (!published && window.isSecureContext && "serviceWorker" in navigator && window.top === window.self && /^https?:$/.test(location.protocol)) navigator.serviceWorker.register("sw.js").catch(() => { });
  }
  const hot = window.claude && window.claude.hot;
  /* when a new version is published while the page is open, come back to the same place with anything half typed */
  if (hot && hot.snapshot) hot.snapshot(() => ({ hash: location.hash, typed: ["q", "newname", "newnote", "pasted"].map(id => [id, (document.getElementById(id) || {}).value || ""]).filter(x => x[1]) }));
  if (hot && hot.ready) hot.ready(start); else start((hot && hot.data) || {});
  SYD.app = { S, Q, A, M, get, all, by, areas, results, goodNow, shortest, setSheet, go, draw };
})();
