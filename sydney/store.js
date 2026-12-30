/* The Back Way: remembers saved places, visits, notes, your own pins and the day you're planning.
   It is all kept in this browser. In the copy published on claude.ai it is also kept in the
   signed-in person's own private storage, so it follows them between devices. */
(function () {
  "use strict";
  var SYD = window.SYD = window.SYD || { areas: [] };
  var KEY = "the-back-way", items = {}, plan = { stops: [], t: 0 }, subs = [];
  var local = false, remote = null, synced = false, waiting = false, busy = {}, again = {};

  /* only keep what we understand: lists can come from a paste or an older version */
  function text(v, max) { return typeof v === "string" ? v.slice(0, max) : ""; }
  function tidy(v) {
    var o = { t: typeof v.t === "number" && isFinite(v.t) ? v.t : 0 };
    if (v.s) o.s = 1; if (v.b) o.b = 1; if (text(v.n, 4000)) o.n = text(v.n, 4000);
    if (v.o && Array.isArray(v.o.at) && isFinite(v.o.at[0]) && isFinite(v.o.at[1]) && text(v.o.name, 120))
      o.o = { name: text(v.o.name, 120), at: [+(+v.o.at[0]).toFixed(5), +(+v.o.at[1]).toFixed(5)], suburb: text(v.o.suburb, 80) };
    return o;
  }
  function goodId(id) { return /^[A-Za-z0-9-]{1,80}$/.test(id); }
  function tidyAll(list) { var o = {}; if (list && typeof list === "object") Object.keys(list).forEach(function (id) { if (goodId(id) && list[id] && typeof list[id] === "object") o[id] = tidy(list[id]); }); return o; }
  function tidyStops(list) { return Array.isArray(list) ? list.filter(function (x, i) { return typeof x === "string" && goodId(x) && list.indexOf(x) === i; }).slice(0, 30) : []; }

  try {
    localStorage.setItem(KEY + "-test", "1"); localStorage.removeItem(KEY + "-test"); local = true;
    var was = JSON.parse(localStorage.getItem(KEY) || "null");
    if (was) { items = tidyAll(was.items); if (was.plan) plan = { stops: tidyStops(was.plan.stops), t: +was.plan.t || 0 }; }
  } catch (e) { /* private window, or storage switched off: carry on without it */ }
  function keep() { if (!local) return; try { localStorage.setItem(KEY, JSON.stringify({ v: 1, items: items, plan: plan })); } catch (e) { local = false; } }
  function tell(id) { subs.forEach(function (f) { f(id); }); }

  function put(id, patch) {
    var o = {}, was = items[id] || {}, k; for (k in was) o[k] = was[k]; for (k in patch) o[k] = patch[k];
    o.t = Math.max(Date.now(), (was.t || 0) + 1); items[id] = tidy(o); keep(); tell(id); push(id);
  }
  function setPlan(list) { plan = { stops: tidyStops(list), t: Math.max(Date.now(), plan.t + 1) }; keep(); tell("_plan"); push("_plan"); }

  /* ---------- the claude.ai copy ---------- */
  function push(id) {
    if (!remote || !synced) return;
    if (busy[id]) { again[id] = true; return; }
    busy[id] = true;
    var done = function () { busy[id] = false; if (again[id]) { again[id] = false; push(id); } };
    remote.doc(id).set(id === "_plan" ? plan : items[id]).then(done, function () { done(); });
  }
  function merge(docs, sure) {
    var seen = {}, changed = false;
    docs.forEach(function (d) {
      var v = d.data(); if (!v) return; var t = +v.t || 0; seen[d.id] = t;
      if (d.id === "_plan") { if (t > plan.t) { plan = { stops: tidyStops(v.stops), t: t }; changed = true; } return; }
      if (goodId(d.id) && (!items[d.id] || t > items[d.id].t)) { items[d.id] = tidy(v); changed = true; }
    });
    if (changed) { keep(); tell(null); }
    if (sure && !synced) {
      synced = true; waiting = false; tell(null);
      Object.keys(items).forEach(function (id) { if (items[id].t > (seen[id] || 0)) push(id); });
      if (plan.t > (seen._plan || 0)) push("_plan");
    }
  }
  function connect() {
    if (!window.claude || typeof window.claude.use !== "function") return;
    var without = function () { remote = null; synced = waiting = false; tell(null); };
    waiting = true; setTimeout(function () { if (waiting) { waiting = false; tell(null); } }, 12000);
    Promise.all([window.claude.use("db"), window.claude.use("user")]).then(function (r) {
      if (!r[0] || !r[1]) return without();
      return r[1].id().then(function (me) {
        if (!me) return without();
        remote = r[0].collection("data/users/" + me);
        remote.onSnapshot(function (s) { merge(s.docs, !s.metadata.fromCache); }, without);
      });
    }).catch(without);
  }

  function has(k) { return function (id) { return !!(items[id] && items[id][k]); }; }
  SYD.store = {
    connect: connect,
    on: function (f) { subs.push(f); },
    /* where the list is being kept: "account", "browser", "waiting" to hear, or "nowhere" */
    where: function () { return synced ? "account" : local ? "browser" : waiting ? "waiting" : "nowhere"; },
    saved: has("s"), been: has("b"),
    note: function (id) { return (items[id] && items[id].n) || ""; },
    toggle: function (id, k) { var p = {}; p[k] = has(k)(id) ? 0 : 1; put(id, p); return !!p[k]; },
    setNote: function (id, n) { if ((n || "") !== SYD.store.note(id)) put(id, { n: n }); },
    ids: function (k) { return Object.keys(items).filter(function (id) { return items[id][k]; }); },
    own: function () { return Object.keys(items).filter(function (id) { return items[id].o; }).map(function (id) { return { id: id, name: items[id].o.name, at: items[id].o.at, suburb: items[id].o.suburb }; }); },
    addOwn: function (o) { var id = "own-" + Date.now().toString(36); put(id, { o: o, s: 1, n: o.note || "" }); return id; },
    removeOwn: function (id) { var was = items[id]; put(id, { o: null, s: 0, b: 0, n: "" }); return was; },
    restore: function (id, was) { put(id, was); },
    plan: function () { return plan.stops.slice(); }, setPlan: setPlan,
    pack: function () { return JSON.stringify({ backway: 1, items: items, plan: plan.stops }); },
    /* adds a pasted list to what's here: nothing already on the list is taken away */
    unpack: function (s) {
      var o; try { o = JSON.parse(s); } catch (e) { return -1; }
      if (!o || o.backway !== 1) return -1;
      var add = tidyAll(o.items), n = 0;
      Object.keys(add).forEach(function (id) {
        var a = add[id], w = items[id] || {}; if (!(a.s || a.b || a.n || a.o)) return;
        if ((a.s && !w.s) || (a.b && !w.b) || (a.n && !w.n) || (a.o && !w.o)) { n++; put(id, { s: a.s || w.s, b: a.b || w.b, n: w.n || a.n, o: w.o || a.o }); }
      });
      if (!plan.stops.length && tidyStops(o.plan).length) setPlan(o.plan);
      return n;
    }
  };
})();
