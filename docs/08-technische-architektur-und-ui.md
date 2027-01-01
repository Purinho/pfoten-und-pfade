[← Zurück zur Übersicht](./README.md) | **Status:** Abgeschlossen (Stand: 2026-12-27)

# 08 – Technische Architektur, UI & Roadmap

## 1. Ausgangsbasis

- **Entwicklung**: Windows + VS Code (`F1.3`).
- **Zielgerät**: Android-Tablet im **`16:10`-Querformat** (z. B. `1280×800` CSS-px / `1920×1200`, skaliert sauber auf `16:9` & `4:3`, `F1.1`, `F1.8`).
- **Repository (`F8.2`)**: Eigenes Git-Repository in `pfoten-und-pfade`.
- **Strategie (`F1.4`, `F8.1`, `F8.3`)**: **PixiJS v8 + React + TypeScript + Vite** für schnelle Web-Entwicklung mit späterem **Capacitor-Wrapper** als echtes Android-Native-Ziel (APK/AAB).

---

## 2. Detaillierte Aspekte & Festgelegtes Design

### 2.1 Festgelegter Tech-Stack & Portierungspfad zu Android-Native (`F8.1`, `F8.3`)
Um die spätere Android-Native-Portierung ohne Neuschreibung der Spiellogik zu ermöglichen, trennen wir das Projekt strikt in drei Schichten:

1. **Reine Spiel-Engine (`src/engine/`)**:
   - **TypeScript** ohne DOM- oder Browser-Abhängigkeiten.
   - Enthält: Simulation (Tag ohne Echtzeit-Timer, Jahreszeiten 10–13 Tage, Sommer-Stürme (Höhlensperre), Hunger, 3/6-Tage-Krankheitstimer, Alterung der Jungen), 1v1-Kampflogik (Schere-Stein-Papier + Gegner-Ansagen), Jagd-Zustandsautomat, Geruchsspur-Pathfinding (A*/Dijkstra über Zonen), Clan-/Heilerin- & Dialoglogik, Wiederbelebungs-Prüfung, Aufgaben-Tracker (36 Quests), Speicher-Serialisierung (`SaveDataV1`, 3 Clan-Slots).
2. **Rendering- & Audio-Schicht (`src/game/`)**:
   - **PixiJS v8** (WebGL 2.5D-Renderer) — ultraschnelles Rendering auf Android-Tablets.
   - Rendert isometrische Tiles (`25×25` bis `40×40`), Tiefensortierung (Y-Sort), Katzen-/Beute-/Raubtier-Sprites, Strömungspartikel, gelbe Geruchsspur und Fahrzeuge.
   - **Asset-Pipeline (`F1.6`)**: Zuerst saubere Platzhalter-Sprites; die finalen illustrierten Naturbuch-Sprites werden über die **Google-Flow-Pipeline** (analog zu *Beastfront*) generiert.
   - **Audio (`F1.7`)**: Dezente Natur-SFX (Wind, Fluss, Pfotenschritte, Miauen/Fauchen) über Web Audio API / `AudioAdapter`.
3. **UI-Overlay & Plattform-Adapter (`src/ui/`, `src/platform/`)**:
   - **React + TypeScript + Vite** für HUD-Elemente (Joystick, Pfoten-Knopf, Ducken-Toggle, Naturbuch-Minikarte, Kreuz-Menü, Nachschlagewerk, Kampf-Buttons, Höhlen-/Clan-Übersicht, Dialogbox für Gefährten-Gespräche).
   - **Plattform-Adapter (`StorageAdapter`, `HapticsAdapter`, `AudioAdapter`)**:
     - Im Web: `localStorage` / `IndexedDB`, Web Audio API.
     - Auf Android (**Capacitor**, `F8.3`): Wrapper baut APK/AAB und bindet `@capacitor/preferences` / Filesystem, Vollbild/Landscape-Lock sowie `@capacitor/haptics` (Vibration bei Treffer/Fangsprung) ein — Engine und UI bleiben unverändert.

### 2.2 Tablet-HUD-Layout (`16:10`-Querformat)

```text
+-----------------------------------------------------------------------+
| [Tag / Jahreszeit / Vorrat]   [Aktive Aufgabe]   [Minikarte] [+ Kreuz]|
|                                                                       |
|                                                                       |
|                      2.5D Isometrische Spielwelt                      |
|                  (PixiJS v8 inkl. gelber Geruchsspur)                 |
|                                                                       |
|                                                       [Heilzeile/Buch]|
|   ( O )                                      (Ducken)    [Kontext]    |
|  Joystick                                               (( Pfote ))   |
+-----------------------------------------------------------------------+
```

- **Minimalistisch im Naturbuch-Stil**: Pergament-/Holz-/Schiefer-Töne, hohe Lesbarkeit, großzügige Touch-Flächen (≥ 56–72 px für den Pfoten-Knopf).
- **Safe-Area-Insets** beachten, damit keine Buttons an abgerundeten Tablet-Rändern kleben.
- **Tastatur-Fallback** für Windows-Tests (`WASD`/Pfeile = Joystick, `Space`/`E` = Pfoten-Knopf, `Shift`/`C` = Ducken-Toggle, `Esc` = Kreuz-Menü).

### 2.3 Entwicklungs-Roadmap

| Phase | Ziel | Inhalt |
| --- | --- | --- |
| **Phase 0 – Projekt-Setup** | Grundgerüst & Git-Repo | Eigenes Git-Repo in `pfoten und pfade/`, Vite + React + TS + **PixiJS v8** + Vitest, Plattform-Adapter, leere 2.5D-Szene |
| **Phase 1 – Kern-Steuerung & Welt** | Bewegung in 2.5D | Isometrische Höhle + Wald-Zone (`25×25`–`40×40`), virtueller Joystick + Tastatur-Fallback, Pfoten-Knopf, Ducken-Toggle, Minikarte, Zonenwechsel |
| **Phase 2 – Jagd, Kräuter & Geruchsspur** | Erste Survival-Schleife | Anpirschen + Fangsprung (Maul-Limit bis zu 3, unendlich Jagd-Versuche), 5+1 Kräuter im Nachschlagewerk (inkl. Sternenkraut), gelbe Geruchsspur, Moosbett & Schlafen/Tagesende |
| **Phase 3 – Wasser, Straße & 1v1-Kampf** | Risiko & Gefahren | Fluss + Strömung + `nasses Fell`, *Run-and-Pause*-Straße, Schere-Stein-Papier-1v1 mit Gegner-Ansagen (Dachs, Fuchs, Hund), 3/6-Tage-Krankheitstimer |
| **Phase 4 – Clan, Nachwuchs & Kampagne** | Volles Meta-Game | Rekrutierung (bis 5 Gefährten + 1 Begleiter), Heilerin-Rolle, Gefährten-Gespräche & flexible tägliche Aufgaben, Wiederbelebung, 3 Junge (Alterung X/Y) + 3 Disziplinen + Mentor-Prüfung, 36 Aufgaben, 3-Tage-Patrouille, Jahreszeiten (10–13 Tage) & Sommer-Stürme |
| **Phase 5 – Assets, Audio & Android-Build** | Tablet-Release | **Google-Flow-Sprites** im Naturbuch-Stil, Natur-SFX, Balancing, **Capacitor Android-Port** (APK/AAB, Haptik, Landscape-Lock) & Test auf dem Android-Tablet |

---

## 3. Historische Diskussionspunkte *(alle entschieden)*

Alle offenen Fragen dieses Dokuments sind verbindlich geklärt (siehe Tabelle unten):
- ~~**F8.1 – 2.5D-Render-Bibliothek**~~ → **PixiJS v8 + React + TypeScript + Vite**
- ~~**F8.2 – Git & Repository-Struktur**~~ → **Eigenes Git-Repository** in `pfoten-und-pfade`
- ~~**F8.3 – Android-Portierungs-Ziel**~~ → **Capacitor-Wrapper** (APK/AAB, nativer Storage, Vollbild/Landscape-Lock & Haptik)

---

## 4. Getroffene Entscheidungen

| ID | Thema | Entscheidung | Datum |
| --- | --- | --- | --- |
| F8.1 | Stack & 2.5D-Renderer | **PixiJS v8 + React + TypeScript + Vite** (WebGL 2.5D + React-HUD-Overlay) | 2026-12-26 |
| F8.2 | Git-Repository | **Eigenes Git-Repository** in `pfoten-und-pfade` | 2026-12-26 |
| F8.3 | Android-Native-Ziel | **Capacitor-Wrapper** (APK/AAB mit `@capacitor/preferences`/Filesystem, Vollbild/Landscape-Lock & `@capacitor/haptics`) | 2026-12-26 |
