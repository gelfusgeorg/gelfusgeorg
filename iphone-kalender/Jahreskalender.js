// Jahreskalender-Wallpaper für iPhone 16 Pro (Scriptable) – modernes Design
// Erzeugt ein 1206 x 2622 px Bild: Jahresübersicht in abgerundeten Karten,
// heutiger Tag markiert, Jahresfortschritt als Balken.
// Läuft im Kurzbefehl: "Skript ausführen" -> "Hintergrundbild festlegen".

// ---------- Einstellungen ----------
const W = 1206, H = 2622;               // iPhone 16 Pro Auflösung
const TOP = 760;                        // Start unter der Uhr
const BOTTOM = 2050;                    // Ende über den Sperrbildschirm-Widgets
const SIDE = 30;                        // Seitenrand
const GAP = 16;                         // Abstand zwischen Karten
const MONATE = ["Januar", "Februar", "März", "April", "Mai", "Juni", "Juli",
                "August", "September", "Oktober", "November", "Dezember"];
const WT = ["M", "D", "M", "D", "F", "S", "S"];
const C = {
  bg:         "#000000",
  card:       "#141416",
  cardNow:    "#1b1d24",
  cardBorder: "#0A84FF",
  title:      "#f5f5f7",
  titleDone:  "#6b6b70",
  weekday:    "#5c5c62",
  past:       "#4a4a4f",
  future:     "#ececf0",
  wePast:     "#5a3431",
  weFuture:   "#ff6b5e",
  accent:     "#0A84FF",
  today:      "#ffffff",
  barBg:      "#1f1f22",
  footer:     "#8e8e93",
};
// -----------------------------------

const now = new Date();
const Y = now.getFullYear();
const today = new Date(Y, now.getMonth(), now.getDate());
const curM = today.getMonth();

const ctx = new DrawContext();
ctx.size = new Size(W, H);
ctx.opaque = true;
ctx.respectScreenScale = false;
ctx.setFillColor(new Color(C.bg));
ctx.fillRect(new Rect(0, 0, W, H));

const F = {
  title: Font.boldRoundedSystemFont(30),
  wd:    Font.semiboldRoundedSystemFont(20),
  day:   Font.semiboldRoundedSystemFont(26),
  dayB:  Font.boldRoundedSystemFont(26),
  foot:  Font.semiboldRoundedSystemFont(28),
};

function text(str, x, y, w, h, color, font, align) {
  ctx.setFont(font);
  ctx.setTextColor(new Color(color));
  if (align === "left") ctx.setTextAlignedLeft();
  else if (align === "right") ctx.setTextAlignedRight();
  else ctx.setTextAlignedCenter();
  ctx.drawTextInRect(str, new Rect(x, y, w, h));
}
function roundRect(x, y, w, h, r, fill, stroke, lw) {
  const p = new Path();
  p.addRoundedRect(new Rect(x, y, w, h), r, r);
  if (fill) { ctx.addPath(p); ctx.setFillColor(new Color(fill)); ctx.fillPath(); }
  if (stroke) { ctx.addPath(p); ctx.setStrokeColor(new Color(stroke)); ctx.setLineWidth(lw); ctx.strokePath(); }
}

const COLS = 3, ROWS = 4;
const cardW = (W - 2 * SIDE - (COLS - 1) * GAP) / COLS;
const cardH = (BOTTOM - TOP - (ROWS - 1) * GAP) / ROWS;
const PAD = 14;
const cellW = (cardW - 2 * PAD) / 7;
const titleH = 48, wdH = 30;
const rowH = (cardH - titleH - wdH - PAD - 8) / 6;

for (let m = 0; m < 12; m++) {
  const cx = SIDE + (m % COLS) * (cardW + GAP);
  const cy = TOP + Math.floor(m / COLS) * (cardH + GAP);
  const isNow = m === curM, done = m < curM;

  roundRect(cx, cy, cardW, cardH, 28, isNow ? C.cardNow : C.card,
            isNow ? C.cardBorder : null, 2.5);

  text(MONATE[m], cx + PAD + 6, cy + 14, cardW - 2 * PAD, titleH,
       isNow ? C.accent : (done ? C.titleDone : C.title), F.title, "left");

  for (let i = 0; i < 7; i++)
    text(WT[i], cx + PAD + i * cellW, cy + 14 + titleH, cellW, wdH, C.weekday, F.wd, "center");

  const first = (new Date(Y, m, 1).getDay() + 6) % 7; // Montag = 0
  const days = new Date(Y, m + 1, 0).getDate();
  const gy = cy + 14 + titleH + wdH;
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
      const r = Math.min(cellW, rowH) + 6;
      ctx.setFillColor(new Color(C.accent, 0.25));
      ctx.fillEllipse(new Rect(x + (cellW - r - 14) / 2, y + (rowH - r - 14) / 2, r + 14, r + 14));
      ctx.setFillColor(new Color(C.accent));
      ctx.fillEllipse(new Rect(x + (cellW - r) / 2, y + (rowH - r) / 2, r, r));
      color = C.today; font = F.dayB;
    }
    text(String(d), x, y + (rowH - 32) / 2, cellW, 36, color, font, "center");
  }
}

// Fußzeile: Fortschrittsbalken + Text
const yearDays = Math.round((new Date(Y + 1, 0, 1) - new Date(Y, 0, 1)) / 864e5);
const dayNo = Math.round((today - new Date(Y, 0, 1)) / 864e5) + 1;
const left = yearDays - dayNo;
const prog = dayNo / yearDays;
const bw = 560, bh = 12, bx = (W - bw) / 2, by = 2470;
roundRect(bx, by, bw, bh, bh / 2, C.barBg);
roundRect(bx, by, Math.max(bh, bw * prog), bh, bh / 2, C.accent);
text(`Tag ${dayNo} von ${yearDays}`, bx, by - 50, bw, 40, C.footer, F.foot, "left");
text(`noch ${left} Tage`, bx, by - 50, bw, 40, C.accent, F.foot, "right");

const img = ctx.getImage();
if (config.runsInApp) QuickLook.present(img);
// Bild als Base64-Text übergeben (Kurzbefehle nimmt Bilder von Scriptable nicht direkt an)
Script.setShortcutOutput(Data.fromPNG(img).toBase64String());
Script.complete();
