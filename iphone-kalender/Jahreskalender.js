// Jahreskalender-Wallpaper für iPhone 16 Pro (Scriptable)
// Erzeugt ein 1206 x 2622 px Bild: Jahresübersicht, heutiger Tag markiert.
// Vergangene Tage hell, kommende Tage gedimmt, Wochenenden rot.
// Läuft im Kurzbefehl: "Skript ausführen" -> "Hintergrundbild festlegen".

// ---------- Einstellungen ----------
const W = 1206, H = 2622;               // iPhone 16 Pro Auflösung
const TOP = 770;                        // Start unter der Uhr
const BOTTOM = 2060;                    // Ende über den Sperrbildschirm-Widgets
const SIDE = 40;                        // Seitenrand
const MONATE = ["Jan", "Feb", "Mär", "Apr", "Mai", "Jun",
                "Jul", "Aug", "Sep", "Okt", "Nov", "Dez"];
const C = {
  bg:        "#000000",
  title:     "#b8b8b8",
  past:      "#f2f2f2",
  future:    "#6e6e6e",
  wePast:    "#d9776c",
  weFuture:  "#7a4741",
  today:     "#ffffff",
  todayBg:   "#3d8bfd",
  footer:    "#3d8bfd",
  footer2:   "#7a7a7a",
};
// -----------------------------------

const now = new Date();
const Y = now.getFullYear();
const today = new Date(Y, now.getMonth(), now.getDate());

const ctx = new DrawContext();
ctx.size = new Size(W, H);
ctx.opaque = true;
ctx.respectScreenScale = false;
ctx.setFillColor(new Color(C.bg));
ctx.fillRect(new Rect(0, 0, W, H));

const COLS = 3, ROWS = 4;
const colW = (W - 2 * SIDE) / COLS;
const blockH = (BOTTOM - TOP) / ROWS;
const cellW = (colW - 24) / 7;
const titleH = 58;
const rowH = (blockH - titleH - 20) / 6;
const dayFont = Font.semiboldSystemFont(29);

function text(str, x, y, w, h, color, font, align) {
  ctx.setFont(font);
  ctx.setTextColor(new Color(color));
  if (align === "left") ctx.setTextAlignedLeft(); else ctx.setTextAlignedCenter();
  ctx.drawTextInRect(str, new Rect(x, y, w, h));
}

for (let m = 0; m < 12; m++) {
  const bx = SIDE + (m % COLS) * colW;
  const by = TOP + Math.floor(m / COLS) * blockH;
  text(MONATE[m], bx + 4, by, colW, titleH, C.title, Font.semiboldSystemFont(36), "left");

  const first = (new Date(Y, m, 1).getDay() + 6) % 7; // Montag = 0
  const days = new Date(Y, m + 1, 0).getDate();
  for (let d = 1; d <= days; d++) {
    const idx = first + d - 1;
    const col = idx % 7, row = Math.floor(idx / 7);
    const x = bx + col * cellW, y = by + titleH + row * rowH;
    const date = new Date(Y, m, d);
    const weekend = col >= 5;
    const isToday = date.getTime() === today.getTime();
    const past = date < today;
    let color = past ? (weekend ? C.wePast : C.past)
                     : (weekend ? C.weFuture : C.future);
    if (isToday) {
      const r = Math.min(cellW, rowH) + 4;
      ctx.setFillColor(new Color(C.todayBg));
      ctx.fillEllipse(new Rect(x + (cellW - r) / 2, y + (rowH - r) / 2 + 1, r, r));
      color = C.today;
    }
    text(String(d), x, y + (rowH - 36) / 2, cellW, 40, color, dayFont, "center");
  }
}

// Fußzeile: verbleibende Tage + Jahresfortschritt
const yearDays = (new Date(Y + 1, 0, 1) - new Date(Y, 0, 1)) / 864e5;
const left = Math.round((new Date(Y, 11, 31) - today) / 864e5);
const pct = Math.round(left / yearDays * 100);
text(`noch ${left} Tage · ${pct} % übrig`, 0, 2455, W, 50,
     C.footer2, Font.mediumSystemFont(30), "center");

const img = ctx.getImage();
if (config.runsInApp) QuickLook.present(img);
Script.setShortcutOutput(img);
Script.complete();
