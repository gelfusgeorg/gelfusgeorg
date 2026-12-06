# Jahreskalender-Wallpaper (iPhone 16 Pro)

Erzeugt täglich ein Sperrbildschirm-Bild (1206 × 2622 px) mit Jahresübersicht
im modernen Karten-Design: aktueller Monat blau hervorgehoben, heute = leuchtender
blauer Kreis, vergangene Tage gedimmt, Wochenenden rot, unten Jahresfortschrittsbalken.

![Vorschau](vorschau.png)

## Einrichtung (einmalig)

1. App **Scriptable** (kostenlos, App Store) installieren.
2. In Scriptable `+` → Inhalt von `Jahreskalender.js` einfügen → Name: **Jahreskalender**.
3. **Kurzbefehle**-App → neuer Kurzbefehl „Kalender-Wallpaper“:
   1. *Scriptable → Run Script* → Script: **Jahreskalender** (Run In App: aus)
   2. *Base64-Kodierung* → **Decodieren**
   3. *Hintergrundbild festlegen* → Eingabe: Ergebnis aus Schritt 2 →
      Hintergrund: **Sperrbildschirm** → Pfeil aufklappen: **Vorschau anzeigen aus**, **Bild zuschneiden/Motiv aus**.
4. **Automation** → *Tageszeit* → **00:01, Täglich** → *Sofort ausführen* → Kurzbefehl „Kalender-Wallpaper“.

Fertig – das Bild aktualisiert sich jede Nacht automatisch.

Tipp: Bei „Hintergrundbild festlegen“ ggf. vorher ein eigenes Sperrbildschirm-Profil
mit diesem Bild anlegen und dieses im Kurzbefehl auswählen.
Farben/Abstände oben im Skript unter „Einstellungen“ anpassbar.

---

# Alternative: Monatskalender „Aurora“ mit Terminen

`Monatskalender.js` zeigt nur den aktuellen Monat (Farbverlauf, Glas-Karten) plus die
nächsten Termine aus den iPhone-Kalendern. Tage mit Terminen haben farbige Punkte.

![Mockup](mockup-monat.png)

Einrichtung: in Scriptable als neues Skript **Monatskalender** speichern, **einmal in der
App mit ▶︎ starten und Kalenderzugriff erlauben**, dann im Kurzbefehl bei „Run Script“
statt *Jahreskalender* **Monatskalender** wählen. Kalender ausblenden: `AUSGEBLENDET`.

# Jahreskalender „Aurora“

`Jahreskalender-Aurora.js`: Jahresübersicht im Aurora-Design, Tage mit Terminen als farbiger Punkt.

![Mockup](mockup-jahr-aurora.png)
