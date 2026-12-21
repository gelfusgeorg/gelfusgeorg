# Home-Assistant-Widget (iPhone, Scriptable)

![Vorschau mit Beispieldaten](vorschau.png)

*Nachgestellte Vorschau mit Beispieldaten; Symbole sehen auf dem iPhone etwas anders aus.*

- **Status:** Innen-/Außentemperatur, Lichter an, offene Fenster/Türen, Schlösser, Personen zu Hause, schwache Batterien
- **Lichter:** jede Lampe einzeln als Kachel, automatisch aus Home Assistant
- **Steuern (Ansicht „kacheln“):** Licht, Schalter, Rollladen, Schloss, Heizung, Szenen, Skripte, Medien, Saugroboter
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
2. Aktion aufklappen: **Run In App: aus**, **Parameter:** Name der Lampe, z. B. `Balkon` (oder `Alle Lichter`).
3. Kurzbefehl benennen, z. B. „Balkon“. Für jede weitere Lampe duplizieren und den Parameter ändern.
4. Home-Bildschirm → *Widget hinzufügen → Kurzbefehle* → den Kurzbefehl bzw. Ordner wählen.

„Alle Lichter“: Brennt mindestens eines, gehen alle aus, sonst alle an.
Schloss, Heizung, Garage und Tore gehen so nicht, weil sie eine Eingabe brauchen.

## Gut zu wissen

- Antippen öffnet kurz Scriptable, führt die Aktion aus und schließt es wieder (Scriptable kann nicht direkt im Widget schalten).
- Klein: ein Tippziel, öffnet das Menü. Mittel: 6 Lampen, groß: 14.
- Reihenfolge: unter *Kacheln auswählen* gewählte Lampen zuerst, danach alphabetisch.
- Mehr Lampen: weiteres Widget mit *Parameter* `2`. Andere Geräte statt Lampen: Parameter `kacheln` (Seite 2: `kacheln 2`).
- iOS bestimmt, wann das Widget aktualisiert. Ohne Verbindung steht „Stand 12:30“ mit den letzten Werten.
- Farben, Titel und Sensoren oben im Skript unter „Einstellungen“.
