// Zeigt die Namen aller Kalender auf diesem iPhone an.
// Einmal in Scriptable starten, Namen notieren und in den Kalender-Skripten
// bei BEVORZUGT / NUR_KALENDER / AUSGEBLENDET eintragen.
const cals = await Calendar.forEvents();
const a = new Alert();
a.title = "Deine Kalender";
a.message = cals.map(c => "• " + c.title).join("\n");
a.addAction("OK");
await a.present();
Script.complete();
