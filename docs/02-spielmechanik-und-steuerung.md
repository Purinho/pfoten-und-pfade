[← Zurück zur Übersicht](./README.md) | **Status:** Abgeschlossen (Stand: 2026-12-27)

# 02 – Spielmechanik & Steuerung

## 1. Ausgangsbasis

Die Steuerung von **Pfoten und Pfade** ist konsequent auf **Tablet-Querformat (`16:10`)** ausgelegt: links wird gesteuert, rechts wird kontextabhängig gehandelt. Die zentrale Interaktion erfolgt über den **Pfoten-Knopf**.

---

## 2. Detaillierte Aspekte & Festgelegtes Design

### 2.1 Touch-Steuerung (Tablet-Querformat, `F2.1`, `F2.2`)
- **Linke Bildschirmseite — Virtueller Joystick**:
  - Steuert die Lauf- und Schwimmrichtung in der 2.5D-isometrischen Welt.
- **Rechte Bildschirmseite — Pfoten-Knopf, Ducken-Toggle & Kontext-Buttons**:
  - **Pfoten-Knopf (Hauptaktion)**: Kontextabhängig für **Jagen/Fangsprung**, **Kräuter/Moos sammeln**, **Interagieren & Sprechen** (Höhle, Gespräche mit Gefährten, Nest, Zonenübergang). Das Icon/die Umrandung zeigt dezent die aktuelle Aktion an.
  - **Ducken-Toggle-Button (`F2.2`)**: Eigener kleiner Toggle-Button neben dem Pfoten-Knopf für geducktes Anpirschen — deutlich präziser auf Touchscreens als eine halbe Joystick-Auslenkung.
  - **Kontext-Buttons** (nur bei Bedarf sichtbar): z. B. **Paddeln** (im Wasser), **Rennen/Halten** (an der Straße), **Heilzeile/Nachschlagewerk** öffnen.
- **Obere Ecke — Kreuz-Symbol (Speichern & Fortsetzen, `F2.4`)**:
  - **3 Clan-Slots**, jeder Slot speichert ausschließlich den **aktuellen Spielstand** (**Speichern & Fortsetzen**).
  - Kein Zurückspulen nach einem Tod ohne Wiederbelebung (Ironman-ähnliche Spannung passend zum anspruchsvollen Survival).
- **Windows-Teststeuerung (`F2.5`)**:
  - Tastatur-Fallback für Entwicklung & Tests in VS Code: `WASD` / Pfeiltasten = Joystick, `Space` / `E` = Pfoten-Knopf, `Shift` / `C` = Ducken-Toggle, `Esc` = Kreuz-Menü.

### 2.2 Bewegung, Ausdauer & Umweltmechaniken
- **Ausdauerbalken**: Sichtbar während belastender Aktionen (Sprint, Schwimmen, Anpirschen, Straße, Kampf).
- **Schwimmen & Strömung**:
  - Rhythmisches **Paddeln** (getaktetes Tippen) im Wasser hält die Katze über Wasser und steuert die Geschwindigkeit gegen die Strömung.
  - **Flussströmungen** treiben die Katze ab und erhöhen den Energie-/Ausdauerverbrauch.
  - Wasseraufenthalt setzt den Status **`nasses Fell`** (siehe [03-ueberleben-medizin-und-kraeuter.md](./03-ueberleben-medizin-und-kraeuter.md)).
- **Straßenüberquerung (*Run-and-Pause*)**:
  - Auf der zweispurigen (oder mehrspurigen) Straße fahren Fahrzeuge in Intervallen vorbei.
  - Ein *Run-and-Pause*-Ausdauersystem zwingt zum bewussten Timing: an Böschung/Mittelstreifen verschnaufen, im richtigen Moment losrennen.
  - Treffer durch ein Fahrzeug verursacht schwere Verletzung (oder den Tod der Katze, siehe Wiederbelebungs-Regel `F3.2`).

### 2.3 Tageszyklus (`F2.3`)
- **Kein Echtzeit-Timer**: Das Spiel erzeugt keine hektische Echtzeit-Uhr beim Erkunden.
- Der Tag endet erst, wenn die Katze **im Moosbett schläft** — **oder** wenn ihre Ausdauer komplett erschöpft ist (Not-Rückzug / Zwangsende des Tages).
- Beim Tageswechsel werden alle täglichen Systeme ausgewertet: Nahrungsverbrauch, Krankheits-/Wund-Timer (3 Tage schwer / 6 Tage tödlich), 3-Tage-Patrouillen-Zähler, Jahreszeiten-Fortschritt (alle 10–13 Tage), Alterung der Jungen, Ergebnisse der Clan-Aufgaben sowie Regeneration.

---

## 3. Historische Diskussionspunkte *(alle entschieden)*

Alle offenen Fragen dieses Dokuments sind verbindlich geklärt (siehe Tabelle unten):
- ~~**F2.2 – Anpirschen-Steuerung**~~ → **Eigener kleiner Ducken-Toggle-Button** neben dem Pfoten-Knopf
- ~~**F2.3 – Länge eines Spieltags**~~ → **Kein Echtzeit-Timer**; Tag endet erst durch **Schlafen im Moosbett** (oder komplette Erschöpfung)
- ~~**F2.4 – Anzahl & Verhalten der Speicher-Slots**~~ → **3 Clan-Slots** mit **Speichern & Fortsetzen** (nur aktueller Stand, kein Zurückspulen nach Tod)
- ~~**F2.5 – Tastatur-Fallback für Windows-Tests**~~ → **`WASD`/Pfeile**, **`Space`/`E`** (Pfote), **`Shift`/`C`** (Ducken), **`Esc`** (Kreuz-Menü)

---

## 4. Getroffene Entscheidungen

| ID | Thema | Entscheidung | Datum |
| --- | --- | --- | --- |
| F2.1 | Tablet-Steuerung | **Linke Seite virtueller Joystick** + **rechte Seite Pfoten-Knopf & Kontext-Buttons** | 2026-12-26 |
| F2.2 | Anpirschen-Steuerung | **Eigener kleiner Ducken-Toggle-Button** neben dem Pfoten-Knopf | 2026-12-26 |
| F2.3 | Tageszyklus | **Kein Echtzeit-Timer** — der Tag endet erst durch **Schlafen im Moosbett** (oder bei kompletter Erschöpfung der Ausdauer) | 2026-12-26 |
| F2.4 | Kreuz-Symbol / Slots | **3 Clan-Slots**, jeder Slot speichert nur den **aktuellen Stand** (**Speichern & Fortsetzen**, kein Zurückspulen nach Tod ohne Wiederbelebung) | 2026-12-26 |
| F2.5 | Windows-Teststeuerung | **Tastatur-Fallback**: `WASD`/Pfeile = Joystick, `Space`/`E` = Pfoten-Knopf, `Shift`/`C` = Ducken, `Esc` = Kreuz-Menü | 2026-12-26 |
