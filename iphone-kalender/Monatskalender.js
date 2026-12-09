// Monatskalender-Wallpaper mit Terminen – iPhone 16 Pro (Scriptable)
// Design "Aurora": Farbverlauf, Glas-Karten, aktueller Monat + anstehende Termine
// aus deinen iPhone-Kalendern. Kurzbefehl wie beim Jahreskalender:
// Run Script -> Base64 decodieren -> Hintergrund festlegen.
// WICHTIG: Einmal direkt in Scriptable starten (▶︎) und Kalenderzugriff erlauben.

// ---------- Einstellungen ----------
const ZOOM = 1.14;                      // Ausgleich iOS-Vergrößerung (wie Jahreskalender)
const W = 1206, H = 2622;
const TOP = 640, BOTTOM = 2030, SIDE = 26;
const TAGE_VORAUS = 14;                 // Termine für die nächsten X Tage
const VERGANGENE_ZEIGEN = true;       // heute bereits vorbei Termine trotzdem zeigen (abgedunkelt)
const LAUFENDE_AUSBLENDEN = true;       // Termine, die vor heute begonnen haben, nicht auflisten
const SPALTEN = 2;                      // Terminliste: 1 oder 2 Spalten
const MAX_TERMINE = 6 * SPALTEN;         // 6 Termine pro Spalte
const AUSGEBLENDET = ["Feiertage in Deutschland", "Geburtstage", "Marc"]; // Kalender ignorieren (Namen)
const NUR_KALENDER = [];                // z. B. ["Privat"] -> NUR diese Kalender zeigen (leer = alle)
const BEVORZUGT = ["Privat"];           // Termine dieser Kalender kommen zuerst in die Liste
const MONATE = ["Januar", "Februar", "März", "April", "Mai", "Juni", "Juli",
                "August", "September", "Oktober", "November", "Dezember"];
const WT = ["Mo", "Di", "Mi", "Do", "Fr", "Sa", "So"];
const C = {
  bgTop:   [11, 16, 38],               // Verlauf oben (RGB)
  bgBot:   [42, 18, 64],               // Verlauf unten (RGB)
  glow:    "#ff9f5a",
  glass:   "#ffffff",
  text:    "#ffffff",
  dim:     "#8d8aa8",
  past:    "#57547a",
  weekend: "#ffb0c8",
  accent:  "#ffb86b",
  todayTx: "#1a1030",
};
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

// --- Termine laden ---
let events = [];
try {
  const from = new Date(Y, M, 1);
  const to = new Date(Math.max(new Date(Y, M + 1, 1), today.getTime() + (TAGE_VORAUS + 1) * 864e5));
  events = (await CalendarEvent.between(from, to))
    .filter(e => sichtbar(e.calendar));
} catch (e) { events = []; }

const prio = e => passt(BEVORZUGT, e.calendar.title) ? 1 : 0;

const ctx = new DrawContext();
// SCHÄRFE: Bild wird in doppelter Auflösung gezeichnet, damit es nach dem
// iOS-Zoom gestochen scharf bleibt (2 = scharf, 1 = kleinere Datei).
const SCALE = 2;
const SR = (x, y, w, h) => new Rect(x * SCALE, y * SCALE, w * SCALE, h * SCALE);
ctx.size = new Size(W * SCALE, H * SCALE);
ctx.opaque = true;
ctx.respectScreenScale = false;

function R(x, y, w, h) {
  return SR(W / 2 + (x - W / 2) / ZOOM, H / 2 + (y - H / 2) / ZOOM, w / ZOOM, h / ZOOM);
}
const S = s => s / ZOOM * SCALE;
const hex = c => "#" + c.map(v => Math.round(v).toString(16).padStart(2, "0")).join("");

function text(str, x, y, w, h, color, font, align, alpha) {
  ctx.setFont(font);
  ctx.setTextColor(new Color(color, alpha === undefined ? 1 : alpha));
  if (align === "right") ctx.setTextAlignedRight();
  else if (align === "center") ctx.setTextAlignedCenter();
  else ctx.setTextAlignedLeft();
  ctx.drawTextInRect(str, R(x, y, w, h));
}
function roundRect(x, y, w, h, r, color, alpha) {
  const p = new Path();
  p.addRoundedRect(R(x, y, w, h), S(r), S(r));
  ctx.addPath(p);
  ctx.setFillColor(new Color(color, alpha === undefined ? 1 : alpha));
  ctx.fillPath();
}
function circle(cx, cy, d, color, alpha) {
  ctx.setFillColor(new Color(color, alpha === undefined ? 1 : alpha));
  ctx.fillEllipse(R(cx - d / 2, cy - d / 2, d, d));
}
const cut = (s, n) => s.length > n ? s.slice(0, n - 1).trim() + "…" : s;
const pad = n => String(n).padStart(2, "0");
const sameDay = (a, b) => a.getFullYear() === b.getFullYear() && a.getMonth() === b.getMonth() && a.getDate() === b.getDate();
function kw(d) {
  const t = new Date(Date.UTC(d.getFullYear(), d.getMonth(), d.getDate()));
  const n = t.getUTCDay() || 7; t.setUTCDate(t.getUTCDate() + 4 - n);
  return Math.ceil(((t - Date.UTC(t.getUTCFullYear(), 0, 1)) / 864e5 + 1) / 7);
}

// --- Hintergrund: Verlauf + Leuchten ---
const STRIPES = 160;
for (let i = 0; i < STRIPES; i++) {
  const t = i / (STRIPES - 1);
  const c = C.bgTop.map((v, k) => v + (C.bgBot[k] - v) * t);
  ctx.setFillColor(new Color(hex(c)));
  ctx.fillRect(SR(0, (H / STRIPES) * i, W, H / STRIPES + 1));
}
for (let i = 60; i > 0; i--) {
  ctx.setFillColor(new Color(C.glow, 0.006));
  const d = 200 + i * 18;
  ctx.fillEllipse(SR(W * 0.85 - d / 2, H * 0.62 - d / 2, d, d));
}
for (let i = 50; i > 0; i--) {
  ctx.setFillColor(new Color("#5a6bff", 0.007));
  const d = 160 + i * 18;
  ctx.fillEllipse(SR(W * 0.1 - d / 2, H * 0.3 - d / 2, d, d));
}

const F = {
  month: Font.boldRoundedSystemFont(S(64)),
  year:  Font.mediumRoundedSystemFont(S(64)),
  kw:    Font.semiboldRoundedSystemFont(S(26)),
  wd:    Font.semiboldRoundedSystemFont(S(24)),
  day:   Font.semiboldRoundedSystemFont(S(40)),
  dayB:  Font.boldRoundedSystemFont(S(40)),
  h2:    Font.boldRoundedSystemFont(S(34)),
  evT:   Font.semiboldRoundedSystemFont(S(33)),
  evS:   Font.mediumRoundedSystemFont(S(25)),
};

// --- Karte 1: Monat ---
const cardX = SIDE, cardW = W - 2 * SIDE;
const c1y = TOP, c1h = 700;
roundRect(cardX, c1y, cardW, c1h, 48, C.glass, 0.07);

text(MONATE[M], cardX + 44, c1y + 28, 600, 80, C.text, F.month);
text(String(Y), cardX + 44, c1y + 28, cardW - 88, 80, C.accent, F.year, "right");

const gx = cardX + 30, cellW = (cardW - 60) / 7;
const wdY = c1y + 130;
for (let i = 0; i < 7; i++)
  text(WT[i], gx + i * cellW, wdY, cellW, 34, i >= 5 ? C.weekend : C.dim, F.wd, "center", i >= 5 ? 0.7 : 1);

const first = (new Date(Y, M, 1).getDay() + 6) % 7;
const days = new Date(Y, M + 1, 0).getDate();
const rows = Math.ceil((first + days) / 7);
const gy = wdY + 50, rowH = (c1y + c1h - 24 - gy) / rows;
for (let d = 1; d <= days; d++) {
  const idx = first + d - 1, col = idx % 7, row = Math.floor(idx / 7);
  const cx = gx + col * cellW + cellW / 2, cy = gy + row * rowH + rowH / 2 - 8;
  const date = new Date(Y, M, d);
  const isToday = sameDay(date, today), past = date < today, we = col >= 5;
  let color = past ? C.past : (we ? C.weekend : C.text), font = F.day;
  if (isToday) {
    circle(cx, cy, 96, C.accent, 0.18);
    circle(cx, cy, 76, C.accent);
    color = C.todayTx; font = F.dayB;
  }
  text(String(d), cx - cellW / 2, cy - 26, cellW, 52, color, font, "center");
  // Termin-Punkte
  const ev = events.filter(e => sameDay(e.startDate, date))
    .sort((a, b) => prio(b) - prio(a)).slice(0, 3);
  ev.forEach((e, i) => {
    const dx = (i - (ev.length - 1) / 2) * 16;
    circle(cx + dx, cy + (isToday ? 52 : 36), 9, e.calendar.color.hex ? "#" + e.calendar.color.hex.replace("#", "") : C.accent, past ? 0.4 : 1);
  });
}

// --- Karte 2: Anstehende Termine ---
const c2y = c1y + c1h + 20, c2h = BOTTOM - c2y;
roundRect(cardX, c2y, cardW, c2h, 48, C.glass, 0.07);
text("Anstehend", cardX + 44, c2y + 28, 500, 50, C.text, F.h2);
text(`KW ${kw(today)}`, cardX + 44, c2y + 34, cardW - 88, 44, C.dim, F.kw, "right");

const limit = new Date(today.getTime() + (TAGE_VORAUS + 1) * 864e5);
const upcoming = events
  .filter(e => e.endDate > (VERGANGENE_ZEIGEN ? today : now) && e.startDate < limit)
  .filter(e => !LAUFENDE_AUSBLENDEN || e.startDate >= today)
  .sort((a, b) => (prio(b) - prio(a)) || (a.startDate - b.startDate))
  .slice(0, MAX_TERMINE)                 // bevorzugte zuerst auswählen …
  .sort((a, b) => a.startDate - b.startDate); // … dann nach Datum anzeigen

const listY = c2y + 100, perCol = Math.ceil(MAX_TERMINE / SPALTEN);
const evH = (c2h - 120) / perCol, colW = (cardW - 88) / SPALTEN;
const fT = SPALTEN > 1 ? Font.semiboldRoundedSystemFont(S(29)) : F.evT;
const fS = SPALTEN > 1 ? Font.mediumRoundedSystemFont(S(23)) : F.evS;
if (upcoming.length === 0) {
  text(`Keine Termine in den nächsten ${TAGE_VORAUS} Tagen`, cardX, listY + 120, cardW, 50, C.dim, F.evS, "center");
} else {
  upcoming.forEach((e, i) => {
    const y = listY + (i % perCol) * evH, x0 = cardX + 44 + Math.floor(i / perCol) * colW;
    const col = e.calendar.color.hex ? "#" + e.calendar.color.hex.replace("#", "") : C.accent;
    roundRect(x0, y + 10, 10, evH - 28, 5, col);
    const s = e.startDate;
    const tag = sameDay(s, today) ? "Heute"
              : sameDay(s, new Date(today.getTime() + 864e5)) ? "Morgen"
              : SPALTEN > 1 ? `${WT[(s.getDay() + 6) % 7]} ${s.getDate()}.`
              : `${WT[(s.getDay() + 6) % 7]}, ${s.getDate()}. ${MONATE[s.getMonth()].slice(0, 3)}`;
    const zeit = e.isAllDay ? "ganztägig"
               : `${pad(s.getHours())}:${pad(s.getMinutes())}–${pad(e.endDate.getHours())}:${pad(e.endDate.getMinutes())}`;
    const tw = colW - 50;
    text(cut(e.title || "Termin", SPALTEN > 1 ? 19 : 34), x0 + 32, y + 6, tw, 46, C.text, fT);
    text(`${tag} · ${zeit}`, x0 + 32, y + 50, tw, 36, sameDay(s, today) ? C.accent : C.dim, fS);
  });
}

const img = ctx.getImage();
if (config.runsInApp) QuickLook.present(img);
Script.setShortcutOutput(Data.fromPNG(img).toBase64String());
Script.complete();
