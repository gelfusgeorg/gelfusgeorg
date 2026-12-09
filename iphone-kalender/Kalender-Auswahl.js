// Kalender-Auswahl für die Kalender-Wallpaper (Elegant, Monatskalender, Jahreskalender Aurora)
// Einmal in Scriptable starten (▶︎): genau die Kalender antippen, die angezeigt werden sollen
// (z. B. wie die Häkchen in der Kalender-App) und "Fertig" tippen.
// Nichts auswählen = Auswahl löschen -> wieder alle Kalender (außer AUSGEBLENDET).
const fm = FileManager.local();
const f = fm.joinPath(fm.documentsDirectory(), "kalender-auswahl.json");
let cals = [];
try { cals = await Calendar.presentPicker(true); } catch (e) { cals = []; }
const a = new Alert();
if (cals.length === 0) {
  if (fm.fileExists(f)) fm.remove(f);
  a.title = "Auswahl gelöscht";
  a.message = "Es werden wieder alle Kalender angezeigt (außer AUSGEBLENDET).";
} else {
  fm.writeString(f, JSON.stringify(cals.map(c => c.identifier)));
  a.title = "Gespeichert";
  a.message = "Angezeigt werden:\n" + cals.map(c => "• " + c.title).join("\n");
}
a.addAction("OK");
await a.present();
Script.complete();
