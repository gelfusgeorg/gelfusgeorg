// Kalender "Elegant" – schlicht, schwarz, feine Linien, Champagner-Akzent
// Aktueller Monat + Termine nach Tagen gruppiert. iPhone 16 Pro (Scriptable).
// Kurzbefehl: Run Script -> Base64 decodieren -> Hintergrund festlegen.
// Einmal direkt in Scriptable starten (▶︎) und Kalenderzugriff erlauben.

// ---------- Einstellungen ----------
const ZOOM = 1.14;                      // Ausgleich iOS-Vergrößerung
const SCALE = 2;                        // doppelte Auflösung = scharf
const W = 1206, H = 2622;
const TOP = 640, BOTTOM = 2040, SIDE = 40;
const TAGE_VORAUS = 1;                  // 1 = heute + morgen, 7 = eine Woche …
const ZWEI_MONATE = true;               // aktuellen + nächsten Monat zeigen
const DEMNAECHST_TAGE = 14;             // darunter: weitere Termine der nächsten X Tage (0 = aus)
const AUSGEBLENDET = ["Feiertage in Deutschland", "Geburtstage", "Marc"];
const NUR_KALENDER = [];                // z. B. ["Privat"] -> nur diese (leer = alle)
const BEVORZUGT = ["Privat"];           // kommen bei Platzmangel zuerst
const VERGANGENE_ZEIGEN = true;         // heute bereits vorbei Termine trotzdem zeigen (abgedunkelt)
const LAUFENDE_AUSBLENDEN = true;       // vor heute begonnene Termine nicht listen
const BUNDESLAND = "";                  // z. B. "BY", "BW", "NW", "HE" … für regionale Feiertage ("" = nur bundesweite)
const FEIERTAGE_IN_LISTE = true;        // Feiertage zusätzlich in der Terminliste zeigen
const WOCHENENDE_BAND = true;           // Wochenend-Spalten dezent hinterlegen
const JAHRESFORTSCHRITT = true;         // unten: % des Jahres + Tage bis Jahresende
const FOOT_Y = 2385, FOOT_W = 500;      // Position/Breite (zw. Taschenlampe & Kamera)
const GRUPPIERUNG = "tag";              // "tag" = Spalten Heute | Morgen, "kalender" = nach Kalender
const SPALTEN = 2;                      // Terminliste 1- oder 2-spaltig
const DOPPELTE_ENTFERNEN = true;        // gleiche Termine aus mehreren Kalendern nur einmal
const MONATE = ["Januar", "Februar", "März", "April", "Mai", "Juni", "Juli",
                "August", "September", "Oktober", "November", "Dezember"];
const WT = ["MO", "DI", "MI", "DO", "FR", "SA", "SO"];
const WTL = ["Montag", "Dienstag", "Mittwoch", "Donnerstag", "Freitag", "Samstag", "Sonntag"];
const THEMA = "champagner";             // "champagner", "eisblau", "salbei", "rose", "lavendel", "hell"
const THEMEN = {
  champagner: { bg:"#0b0b0c", text:"#ffffff", soft:"#dcd8d0", dim:"#77736c", line:"#2a2927", gold:"#d8b98a", weekend:"#cdb48f", band:"#141312", holiday:"#e3836f" },
  eisblau:    { bg:"#070b12", text:"#ffffff", soft:"#d3dbe6", dim:"#6c7787", line:"#1f2733", gold:"#7cc4ff", weekend:"#9fc9ee", band:"#0e1520", holiday:"#ff8a7a" },
  salbei:     { bg:"#0a0d0b", text:"#ffffff", soft:"#d6ddd5", dim:"#6f7a70", line:"#232a24", gold:"#9fcf9a", weekend:"#b5d3a9", band:"#121812", holiday:"#e88f74" },
  rose:       { bg:"#0e0a0b", text:"#ffffff", soft:"#e6d8da", dim:"#7d6e71", line:"#2c2326", gold:"#f2a7b5", weekend:"#e8b8c1", band:"#1a1214", holiday:"#ff8c6b" },
  lavendel:   { bg:"#0b0a10", text:"#ffffff", soft:"#dcd8e8", dim:"#736e84", line:"#26232f", gold:"#b9a6ff", weekend:"#c4b6f0", band:"#14121c", holiday:"#ff8f8f" },
  hell:       { bg:"#f4f1ec", text:"#151412", soft:"#3d3a35", dim:"#9a958c", line:"#dcd6cc", gold:"#a6783a", weekend:"#8f6a3a", band:"#ebe5db", holiday:"#c9472f" },
};
const C = THEMEN[THEMA] || THEMEN.champagner;
// -----------------------------------
// Namensabgleich: Teil des Namens reicht, Groß-/Kleinschreibung egal
const passt = (liste, name) => liste.some(n => String(name).toLowerCase().includes(n.toLowerCase()));
// Kalender-Auswahl aus dem Skript "Kalender-Auswahl" (falls vorhanden) – hat Vorrang
let AUSWAHL = null;
try {
  const fm = FileManager.local(), f = fm.joinPath(fm.documentsDirectory(), "kalender-auswahl.json");
  if (fm.fileExists(f)) AUSWAHL = JSON.parse(fm.readString(f));
} catch (e) {}
const sichtbar = c => AUSWAHL ? AUSWAHL.includes(c.identifier)
  : !passt(AUSGEBLENDET, c.title) && (NUR_KALENDER.length === 0 || passt(NUR_KALENDER, c.title));

const now = new Date();
const Y = now.getFullYear(), M = now.getMonth();
const today = new Date(Y, M, now.getDate());
const sameDay = (a, b) => a.getFullYear() === b.getFullYear() && a.getMonth() === b.getMonth() && a.getDate() === b.getDate();
const pad = n => String(n).padStart(2, "0");
const cut = (s, n) => s.length > n ? s.slice(0, n - 1).trim() + "…" : s;
const prio = e => passt(BEVORZUGT, e.calendar.title) ? 1 : 0;

// --- Feiertage Deutschland ---
function feiertage(j) {
  const a = j % 19, b = Math.floor(j / 100), c = j % 100, d = Math.floor(b / 4), e = b % 4;
  const f = Math.floor((b + 8) / 25), g = Math.floor((b - f + 1) / 3);
  const h = (19 * a + b - d - g + 15) % 30, i = Math.floor(c / 4), k = c % 4;
  const l = (32 + 2 * e + 2 * i - h - k) % 7, m = Math.floor((a + 11 * h + 22 * l) / 451);
  const ostern = new Date(j, Math.floor((h + l - 7 * m + 114) / 31) - 1, ((h + l - 7 * m + 114) % 31) + 1);
  const o = n => new Date(j, ostern.getMonth(), ostern.getDate() + n);
  const L = (...l) => l.includes(BUNDESLAND);
  const list = [
    [new Date(j, 0, 1), "Neujahr"], [o(-2), "Karfreitag"], [o(1), "Ostermontag"],
    [new Date(j, 4, 1), "Tag der Arbeit"], [o(39), "Christi Himmelfahrt"], [o(50), "Pfingstmontag"],
    [new Date(j, 9, 3), "Tag der Deutschen Einheit"],
    [new Date(j, 11, 25), "1. Weihnachtstag"], [new Date(j, 11, 26), "2. Weihnachtstag"],
  ];
  if (L("BW", "BY", "ST")) list.push([new Date(j, 0, 6), "Heilige Drei Könige"]);
  if (L("BE", "MV")) list.push([new Date(j, 2, 8), "Frauentag"]);
  if (L("BB")) list.push([o(0), "Ostersonntag"], [o(49), "Pfingstsonntag"]);
  if (L("BW", "BY", "HE", "NW", "RP", "SL")) list.push([o(60), "Fronleichnam"]);
  if (L("SL", "BY")) list.push([new Date(j, 7, 15), "Mariä Himmelfahrt"]);
  if (L("TH")) list.push([new Date(j, 8, 20), "Weltkindertag"]);
  if (L("BB", "MV", "SN", "ST", "TH", "HB", "HH", "NI", "SH")) list.push([new Date(j, 9, 31), "Reformationstag"]);
  if (L("BW", "BY", "NW", "RP", "SL")) list.push([new Date(j, 10, 1), "Allerheiligen"]);
  if (L("SN")) { const bb = new Date(j, 10, 22); while (bb.getDay() !== 3) bb.setDate(bb.getDate() - 1); list.push([bb, "Buß- und Bettag"]); }
  return list.map(([date, name]) => ({ date, name }));
}
const FT = feiertage(Y).concat(feiertage(Y + 1));
const feiertag = d => FT.find(f => sameDay(f.date, d));

// --- Termine ---
let events = [];
try {
  const to = new Date(Math.max(new Date(Y, M + (ZWEI_MONATE ? 2 : 1), 1), today.getTime() + (Math.max(TAGE_VORAUS, DEMNAECHST_TAGE) + 1) * 864e5));
  events = (await CalendarEvent.between(new Date(Y, M, 1), to))
    .filter(e => sichtbar(e.calendar));
} catch (e) { events = []; }

// --- Zeichnen ---
const ctx = new DrawContext();
const SR = (x, y, w, h) => new Rect(x * SCALE, y * SCALE, w * SCALE, h * SCALE);
ctx.size = new Size(W * SCALE, H * SCALE);
ctx.opaque = true;
ctx.respectScreenScale = false;
ctx.setFillColor(new Color(C.bg));
ctx.fillRect(SR(0, 0, W, H));

function R(x, y, w, h) {
  return SR(W / 2 + (x - W / 2) / ZOOM, H / 2 + (y - H / 2) / ZOOM, w / ZOOM, h / ZOOM);
}
const S = s => s / ZOOM * SCALE;
function text(str, x, y, w, h, color, font, align, alpha) {
  ctx.setFont(font);
  ctx.setTextColor(new Color(color, alpha === undefined ? 1 : alpha));
  if (align === "right") ctx.setTextAlignedRight();
  else if (align === "center") ctx.setTextAlignedCenter();
  else ctx.setTextAlignedLeft();
  ctx.drawTextInRect(str, R(x, y, w, h));
}
function hline(x, y, w, color) {
  ctx.setFillColor(new Color(color));
  ctx.fillRect(R(x, y, w, 1.5));
}
function circle(cx, cy, d, color) {
  ctx.setFillColor(new Color(color));
  ctx.fillEllipse(R(cx - d / 2, cy - d / 2, d, d));
}
function ring(cx, cy, d, color, lw) {
  ctx.setStrokeColor(new Color(color));
  ctx.setLineWidth(S(lw));
  ctx.strokeEllipse(R(cx - d / 2, cy - d / 2, d, d));
}

const F = {
  month: Font.lightSystemFont(S(72)),
  year:  Font.regularSystemFont(S(34)),
  wd:    Font.semiboldSystemFont(S(24)),
  day:   Font.mediumSystemFont(S(40)),
  dayT:  Font.boldSystemFont(S(40)),
  head:  Font.boldSystemFont(S(29)),
  time:  Font.regularSystemFont(S(33)),
  title: Font.mediumSystemFont(S(35)),
  foot:  Font.semiboldSystemFont(S(30)),
};
const innerW = W - 2 * SIDE;

// Kopf
text(MONATE[M], SIDE - 4, TOP, innerW, 110, C.text, F.month);
text(String(Y), SIDE, TOP + 50, innerW, 50, C.gold, F.year, "right");
hline(SIDE, TOP + 126, innerW, C.line);

// Raster (ein Monat)
const cellW = innerW / 7;
function monat(yy, mm, wdY, rowH, showWd) {
  const first = (new Date(yy, mm, 1).getDay() + 6) % 7;
  const days = new Date(yy, mm + 1, 0).getDate();
  const rows = Math.ceil((first + days) / 7);
  const gy = wdY + (showWd ? 46 : 0);
  if (WOCHENENDE_BAND) {
    for (const c of [5, 6]) {
      const p = new Path();
      p.addRoundedRect(R(SIDE + c * cellW + 6, wdY - 10, cellW - 12, rows * rowH + (gy - wdY) + 14), S(22), S(22));
      ctx.addPath(p); ctx.setFillColor(new Color(C.band)); ctx.fillPath();
    }
  }
  if (showWd) WT.forEach((t, i) => text(t, SIDE + i * cellW, wdY, cellW, 30, i >= 5 ? C.gold : C.soft, F.wd, "center"));
  for (let d = 1; d <= days; d++) {
    const idx = first + d - 1, col = idx % 7, row = Math.floor(idx / 7);
    const cx = SIDE + col * cellW + cellW / 2, cy = gy + row * rowH + rowH / 2;
    const date = new Date(yy, mm, d);
    const isToday = sameDay(date, today), past = date < today;
    const ft = feiertag(date), we = col >= 5;
    if (isToday) ring(cx, cy - 2, 60, ft ? C.holiday : C.gold, 2);
    let col2 = ft ? C.holiday : we ? C.weekend : C.text;
    if (isToday) col2 = ft ? C.holiday : C.gold;
    text(String(d), cx - cellW / 2, cy - 24, cellW, 46, col2, isToday || ft ? F.dayT : F.day, "center", past && !isToday ? 0.35 : 1);
    if (ft && !past) { ctx.setFillColor(new Color(C.holiday)); ctx.fillRect(R(cx - 14, cy + 24, 28, 2)); }
    if (!past && !isToday && !ft && events.some(e => sameDay(e.startDate, date)))
      circle(cx, cy + 26, 5, C.gold);
  }
  return gy + rows * rowH + 18;
}
let gridEnd = monat(Y, M, TOP + 150, ZWEI_MONATE ? 62 : 68, true);
if (ZWEI_MONATE) {
  const n = new Date(Y, M + 1, 1);
  hline(SIDE, gridEnd, innerW, C.line);
  text(MONATE[n.getMonth()] + (n.getFullYear() !== Y ? " " + n.getFullYear() : ""), SIDE, gridEnd + 22, innerW, 50, C.gold, Font.regularSystemFont(S(40)));
  gridEnd = monat(n.getFullYear(), n.getMonth(), gridEnd + 92, 62, false);
}
hline(SIDE, gridEnd, innerW, C.line);

// Termine – gruppiert nach Kalender oder nach Tag
const limit = new Date(today.getTime() + (TAGE_VORAUS + 1) * 864e5);
const ftEvents = FEIERTAGE_IN_LISTE ? FT.map(f => ({
  title: f.name, startDate: f.date, endDate: new Date(f.date.getTime() + 864e5), isAllDay: true,
  calendar: { title: "Feiertage", color: { hex: C.holiday } } })) : [];
let list = events.concat(ftEvents)
  .filter(e => e.endDate > (VERGANGENE_ZEIGEN ? today : now) && e.startDate < limit)
  .filter(e => !LAUFENDE_AUSBLENDEN || e.startDate >= today);
// Doppelte Termine (gleicher Titel + Startzeit in mehreren Kalendern) nur einmal zeigen
if (DOPPELTE_ENTFERNEN) {
  const seen = {};
  list.sort((a, b) => prio(b) - prio(a));
  list = list.filter(e => { const k = (e.title || "") + "|" + e.startDate.getTime(); if (seen[k]) return false; seen[k] = 1; return true; });
}

const byCal = GRUPPIERUNG === "kalender";
const groupKey = e => byCal ? e.calendar.title : e.startDate.toDateString();
const calColor = e => "#" + String(e.calendar.color.hex).replace("#", "");
const two = SPALTEN === 2;
const headH = 66, itemH = two ? 112 : 70;
const listTop = gridEnd + 28, space = BOTTOM - listTop;
const colGap = 40, colW = two ? (innerW - colGap) / 2 : innerW;

function dayLabel(s, big) {
  if (sameDay(s, today)) return big ? "HEUTE" : "Heute";
  if (sameDay(s, new Date(today.getTime() + 864e5))) return big ? "MORGEN" : "Morgen";
  const w = WT[(s.getDay() + 6) % 7];
  return big ? `${WTL[(s.getDay() + 6) % 7].toUpperCase()}, ${s.getDate()}. ${MONATE[s.getMonth()].toUpperCase()}`
             : `${w.charAt(0)}${w.charAt(1).toLowerCase()} ${s.getDate()}.`;
}
function order(arr) {
  const firstOf = {};
  arr.forEach(e => { const k = groupKey(e); if (!firstOf[k] || e.startDate < firstOf[k]) firstOf[k] = e.startDate; });
  return arr.slice().sort((a, b) => byCal
    ? (prio(b) - prio(a)) || (firstOf[groupKey(a)] - firstOf[groupKey(b)]) ||
      groupKey(a).localeCompare(groupKey(b)) || (a.startDate - b.startDate)
    : a.startDate - b.startDate);
}
// Layout: Gruppen fließen von Spalte 1 in Spalte 2 (Überschrift wird wiederholt)
function layout(arr, lim = space) {
  const out = []; let col = 0, y = 0, last = null;
  if (two && !byCal && TAGE_VORAUS <= 1) {           // feste Spalten: Heute | Morgen
    const ys = [0, 0];
    for (const e of order(arr)) {
      const c = sameDay(e.startDate, today) ? 0 : 1;
      if (ys[c] === 0) { if (headH + itemH > lim) return null; out.push({ head: true, e, col: c, y: 0 }); ys[c] = headH; }
      if (ys[c] + itemH > lim) return null;
      out.push({ head: false, e, col: c, y: ys[c] }); ys[c] += itemH;
    }
    return out;
  }
  for (const e of order(arr)) {
    const k = groupKey(e), needHead = k !== last || y === 0;
    const need = (needHead ? headH : 0) + itemH;
    if (y + need > lim) {
      if (!two || col === 1) return null;
      col = 1; y = 0;
    }
    if (k !== last || y === 0) { out.push({ head: true, e, col, y }); y += headH; last = k; }
    out.push({ head: false, e, col, y }); y += itemH;
  }
  return out;
}
// Auswahl: bevorzugte zuerst, so viele wie passen
list.sort((a, b) => (prio(b) - prio(a)) || (a.startDate - b.startDate));
let chosen = [];
for (const e of list) if (layout(chosen.concat([e]))) chosen.push(e);
// Spalten ausbalancieren: kleinste Höhe suchen, bei der alles passt
let items = layout(chosen) || [];
if (two) for (let lim = 100; lim <= space; lim += 10) { const t = layout(chosen, lim); if (t) { items = t; break; } }

const dayCols = two && !byCal && TAGE_VORAUS <= 1;
if (dayCols) {                                       // leere Spalte: "Keine Termine"
  [0, 1].forEach(c => {
    if (items.some(it => it.col === c)) return;
    const x = SIDE + c * (colW + colGap), d = new Date(today.getTime() + c * 864e5);
    text(dayLabel(d, true), x, listTop + 14, colW, 40, c === 0 ? C.gold : C.soft, F.head);
    text("Keine Termine", x, listTop + headH + 4, colW, 50, C.dim, Font.mediumSystemFont(S(36)));
  });
}
if (items.length === 0 && !dayCols) {
  text("Keine Termine", SIDE, listTop + 20, innerW, 44, C.soft, F.time, "center");
} else {
  const fT = two ? Font.semiboldSystemFont(S(42)) : F.title;
  const fS = two ? Font.mediumSystemFont(S(33)) : F.time;
  for (const it of items) {
    const x = SIDE + it.col * (colW + colGap), y = listTop + it.y, e = it.e, s = e.startDate;
    if (it.head) {
      if (byCal) {
        circle(x + 8, y + 30, 14, calColor(e));
        text(groupKey(e).toUpperCase(), x + 28, y + 12, colW - 28, 36, C.soft, F.head);
      } else {
        text(dayLabel(s, true), x, y + 14, colW, 40, sameDay(s, today) ? C.gold : C.soft, F.head);
      }
      continue;
    }
    const uhr = e.isAllDay ? "ganztags" : `${pad(s.getHours())}:${pad(s.getMinutes())}`;
    const isT = sameDay(s, today);
    const vorbei = !e.isAllDay && e.endDate <= now, tc = vorbei ? C.dim : C.text;
    if (two) {
      if (!byCal) circle(x + 8, y + 30, 14, calColor(e));
      const tx = byCal ? x : x + 28;
      text(cut(e.title || "Termin", 21), tx, y + 4, colW - (tx - x), 56, tc, fT);
      text(byCal ? `${dayLabel(s, false)} · ${uhr}` : uhr, tx, y + 60, colW - (tx - x), 44,
           vorbei ? C.dim : isT ? C.gold : C.soft, fS);
    } else if (byCal) {
      text(dayLabel(s, false), x, y + 6, 130, 40, isT ? C.gold : C.soft, F.time);
      text(uhr, x + 130, y + 6, 160, 40, C.soft, F.time);
      text(cut(e.title || "Termin", 32), x + 296, y + 5, colW - 296, 42, tc, F.title);
    } else {
      circle(x + 154, y + 27, 8, calColor(e));
      text(uhr, x, y + 6, 140, 40, C.soft, F.time);
      text(cut(e.title || "Termin", 38), x + 172, y + 5, colW - 172, 42, tc, F.title);
    }
  }
}

// --- Demnächst: weitere Termine unter Heute | Morgen ---
if (DEMNAECHST_TAGE > TAGE_VORAUS) {
  let usedH = items.reduce((m, it) => Math.max(m, it.y + (it.head ? headH : itemH)), 0);
  if (dayCols) usedH = Math.max(usedH, headH + 60);
  let y0 = listTop + usedH + 30;
  const bis = new Date(today.getTime() + (DEMNAECHST_TAGE + 1) * 864e5), seen2 = {};
  const soon = events.concat(ftEvents)
    .filter(e => e.startDate >= limit && e.startDate < bis)
    .filter(e => { const k = (e.title || "") + "|" + e.startDate.getTime(); if (seen2[k]) return false; seen2[k] = 1; return true; })
    .sort((a, b) => a.startDate - b.startDate);
  const sH = 100, perCol = Math.floor((BOTTOM - y0 - headH) / sH);
  if (soon.length && perCol > 0) {
    hline(SIDE, y0, innerW, C.line);
    text("DEMNÄCHST", SIDE, y0 + 24, innerW, 40, C.soft, F.head);
    y0 += headH + 14;
    const ncol = two ? 2 : 1, show = soon.slice(0, perCol * ncol);
    const rowsN = Math.ceil(show.length / ncol);
    show.forEach((e, i) => {
      const c = Math.floor(i / rowsN), r = i % rowsN;
      const x = SIDE + c * (colW + colGap), y = y0 + r * sH, s = e.startDate;
      const w = WT[(s.getDay() + 6) % 7];
      const uhr = e.isAllDay ? "ganztags" : `${pad(s.getHours())}:${pad(s.getMinutes())}`;
      const ft = e.calendar.title === "Feiertage";
      circle(x + 8, y + 26, 14, calColor(e));
      text(cut(e.title || "Termin", two ? 22 : 40), x + 28, y, colW - 28, 52, ft ? C.holiday : C.text, Font.semiboldSystemFont(S(38)));
      text(`${w.charAt(0)}${w.charAt(1).toLowerCase()} ${s.getDate()}.${s.getMonth() + 1}. · ${uhr}`, x + 28, y + 50, colW - 28, 40,
           (s.getDay() % 6 === 0) ? C.weekend : C.dim, Font.mediumSystemFont(S(30)));
    });
  }
}

// --- Jahresfortschritt ---
if (JAHRESFORTSCHRITT) {
  const yStart = new Date(Y, 0, 1), yEnd = new Date(Y + 1, 0, 1);
  const total = Math.round((yEnd - yStart) / 864e5);
  const dayNo = Math.round((today - yStart) / 864e5) + 1;
  const left = total - dayNo;
  const prog = dayNo / total, pct = Math.floor(prog * 100);
  const bx = (W - FOOT_W) / 2, bh = 12;
  const bar = (w, col) => { const p = new Path(); p.addRoundedRect(R(bx, FOOT_Y, w, bh), S(bh / 2), S(bh / 2));
    ctx.addPath(p); ctx.setFillColor(new Color(col)); ctx.fillPath(); };
  bar(FOOT_W, C.line);
  bar(Math.max(bh, FOOT_W * prog), C.gold);
  text(`${pct} % des Jahres`, bx, FOOT_Y - 50, FOOT_W, 42, C.soft, F.foot, "left");
  text(left === 0 ? "letzter Tag" : `noch ${left} ${left === 1 ? "Tag" : "Tage"}`, bx, FOOT_Y - 50, FOOT_W, 42, C.gold, F.foot, "right");
}

const img = ctx.getImage();
if (config.runsInApp) QuickLook.present(img);
Script.setShortcutOutput(Data.fromPNG(img).toBase64String());
Script.complete();
