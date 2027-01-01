[← Zurück zur Übersicht](./README.md) | **Status:** Abgeschlossen (Stand: 2026-12-27)

# 01 – Vision, Setting & Plattform

## 1. Ausgangsbasis

- **Spieltitel**: **Pfoten und Pfade**
- **Vorlage / Kernidee**: Katzen-Clan Survival (siehe [clan_spiel_game_design_document.md](../../clan_spiel_game_design_document.md)) — Überleben, Jagen, Kräuter sammeln, Territorium schützen und einen eigenen Katzen-Clan aufbauen und ausbilden.
- **Entwicklungsumgebung**: Windows + VS Code (`F1.3`).
- **Primäre Zielplattform**: **Android-Tablet im Querformat (Landscape)** (`F1.1`), Touch-first bedient.
- **Referenz-Viewport (`F1.8`)**: **16:10-Querformat** (z. B. `1280×800` CSS-px / `1920×1200`), skaliert sauber auf `16:9` und `4:3`.
- **Technologie-Strategie**: Start mit einem **Web-Stack** (schnelle Iteration im Browser/Tablet), jedoch von Tag 1 an architektonisch sauber vorbereitet für eine spätere Portierung auf **Android-Native** via Capacitor als APK/AAB (`F1.4`, siehe [08-technische-architektur-und-ui.md](./08-technische-architektur-und-ui.md)).

---

## 2. Detaillierte Aspekte & Festgelegtes Design

### 2.1 Visueller Stil, Perspektive & Audio
- **Perspektive (`F1.2`)**: **2.5D / Isometrische Ansicht** — vermittelt Tiefe in Wald, Flussbett, Höhleneingang und Straßenböschung, während Steuerung und Pfad-/Geruchsspur-Lesbarkeit klar bleiben.
- **Stil & Tonfall (`F1.5`)**: **Leicht realistisch / Naturbuch-Stil**, atmosphärisch angelehnt an *Warrior Cats*. Keine verniedlichte Comic-Optik, sondern erdige Naturfarben (Moosgrün, Rindenbraun, Schiefergrau, warmes Licht) mit klar lesbaren Akzenten für UI-Signale (z. B. dünne gelbe Geruchsspur).
- **Zielgruppe**: Ältere Kinder & Jugendliche (ca. 10–16 Jahre) sowie Fans von atmosphärischen Tier-Survival-Geschichten.
- **Grafik-Pipeline (`F1.6`)**: **Illustrierte 2D-Sprites** im Naturbuch-Stil auf isometrischem Raster — zunächst saubere Platzhalter für die frühe Entwicklung, später generiert über die **Google-Flow-Pipeline** (analog zu *Beastfront*) und bei Bedarf nachbearbeitet.
- **Audio & Atmosphäre (`F1.7`)**: **Dezente Natur-SFX** (Waldwind, Flussrauschen, Pfotenschritte, Miauen/Fauchen) zur atmosphärischen Untermalung ohne aufdringliche UI-Töne.

### 2.2 Eigenständige IP & Abgrenzung
- **Keine geschützten Namen/Begriffe aus *Warrior Cats***: Eigene Clan-, Katzen-, Orts- und Kräuterbezeichnungen bzw. biologisch/volkskundlich reale Pflanzennamen (Klettenwurzel, Ampferblätter, Schachtelhalm, Katzenminze, Weidenrinde sowie das seltene **Sternenkraut**).

### 2.3 Phasen-Abgrenzung (MVP vs. Vollversion)

| Bereich | MVP (Spielbarer Kern) | Ausbau (Beta / Vollversion) | Android-Native-Release |
| --- | --- | --- | --- |
| **Welt & Biome** | Höhle/Lager + Wald + Flussabschnitt (2.5D-Zonen) | Wiese, Straße, Grenzland, Jahreszeiten & Stürme | Performance-Tuning für Tablet-GPUs |
| **Mechaniken** | Joystick + Pfoten-Knopf + Ducken-Toggle, Jagen, Schwimmen (nasses Fell), 1v1-Kampf mit Ansagen, 5+1 Kräuter + Geruchsspur | *Run-and-Pause*-Straße, 3-Tage-Patrouillenzyklus, alle Wetterkrisen | Haptisches Feedback (Vibration bei Treffer/Sprung) |
| **Clan & Kampagne** | 1 Gefährte rekrutierbar, Einstiegs-Aufgaben 1–5 | Bis zu 5 Gefährten (Heilerin als einzige feste Rolle, Gespräche & flexible Clan-Aufgaben), 3 Junge + 3 Disziplinen + Mentor-Prüfung, 36 Aufgaben | Offline-Speicher, Backup/Export |
| **Speicherung & Build** | Web-Build (`localStorage`), Kreuz-Symbol (3 Clan-Slots) | Google-Flow-Artworks, Natur-SFX | Android-Wrapper (Capacitor) & Native-Storage |

---

## 3. Historische Diskussionspunkte *(alle entschieden)*

Alle offenen Fragen dieses Dokuments sind verbindlich geklärt (siehe Tabelle unten):
- ~~**F1.6 – Grafik-Pipeline / Asset-Stil in 2.5D**~~ → **Illustrierte 2D-Sprites** (erst Platzhalter, später **Google-Flow-Pipeline** wie in Beastfront)
- ~~**F1.7 – Audio & Atmosphäre**~~ → **Dezente Natur-SFX** (Wind, Fluss, Pfoten, Miauen/Fauchen)
- ~~**F1.8 – Referenz-Viewport / Tablet-Auflösung**~~ → **Android-Tablet `16:10`-Querformat** (z. B. `1280×800` CSS-px / `1920×1200`), skaliert auf `16:9` & `4:3`

---

## 4. Getroffene Entscheidungen

| ID | Thema | Entscheidung | Datum |
| --- | --- | --- | --- |
| F1.1 | Zielplattform | **Android-Tablet (Querformat, Touch-First)** | 2026-12-26 |
| F1.2 | Perspektive | **2.5D / Isometrische Ansicht** | 2026-12-26 |
| F1.3 | Entwicklungsumgebung | **Windows + VS Code** | 2026-12-26 |
| F1.4 | Technologie-Richtung | **Web-Stack zu Beginn**, architektonisch vorbereitet für spätere **Android-Native-Portierung (Capacitor)** | 2026-12-26 |
| F1.5 | Stil & Zielgruppe | **Leicht realistisch / Naturbuch-Stil** (angelehnt an *Warrior Cats*, auch für ältere Jugendliche) | 2026-12-26 |
| F1.6 | Grafik-Pipeline | **Illustrierte 2D-Sprites** im Naturbuch-Stil auf isometrischem Raster — anfangs Platzhalter, später via **Google-Flow-Pipeline** (analog zu Beastfront) | 2026-12-26 |
| F1.7 | Audio | **Dezente Natur-SFX** (Waldwind, Flussrauschen, Pfotenschritte, Miauen/Fauchen) | 2026-12-26 |
| F1.8 | Referenz-Viewport | **Android-Tablet `16:10`-Querformat** (z. B. `1280×800` CSS-px / `1920×1200`), skaliert sauber auf `16:9` und `4:3` | 2026-12-26 |
