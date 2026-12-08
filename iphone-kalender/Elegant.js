// Kalender "Elegant" – schlicht, schwarz, feine Linien, Champagner-Akzent
// Aktueller Monat + Termine nach Tagen gruppiert. iPhone 16 Pro (Scriptable).
// Kurzbefehl: Run Script -> Base64 decodieren -> Hintergrund festlegen.
// Einmal direkt in Scriptable starten (▶︎) und Kalenderzugriff erlauben.

// ---------- Einstellungen ----------
const ZOOM = 1.14;                      // Ausgleich iOS-Vergrößerung
const SCALE = 2;                        // doppelte Auflösung = scharf
const W = 1206, H = 2622;
const TOP = 650, BOTTOM = 2030, SIDE = 70;
const TAGE_VORAUS = 7;                  // Termine der nächsten X Tage
const AUSGEBLENDET = ["Feiertage in Deutschland", "Geburtstage"];
const NUR_KALENDER = [];                // z. B. ["Privat"] -> nur diese (leer = alle)
const BEVORZUGT = ["Privat"];           // kommen bei Platzmangel zuerst
const LAUFENDE_AUSBLENDEN = true;       // vor heute begonnene Termine nicht listen
const GRUPPIERUNG = "kalender";         // "kalender" = nach Kalender aufteilen, "tag" = nach Tagen
const MONATE = ["Januar", "Februar", "März", "April", "Mai", "Juni", "Juli",
                "August", "September", "Oktober", "November", "Dezember"];
const WT = ["MO", "DI", "MI", "DO", "FR", "SA", "SO"];
const WTL = ["Montag", "Dienstag", "Mittwoch", "Donnerstag", "Freitag", "Samstag", "Sonntag"];
const C = {
  bg:     "#0b0b0c",
  text:   "#f2efe9",
  soft:   "#9a968f",
  dim:    "#4a4844",
  line:   "#2a2927",
  gold:   "#d8b98a",
};
// -----------------------------------

const now = new Date();
const Y = now.getFullYear(), M = now.getMonth();
const today = new Date(Y, M, now.getDate());
const sameDay = (a, b) => a.getFullYear() === b.getFullYear() && a.getMonth() === b.getMonth() && a.getDate() === b.getDate();
const pad = n => String(n).padStart(2, "0");
const cut = (s, n) => s.length > n ? s.slice(0, n - 1).trim() + "…" : s;
const prio = e => BEVORZUGT.includes(e.calendar.title) ? 1 : 0;

// --- Termine ---
let events = [];
try {
  const to = new Date(Math.max(new Date(Y, M + 1, 1), today.getTime() + (TAGE_VORAUS + 1) * 864e5));
  events = (await CalendarEvent.between(new Date(Y, M, 1), to))
    .filter(e => !AUSGEBLENDET.includes(e.calendar.title))
    .filter(e => NUR_KALENDER.length === 0 || NUR_KALENDER.includes(e.calendar.title));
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
function text(str, x, y, w, h, color, font, align) {
  ctx.setFont(font);
  ctx.setTextColor(new Color(color));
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
  month: Font.thinSystemFont(S(84)),
  year:  Font.lightSystemFont(S(34)),
  wd:    Font.mediumSystemFont(S(19)),
  day:   Font.lightSystemFont(S(36)),
  dayT:  Font.regularSystemFont(S(36)),
  head:  Font.mediumSystemFont(S(20)),
  time:  Font.lightSystemFont(S(29)),
  title: Font.regularSystemFont(S(30)),
};
const innerW = W - 2 * SIDE;

// Kopf
text(MONATE[M], SIDE - 4, TOP, innerW, 110, C.text, F.month);
text(String(Y), SIDE, TOP + 50, innerW, 50, C.gold, F.year, "right");
hline(SIDE, TOP + 126, innerW, C.line);

// Raster
const cellW = innerW / 7;
const wdY = TOP + 150;
WT.forEach((t, i) => text(t, SIDE + i * cellW, wdY, cellW, 30, i >= 5 ? C.gold : C.soft, F.wd, "center"));
const first = (new Date(Y, M, 1).getDay() + 6) % 7;
const days = new Date(Y, M + 1, 0).getDate();
const rows = Math.ceil((first + days) / 7);
const gy = wdY + 46, rowH = 68;
for (let d = 1; d <= days; d++) {
  const idx = first + d - 1, col = idx % 7, row = Math.floor(idx / 7);
  const cx = SIDE + col * cellW + cellW / 2, cy = gy + row * rowH + rowH / 2;
  const date = new Date(Y, M, d);
  const isToday = sameDay(date, today), past = date < today;
  if (isToday) ring(cx, cy - 2, 60, C.gold, 2);
  text(String(d), cx - cellW / 2, cy - 24, cellW, 46,
       isToday ? C.gold : past ? C.dim : C.text, isToday ? F.dayT : F.day, "center");
  if (!past && !isToday && events.some(e => sameDay(e.startDate, date)))
    circle(cx, cy + 26, 5, C.gold);
}
const gridEnd = gy + rows * rowH + 18;
hline(SIDE, gridEnd, innerW, C.line);

// Termine – gruppiert nach Kalender oder nach Tag
const limit = new Date(today.getTime() + (TAGE_VORAUS + 1) * 864e5);
let list = events
  .filter(e => e.endDate > now && e.startDate < limit)
  .filter(e => !LAUFENDE_AUSBLENDEN || e.startDate >= today);

const byCal = GRUPPIERUNG === "kalender";
const groupKey = e => byCal ? e.calendar.title : e.startDate.toDateString();
const calColor = e => "#" + String(e.calendar.color.hex).replace("#", "");
const headH = 52, itemH = 54;
const space = BOTTOM - (gridEnd + 30);
// Auswahl: bevorzugte zuerst, nur so viele wie Platz haben
list.sort((a, b) => (prio(b) - prio(a)) || (a.startDate - b.startDate));
let chosen = [];
for (const e of list) {
  const trial = chosen.concat([e]);
  const groups = new Set(trial.map(groupKey)).size;
  if (groups * headH + trial.length * itemH > space) continue;
  chosen = trial;
}
// Reihenfolge: nach Kalender (bevorzugte zuerst, dann frühester Termin) bzw. nach Datum
const firstOf = {};
chosen.forEach(e => { const k = groupKey(e); if (!firstOf[k] || e.startDate < firstOf[k]) firstOf[k] = e.startDate; });
chosen.sort((a, b) => byCal
  ? (prio(b) - prio(a)) || (firstOf[groupKey(a)] - firstOf[groupKey(b)]) ||
    groupKey(a).localeCompare(groupKey(b)) || (a.startDate - b.startDate)
  : a.startDate - b.startDate);

function dayLabel(s, lang) {
  if (sameDay(s, today)) return lang ? "HEUTE" : "Heute";
  if (sameDay(s, new Date(today.getTime() + 864e5))) return lang ? "MORGEN" : "Morgen";
  return lang ? `${WTL[(s.getDay() + 6) % 7].toUpperCase()}, ${s.getDate()}. ${MONATE[s.getMonth()].toUpperCase()}`
              : `${WT[(s.getDay() + 6) % 7].charAt(0)}${WT[(s.getDay() + 6) % 7].charAt(1).toLowerCase()} ${s.getDate()}.`;
}

let y = gridEnd + 30;
if (chosen.length === 0) {
  text("Keine Termine", SIDE, y + 20, innerW, 44, C.soft, F.time, "center");
} else {
  let last = "";
  for (const e of chosen) {
    const s = e.startDate, key = groupKey(e);
    if (key !== last) {
      if (byCal) {
        circle(SIDE + 7, y + 27, 12, calColor(e));
        text(key.toUpperCase(), SIDE + 26, y + 14, innerW - 26, 30, C.soft, F.head);
      } else {
        text(dayLabel(s, true), SIDE, y + 14, innerW, 30, sameDay(s, today) ? C.gold : C.soft, F.head);
      }
      y += headH; last = key;
    }
    const uhr = e.isAllDay ? "ganztags" : `${pad(s.getHours())}:${pad(s.getMinutes())}`;
    if (byCal) {
      const isT = sameDay(s, today);
      text(dayLabel(s, false), SIDE, y + 6, 130, 40, isT ? C.gold : C.soft, F.time);
      text(uhr, SIDE + 130, y + 6, 140, 40, C.soft, F.time);
      text(cut(e.title || "Termin", 32), SIDE + 296, y + 5, innerW - 296, 42, C.text, F.title);
    } else {
      circle(SIDE + 154, y + 27, 8, calColor(e));
      text(uhr, SIDE, y + 6, 140, 40, C.soft, F.time);
      text(cut(e.title || "Termin", 38), SIDE + 172, y + 5, innerW - 172, 42, C.text, F.title);
    }
    y += itemH;
  }
}

const img = ctx.getImage();
if (config.runsInApp) QuickLook.present(img);
Script.setShortcutOutput(Data.fromPNG(img).toBase64String());
Script.complete();
