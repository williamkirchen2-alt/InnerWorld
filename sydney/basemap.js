/* The Back Way: draws the map.
   data/map.js holds the shapes as compact text. This file unpacks them and paints
   them onto map tiles, then letters the map on a separate sharp layer on top.
   Nothing is fetched from a map service, so the map works offline. */
(function () {
  "use strict";
  var SYD = window.SYD = window.SYD || { areas: [] };
  var Z = 18, WORLD = 256 * Math.pow(2, Z), CELL = 4096;

  /* everything is kept as pixels at zoom 18, measured from the top left of the map */
  var BOX = [150.18, -34.36, 151.50, -33.28], OX = 0, OY = 0;
  function wx(lon) { return (lon + 180) / 360 * WORLD; }
  function wy(lat) { var s = Math.sin(lat * Math.PI / 180); return (0.5 - Math.log((1 + s) / (1 - s)) / (4 * Math.PI)) * WORLD; }
  OX = wx(BOX[0]); OY = wy(BOX[3]);
  function X(lon) { return wx(lon) - OX; }
  function Y(lat) { return wy(lat) - OY; }
  var EDGEX = X(BOX[2]), EDGEY = Y(BOX[1]);
  var COLS = Math.ceil(X(BOX[2]) / CELL) + 1, ROWS = Math.ceil(Y(BOX[1]) / CELL) + 1;

  /* ---------- colours ---------- */
  var DAY = {
    name: "day", place: "#a3140a", land: "#ffffff", water: "#47a4e4", bush: "#d9ecc9", park: "#b4dd97", sand: "#ffe7a3", creek: "#47a4e4",
    edge: "rgba(20,22,26,.62)", band: "rgba(112,72,160,.24)", ferry: "rgba(255,255,255,.95)",
    road: ["#ffc20a", "#ffd34d", "#ffe48f", "#ffffff", "#ffffff", "#ffe48f"],
    line: ["#8f6400", "#a98219", "#b89a49", "#a4a8ae", "#b9bdc3", "#b89a49"],
    thin: ["#f0ac00", "#e6b11f", "#dcbc60", "#cfd2d6", "#d9dce0", "#dcbc60"],
    street: "#ffffff", streetLine: "#c9cdd2", streetThin: "#dfe2e5", path: "#a8835a", footway: "#b9b2a8", steps: "#a8835a",
    rail: "#2b2e33", railGap: "#ffffff", tunnel: "rgba(43,46,51,.32)",
    text: "#17191d", halo: "rgba(255,255,255,.92)", quiet: "#4d5259", parkText: "#1f5a2c", waterText: "#073a66", waterHalo: "rgba(71,164,228,.0)",
    sandText: "#6b4a00", capeText: "#2c3036", roadText: "#33373d", stop: "#17191d", stopText: "#ffffff", dot: "#d6261b", dotRing: "#ffffff", loo: "#1d5f97", route: "#d6261b"
  };
  var NIGHT = {
    name: "night", place: "#ffb3a9", land: "#1b1d21", water: "#114a80", bush: "#1d2e25", park: "#26482f", sand: "#514831", creek: "#114a80",
    edge: "rgba(255,255,255,.5)", band: "rgba(190,160,235,.24)", ferry: "rgba(170,212,245,.55)",
    road: ["#d49a0c", "#b08421", "#83682a", "#555a62", "#454950", "#83682a"],
    line: ["#0f1013", "#0f1013", "#0f1013", "#0f1013", "#0f1013", "#0f1013"],
    thin: ["#b98812", "#8f6d1f", "#665428", "#3d4148", "#33363c", "#665428"],
    street: "#3a3e45", streetLine: "#141518", streetThin: "#2f3238", path: "#8d7350", footway: "#55524c", steps: "#8d7350",
    rail: "#8b9099", railGap: "#1b1d21", tunnel: "rgba(139,144,153,.35)",
    text: "#eceef1", halo: "rgba(20,21,24,.9)", quiet: "#a9aeb6", parkText: "#9fd6a5", waterText: "#b5daf7", waterHalo: "rgba(17,74,128,0)",
    sandText: "#e2cc8e", capeText: "#a9aeb6", roadText: "#c4c8ce", stop: "#eceef1", stopText: "#17191d", dot: "#ff6a5c", dotRing: "#141518", loo: "#8cc6f2", route: "#ff6a5c"
  };
  function dark() {
    var t = document.documentElement.getAttribute("data-theme");
    if (t === "dark") return true;
    if (t === "light") return false;
    return !!(window.matchMedia && matchMedia("(prefers-color-scheme: dark)").matches);
  }
  function palette() { return dark() ? NIGHT : DAY; }

  /* ---------- unpacking ---------- */
  function Layer() { this.v = []; this.ring = [0]; this.feat = [0]; this.k = []; this.n = []; }
  Layer.prototype.line = function (text) {
    var v = this.v, i = 0, lon = 0, lat = 0, b, shift, r;
    while (i < text.length) {
      shift = r = 0; do { b = text.charCodeAt(i++) - 63; r |= (b & 31) << shift; shift += 5; } while (b >= 32);
      lon += r & 1 ? ~(r >> 1) : r >> 1;
      shift = r = 0; do { b = text.charCodeAt(i++) - 63; r |= (b & 31) << shift; shift += 5; } while (b >= 32);
      lat += r & 1 ? ~(r >> 1) : r >> 1;
      v.push(X(lon / 1e5), Y(lat / 1e5));
    }
    this.ring.push(v.length / 2);
  };
  Layer.prototype.end = function (k, n) { this.feat.push(this.ring.length - 1); this.k.push(k); this.n.push(n); };
  Layer.prototype.shape = function (text, k, n) { text.split(" ").forEach(this.line, this); this.end(k, n); };
  Layer.prototype.lines = function (text, k, n) { var a = text.split(" "); for (var i = 0; i < a.length; i++) { this.line(a[i]); this.end(k, n); } };
  Layer.prototype.done = function () {
    this.v = new Float32Array(this.v); this.ring = new Int32Array(this.ring); this.feat = new Int32Array(this.feat);
    var n = this.size = this.k.length, box = this.box = new Float32Array(n * 4), v = this.v, cells = this.cells = {};
    for (var f = 0; f < n; f++) {
      var x0 = 1e9, y0 = 1e9, x1 = -1e9, y1 = -1e9;
      for (var i = this.ring[this.feat[f]] * 2, e = this.ring[this.feat[f] + 1] * 2; i < e; i += 2) {
        if (v[i] < x0) x0 = v[i]; if (v[i] > x1) x1 = v[i]; if (v[i + 1] < y0) y0 = v[i + 1]; if (v[i + 1] > y1) y1 = v[i + 1];
      }
      box[f * 4] = x0; box[f * 4 + 1] = y0; box[f * 4 + 2] = x1; box[f * 4 + 3] = y1;
      for (var cy = clampRow(y0); cy <= clampRow(y1); cy++) for (var cx = clampCol(x0); cx <= clampCol(x1); cx++) {
        var c = cy * COLS + cx; (cells[c] || (cells[c] = [])).push(f);
      }
    }
    this.seen = new Int32Array(n); this.stamp = 0;
    return this;
  };
  function clampCol(x) { return Math.max(0, Math.min(COLS - 1, Math.floor(x / CELL))); }
  function clampRow(y) { return Math.max(0, Math.min(ROWS - 1, Math.floor(y / CELL))); }
  Layer.prototype.find = function (x0, y0, x1, y1, small) {
    var out = [], b = this.box, s = ++this.stamp, seen = this.seen;
    for (var cy = clampRow(y0); cy <= clampRow(y1); cy++) for (var cx = clampCol(x0); cx <= clampCol(x1); cx++) {
      var list = this.cells[cy * COLS + cx]; if (!list) continue;
      for (var i = 0; i < list.length; i++) {
        var f = list[i], o = f * 4;
        if (seen[f] === s) continue; seen[f] = s;
        if (b[o] > x1 || b[o + 2] < x0 || b[o + 1] > y1 || b[o + 3] < y0) continue;
        if (small && b[o + 2] - b[o] < small && b[o + 3] - b[o + 1] < small) continue;
        out.push(f);
      }
    }
    return out.sort(function (p, q) { return p - q; });
  };

  /* ---------- tracing shapes onto a canvas, skipping whatever is out of sight ---------- */
  function side(x, y, w, h, m) { return (x < -m ? 1 : x > w + m ? 2 : 0) | (y < -m ? 4 : y > h + m ? 8 : 0); }
  function fillShapes(ctx, L, ids, t) {
    if (!ids.length) return;
    var v = L.v, m = 4;
    ctx.beginPath();
    for (var j = 0; j < ids.length; j++) for (var r = L.feat[ids[j]]; r < L.feat[ids[j] + 1]; r++) {
      var i = L.ring[r] * 2, e = L.ring[r + 1] * 2, first = true, acc = 0, held = false, hx = 0, hy = 0, lx = 0, ly = 0;
      for (; i < e; i += 2) {
        var x = v[i] * t.s - t.x, y = v[i + 1] * t.s - t.y, c = side(x, y, t.w, t.h, m);
        if (first) { ctx.moveTo(x, y); first = false; acc = c; lx = x; ly = y; continue; }
        if (acc & c) { acc &= c; held = true; hx = x; hy = y; continue; }
        if (held) { ctx.lineTo(hx, hy); lx = hx; ly = hy; held = false; acc = side(hx, hy, t.w, t.h, m) & c; if (acc) { held = true; hx = x; hy = y; continue; } }
        if (!c && Math.abs(x - lx) + Math.abs(y - ly) < 0.6) continue;
        ctx.lineTo(x, y); lx = x; ly = y; acc = c;
      }
      if (held) ctx.lineTo(hx, hy);
      ctx.closePath();
    }
    ctx.fill("evenodd");
  }
  function traceLines(ctx, L, ids, t, close) {
    var v = L.v, m = 24;
    ctx.beginPath();
    for (var j = 0; j < ids.length; j++) for (var r = L.feat[ids[j]]; r < L.feat[ids[j] + 1]; r++) {
      var a = L.ring[r] * 2, e = L.ring[r + 1] * 2, down = false, px = v[a] * t.s - t.x, py = v[a + 1] * t.s - t.y, pc = side(px, py, t.w, t.h, m), lx = px, ly = py;
      for (var i = a + 2; i <= e; i += 2) {
        var q = i; if (i === e) { if (!close) break; q = a; }
        var x = v[q] * t.s - t.x, y = v[q + 1] * t.s - t.y, c = side(x, y, t.w, t.h, m);
        if (c & pc) { down = false; }
        else {
          if (!down) { ctx.moveTo(px, py); down = true; lx = px; ly = py; }
          if (i + 2 < e && Math.abs(x - lx) + Math.abs(y - ly) < 0.7) { px = x; py = y; pc = c; continue; }
          ctx.lineTo(x, y); lx = x; ly = y;
        }
        px = x; py = y; pc = c;
      }
    }
  }
  function at(table, z) {
    if (z <= table[0][0]) return z < table[0][0] - 0.01 ? 0 : table[0][1];
    for (var i = 1; i < table.length; i++) if (z <= table[i][0]) { var a = table[i - 1], b = table[i]; return a[1] + (b[1] - a[1]) * (z - a[0]) / (b[0] - a[0]); }
    return table[table.length - 1][1];
  }
  var WIDTH = [
    [[8, 1.3], [9, 1.5], [10, 1.9], [11, 2.6], [12, 3.6], [13, 4.8], [14, 6.2], [15, 8.4], [16, 12], [17, 18]],
    [[8, 0.9], [9, 1.1], [10, 1.4], [11, 2], [12, 3], [13, 4.2], [14, 5.8], [15, 7.8], [16, 11], [17, 17]],
    [[10, 0.9], [11, 1.5], [12, 2.3], [13, 3.6], [14, 5.2], [15, 7.2], [16, 10], [17, 15]],
    [[11, 0.9], [12, 1.5], [13, 2.8], [14, 4.4], [15, 6.4], [16, 9], [17, 14]],
    [[12, 0.9], [13, 1.8], [14, 3.4], [15, 5.4], [16, 8], [17, 13]],
    [[12, 1], [13, 1.7], [14, 2.6], [15, 4], [16, 6], [17, 9]]
  ];
  var STREET = [[14, 1], [15, 3], [16, 5.6], [17, 10]];

  /* t: { s: scale from zoom 18, x, y: offset in pixels, w, h, z: zoom to style for } */
  function paint(ctx, t, C, opt) {
    var z = t.z, m = D.m, x0 = t.x / t.s, y0 = t.y / t.s, x1 = (t.x + t.w) / t.s, y1 = (t.y + t.h) / t.s, pad = 26 / t.s, tiny = 1.5 / t.s;
    opt = opt || {};
    ctx.fillStyle = C.land; ctx.fillRect(0, 0, t.w, t.h);
    if (!m) return;
    ctx.lineJoin = "round"; ctx.lineCap = "round";
    function area(L, colour, grow) {
      var ids = L.find(x0, y0, x1, y1, tiny); ctx.fillStyle = colour; fillShapes(ctx, L, ids, t);
      if (grow && ids.length) { ctx.strokeStyle = colour; ctx.lineWidth = grow; ctx.stroke(); }
    }
    function lines(L, want, colour, width, dash) {
      var ids = L.find(x0 - pad, y0 - pad, x1 + pad, y1 + pad); if (want) ids = ids.filter(function (f) { return want(L.k[f]); });
      if (!ids.length) return;
      traceLines(ctx, L, ids, t); ctx.strokeStyle = colour; ctx.lineWidth = width; ctx.setLineDash(dash || []); ctx.stroke(); ctx.setLineDash([]);
    }
    if (z < 13 && (x0 < 0 || y0 < 0 || x1 > EDGEX || y1 > EDGEY)) { /* past the edge of the detailed map: just coast, bush and highways, grown a touch so no seam shows */
      area(m.aroundBush, C.bush, 1.5); area(m.aroundWater, C.water, 1.5); lines(m.aroundRoad, null, C.thin[1], z < 11 ? 1.2 : 2);
    }
    area(m.bush, C.bush); area(m.park, C.park);
    if (z < 14.6 && !opt.plain) {
      var far = z < 11, edge = far ? m.outline : m.border;
      traceLines(ctx, edge, edge.find(x0 - pad, y0 - pad, x1 + pad, y1 + pad), t, far);
      ctx.strokeStyle = far ? C.edge : C.band; ctx.lineWidth = far ? 1.1 : z < 13 ? 4 : 6; ctx.stroke();
    }
    area(m.water, C.water);
    if (z >= 10) lines(m.creek, function (k) { return k === 1; }, C.creek, at([[10, 0.8], [12, 1.4], [14, 2.4], [17, 6]], z));
    if (z >= 12) lines(m.creek, function (k) { return k === 0; }, C.creek, at([[12, 0.7], [14, 1.2], [17, 3]], z));
    area(m.sand, C.sand);
    if (z >= 11) lines(m.ferry, null, C.ferry, z < 13 ? 1 : 1.4, z < 13 ? [3, 3] : [6, 5]);

    var st = D.st;
    if (z >= 14 && st) {
      var near = st.lines.find(x0 - pad, y0 - pad, x1 + pad, y1 + pad), by = [[], [], [], []], w = at(STREET, z);
      near.forEach(function (f) { by[st.lines.k[f]].push(f); });
      if (z >= 15) {
        traceLines(ctx, st.lines, by[1], t); ctx.strokeStyle = C.footway; ctx.lineWidth = z < 16 ? 0.8 : 1.2; ctx.setLineDash([2.5, 3]); ctx.stroke();
      }
      ctx.setLineDash([]); traceLines(ctx, st.lines, by[0], t);
      if (w < 2.4) { ctx.strokeStyle = C.streetThin; ctx.lineWidth = w + 0.3; ctx.stroke(); }
      else { ctx.strokeStyle = C.streetLine; ctx.lineWidth = w + 1.4; ctx.stroke(); ctx.strokeStyle = C.street; ctx.lineWidth = w; ctx.stroke(); }
      traceLines(ctx, st.lines, by[2], t); ctx.strokeStyle = C.path; ctx.lineWidth = z < 15 ? 0.9 : 1.4; ctx.setLineDash(z < 15 ? [3, 2.5] : [5, 3.5]); ctx.stroke();
      if (z >= 15) { traceLines(ctx, st.lines, by[3], t); ctx.lineCap = "butt"; ctx.strokeStyle = C.steps; ctx.lineWidth = z < 16 ? 2.4 : 4; ctx.setLineDash([1.4, 1.6]); ctx.stroke(); ctx.lineCap = "round"; }
      ctx.setLineDash([]);
    }
    var road = m.road.find(x0 - pad, y0 - pad, x1 + pad, y1 + pad), sets = [[], [], [], [], [], []];
    road.forEach(function (f) { sets[m.road.k[f]].push(f); });
    var order = [5, 4, 3, 2, 1, 0], casing = z >= 12.5;
    if (casing) order.forEach(function (k) {
      var w = at(WIDTH[k], z); if (!w || !sets[k].length) return;
      traceLines(ctx, m.road, sets[k], t); ctx.strokeStyle = C.line[k]; ctx.lineWidth = w + (z < 14 ? 1.1 : 1.6); ctx.stroke();
    });
    order.forEach(function (k) {
      var w = at(WIDTH[k], z); if (!w || !sets[k].length) return;
      traceLines(ctx, m.road, sets[k], t); ctx.strokeStyle = casing ? C.road[k] : C.thin[k]; ctx.lineWidth = w; ctx.stroke();
    });
    ctx.lineCap = "butt";
    if (z >= 12) lines(m.rail, function (k) { return k > 2; }, C.tunnel, z < 14 ? 1.2 : 2, [4, 4]);
    if (z >= 10) lines(m.rail, function (k) { return k === 0 || k === 2; }, C.rail, at([[10, 0.7], [12, 1.1], [14, 2.6], [17, 4]], z));
    if (z >= 13.5) lines(m.rail, function (k) { return k === 0 || k === 2; }, C.railGap, at([[13, 1], [14, 1.2], [17, 2]], z), [5, 5]);
    if (z >= 12) lines(m.rail, function (k) { return k === 1; }, C.rail, at([[12, 0.8], [14, 1.4], [17, 2.4]], z));
    ctx.lineCap = "round";
  }

  /* ---------- the data, unpacked once ---------- */
  var D = { m: null, st: null };
  function load() {
    var s = SYD.map, m = {}, add = function (list, fn) { var L = new Layer(); list.forEach(function (x) { fn(L, x); }); return L.done(); };
    var solid = function (L, x) { L.shape(x, 0, -1); };
    m.water = add(s.water, solid); m.bush = add(s.bush, solid); m.park = add(s.park, solid); m.sand = add(s.sand, solid);
    m.aroundWater = add(s.around.water, solid); m.aroundBush = add(s.around.bush, solid); m.aroundRoad = add(s.around.road, function (L, x) { L.lines(x, 0, -1); });
    m.outline = add(s.outlines, function (L, x) { x[1].forEach(function (r) { L.shape(r, x[0], -1); }); });
    m.block = add(s.blocks, function (L, x) { x[1].forEach(function (r) { L.shape(r, x[0], -1); }); });
    m.border = add(s.borders, function (L, x) { L.lines(x, 0, -1); });
    m.creek = add(s.creeks, function (L, x) { L.lines(x[1], x[0], -1); });
    m.rail = add(s.rail, function (L, x) { L.lines(x[1], x[0], -1); });
    m.ferry = add(s.ferry, function (L, x) { L.lines(x, 0, -1); });
    m.road = add(s.roads, function (L, x) { L.lines(x[2], x[0], x[1]); });
    m.roadNames = s.roadnames;
    D.m = m;
    s.around = s.outlines = s.borders = s.blocks = s.water = s.bush = s.park = s.sand = s.creeks = s.rail = s.ferry = s.roads = null;
  }
  function loadStreets() {
    var s = SYD.streets, L = new Layer(); if (!s || D.st) return;
    s.lines.forEach(function (x) { L.lines(x[2], x[0], x[1]); });
    D.st = { lines: L.done(), names: s.names, facilities: s.facilities.map(function (f) { return [f[0], X(f[1]), Y(f[2])]; }) };
    SYD.streets = null;
  }
  /* which area is a point in? used for taps on the map and for suburbs */
  function areaAt(lat, lon) {
    if (!D.m) return -1;
    var L = D.m.outline, x = X(lon), y = Y(lat), ids = L.find(x, y, x, y), v = L.v;
    for (var j = 0; j < ids.length; j++) {
      var inside = false;
      for (var r = L.feat[ids[j]]; r < L.feat[ids[j] + 1]; r++) {
        var a = L.ring[r] * 2, e = L.ring[r + 1] * 2;
        for (var i = a, p = e - 2; i < e; p = i, i += 2)
          if ((v[i + 1] > y) !== (v[p + 1] > y) && x < (v[p] - v[i]) * (y - v[i + 1]) / (v[p + 1] - v[i + 1]) + v[i]) inside = !inside;
      }
      if (inside) return L.k[ids[j]];
    }
    return -1;
  }
  function areaBounds(k) {
    var L = D.m && D.m.outline, x0 = 1e9, y0 = 1e9, x1 = -1e9, y1 = -1e9; if (!L) return null;
    for (var f = 0; f < L.size; f++) if (L.k[f] === k) { x0 = Math.min(x0, L.box[f * 4]); y0 = Math.min(y0, L.box[f * 4 + 1]); x1 = Math.max(x1, L.box[f * 4 + 2]); y1 = Math.max(y1, L.box[f * 4 + 3]); }
    return x1 < 0 ? null : [[lat(y1), lon(x0)], [lat(y0), lon(x1)]];
  }
  function lon(x) { return (x + OX) / WORLD * 360 - 180; }
  function lat(y) { var n = Math.PI - 2 * Math.PI * (y + OY) / WORLD; return 180 / Math.PI * Math.atan(0.5 * (Math.exp(n) - Math.exp(-n))); }

  /* ---------- tiles ---------- */
  function dpr() { return Math.min(2, Math.max(1, window.devicePixelRatio || 1)); }
  function makeGrid(L) {
    var queue = [], busy = false;
    var now = window.performance && performance.now ? function () { return performance.now(); } : Date.now;
    function work() {
      var start = now();
      while (queue.length && now() - start < 12) { var j = queue.shift(); if (j.el.isConnected !== false || j.fresh) j.run(); }
      if (queue.length) requestAnimationFrame(work); else busy = false;
    }
    return L.GridLayer.extend({
      options: { tileSize: 256, minZoom: 7, maxNativeZoom: 17, updateWhenIdle: false, updateWhenZooming: false, keepBuffer: 2, className: "base" },
      createTile: function (c, done) {
        var el = document.createElement("canvas"), r = dpr() * 1.25, size = this.getTileSize(), self = this;
        el.width = Math.round(size.x * r); el.height = Math.round(size.y * r);
        el.setAttribute("role", "presentation");
        queue.push({
          el: el, fresh: true, run: function () {
            self.draw(el, c, size, r); done(null, el);
          }
        });
        if (!busy) { busy = true; requestAnimationFrame(work); }
        return el;
      },
      draw: function (el, c, size, r) {
        var ctx = el.getContext("2d"), s = Math.pow(2, c.z - Z);
        ctx.setTransform(r, 0, 0, r, 0, 0);
        paint(ctx, { s: s, x: c.x * size.x - OX * s, y: c.y * size.y - OY * s, w: size.x, h: size.y, z: c.z }, palette());
      },
      repaint: function () {
        var size = this.getTileSize(), r = dpr() * 1.25;
        for (var k in this._tiles) this.draw(this._tiles[k].el, this._wrapCoords(this._tiles[k].coords), size, r);
      }
    });
  }

  /* ---------- lettering ---------- */
  var FONT = '"Archivo Map", "Arial Narrow", "Helvetica Neue", Arial, sans-serif';
  var measure = {}, mctx = null;
  function textWidth(text, font) {
    var key = font + "|" + text, w = measure[key];
    if (w === undefined) { mctx = mctx || document.createElement("canvas").getContext("2d"); mctx.font = font; w = measure[key] = mctx.measureText(text).width; }
    return w;
  }
  function wrap(text, font, max) {
    if (textWidth(text, font) <= max || text.indexOf(" ") < 0) return [text];
    var words = text.split(" "), best = [text], score = 1e9;
    for (var i = 1; i < words.length; i++) {
      var a = words.slice(0, i).join(" "), b = words.slice(i).join(" "), s = Math.max(textWidth(a, font), textWidth(b, font));
      if (s < score) { score = s; best = [a, b]; }
    }
    return best;
  }
  /* boxes already taken, in 64 pixel buckets */
  function Taken() { this.g = {}; }
  Taken.prototype.each = function (b, fn) { for (var y = Math.floor(b[1] / 64); y <= Math.floor(b[3] / 64); y++) for (var x = Math.floor(b[0] / 64); x <= Math.floor(b[2] / 64); x++) if (fn(x + ":" + y)) return true; return false; };
  Taken.prototype.hits = function (b) {
    var g = this.g;
    return this.each(b, function (k) { var l = g[k]; if (l) for (var i = 0; i < l.length; i++) { var o = l[i]; if (b[0] < o[2] && b[2] > o[0] && b[1] < o[3] && b[3] > o[1]) return true; } return false; });
  };
  Taken.prototype.add = function (b) { var g = this.g; this.each(b, function (k) { (g[k] || (g[k] = [])).push(b); return false; }); };
  Taken.prototype.claim = function (boxes) { for (var i = 0; i < boxes.length; i++) if (this.hits(boxes[i])) return false; for (i = 0; i < boxes.length; i++) this.add(boxes[i]); return true; };

  var TOILET = "M7 12h13a1 1 0 0 1 1 1 5 5 0 0 1-5 5h-.598a.5.5 0 0 0-.424.765l1.544 2.47a.5.5 0 0 1-.424.765H5.402a.5.5 0 0 1-.424-.765L7 18M8 18a5 5 0 0 1-5-5V4a2 2 0 0 1 2-2h8a2 2 0 0 1 2 2v8";
  var DROP = "M12 22a7 7 0 0 0 7-7c0-2-1-3.9-3-5.5s-3.5-4-4-6.5c-.5 2.5-2 4.9-4 6.5S5 13 5 15a7 7 0 0 0 7 7";
  var STOPLETTER = ["T", "M", "L", "F"];

  /* v: { s, x, y, w, h, z } as in paint, plus pins: [[x, y, left, top, right, bottom] in map pixels] */
  function letter(ctx, t, C, opt) {
    var m = D.m; if (!m) return;
    var z = t.z, taken = new Taken(), x0 = t.x / t.s, y0 = t.y / t.s, x1 = (t.x + t.w) / t.s, y1 = (t.y + t.h) / t.s, lab = SYD.map;
    var px = function (X) { return X * t.s - t.x; }, py = function (Y) { return Y * t.s - t.y; };
    function seen(X, Y, pad) { pad = (pad || 60) / t.s; return X > x0 - pad && X < x1 + pad && Y > y0 - pad && Y < y1 + pad; }
    (opt.keep || []).forEach(function (b) { taken.add([px(b[0]) + b[2], py(b[1]) + b[3], px(b[0]) + b[4], py(b[1]) + b[5]]); });
    ctx.textAlign = "center"; ctx.textBaseline = "middle"; ctx.lineJoin = "round";
    function put(text, x, y, o) {
      var font = o.font, lines = o.max ? wrap(text, font, o.max) : [text], lh = o.size * 1.06, w = 0, h = lines.length * lh;
      lines.forEach(function (l) { w = Math.max(w, textWidth(l, font)); });
      var ax = o.align === "left" ? x + w / 2 : o.align === "right" ? x - w / 2 : x, g = o.gap === undefined ? 3 : o.gap;
      if (!taken.claim([[ax - w / 2 - g, y - h / 2 - g, ax + w / 2 + g, y + h / 2 + g]])) return false;
      ctx.font = font;
      lines.forEach(function (l, i) {
        var ly = y - h / 2 + lh * (i + 0.5) + o.size * 0.04;
        if (o.halo) { ctx.strokeStyle = o.halo; ctx.lineWidth = o.ring || 3.2; ctx.strokeText(l, ax, ly); }
        ctx.fillStyle = o.fill; ctx.fillText(l, ax, ly);
      });
      return true;
    }
    function f(weight, size, italic) { return (italic ? "italic " : "") + weight + " " + size + "px " + FONT; }

    prepare();
    /* 0. our own places, named beside their pins */
    (opt.names || []).forEach(function (n) {
      var x = px(n[0]), y = py(n[1]), o = { font: f(700, 13.5), size: 13.5, fill: C.place, halo: C.halo, ring: 3.6, gap: 1, max: 118 }, r = n[3] + 4;
      if (x < -140 || y < -30 || x > t.w + 140 || y > t.h + 30) return;
      o.align = "left"; if (put(n[2], x + r, y, o)) return;
      o.align = "right"; if (put(n[2], x - r, y, o)) return;
      o.align = "center"; if (put(n[2], x, y + r + 9, o)) return; put(n[2], x, y - r - 9, o);
    });
    /* 1. big water, then main suburbs */
    var big = z < 10.5 ? 5200 : z < 11.5 ? 1500 : z < 12.5 ? 700 : z < 13.5 ? 330 : 90;
    P.labels.r.forEach(function (l) {
      if (l.size < big || !seen(l.x, l.y)) return;
      var s = Math.min(17, 12.5 + Math.log(l.size * t.s * 3 + 1));
      put(l.name, px(l.x), py(l.y), { font: f(500, s, true), size: s, fill: C.waterText, max: Math.max(70, l.size * t.s * 0.9) });
    });
    if (!opt.bare) P.suburbs.forEach(function (l) {
      if (l.rank > (z < 10.75 ? -1 : z < 11.75 ? 0 : z < 12.6 ? 1 : 2) || !seen(l.x, l.y)) return;
      var s = l.rank === 0 ? (z < 12 ? 13 : z < 14 ? 15 : 17) : l.rank === 1 ? (z < 13 ? 12.5 : z < 14 ? 13.5 : 16) : (z < 14 ? 12 : 15);
      put(l.caps, px(l.x), py(l.y), { font: f(700, s), size: s, fill: z >= 14.5 ? C.quiet : C.text, halo: C.halo, max: 96 });
    });
    if (opt.bare) P.suburbs.forEach(function (l) { if (l.rank === 0 && seen(l.x, l.y)) put(l.caps, px(l.x), py(l.y), { font: f(700, 11.5), size: 11.5, fill: C.quiet, halo: C.halo, max: 90 }); });

    /* 2. stations and wharves: always the marker, the name when it fits */
    if (z >= 12) P.stops.forEach(function (l) {
      if (!seen(l.x, l.y) || (l.k === 2 && z < 14)) return;
      var x = px(l.x), y = py(l.y), r = z < 13 ? 3.4 : z < 14 ? 6 : 7.5;
      if (!taken.claim([[x - r - 1, y - r - 1, x + r + 1, y + r + 1]])) return;
      ctx.beginPath(); ctx.arc(x, y, r, 0, 7); ctx.fillStyle = C.stop; ctx.strokeStyle = C.halo; ctx.lineWidth = 2; ctx.stroke(); ctx.fill();
      if (z < 13) return;
      ctx.font = f(700, r * 1.5); ctx.fillStyle = C.stopText; ctx.fillText(STOPLETTER[l.k], x, y + 0.5);
      if (z >= 13.4) {
        var s = z < 15 ? 12 : 13, o = { font: f(700, s), size: s, fill: C.text, halo: C.halo, gap: 1 };
        o.align = "left"; if (put(l.name, x + r + 3, y, o)) return;
        o.align = "right"; if (put(l.name, x - r - 3, y, o)) return;
        o.align = "center"; put(l.name, x, y + r + 9, o);
      }
    });
    /* 3. parks, beaches, bays, points, islands */
    [["n", 500, true], ["b", 60], ["i", 60], ["p", 26], ["w", 0], ["c", 0], ["f", 0]].forEach(function (g) {
      var k = g[0], from = { n: 10, b: 13, i: 12, p: 12.5, w: 12.8, c: 13.8, f: 13.5 }[k]; if (z < from) return;
      P.labels[k].forEach(function (l) {
        if (!seen(l.x, l.y)) return;
        var room = l.size * 2 * t.s; if ((k === "p" || k === "n") && room < (z >= 15 ? 14 : 30)) return;
        var s = k === "n" ? Math.min(15, 11.5 + room / 60) : z < 14 ? 11.5 : 12.5, water = k === "w";
        put(l.name, px(l.x), py(l.y) + (k === "b" ? 0 : 0), { font: f(500, s, water), size: s, fill: k === "p" || k === "n" ? C.parkText : water ? C.waterText : k === "b" ? C.sandText : C.capeText, halo: water ? null : C.halo, ring: 2.6, max: 84 });
      });
    });
    /* 4. road and street names, set along the road */
    if (z >= 12.5) along(D.m.road, D.m.roadNames, function (k) { return k <= (z < 13.5 ? 1 : z < 14.5 ? 3 : 4); }, z < 15 ? 11.5 : 12.5, 700, C.roadText);
    if (z >= 14.8 && D.st) along(D.st.lines, D.st.names, function (k) { return z >= 15.6 || k !== 1; }, z < 16 ? 11.5 : 12.5, 500, C.quiet);
    function along(L, names, want, size, weight, colour) {
      var font = f(weight, size), ids = L.find(x0, y0, x1, y1), used = {};
      ids.forEach(function (id) {
        if (L.n[id] < 0 || !want(L.k[id])) return;
        var text = names[L.n[id]], w = textWidth(text, font), spots = straight(L, id, (w + 10) / t.s, Math.round(z));
        spots.forEach(function (q) {
          var x = px(q[0]), y = py(q[1]); if (x < -80 || y < -80 || x > t.w + 80 || y > t.h + 80) return;
          var near = used[text] || (used[text] = []); if (near.some(function (o) { return Math.abs(o[0] - x) + Math.abs(o[1] - y) < 340; })) return;
          var dx = Math.cos(q[2]), dy = Math.sin(q[2]), n = Math.max(1, Math.ceil(w / (size * 1.3))), boxes = [], r = size * 0.62;
          for (var i = 0; i < n; i++) { var o = (i + 0.5) / n * w - w / 2; boxes.push([x + dx * o - r, y + dy * o - r, x + dx * o + r, y + dy * o + r]); }
          if (!taken.claim(boxes)) return;
          near.push([x, y]);
          ctx.save(); ctx.translate(x, y); ctx.rotate(q[2]); ctx.font = font;
          ctx.strokeStyle = C.halo; ctx.lineWidth = 3; ctx.strokeText(text, 0, 0.5); ctx.fillStyle = colour; ctx.fillText(text, 0, 0.5); ctx.restore();
        });
      });
    }
    /* 5. toilets and drinking water */
    if (z >= 15.6 && D.st && window.Path2D) D.st.facilities.forEach(function (q) {
      if (!seen(q[1], q[2], 0)) return;
      var x = px(q[1]), y = py(q[2]); if (!taken.claim([[x - 8, y - 8, x + 8, y + 8]])) return;
      ctx.save(); ctx.translate(x - 7, y - 7); ctx.scale(14 / 24, 14 / 24); ctx.lineCap = "round";
      var icon = new Path2D(q[0] ? DROP : TOILET); ctx.strokeStyle = C.halo; ctx.lineWidth = 7; ctx.stroke(icon); ctx.strokeStyle = C.loo; ctx.lineWidth = 2.4; ctx.stroke(icon); ctx.restore();
    });
  }
  /* straight enough stretches of a line to set a name on: [x, y, angle], remembered for each zoom */
  function straight(L, id, need, z) {
    var memo = L.memo || (L.memo = {}), key = id + ":" + z; if (memo[key]) return memo[key];
    var a = L.ring[L.feat[id]] * 2, e = L.ring[L.feat[id] + 1] * 2, v = L.v, out = [], len = [0], i;
    for (i = a + 2; i < e; i += 2) len.push(len[len.length - 1] + Math.hypot(v[i] - v[i - 2], v[i + 1] - v[i - 1]));
    var total = len[len.length - 1], step = 520 * Math.pow(2, Z - z);
    if (total >= need) {
      var count = Math.max(1, Math.floor(total / step)), spot = function (d) {
        var j = 1; while (j < len.length - 1 && len[j] < d) j++;
        var u = (d - len[j - 1]) / ((len[j] - len[j - 1]) || 1), o = a + (j - 1) * 2;
        return [v[o] + (v[o + 2] - v[o]) * u, v[o + 1] + (v[o + 3] - v[o + 1]) * u];
      };
      for (var c = 0; c < count; c++) {
        var mid = total * (c + 0.5) / count, room = Math.min(total / count - need, need * 3) / 2, tries = [0, 0.5, -0.5, 1, -1];
        for (var q = 0; q < tries.length; q++) {
          var d = mid + tries[q] * Math.max(0, room), p = spot(d - need / 2), r = spot(d + need / 2), s = spot(d);
          if (d - need / 2 < 0 || d + need / 2 > total) continue;
          var chord = Math.hypot(r[0] - p[0], r[1] - p[1]);
          if (chord < need * 0.985) continue;
          var ang = Math.atan2(r[1] - p[1], r[0] - p[0]); if (ang > Math.PI / 2) ang -= Math.PI; if (ang <= -Math.PI / 2) ang += Math.PI;
          out.push([(p[0] + r[0]) / 4 + s[0] / 2, (p[1] + r[1]) / 4 + s[1] / 2, ang]); break;
        }
      }
    }
    return (memo[key] = out);
  }
  var P = null;
  function prepare() {
    if (P) return;
    var s = SYD.map; P = { labels: { r: [], n: [], p: [], b: [], i: [], w: [], c: [], f: [] } };
    s.labels.forEach(function (l) { P.labels[l[0]].push({ name: l[1], x: X(l[2]), y: Y(l[3]), size: l[4] / metre(l[3]) }); });
    P.suburbs = s.suburbs.map(function (l) { return { name: l[0], caps: l[0].toUpperCase(), x: X(l[1]), y: Y(l[2]), rank: l[4] }; });
    P.stops = s.stops.map(function (l) { return { name: l[0], x: X(l[1]), y: Y(l[2]), k: l[3] }; });
  }
  function metre(la) { return 40075016.7 * Math.cos(la * Math.PI / 180) / WORLD; } /* metres in one zoom 18 pixel */

  /* the lettering layer: one sharp canvas over the tiles, redrawn when the map comes to rest */
  function makeLetters(L) {
    return L.Renderer.extend({
      options: { padding: 0.3, pane: "letters" },
      keep: [], dots: [], names: [], tint: [], route: null, bare: false,
      _initContainer: function () { this._container = document.createElement("canvas"); this._container.setAttribute("aria-hidden", "true"); this._ctx = this._container.getContext("2d"); },
      _destroyContainer: function () { L.DomUtil.remove(this._container); delete this._ctx; },
      _updatePaths: function () { },
      _update: function () {
        if (this._map._animatingZoom && this._bounds) return;
        L.Renderer.prototype._update.call(this);
        var b = this._bounds, size = b.getSize(), r = dpr(), el = this._container;
        L.DomUtil.setPosition(el, b.min);
        el.width = Math.round(size.x * r); el.height = Math.round(size.y * r); el.style.width = size.x + "px"; el.style.height = size.y + "px";
        this.write();
      },
      write: function () {
        var ctx = this._ctx, b = this._bounds; if (!ctx || !b) return;
        var r = dpr(), z = this._zoom, s = Math.pow(2, z - Z), o = this._map.getPixelOrigin(), size = b.getSize(), C = palette();
        ctx.setTransform(1, 0, 0, 1, 0, 0); ctx.clearRect(0, 0, this._container.width, this._container.height); ctx.setTransform(r, 0, 0, r, 0, 0);
        var t = { s: s, x: o.x + b.min.x - OX * s, y: o.y + b.min.y - OY * s, w: size.x, h: size.y, z: z };
        this.tint.forEach(function (q) { /* [area, colour] washes over an area's land */
          var L = D.m && D.m.block; if (!L) return; var ids = []; for (var f = 0; f < L.size; f++) if (L.k[f] === q[0]) ids.push(f);
          ctx.fillStyle = q[1]; fillShapes(ctx, L, ids, t);
        });
        if (this.route) drawRoute(ctx, t, C, this.route);
        var rad = z < 10.5 ? 2.1 : z < 12 ? 2.8 : 3.6;
        this.dots.forEach(function (d) { var x = X(d[1]) * s - t.x, y = Y(d[0]) * s - t.y; ctx.beginPath(); ctx.arc(x, y, rad, 0, 7); ctx.fillStyle = C.dot; ctx.fill(); });
        letter(ctx, t, C, { keep: this.keep.map(function (k) { return [X(k[1]), Y(k[0]), k[2], k[3], k[4], k[5]]; }), names: this.names.map(function (n) { return [X(n[1]), Y(n[0]), n[2], n[3]]; }), bare: this.bare });
      },
      /* keep: [[lat, lon, left, top, right, bottom], ...] boxes in screen pixels around a point where no name may go */
      show: function (o) { this.keep = o.keep || []; this.dots = o.dots || []; this.names = o.names || []; this.route = o.route || null; this.tint = o.tint || []; this.bare = !!o.bare; if (this._map && !this._map._animatingZoom) this.write(); }
    });
  }
  function drawRoute(ctx, t, C, pts) {
    if (pts.length < 2) return;
    ctx.beginPath(); pts.forEach(function (p, i) { var x = X(p[1]) * t.s - t.x, y = Y(p[0]) * t.s - t.y; if (i) ctx.lineTo(x, y); else ctx.moveTo(x, y); });
    ctx.lineJoin = "round"; ctx.lineCap = "round"; ctx.setLineDash([]); ctx.strokeStyle = C.halo; ctx.lineWidth = 6; ctx.stroke();
    ctx.strokeStyle = C.route; ctx.lineWidth = 2.6; ctx.setLineDash([1, 6]); ctx.stroke(); ctx.setLineDash([]);
  }
  /* a still map of some stops, for the ready-made days */
  function still(el, pts, w, h) {
    var r = dpr(), ctx = el.getContext("2d"), C = palette(); el.width = w * r; el.height = h * r; ctx.setTransform(r, 0, 0, r, 0, 0);
    var xs = pts.map(function (p) { return X(p[1]); }), ys = pts.map(function (p) { return Y(p[0]); });
    var x0 = Math.min.apply(0, xs), x1 = Math.max.apply(0, xs), y0 = Math.min.apply(0, ys), y1 = Math.max.apply(0, ys), pad = 24;
    var s = Math.min((w - pad * 2) / Math.max(1, x1 - x0), (h - pad * 2) / Math.max(1, y1 - y0), Math.pow(2, 14.6 - Z)), z = Z + Math.log(s) / Math.LN2;
    var t = { s: s, x: (x0 + x1) / 2 * s - w / 2, y: (y0 + y1) / 2 * s - h / 2, w: w, h: h, z: z };
    paint(ctx, t, C, { plain: true });
    drawRoute(ctx, t, C, pts);
    pts.forEach(function (p, i) {
      var x = X(p[1]) * s - t.x, y = Y(p[0]) * s - t.y;
      ctx.beginPath(); ctx.arc(x, y, 8, 0, 7); ctx.fillStyle = C.dot; ctx.strokeStyle = C.dotRing; ctx.lineWidth = 3; ctx.stroke(); ctx.fill();
      ctx.fillStyle = C.name === "night" ? "#17191d" : "#fff"; ctx.font = "700 11px " + FONT; ctx.textAlign = "center"; ctx.textBaseline = "middle"; ctx.fillText(String(i + 1), x, y + 0.5);
    });
  }

  SYD.basemap = {
    box: BOX, palette: palette, dark: dark, load: load, loadStreets: loadStreets, areaAt: areaAt, areaBounds: areaBounds, makeGrid: makeGrid, makeLetters: makeLetters, still: still,
    ready: function () { return !!D.m; }, streets: function () { return !!D.st; }
  };
})();
