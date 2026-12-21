// Home Assistant – Widget für iPhone (Scriptable)
// Klein, mittel, groß und Sperrbildschirm. Einmal in Scriptable starten (▶︎):
// Adresse + Token eingeben, Kacheln auswählen. Der Token liegt nur im iOS-Schlüsselbund.

// ---------- Einstellungen ----------
const TITEL = "Zuhause";
const THEMA = "eisblau";                // "champagner", "eisblau", "salbei", "rose", "lavendel", "hell"
const TEMPERATUR_SENSOR = "";           // z. B. "sensor.wohnzimmer_temperatur" ("" = automatisch)
const WETTER = "";                      // z. B. "weather.home" ("" = automatisch)
const ANSICHT = "lichter";              // "lichter" = jede Lampe einzeln, "kacheln" = ausgewählte Geräte
const ALLE_LICHTER_KACHEL = false;      // zusätzlich eine Kachel, die alle Lichter zusammen schaltet
const LICHTER_AUSNAHMEN = [];           // z. B. ["light.router_led"] -> nicht anzeigen, nicht mitschalten
const BATTERIE_WARNUNG = 15;            // Hinweis unter X % (0 = aus)
const AKTUALISIEREN_MIN = 10;           // Wunsch-Intervall, iOS entscheidet
const THEMEN = {
  champagner: { bg:"#0b0b0c", text:"#ffffff", dim:"#a19c93", tile:"#1c1b19", gold:"#d8b98a", warn:"#e3836f" },
  eisblau:    { bg:"#070b12", text:"#ffffff", dim:"#93a0b2", tile:"#141d2a", gold:"#7cc4ff", warn:"#ff8a7a" },
  salbei:     { bg:"#0a0d0b", text:"#ffffff", dim:"#96a297", tile:"#18201a", gold:"#9fcf9a", warn:"#e88f74" },
  rose:       { bg:"#0e0a0b", text:"#ffffff", dim:"#a89599", tile:"#21181b", gold:"#f2a7b5", warn:"#ff8c6b" },
  lavendel:   { bg:"#0b0a10", text:"#ffffff", dim:"#9d97b0", tile:"#1a1824", gold:"#b9a6ff", warn:"#ff8f8f" },
  hell:       { bg:"#f4f1ec", text:"#151412", dim:"#6d6860", tile:"#e4ddd1", gold:"#8a6028", warn:"#b83a24" },
};
const C = THEMEN[THEMA] || THEMEN.eisblau;
// -----------------------------------

const K_TOKEN = "ha-widget-token", K_URLS = "ha-widget-urls";
const fm = FileManager.local();
const datei = n => fm.joinPath(fm.documentsDirectory(), n);
const lesen = n => { try { return fm.fileExists(datei(n)) ? JSON.parse(fm.readString(datei(n))) : null; } catch (e) { return null; } };
const schreiben = (n, v) => fm.writeString(datei(n), JSON.stringify(v));
const F_AUSWAHL = "ha-widget-auswahl.json", F_CACHE = "ha-widget-cache.json";

const col = (hex, a) => new Color(hex, a === undefined ? 1 : a);
const pad = n => String(n).padStart(2, "0");
const komma = n => String(Math.round(n * 10) / 10).replace(".", ",");
const dom = id => id.split(".")[0];
const name = e => (e.attributes && e.attributes.friendly_name) || e.entity_id;
const weg = e => e.state === "unavailable";
const zahl = v => v === null || v === undefined || v === "" || isNaN(Number(v)) ? null : Number(v);

// --- Verbindung ---
const eingerichtet = () => Keychain.contains(K_TOKEN) && Keychain.contains(K_URLS);
let basis = null;                       // Adresse, die zuletzt geantwortet hat

async function anfrage(url, pfad, body) {
  const r = new Request(url + pfad);
  r.timeoutInterval = 6;
  r.headers = { Authorization: "Bearer " + Keychain.get(K_TOKEN), "Content-Type": "application/json" };
  if (body) { r.method = "POST"; r.body = JSON.stringify(body); }
  const txt = await r.loadString();
  const code = r.response.statusCode;
  if (code === 401) throw new Error("Token ungültig");
  if (code < 200 || code > 299) throw new Error("Home Assistant meldet Fehler " + code);
  return JSON.parse(txt);
}

async function ladeStatus() {
  let fehler = new Error("Keine Adresse");
  for (const url of JSON.parse(Keychain.get(K_URLS))) {
    try {
      const alle = await anfrage(url, "/api/states");
      if (!Array.isArray(alle)) throw new Error("Unerwartete Antwort");
      basis = url;
      return alle;
    } catch (e) { fehler = e; }
  }
  throw fehler;
}

// Nur an die Adresse senden, die gerade geantwortet hat – so wird nichts doppelt ausgelöst
const dienst = (d, s, daten) => anfrage(basis, `/api/services/${d}/${s}`, daten);

// --- Auswertung ---
const STEUERBAR = ["light", "switch", "input_boolean", "fan", "cover", "lock", "climate", "scene",
                   "script", "button", "input_button", "media_player", "vacuum", "automation"];
const OEFFNUNG = ["window", "door", "garage_door", "opening"];

function standardAuswahl(alle) {
  const plan = { light: 3, cover: 1, lock: 1, climate: 1, scene: 1, switch: 1 }, out = [];
  for (const d in plan) out.push(...alle.filter(e => dom(e.entity_id) === d && !weg(e)).slice(0, plan[d]));
  return out.map(e => e.entity_id);
}

// Einzelne Lichter ohne Gruppen, sonst würde doppelt gezählt
const alleLichter = alle => alle.filter(e => dom(e.entity_id) === "light" && !weg(e)
  && !Array.isArray((e.attributes || {}).entity_id) && !(e.attributes || {}).is_hue_group && !LICHTER_AUSNAHMEN.includes(e.entity_id));

function auswerten(alle) {
  const von = d => alle.filter(e => dom(e.entity_id) === d);
  const a = e => e.attributes || {};
  const ids = lesen(F_AUSWAHL) || standardAuswahl(alle);
  let temp = null;
  if (TEMPERATUR_SENSOR) {
    const e = alle.find(e => e.entity_id === TEMPERATUR_SENSOR);
    if (e) temp = zahl(dom(e.entity_id) === "climate" ? a(e).current_temperature : e.state);
  } else {
    const e = von("climate").find(e => zahl(a(e).current_temperature) !== null);
    if (e) temp = zahl(a(e).current_temperature);
  }
  // Reihenfolge: zuerst ausgewählte Lampen, dann alphabetisch
  const rang = e => { const i = ids.indexOf(e.entity_id); return i < 0 ? ids.length : i; };
  const w = WETTER ? alle.find(e => e.entity_id === WETTER) : von("weather")[0];
  const lichter = alleLichter(alle), anzahlAn = lichter.filter(e => e.state === "on").length;
  const sammel = ALLE_LICHTER_KACHEL && lichter.length ? [{ id: "alle_lichter", name: "Alle Lichter",
    status: anzahlAn ? anzahlAn + " an" : "Aus", symbol: "lightbulb.fill", an: anzahlAn > 0, warn: false, weg: false }] : [];
  const schloss = von("lock");
  const kontakte = von("binary_sensor").filter(e => OEFFNUNG.includes(a(e).device_class));
  return {
    zeit: Date.now(), temp,
    aussen: w ? zahl(a(w).temperature) : null,
    lichter: lichter.length ? anzahlAn : null,
    offen: kontakte.length ? kontakte.filter(e => e.state === "on").map(name) : null,
    unverschlossen: schloss.length ? schloss.filter(e => e.state !== "locked").length : null,
    personen: von("person").length ? von("person").filter(e => e.state === "home").length : null,
    batterie: von("sensor").filter(e => BATTERIE_WARNUNG && a(e).device_class === "battery" && a(e).unit_of_measurement === "%"
      && zahl(e.state) !== null && zahl(e.state) < BATTERIE_WARNUNG).map(name),
    lampen: lichter.slice().sort((a, b) => rang(a) - rang(b) || name(a).localeCompare(name(b))).map(kachel),
    kacheln: sammel.concat(ids.map(id => alle.find(e => e.entity_id === id)).filter(Boolean).map(kachel)),
  };
}

// Alles, was geschaltet werden darf: Lampen + Kacheln, ohne Doppelte
const bedienbar = d => d.lampen.concat(d.kacheln.filter(k => !d.lampen.some(l => l.id === k.id)));

const TEXTE = { on: "An", off: "Aus", open: "Offen", closed: "Geschlossen", opening: "Öffnet …", closing: "Schließt …",
  locked: "Verriegelt", unlocked: "Entriegelt", locking: "Verriegelt …", unlocking: "Entriegelt …", jammed: "Klemmt",
  playing: "Spielt", paused: "Pause", idle: "Bereit", standby: "Standby", docked: "In Station", cleaning: "Saugt",
  returning: "Fährt zurück", error: "Fehler", heat: "Heizen", cool: "Kühlen", auto: "Auto", heat_cool: "Auto",
  dry: "Trocknen", fan_only: "Lüften", unavailable: "Nicht erreichbar", unknown: "Unbekannt" };
const SYMBOLE = { light: "lightbulb.fill", switch: "power", input_boolean: "power", fan: "wind", cover: "blinds.horizontal.closed",
  lock: "lock.fill", climate: "thermometer", scene: "sparkles", script: "play.fill", button: "hand.tap.fill",
  input_button: "hand.tap.fill", media_player: "music.note", vacuum: "circle.circle.fill", automation: "gearshape.fill" };

function kachel(e) {
  const d = dom(e.entity_id), at = e.attributes || {}, s = e.state;
  let status = TEXTE[s] || s, symbol = SYMBOLE[d] || "circle";
  if (!weg(e)) {
    if (["scene", "script", "button", "input_button"].includes(d)) status = s === "on" ? "Läuft" : "Starten";
    if (d === "light" && s === "on" && at.brightness) status = Math.round(at.brightness / 2.55) + " %";
    if (d === "cover" && s === "open" && zahl(at.current_position) !== null && at.current_position < 100) status = at.current_position + " % offen";
    if (d === "climate" && s !== "off" && zahl(at.temperature) !== null) status = `Ziel ${komma(at.temperature)}°`;
  }
  if (d === "lock" && s !== "locked") symbol = "lock.open.fill";
  if (d === "cover" && ["garage", "gate", "door"].includes(at.device_class)) symbol = "door.garage.closed";
  const an = !weg(e) && (["on", "open", "opening", "playing", "cleaning"].includes(s) && d !== "automation" || d === "climate" && s !== "off");
  return { id: e.entity_id, name: name(e), status, symbol, an, warn: d === "lock" && !weg(e) && s !== "locked", weg: weg(e) };
}

// --- Widget zeichnen ---
const link = q => { const u = URLScheme.forRunningScript(); return u + (u.includes("?") ? "&" : "?") + q; };
function icon(st, n, groesse, farbe) {
  const s = SFSymbol.named(n) || SFSymbol.named("circle.fill");
  s.applyFont(Font.semiboldSystemFont(groesse));
  const i = st.addImage(s.image);
  i.imageSize = new Size(groesse + 3, groesse + 3);
  i.tintColor = farbe;
}
function schrift(st, str, font, farbe) {
  const t = st.addText(String(str));
  t.font = font; t.textColor = farbe; t.lineLimit = 1; t.minimumScaleFactor = 0.75;
  return t;
}

function infos(d) {
  const l = [];
  if (d.temp !== null) l.push({ s: "thermometer", t: komma(d.temp) + "°", w: "Innen" });
  if (d.lichter !== null) l.push({ s: "lightbulb.fill", t: d.lichter, w: d.lichter === 1 ? "Licht an" : "Lichter an", an: d.lichter > 0, url: "aktion=lichter_aus" });
  if (d.offen) l.push({ s: "window.vertical.open", t: d.offen.length, w: "offen", warn: d.offen.length > 0 });
  if (d.unverschlossen !== null) l.push({ s: d.unverschlossen ? "lock.open.fill" : "lock.fill", t: d.unverschlossen ? d.unverschlossen + " auf" : "Zu",
    lang: d.unverschlossen ? (d.unverschlossen === 1 ? "1 Schloss auf" : d.unverschlossen + " Schlösser auf") : "Verriegelt", warn: d.unverschlossen > 0 });
  if (d.personen !== null) l.push({ s: "person.fill", t: d.personen, w: "zu Hause" });
  return l;
}
const infoText = i => i.lang || `${i.t} ${i.w}`;
const infoFarbe = i => col(i.warn ? C.warn : i.an ? C.gold : C.dim);

function leiste(w, d) {
  const r = w.addStack(); r.centerAlignContent(); r.size = new Size(0, 22);
  infos(d).forEach((i, n) => {
    if (n) r.addSpacer();
    const c = r.addStack(); c.centerAlignContent(); c.spacing = 4;
    if (i.url) c.url = link(i.url);
    icon(c, i.s, 13, infoFarbe(i));
    schrift(c, i.t, Font.semiboldSystemFont(14), col(C.text));
  });
  if (d.alt) { r.addSpacer(); schrift(r, uhr(d.zeit), Font.mediumSystemFont(12), col(C.warn)); }
}
const uhr = ms => { const t = new Date(ms); return `Stand ${pad(t.getHours())}:${pad(t.getMinutes())}`; };

function raster(w, kacheln, zeilen, hoehe, abstand, kompakt) {
  const s = Device.screenSize(), breite = Math.floor((Math.min(s.width, s.height) * 0.845 - 24 - 8) / 2);
  for (let z = 0; z < zeilen; z++) {
    if (z) w.addSpacer(abstand);
    const r = w.addStack(); r.spacing = 8;
    for (let n = 0; n < 2; n++) {
      const k = kacheln[z * 2 + n], b = r.addStack();
      b.size = new Size(breite, hoehe);
      if (!k) continue;
      const f = k.warn ? C.warn : k.an ? C.gold : C.dim;
      b.backgroundColor = k.an || k.warn ? col(f, 0.2) : col(C.tile);
      b.cornerRadius = kompakt ? 10 : 13; b.centerAlignContent(); b.spacing = 8; b.setPadding(0, 10, 0, 8);
      b.url = link("aktion=" + encodeURIComponent(k.id));
      icon(b, k.symbol, kompakt ? 14 : 16, col(f));
      const t = b.addStack(); t.layoutVertically();
      schrift(t, k.name, Font.semiboldSystemFont(13), col(k.weg ? C.dim : C.text));
      if (!kompakt) schrift(t, k.status, Font.mediumSystemFont(11), col(k.an || k.warn ? f : C.dim));
      b.addSpacer();
    }
  }
}

function meldung(w, titel, txt) {
  schrift(w, titel, Font.semiboldSystemFont(15), col(C.text));
  w.addSpacer(4);
  const t = w.addText(txt); t.font = Font.mediumSystemFont(12); t.textColor = col(C.dim);
}

function baueWidget(d, familie, fehler) {
  const w = new ListWidget();
  w.url = link("aktion=menue");
  w.refreshAfterDate = new Date(Date.now() + AKTUALISIEREN_MIN * 6e4);
  if (familie.startsWith("accessory")) {
    const l = d ? infos(d) : [];
    if (familie === "accessoryRectangular" && d) {
      schrift(w, d.alt ? uhr(d.zeit) : TITEL, Font.semiboldSystemFont(13), Color.white());
      schrift(w, l.slice(0, 2).map(infoText).join(" · "), Font.mediumSystemFont(13), Color.white());
      schrift(w, l.slice(2, 4).map(infoText).join(" · "), Font.mediumSystemFont(13), Color.white());
    } else schrift(w, l.length ? (familie === "accessoryInline" ? infoText(l[0]) : l[0].t) : "–", Font.semiboldSystemFont(15), Color.white());
    return w;
  }
  w.backgroundColor = col(C.bg);
  w.setPadding(12, 12, 12, 12);
  if (!d) { meldung(w, "Home Assistant", fehler || "Zum Einrichten antippen"); return w; }

  if (familie === "small") {             // iOS erlaubt hier nur ein Tippziel: öffnet das Menü
    schrift(w, d.alt ? uhr(d.zeit) : TITEL, Font.semiboldSystemFont(13), col(d.alt ? C.warn : C.gold));
    const l = infos(d);
    if (d.temp !== null) { schrift(w, l.shift().t, Font.semiboldSystemFont(34), col(C.text)); }
    w.addSpacer();
    l.slice(0, 4).forEach((i, n) => {
      if (n) w.addSpacer(3);
      const r = w.addStack(); r.centerAlignContent(); r.spacing = 6;
      icon(r, i.s, 11, infoFarbe(i));
      schrift(r, infoText(i), Font.mediumSystemFont(12), col(i.warn ? C.warn : C.text));
    });
    return w;
  }

  const gross = familie !== "medium", param = String(args.widgetParameter || "").toLowerCase();
  const lampen = param.includes("kacheln") ? false : param.includes("lichter") || ANSICHT === "lichter";
  const zeilen = lampen ? (gross ? 7 : 3) : gross ? 4 : 2, proSeite = zeilen * 2;
  const quelle = (lampen ? d.lampen : d.kacheln) || [], seiten = Math.max(1, Math.ceil(quelle.length / proSeite));
  const seite = Math.max(1, parseInt((param.match(/\d+/) || ["1"])[0], 10));
  if (gross) {
    const h = w.addStack(); h.centerAlignContent(); h.size = new Size(0, 22);
    schrift(h, lampen ? "Lichter" + (seiten > 1 ? ` ${seite}/${seiten}` : "") : TITEL, Font.semiboldSystemFont(17), col(C.text));
    h.addSpacer();
    if (d.aussen !== null) schrift(h, `Außen ${komma(d.aussen)}°`, Font.mediumSystemFont(14), col(C.dim));
    w.addSpacer(8);
  }
  leiste(w, d);
  w.addSpacer(gross ? 8 : 7);
  const hoehe = lampen ? (gross ? 32 : 30) : gross ? 48 : 44;
  raster(w, quelle.slice((seite - 1) * proSeite, seite * proSeite), zeilen, hoehe, lampen ? 5 : 6, lampen);
  if (gross && !lampen) {
    w.addSpacer(8);
    const offen = (d.offen || []).length ? "Offen: " + d.offen.join(", ") : "";
    const batt = d.batterie.length ? "Batterie schwach: " + d.batterie.join(", ") : "";
    [offen, batt].filter(Boolean).forEach(t => schrift(w, t, Font.mediumSystemFont(12), col(C.warn)));
    if (!offen && !batt) schrift(w, "Keine Hinweise", Font.mediumSystemFont(12), col(C.dim));
  }
  w.addSpacer();
  return w;
}

// --- Aktionen ---
async function hinweis(titel, txt) { const a = new Alert(); a.title = titel; a.message = String(txt); a.addAction("OK"); await a.present(); }
async function sicher(frage, knopf) {
  const a = new Alert(); a.title = frage; a.addDestructiveAction(knopf); a.addCancelAction("Abbrechen");
  return (await a.present()) === 0;
}

async function schalten(e) {
  const d = dom(e.entity_id), s = e.state, at = e.attributes || {}, ziel = { entity_id: e.entity_id };
  if (weg(e)) return hinweis(name(e), "Nicht erreichbar");
  switch (d) {
    case "light": case "switch": case "input_boolean": case "fan":
      return dienst(d, s === "on" ? "turn_off" : "turn_on", ziel);
    case "scene": case "script": return dienst(d, "turn_on", ziel);
    case "button": case "input_button": return dienst(d, "press", ziel);
    case "automation": return dienst(d, "trigger", ziel);
    case "media_player": return dienst(d, "media_play_pause", ziel);
    case "vacuum": return dienst(d, s === "cleaning" ? "return_to_base" : "start", ziel);
    case "cover": {
      const akt = ["opening", "closing"].includes(s) ? "stop_cover" : s === "open" ? "close_cover" : "open_cover";
      if (akt !== "stop_cover" && ["garage", "gate", "door"].includes(at.device_class)
        && !(await sicher(`${name(e)} ${akt === "open_cover" ? "öffnen" : "schließen"}?`, akt === "open_cover" ? "Öffnen" : "Schließen"))) return;
      return dienst(d, akt, ziel);
    }
    case "lock":
      if (s === "locked" && !(await sicher(`${name(e)} entriegeln?`, "Entriegeln"))) return;
      return dienst(d, s === "locked" ? "unlock" : "lock", ziel);
    case "climate": {
      const t = zahl(at.temperature), st = zahl(at.target_temp_step) || 0.5;
      if (t === null) return hinweis(name(e), "Keine Zieltemperatur verfügbar (Gerät aus?)");
      const a = new Alert(); a.title = name(e); a.message = `Ziel ${komma(t)}°`;
      [st, 2 * st, -st, -2 * st].forEach(x => a.addAction(`${x > 0 ? "+" : "−"}${komma(Math.abs(x))}°  →  ${komma(t + x)}°`));
      a.addCancelAction("Abbrechen");
      const i = await a.present();
      if (i >= 0) return dienst(d, "set_temperature", { entity_id: e.entity_id, temperature: t + [st, 2 * st, -st, -2 * st][i] });
    }
  }
}

async function ausfuehren(id) {
  const alle = await ladeStatus();
  if (id === "alle_lichter" || id === "lichter_aus") {   // brennt eines: alle aus, sonst alle an
    const l = alleLichter(alle), an = l.filter(e => e.state === "on"), ziel = an.length ? an : id === "alle_lichter" ? l : [];
    if (ziel.length) await dienst("light", an.length ? "turn_off" : "turn_on", { entity_id: ziel.map(e => e.entity_id) });
  } else {
    // Nur ausgewählte Geräte: fremde Links können sonst nichts auslösen
    const e = alle.find(e => e.entity_id === id);
    if (!e || !bedienbar(auswerten(alle)).some(k => k.id === id)) throw new Error("Gerät nicht in der Auswahl");
    await schalten(e);
  }
  await new Promise(r => Timer.schedule(800, false, r));
}

// Aufruf aus Kurzbefehle (läuft im Hintergrund, daher ohne Rückfragen): "Alle Lichter" oder Name/ID einer Kachel
async function perKurzbefehl(text) {
  const alle = await ladeStatus(), q = text.trim().toLowerCase();
  const treffer = bedienbar(auswerten(alle)).filter(k => k.id.toLowerCase() === q || k.name.toLowerCase() === q);
  const id = q === "alle lichter" ? "alle_lichter" : treffer.length === 1 ? treffer[0].id : null;
  if (!id) throw new Error(treffer.length ? `„${text}“ ist mehrfach vorhanden, bitte die ID verwenden` : `„${text}“ ist keine Kachel`);
  const e = alle.find(e => e.entity_id === id), k = (e && e.attributes && e.attributes.device_class) || "";
  if (["lock", "climate"].includes(dom(id)) || dom(id) === "cover" && ["garage", "gate", "door"].includes(k))
    throw new Error("Braucht eine Eingabe, bitte über das Menü bedienen");
  if (e && weg(e)) throw new Error("Nicht erreichbar");
  await ausfuehren(id);
}

// --- Bedienung in der App ---
async function verbindung() {
  const alt = Keychain.contains(K_URLS) ? JSON.parse(Keychain.get(K_URLS)) : [];
  const a = new Alert();
  a.title = "Home Assistant";
  a.message = "Token: Home Assistant → Profil → Sicherheit → Langlebige Zugriffstoken.\nLeeres Token-Feld = vorhandenen behalten.";
  a.addTextField("Extern: https://…", alt.find(u => u.startsWith("https://")) || "");
  a.addTextField("Lokal: http://192.168.…:8123", alt.find(u => !u.startsWith("https://")) || "");
  a.addSecureTextField("Token", "");
  a.addAction("Speichern"); a.addCancelAction("Abbrechen");
  if ((await a.present()) !== 0) return false;
  const urls = [0, 1].map(i => a.textFieldValue(i).trim().replace(/\/+$/, "")).filter(Boolean);
  const token = a.textFieldValue(2).trim();
  if (!urls.length || !urls.every(u => /^https?:\/\/[^\/]+/.test(u))) { await hinweis("Adresse fehlt", "Bitte mit http:// oder https:// eingeben."); return verbindung(); }
  if (!token && !Keychain.contains(K_TOKEN)) { await hinweis("Token fehlt", "Bitte Token einfügen."); return verbindung(); }
  Keychain.set(K_URLS, JSON.stringify(urls));
  if (token) Keychain.set(K_TOKEN, token);
  return true;
}

async function auswahl(alle) {
  const gewaehlt = lesen(F_AUSWAHL) || standardAuswahl(alle);
  const liste = alle.filter(e => STEUERBAR.includes(dom(e.entity_id)))
    .sort((a, b) => STEUERBAR.indexOf(dom(a.entity_id)) - STEUERBAR.indexOf(dom(b.entity_id)) || name(a).localeCompare(name(b)));
  const t = new UITable(); t.showSeparators = true;
  const zeichne = () => {
    t.removeAllRows();
    const k = new UITableRow(); k.isHeader = true; k.addText("Kacheln", "Reihenfolge = Reihenfolge beim Antippen"); t.addRow(k);
    for (const e of liste) {
      const i = gewaehlt.indexOf(e.entity_id), r = new UITableRow();
      r.dismissOnSelect = false;
      const n = r.addText(i >= 0 ? String(i + 1) : "○"); n.widthWeight = 12;
      const c = r.addText(name(e), e.entity_id); c.widthWeight = 88;
      r.onSelect = () => { const p = gewaehlt.indexOf(e.entity_id); if (p >= 0) gewaehlt.splice(p, 1); else gewaehlt.push(e.entity_id); zeichne(); t.reload(); };
      t.addRow(r);
    }
  };
  zeichne();
  await t.present();
  schreiben(F_AUSWAHL, gewaehlt);
}

// Eine einzige Tabelle, die sich selbst aktualisiert: ✕ beendet das Skript
async function menue() {
  const t = new UITable(); t.showSeparators = true;
  let alle = null, fehler = null, vorschau = false, laufend = null;
  const laden = async () => {
    try { alle = await ladeStatus(); fehler = null; schreiben(F_CACHE, auswerten(alle)); }
    catch (e) { alle = null; fehler = e.message; }
  };
  const zeile = (titel, unter, tun, schliessen) => {
    const r = new UITableRow();
    r.addText(titel, unter);
    r.dismissOnSelect = !!schliessen;
    r.onSelect = () => {
      if (schliessen) return tun();
      if (laufend) return;               // kein Doppeltippen
      laufend = (async () => {
        try { await tun(); } catch (e) { await hinweis("Fehler", e.message); }
        await laden(); zeichne(); t.reload();
      })().finally(() => { laufend = null; });
      return laufend;
    };
    t.addRow(r);
  };
  const zeichne = () => {
    t.removeAllRows();
    if (alle) {
      const d = auswerten(alle);
      for (const k of bedienbar(d)) zeile(k.name, k.status, () => ausfuehren(k.id));
      zeile("⚙︎ Kacheln auswählen", "Geräte und Reihenfolge", () => auswahl(alle));
      zeile("Vorschau", "Widget mittel", () => { vorschau = true; }, true);
    } else zeile("Keine Verbindung – erneut versuchen", fehler, async () => {});
    zeile("⚙︎ Verbindung", "Adresse und Token", verbindung);
  };
  await laden();
  zeichne();
  await t.present();
  if (laufend) await laufend;            // begonnene Aktion noch beenden
  if (vorschau) await baueWidget(auswerten(alle), "medium").presentMedium();
}

// --- Start ---
if (config.runsInWidget) {
  let d = null, fehler = null;
  if (eingerichtet()) {
    try { d = auswerten(await ladeStatus()); schreiben(F_CACHE, d); }
    catch (e) { fehler = e.message; d = lesen(F_CACHE); if (d) d.alt = true; }
  }
  Script.setWidget(baueWidget(d, config.widgetFamily || "medium", fehler));
} else if (args.shortcutParameter) {
  let antwort = "OK";
  try {
    if (!eingerichtet()) throw new Error("Bitte zuerst in Scriptable einrichten");
    await perKurzbefehl(String(args.shortcutParameter));
  } catch (e) { antwort = "Fehler: " + e.message; }
  Script.setShortcutOutput(antwort);
} else {
  const neu = !eingerichtet();
  if (!neu || await verbindung()) {
    const id = args.queryParameters && args.queryParameters.aktion;
    if (!neu && id && id !== "menue") {  // Tipp auf eine Kachel: schalten, dann zurück zum Home-Bildschirm
      try {
        await ausfuehren(id);
        schreiben(F_CACHE, auswerten(await ladeStatus()));
        if (typeof App !== "undefined" && App.close) App.close();
      } catch (e) { await hinweis("Fehler", e.message); }
    } else await menue();
  }
}
Script.complete();
