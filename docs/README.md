# Pfoten und Pfade — Projekt-Konzept & Spezifikation

*(2.5D-isometrisches Katzen-Clan-Survival-Spiel im Naturbuch-Stil für Android-Tablets)*

Dieses Verzeichnis ist die zentrale Diskussions- und Planungsbasis für die Entwicklung von **Pfoten und Pfade** — abgeleitet aus dem ursprünglichen Entwurf [clan_spiel_game_design_document.md](../../clan_spiel_game_design_document.md) und den gemeinsam getroffenen Design-Entscheidungen.
Dieses Dokument dient ausschließlich als Einstiegspunkt und Navigationsanker — alle fachlichen und technischen Details liegen in den verlinkten Einzel-Dokumenten.

---

## Übersicht der Detail-Dokumente

| Nr. | Dokument | Schwerpunkte | Status |
| --- | --- | --- | --- |
| 01 | [Vision, Setting & Plattform](./01-vision-und-setting.md) | Spielvision, Naturbuch-Stil (*Warrior Cats*-Atmosphäre), 2.5D-Isometrie, Android-Tablet (`16:10`), Google-Flow-Pipeline & MVP-Scope | Abgeschlossen |
| 02 | [Spielmechanik & Steuerung](./02-spielmechanik-und-steuerung.md) | Linker Joystick + rechter Pfoten-Knopf & Ducken-Toggle, Ausdauer, Schwimmen & Strömung, *Run-and-Pause*-Straße, Tag ohne Echtzeit-Timer, 3 Clan-Slots | Abgeschlossen |
| 03 | [Überleben, Medizin & Kräuter](./03-ueberleben-medizin-und-kraeuter.md) | 6 Heilkräuter (inkl. Sternenkraut), Tod & Wiederbelebung, 3/6-Tage-Krankheitstimer, bis zu 3 Beutestücke im Maul | Abgeschlossen |
| 04 | [Jagd- & Kampfsystem](./04-jagd-und-kampfsystem.md) | Anpirschen & Fangsprung (unendlich Versuche), Schere-Stein-Papier-1v1 mit Gegner-Ansagen (3-Treffer-Regel), Dachs/Fuchs/Hund | Abgeschlossen |
| 05 | [Clan-Verwaltung & Ausbildung](./05-clan-verwaltung-und-ausbildung.md) | 5 Gefährten (keine festen Rollen außer Heilerin, Gespräche, flexible Clan-Aufgaben), 1 Begleiter, 3 Junge (Alterung nach Tagen) & Mentor-Prüfung | Abgeschlossen |
| 06 | [Welt, Biome & Territorium](./06-welt-biome-und-territorium.md) | Verbundene 2.5D-Biom-Zonen (`25×25` bis `40×40`), 3 feste Grenzpunkte, Jahreszeiten-Zyklus (10–13 Tage), Sommer-Stürme & Naturbuch-Minikarte | Abgeschlossen |
| 07 | [Kampagne & Aufgaben](./07-kampagne-und-aufgaben.md) | Lineare Einstiegs-Kette (1–5), danach 2–3 Aufgaben parallel, thematische Belohnungen & vollständiger Katalog (36 Aufgaben) | Abgeschlossen |
| 08 | [Technische Architektur, UI & Roadmap](./08-technische-architektur-und-ui.md) | PixiJS v8 + React + TypeScript + Vite, Capacitor-Android-Port, Google-Flow-Asset-Pipeline, 16:10-Tablet-HUD & Roadmap | Abgeschlossen |

---

## Arbeitsweise mit dieser Dokumentation

1. **Gezielt diskutieren**: Jedes Thema besitzt ein eigenes Dokument mit Ausgangsbasis, festgelegtem Design und nummerierten Entscheidungen (z. B. `F1.1`, `F2.3`).
2. **Entscheidungen festhalten**: Alle Kernfragen aus den `/grill-me`-Runden sind in der Tabelle **Getroffene Entscheidungen** am Ende des jeweiligen Dokuments verbindlich protokolliert.
3. **Grundlage für die Umsetzung**: Alle Dokumente (`01` bis `08`) sind abgeschlossen und dienen direkt als verbindliche Spezifikation für den Projekt-Aufbau.

---

## Empfohlene Lesereihenfolge

1. **[01-vision-und-setting.md](./01-vision-und-setting.md)** — Ziel, Stil, Perspektive, Plattform, Asset-Pipeline und MVP-Grenze.
2. **[02-spielmechanik-und-steuerung.md](./02-spielmechanik-und-steuerung.md)** — Touch-Steuerung, Ducken-Toggle, Tageszyklus und Speicherverhalten.
3. **[03-ueberleben-medizin-und-kraeuter.md](./03-ueberleben-medizin-und-kraeuter.md)** — Survival-Schärfe, Tod/Wiederbelebung, Sternenkraut, Geruchsspur und Inventar.
4. **[04-jagd-und-kampfsystem.md](./04-jagd-und-kampfsystem.md)** — Jagd und Schere-Stein-Papier-1v1-Kampfregeln mit Gegner-Ansagen.
5. **[05-clan-verwaltung-und-ausbildung.md](./05-clan-verwaltung-und-ausbildung.md)** — Gefährten (Heilerin als einzige feste Rolle, Gespräche), flexible Clan-Aufgaben, Alterung der Jungen und Mentor-Prüfung.
6. **[06-welt-biome-und-territorium.md](./06-welt-biome-und-territorium.md)** — Biom-Zonen, Grenzpunkte, Jahreszeiten-Zyklus, Sommer-Stürme und Minikarte.
7. **[07-kampagne-und-aufgaben.md](./07-kampagne-und-aufgaben.md)** — Vollständiger Aufgaben-Katalog (36 Quests) inkl. thematischer Belohnungen.
8. **[08-technische-architektur-und-ui.md](./08-technische-architektur-und-ui.md)** — PixiJS v8, Capacitor-Brücke, 16:10-HUD-Layout, Git-Repo und Meilensteine.
