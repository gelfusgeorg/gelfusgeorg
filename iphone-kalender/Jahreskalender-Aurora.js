// Jahreskalender "Aurora" für iPhone 16 Pro (Scriptable)
// Farbverlauf + Glas-Karten, heutiger Tag markiert, Tage mit Terminen als Punkt,
// Jahresfortschritt als Balken.
// WICHTIG: Einmal direkt in Scriptable starten (▶︎) und Kalenderzugriff erlauben.
// Läuft im Kurzbefehl: "Run Script" -> "Base64 decodieren" -> "Hintergrund festlegen".

// ---------- Einstellungen ----------
// Alle Positionen unten sind so angegeben, wie sie auf dem SPERRBILDSCHIRM
// erscheinen sollen (in Pixeln, 1206 x 2622). ZOOM gleicht aus, dass iOS das
// Hintergrundbild vergrößert. Wirkt es noch abgeschnitten -> ZOOM erhöhen,
// wirkt es zu klein -> ZOOM verringern (1.0 = kein Ausgleich).
const ZOOM = 1.14;
const W = 1206, H = 2622;               // iPhone 16 Pro Auflösung
const TOP = 640;                        // Kalender-Start unter der Uhr
const BOTTOM = 2030;                    // Kalender-Ende über den Widgets
const SIDE = 26;                        // Seitenrand
const GAP = 14;                         // Abstand zwischen Karten
const FOOT_Y = 2385;                    // Fortschrittsbalken (zw. Taschenlampe & Kamera)
const FOOT_W = 500;                     // Breite des Balkens
const MONATE = ["Januar", "Februar", "März", "April", "Mai", "Juni", "Juli",
                "August", "September", "Oktober", "November", "Dezember"];
const WT = ["M", "D", "M", "D", "F", "S", "S"];
const AUSGEBLENDET = ["Feiertage in Deutschland", "Geburtstage", "Marc"]; // Kalender ignorieren
const NUR_KALENDER = [];                // z. B. ["Privat"] -> NUR diese Kalender (leer = alle)
const BEVORZUGT = ["Privat"];           // Farbe dieses Kalenders hat Vorrang beim Punkt
const TERMIN_PUNKTE = true;             // Tage mit Terminen markieren
const C = {
  bgTop:      [11, 16, 38],
  bgBot:      [42, 18, 64],
  glow:       "#ff9f5a",
  card:       "#ffffff",  cardA: 0.06,
  cardNowA:   0.13,
  cardBorder: "#ffb86b",
  title:      "#ffffff",
  titleDone:  "#8d8aa8",
  weekday:    "#6f6c90",
  past:       "#57547a",
  future:     "#ffffff",
  wePast:     "#6e4a63",
  weFuture:   "#ffb0c8",
  accent:     "#ffb86b",
  today:      "#1a1030",
  barBg:      "#ffffff",
  footer:     "#b9b6d4",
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
const Y = now.getFullYear();
const today = new Date(Y, now.getMonth(), now.getDate());
const curM = today.getMonth();

const ctx = new DrawContext();
// SCHÄRFE: Bild wird in doppelter Auflösung gezeichnet, damit es nach dem
// iOS-Zoom gestochen scharf bleibt (2 = scharf, 1 = kleinere Datei).
const SCALE = 2;
const SR = (x, y, w, h) => new Rect(x * SCALE, y * SCALE, w * SCALE, h * SCALE);
ctx.size = new Size(W * SCALE, H * SCALE);
ctx.opaque = true;
ctx.respectScreenScale = false;
// Hintergrund: Verlauf + Leuchten
const hex = c => "#" + c.map(v => Math.round(v).toString(16).padStart(2, "0")).join("");
for (let i = 0; i < 160; i++) {
  const t = i / 159;
  ctx.setFillColor(new Color(hex(C.bgTop.map((v, k) => v + (C.bgBot[k] - v) * t))));
  ctx.fillRect(SR(0, (H / 160) * i, W, H / 160 + 1));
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

// Termine des Jahres laden -> Tag -> Kalenderfarbe
const evDays = {};
if (TERMIN_PUNKTE) {
  try {
    const evs = await CalendarEvent.between(new Date(Y, 0, 1), new Date(Y + 1, 0, 1));
    for (const e of evs) {
      if (!sichtbar(e.calendar)) continue;
      const d = e.startDate, k = d.getMonth() * 100 + d.getDate();
      if (!evDays[k] || passt(BEVORZUGT, e.calendar.title))
        evDays[k] = "#" + String(e.calendar.color.hex).replace("#", "");
    }
  } catch (e) {}
}

// Bildschirm-Koordinaten -> Bild-Koordinaten (Zoom-Ausgleich um die Mitte)
function R(x, y, w, h) {
  return SR(W / 2 + (x - W / 2) / ZOOM, H / 2 + (y - H / 2) / ZOOM, w / ZOOM, h / ZOOM);
}
const S = s => s / ZOOM * SCALE;

const F = {
  title: Font.boldRoundedSystemFont(S(30)),
  wd:    Font.semiboldRoundedSystemFont(S(20)),
  day:   Font.semiboldRoundedSystemFont(S(26)),
  dayB:  Font.boldRoundedSystemFont(S(26)),
  foot:  Font.semiboldRoundedSystemFont(S(28)),
};

function text(str, x, y, w, h, color, font, align) {
  ctx.setFont(font);
  ctx.setTextColor(new Color(color));
  if (align === "left") ctx.setTextAlignedLeft();
  else if (align === "right") ctx.setTextAlignedRight();
  else ctx.setTextAlignedCenter();
  ctx.drawTextInRect(str, R(x, y, w, h));
}
function roundRect(x, y, w, h, r, fill, stroke, lw, alpha) {
  const p = new Path();
  p.addRoundedRect(R(x, y, w, h), S(r), S(r));
  if (fill) { ctx.addPath(p); ctx.setFillColor(new Color(fill, alpha === undefined ? 1 : alpha)); ctx.fillPath(); }
  if (stroke) { ctx.addPath(p); ctx.setStrokeColor(new Color(stroke)); ctx.setLineWidth(S(lw)); ctx.strokePath(); }
}
function circle(x, y, d, color, alpha) {
  ctx.setFillColor(new Color(color, alpha === undefined ? 1 : alpha));
  ctx.fillEllipse(R(x - d / 2, y - d / 2, d, d));
}

const COLS = 3, ROWS = 4;
const cardW = (W - 2 * SIDE - (COLS - 1) * GAP) / COLS;
const cardH = (BOTTOM - TOP - (ROWS - 1) * GAP) / ROWS;
const PAD = 14;
const cellW = (cardW - 2 * PAD) / 7;
const titleH = 46, wdH = 28;
const rowH = (cardH - titleH - wdH - PAD - 10) / 6;

for (let m = 0; m < 12; m++) {
  const cx = SIDE + (m % COLS) * (cardW + GAP);
  const cy = TOP + Math.floor(m / COLS) * (cardH + GAP);
  const isNow = m === curM, done = m < curM;

  roundRect(cx, cy, cardW, cardH, 28, C.card,
            isNow ? C.cardBorder : null, 2.5, isNow ? C.cardNowA : C.cardA);

  text(MONATE[m], cx + PAD + 6, cy + 12, cardW - 2 * PAD, titleH,
       isNow ? C.accent : (done ? C.titleDone : C.title), F.title, "left");

  for (let i = 0; i < 7; i++)
    text(WT[i], cx + PAD + i * cellW, cy + 12 + titleH, cellW, wdH, C.weekday, F.wd, "center");

  const first = (new Date(Y, m, 1).getDay() + 6) % 7; // Montag = 0
  const days = new Date(Y, m + 1, 0).getDate();
  const gy = cy + 12 + titleH + wdH;
  for (let d = 1; d <= days; d++) {
    const idx = first + d - 1;
    const col = idx % 7, row = Math.floor(idx / 7);
    const x = cx + PAD + col * cellW, y = gy + row * rowH;
    const date = new Date(Y, m, d);
    const we = col >= 5;
    const isToday = date.getTime() === today.getTime();
    const past = date < today;
    let color = past ? (we ? C.wePast : C.past) : (we ? C.weFuture : C.future);
    let font = F.day;
    if (isToday) {
      const r = Math.min(cellW, rowH) + 4;
      circle(x + cellW / 2, y + rowH / 2, r + 12, C.accent, 0.25);
      circle(x + cellW / 2, y + rowH / 2, r, C.accent);
      color = C.today; font = F.dayB;
    }
    const ev = evDays[m * 100 + d];
    if (ev && !isToday) circle(x + cellW / 2, y + rowH - 3, 6, ev, past ? 0.45 : 1);
    text(String(d), x, y + (rowH - 32) / 2, cellW, 36, color, font, "center");
  }
}

// Fußzeile: Fortschrittsbalken + Text
const yearDays = Math.round((new Date(Y + 1, 0, 1) - new Date(Y, 0, 1)) / 864e5);
const dayNo = Math.round((today - new Date(Y, 0, 1)) / 864e5) + 1;
const left = yearDays - dayNo;
const prog = dayNo / yearDays;
const bh = 12, bx = (W - FOOT_W) / 2;
roundRect(bx, FOOT_Y, FOOT_W, bh, bh / 2, C.barBg, null, 0, 0.12);
roundRect(bx, FOOT_Y, Math.max(bh, FOOT_W * prog), bh, bh / 2, C.accent);
text(`Tag ${dayNo}/${yearDays}`, bx, FOOT_Y - 48, FOOT_W, 40, C.footer, F.foot, "left");
text(`noch ${left} Tage`, bx, FOOT_Y - 48, FOOT_W, 40, C.accent, F.foot, "right");

const img = ctx.getImage();
if (config.runsInApp) QuickLook.present(img);
// Bild als Base64-Text übergeben (Kurzbefehle nimmt Bilder von Scriptable nicht direkt an)
Script.setShortcutOutput(Data.fromPNG(img).toBase64String());
Script.complete();
