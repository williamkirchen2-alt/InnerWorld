/* The Back Way: opening hours, daylight and NSW public holidays, all in Sydney time.
   No dependencies. Works in the browser and in Node. */
(function (root) {
  "use strict";
  var DAYS = ["Su", "Mo", "Tu", "We", "Th", "Fr", "Sa"];
  var SHORT = ["Sun", "Mon", "Tue", "Wed", "Thu", "Fri", "Sat"];
  var LONG = ["Sunday", "Monday", "Tuesday", "Wednesday", "Thursday", "Friday", "Saturday"];
  var MONTHS = ["January", "February", "March", "April", "May", "June", "July", "August", "September", "October", "November", "December"];

  /* "Mo-Fr 10:00-17:00; Sa,Su 12:00-16:00" becomes seven lists of [start, end] in minutes, Sunday first */
  function read(spec) {
    if (spec === "24h") return { kind: "always" };
    if (spec === "day") return { kind: "day" };
    var week = [[], [], [], [], [], [], []];
    String(spec).split(";").forEach(function (part) {
      var m = /^\s*([A-Za-z,-]+)\s+([\d:,-]+)\s*$/.exec(part);
      if (!m) throw new Error('can\'t read "' + part.trim() + '"');
      var days = [];
      m[1].split(",").forEach(function (bit) {
        var ends = bit.split("-"), a = DAYS.indexOf(ends[0]), b = DAYS.indexOf(ends[ends.length - 1]);
        if (a < 0 || b < 0 || ends.length > 2) throw new Error('"' + bit + '" is not a day (use Mo Tu We Th Fr Sa Su)');
        for (var d = a; ; d = (d + 1) % 7) { days.push(d); if (d === b) break; }
      });
      m[2].split(",").forEach(function (bit) {
        var t = /^(\d\d?):(\d\d)-(\d\d?):(\d\d)$/.exec(bit);
        if (!t) throw new Error('"' + bit + '" is not a time range like 10:00-17:00');
        var from = +t[1] * 60 + +t[2], to = +t[3] * 60 + +t[4];
        if (from > 1440 || to > 1440 || +t[2] > 59 || +t[4] > 59) throw new Error('"' + bit + '" is not a real time');
        if (to <= from) to += 1440;
        days.forEach(function (d) { week[d].push([from, to]); });
      });
    });
    week.forEach(function (l) { l.sort(function (x, y) { return x[0] - y[0]; }); });
    return { kind: "week", week: week };
  }
  var cache = {};
  function parse(spec) { return cache[spec] || (cache[spec] = read(spec)); }
  function problem(spec) { try { read(spec); return null; } catch (e) { return e.message; } }

  function clock(min) {
    min = ((Math.round(min) % 1440) + 1440) % 1440;
    if (min === 0) return "midnight";
    if (min === 720) return "noon";
    var h = Math.floor(min / 60), m = min % 60;
    return (h % 12 || 12) + (m ? "." + (m < 10 ? "0" : "") + m : "") + (h < 12 ? "am" : "pm");
  }

  function describe(spec) {
    if (!spec) return "";
    var p = parse(spec);
    if (p.kind === "always") return "Any time";
    if (p.kind === "day") return "Daylight hours";
    var groups = [], order = [1, 2, 3, 4, 5, 6, 0];
    order.forEach(function (d) {
      var text = p.week[d].map(function (r) { return clock(r[0]) + "–" + clock(r[1]); }).join(" and ");
      if (!text) return;
      var g = groups.filter(function (x) { return x.text === text; })[0];
      if (g) g.days.push(d); else groups.push({ text: text, days: [d] });
    });
    return groups.map(function (g) {
      if (g.days.length === 7) return "Daily " + g.text;
      var runs = [], pos = g.days.map(function (d) { return order.indexOf(d); });
      pos.forEach(function (i) { var r = runs[runs.length - 1]; if (r && i === r[1] + 1) r[1] = i; else runs.push([i, i]); });
      var names = runs.map(function (r) {
        var a = SHORT[order[r[0]]], b = SHORT[order[r[1]]];
        return r[0] === r[1] ? a : r[1] === r[0] + 1 ? a + ", " + b : a + "–" + b;
      });
      return names.join(", ") + " " + g.text;
    }).join("; ");
  }

  /* what the calendar and clock say in Sydney, wherever the phone is */
  var fmt = null;
  try {
    fmt = new Intl.DateTimeFormat("en-AU", { timeZone: "Australia/Sydney", year: "numeric", month: "numeric", day: "numeric", hour: "numeric", minute: "numeric", hourCycle: "h23" });
  } catch (e) { fmt = null; }
  function pad(n) { return (n < 10 ? "0" : "") + n; }
  function iso(y, m, d) { return y + "-" + pad(m) + "-" + pad(d); }
  function sydney(date) {
    date = date || new Date();
    var o = {};
    if (fmt && fmt.formatToParts) fmt.formatToParts(date).forEach(function (p) { o[p.type] = +p.value; });
    else o = { year: date.getFullYear(), month: date.getMonth() + 1, day: date.getDate(), hour: date.getHours(), minute: date.getMinutes() };
    var utc = Date.UTC(o.year, o.month - 1, o.day, o.hour % 24, o.minute);
    var offset = Math.round((utc - Math.floor(date.getTime() / 60000) * 60000) / 60000);
    return { y: o.year, m: o.month, d: o.day, min: (o.hour % 24) * 60 + o.minute, dow: new Date(utc).getUTCDay(), iso: iso(o.year, o.month, o.day), offset: offset, dst: offset === 660 };
  }
  function addDays(isoDay, n) {
    var p = isoDay.split("-"), t = new Date(Date.UTC(+p[0], p[1] - 1, +p[2] + n));
    return iso(t.getUTCFullYear(), t.getUTCMonth() + 1, t.getUTCDate());
  }
  function weekday(isoDay) { var p = isoDay.split("-"); return new Date(Date.UTC(+p[0], p[1] - 1, +p[2])).getUTCDay(); }
  /* daylight saving in NSW: first Sunday of October to first Sunday of April */
  function isDst(isoDay) {
    var y = +isoDay.slice(0, 4), start = nth(y, 10, 0, 1), end = nth(y, 4, 0, 1);
    return isoDay >= start || isoDay < end;
  }
  function nth(y, m, dow, n) {
    var first = weekday(iso(y, m, 1));
    return iso(y, m, 1 + ((dow - first + 7) % 7) + (n - 1) * 7);
  }

  /* sunrise and sunset in minutes after midnight, good to a minute or two */
  function sun(isoDay, lat, lon) {
    var p = isoDay.split("-"), rad = Math.PI / 180;
    var n = Math.round((Date.UTC(+p[0], p[1] - 1, +p[2]) - Date.UTC(+p[0], 0, 0)) / 864e5);
    var g = 2 * Math.PI / 365 * (n - 1);
    var eq = 229.18 * (0.000075 + 0.001868 * Math.cos(g) - 0.032077 * Math.sin(g) - 0.014615 * Math.cos(2 * g) - 0.040849 * Math.sin(2 * g));
    var dec = 0.006918 - 0.399912 * Math.cos(g) + 0.070257 * Math.sin(g) - 0.006758 * Math.cos(2 * g) + 0.000907 * Math.sin(2 * g) - 0.002697 * Math.cos(3 * g) + 0.00148 * Math.sin(3 * g);
    var ha = Math.acos(Math.cos(90.833 * rad) / (Math.cos(lat * rad) * Math.cos(dec)) - Math.tan(lat * rad) * Math.tan(dec)) / rad;
    var noon = 720 - 4 * lon - eq + (isDst(isoDay) ? 660 : 600);
    return { rise: Math.round(noon - 4 * ha), set: Math.round(noon + 4 * ha) };
  }

  function easter(y) {
    var a = y % 19, b = Math.floor(y / 100), c = y % 100, d = b >> 2, e = b % 4, f = Math.floor((b + 8) / 25), g = Math.floor((b - f + 1) / 3);
    var h = (19 * a + b - d - g + 15) % 30, i = c >> 2, k = c % 4, l = (32 + 2 * e + 2 * i - h - k) % 7, m = Math.floor((a + 11 * h + 22 * l) / 451);
    return iso(y, Math.floor((h + l - 7 * m + 114) / 31), ((h + l - 7 * m + 114) % 31) + 1);
  }
  var hols = {};
  function holidays(y) {
    if (hols[y]) return hols[y];
    var o = {}, e = easter(y), wd = function (d) { return weekday(d); };
    var ny = iso(y, 1, 1), au = iso(y, 1, 26), anzac = iso(y, 4, 25), xmas = iso(y, 12, 25), box = iso(y, 12, 26);
    o[ny] = "New Year's Day"; if (wd(ny) === 6) o[addDays(ny, 2)] = "New Year holiday"; if (wd(ny) === 0) o[addDays(ny, 1)] = "New Year holiday";
    o[wd(au) === 6 ? addDays(au, 2) : wd(au) === 0 ? addDays(au, 1) : au] = "Australia Day";
    o[addDays(e, -2)] = "Good Friday"; o[addDays(e, -1)] = "Easter Saturday"; o[e] = "Easter Sunday"; o[addDays(e, 1)] = "Easter Monday";
    o[anzac] = "Anzac Day"; if (y === 2026) o["2026-04-27"] = "Anzac Day holiday"; if (y === 2027) o["2027-04-26"] = "Anzac Day holiday";
    o[nth(y, 6, 1, 2)] = "King's Birthday"; o[nth(y, 10, 1, 1)] = "Labour Day";
    o[xmas] = "Christmas Day"; o[box] = "Boxing Day";
    if (wd(xmas) === 6) { o[addDays(xmas, 2)] = "Christmas holiday"; o[addDays(xmas, 3)] = "Boxing Day holiday"; }
    if (wd(xmas) === 0) o[addDays(xmas, 2)] = "Christmas holiday";
    if (wd(xmas) === 5) o[addDays(xmas, 3)] = "Boxing Day holiday";
    return (hols[y] = o);
  }
  function holiday(isoDay) { return holidays(+isoDay.slice(0, 4))[isoDay] || null; }

  /* days a place shuts whatever its weekly hours say: goodfri xmas boxing newyear hols sun1, or a date like 12-31 */
  function offDay(p, day) {
    if (!p.off) return null;
    var h = holiday(day), md = day.slice(5), out = null;
    p.off.split(" ").forEach(function (o) {
      if (o === "goodfri" && h === "Good Friday") out = "Closed for Good Friday";
      if (o === "xmas" && md === "12-25") out = "Closed for Christmas Day";
      if (o === "boxing" && md === "12-26") out = "Closed for Boxing Day";
      if (o === "newyear" && md === "01-01") out = "Closed for New Year's Day";
      if (o === "hols" && h) out = "Closed for the public holiday";
      if (o === "sun1" && weekday(day) === 0 && +day.slice(8) <= 7) out = "Closed on the first Sunday of the month";
      if (o === md) out = "Closed today";
    });
    return out;
  }
  function shutOn(p, day) {
    var hit = (p.shut || []).filter(function (s) { return day >= s[0] && day <= s[1]; })[0];
    return hit ? hit[2] : null;
  }
  function specFor(p, day) { return p.dst && isDst(day) ? p.dst : p.hours; }
  function rangesOn(p, day) {
    if (shutOn(p, day) || offDay(p, day)) return [];
    if (p.months && p.months.indexOf(+day.slice(5, 7)) < 0) return [];
    var s = parse(specFor(p, day));
    if (s.kind === "always") return [[0, 1440]];
    if (s.kind === "day") { var z = sun(day, p.at[0], p.at[1]); return [[z.rise, z.set]]; }
    return s.week[weekday(day)];
  }
  function season(months) {
    var set = months.slice(), start = set.filter(function (m) { return set.indexOf(m === 1 ? 12 : m - 1) < 0; })[0], n = start, last = start;
    if (!start) return "all year";
    while (set.indexOf(n) >= 0) { last = n; n = n === 12 ? 1 : n + 1; }
    return start === last ? MONTHS[start - 1] : MONTHS[start - 1] + " to " + MONTHS[last - 1];
  }

  /* is it open? state is open, closed or unknown; text is what to tell people */
  function status(p, date) {
    var now = sydney(date), today = now.iso, hol = holiday(today);
    var res = { state: "unknown", text: "Check times first", holiday: hol, soon: false };
    var why = shutOn(p, today);
    if (why) { res.state = "closed"; res.text = why; return res; }
    if (p.months && p.months.indexOf(now.m) < 0) { res.state = "closed"; res.text = "Out of season, runs " + season(p.months); return res; }
    if (!p.hours) return res;
    var spec = parse(specFor(p, today)), off = offDay(p, today);
    if (off && spec.kind !== "week") { res.state = "closed"; res.text = off; return res; }
    if (spec.kind === "always") { res.state = "open"; res.text = "Open any time"; res.holiday = null; return res; }
    var late = rangesOn(p, addDays(today, -1)).filter(function (r) { return now.min + 1440 < r[1]; })[0];
    var list = rangesOn(p, today), cur = list.filter(function (r) { return now.min >= r[0] && now.min < r[1]; })[0];
    if (spec.kind === "day") {
      res.holiday = null;
      if (cur) { res.state = "open"; res.text = "Open until dark, about " + clock(Math.round(cur[1] / 5) * 5); res.soon = cur[1] - now.min <= 60; return res; }
      res.state = "closed";
      res.text = now.min < (list[0] || [0])[0] ? "Opens at sunrise, about " + clock(Math.round(list[0][0] / 5) * 5) : "Daylight hours only";
      return res;
    }
    if (late || cur) {
      var end = late ? late[1] - 1440 : cur[1], left = end - now.min;
      res.state = "open"; res.soon = left <= 60;
      res.text = (res.soon ? "Closes soon, at " : "Open until ") + clock(end);
      return res;
    }
    res.state = "closed";
    var next = list.filter(function (r) { return r[0] > now.min; })[0];
    if (next) { res.text = "Opens at " + clock(next[0]); return res; }
    res.holiday = null;
    for (var i = 1; i <= 21; i++) {
      var day = addDays(today, i), l = rangesOn(p, day);
      if (l.length) {
        res.text = (off || "Closed now") + ", opens " + (i === 1 ? "tomorrow" : i < 7 ? LONG[weekday(day)] : +day.slice(8) + " " + MONTHS[+day.slice(5, 7) - 1]) + " " + clock(l[0][0]);
        return res;
      }
    }
    res.text = "Closed at the moment";
    return res;
  }

  root.SYD = root.SYD || { areas: [] };
  root.SYD.hours = { parse: parse, problem: problem, describe: describe, clock: clock, sydney: sydney, sun: sun, holiday: holiday, holidays: holidays, status: status, season: season, addDays: addDays, weekday: weekday, isDst: isDst, months: MONTHS, days: LONG };
})(typeof window !== "undefined" ? window : globalThis);
