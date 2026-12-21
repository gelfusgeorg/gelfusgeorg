# Home-Assistant-Widget (iPhone, Scriptable)

![Vorschau mit Beispieldaten](vorschau.png)

*Nachgestellte Vorschau mit Beispieldaten; Symbole sehen auf dem iPhone etwas anders aus.*

- **Status:** Innen-/Außentemperatur, Lichter an, offene Fenster/Türen, Schlösser, Personen zu Hause, schwache Batterien
- **Steuern:** Licht, Schalter, Rollladen, Schloss, Heizung, Szenen, Skripte, Medien, Saugroboter, „Alle Lichter“ an/aus
- **Sicherheit:** Token nur im iOS-Schlüsselbund; Entriegeln und Garage/Tore nur nach Rückfrage

## Einrichtung

1. **Scriptable** installieren → `+` → Inhalt von `HomeAssistant.js` einfügen → Name: **HomeAssistant**.
2. In Home Assistant: *Profil → Sicherheit → Langlebige Zugriffstoken → Token erstellen*.
3. Skript mit ▶︎ starten, Adresse(n) und Token eingeben, dann **Kacheln auswählen**.
4. Home-Bildschirm gedrückt halten → *Bearbeiten → Widget hinzufügen → Scriptable* → Größe wählen →
   Widget bearbeiten → Script: **HomeAssistant**.

Unterwegs braucht es eine externe `https://`-Adresse (z. B. Nabu Casa) oder VPN.

## Schalten, ohne dass eine App aufgeht

1. **Kurzbefehle** → `+` → Aktion *Scriptable → Run Script* → Script: **HomeAssistant**.
2. Aktion aufklappen: **Run In App: aus**, **Parameter:** `Alle Lichter` (oder Name einer Kachel, z. B. `Balkon`).
3. Kurzbefehl benennen, z. B. „Alle Lichter“.
4. Home-Bildschirm → *Widget hinzufügen → Kurzbefehle* → den Kurzbefehl bzw. Ordner wählen.

„Alle Lichter“: Brennt mindestens eines, gehen alle aus, sonst alle an.
Schloss, Heizung, Garage und Tore gehen so nicht, weil sie eine Eingabe brauchen.

## Gut zu wissen

- Antippen öffnet kurz Scriptable, führt die Aktion aus und schließt es wieder (Scriptable kann nicht direkt im Widget schalten).
- Klein: ein Tippziel, öffnet das Menü. Mittel: 4 Kacheln, groß: 8 (inklusive „Alle Lichter“, abschaltbar).
- Zweites Widget mit weiteren Kacheln: beim Widget als *Parameter* `2` eintragen.
- iOS bestimmt, wann das Widget aktualisiert. Ohne Verbindung steht „Stand 12:30“ mit den letzten Werten.
- Farben, Titel und Sensoren oben im Skript unter „Einstellungen“.
