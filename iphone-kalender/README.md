# Jahreskalender-Wallpaper (iPhone 16 Pro)

Erzeugt täglich ein Sperrbildschirm-Bild (1206 × 2622 px) mit Jahresübersicht.
Heute = blauer Kreis, vergangene Tage hell, kommende gedimmt, Wochenenden rot,
unten „noch X Tage · Y % übrig“.

![Vorschau](vorschau.png)

## Einrichtung (einmalig)

1. App **Scriptable** (kostenlos, App Store) installieren.
2. In Scriptable `+` → Inhalt von `Jahreskalender.js` einfügen → Name: **Jahreskalender**.
3. **Kurzbefehle**-App → neuer Kurzbefehl „Kalender-Wallpaper“:
   1. *Scriptable → Run Script* → Script: **Jahreskalender** (Run In App: aus)
   2. *Hintergrundbild festlegen* → Eingabe: Ergebnis aus Schritt 1 →
      Hintergrund: **Sperrbildschirm** → Pfeil aufklappen: **Vorschau anzeigen aus**, **Bild zuschneiden/Motiv aus**.
4. **Automation** → *Tageszeit* → **00:01, Täglich** → *Sofort ausführen* → Kurzbefehl „Kalender-Wallpaper“.

Fertig – das Bild aktualisiert sich jede Nacht automatisch.

Tipp: Bei „Hintergrundbild festlegen“ ggf. vorher ein eigenes Sperrbildschirm-Profil
mit diesem Bild anlegen und dieses im Kurzbefehl auswählen.
Farben/Abstände oben im Skript unter „Einstellungen“ anpassbar.
