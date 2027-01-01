[← Zurück zur Übersicht](./README.md) | **Status:** Abgeschlossen (Stand: 2026-12-27)

# 06 – Welt, Biome & Territorium

## 1. Ausgangsbasis

Die Spielwelt besteht aus **verbundenen 2.5D-isometrischen Biom-Zonen** (`F6.1`) mit kurzen, flüssigen Übergängen. Diese Struktur sorgt für starke Performance auf Android-Tablets, klare Orientierung und eine übersichtliche Geruchsspur-Navigation.

---

## 2. Detaillierte Aspekte & Festgelegtes Design

### 2.1 Verbundene Biom-Zonen (`F6.1`, `F6.2`)
- **Richtwert Zonengröße (`F6.2`)**: Kompakte 2.5D-Zonen von **`25×25` bis `40×40` isometrischen Tiles** — gut lesbar, schnell zu durchqueren und performant im WebGL-Rendering auf Tablets.

| Zone / Biom | Rolle im Spiel | Wichtige Elemente & Gefahren |
| --- | --- | --- |
| **Höhle & Lager** | Sichere Heimatbasis | Moosbett (Ausbau & Schlafen/Tagesende), Vorratsplatz, Trocknen/Fellpflege, Gefährten & Junge, Heilerin, Gespräche |
| **Wald** | Haupt-Jagd- & Sammelgebiet | Mäuse, Vögel, Klettenwurzel, Moos, Bäume/Unterholz (Deckung), Fuchs & Dachs |
| **Fluss & Ufer** | Schwimm- & Spezial-Ressourcen | Strömungen, rhythmisches Paddeln, Fische, Schachtelhalm, Weidenrinde, **Sternenkraut** *(sehr selten / nach Stürmen)*, Risiko **`nasses Fell`** |
| **Wiese & Lichtung** | Offenes Gebiet & Heilkräuter | Kaninchen, Ampferblätter, Katzenminze, wenig Deckung |
| **Straße & Grenzland** | Hohes Risiko & Patrouillenziel | *Run-and-Pause*-Straßenüberquerung, Fahrzeuge, Hund/Rivalen, Grenzmarkierungen |

- **Zonenübergänge**: Über klar markierte Pfade am Rand jeder Zone (Auslösung per Hinlaufen oder Pfoten-Knopf).
- **Geruchsspur über Zonen hinweg**: Ist im Nachschlagewerk ein Kraut gewählt, das in einer anderen Zone wächst, führt die **dünne, gelbe Linie** zunächst zum passenden Zonenübergang und danach weiter bis zur Pflanze.

### 2.2 Patrouillen & Territorium (`F6.3`)
- Das Territorium muss alle **3 Spieltage** **patrouilliert und gesichert** werden.
- **3 feste Grenzpunkte (`F6.3`)**: Auf der Patrouille werden 3 feste Grenzmarkierungen abgelaufen und über den Pfoten-Knopf erneuert (z. B. im Wald, an der Wiese und am Straßen-/Flussrand).
- **Konsequenz bei Vernachlässigung** (passend zum anspruchsvollen Survival-Stil): Werden Patrouillen versäumt, dringen häufiger Raubtiere (Dachs, Fuchs, Hund) oder Rivalen in innere Zonen ein und erschweren Jagd und Kräutersuche.

### 2.3 Jahreszeiten & Stürme (`F6.4`)
- **Fester Jahreszeiten-Zyklus**: Alle **10–13 Spieltage** wechselt die Jahreszeit (`Frühling → Sommer → Herbst → Winter`).
- **Sommer-Stürme**: Stürme treten **ausschließlich im Sommer** auf. Während eines Sturms **kann die Höhle nicht verlassen werden** — der Clan muss im Lager ausharren, auf Vorräte zurückgreifen und ggf. das Moosbett sichern/reparieren. Nach einem überstandenen Sturm besteht die Chance, dass seltenes **Sternenkraut** am Flussufer spawnt.
- **Winter**: Beute und Kräuter wachsen deutlich langsamer; Vorratsplanung wird überlebenswichtig.

### 2.4 Orientierung & Minikarte (`F6.5`)
- **Dezente Naturbuch-Minikarte** im Tablet-HUD (Pergament-Stil): Zeigt die verbundenen Biom-Zonen, den eigenen Standort sowie den aktuellen **Patrouillen-Status** der 3 Grenzpunkte.

---

## 3. Historische Diskussionspunkte *(alle entschieden)*

Alle offenen Fragen dieses Dokuments sind verbindlich geklärt (siehe Tabelle unten):
- ~~**F6.2 – Zonengröße**~~ → Kompakte 2.5D-Zonen (**`25×25` bis `40×40` isometrische Tiles**)
- ~~**F6.3 – Anzahl der Grenz-Markierungen**~~ → **3 feste Grenzpunkte** im 3-Tage-Zyklus
- ~~**F6.4 – Jahreszeiten-Zyklus**~~ → **Zyklus alle 10–13 Spieltage** (`Frühling → Sommer → Herbst → Winter`) + **Sommer-Stürme** (nur im Sommer; Höhle kann nicht verlassen werden)
- ~~**F6.5 – Minikarte / Orientierung**~~ → **Dezente Naturbuch-Minikarte** im Tablet-HUD (verbundene Zonen & Patrouillen-Status)

---

## 4. Getroffene Entscheidungen

| ID | Thema | Entscheidung | Datum |
| --- | --- | --- | --- |
| F6.1 | Weltstruktur | **Verbundene Biom-Zonen** (Höhle/Lager, Wald, Fluss, Wiese, Straße) mit kurzen Übergängen | 2026-12-26 |
| F6.2 | Zonengröße | Richtwert **`25×25` bis `40×40` isometrische Tiles** pro 2.5D-Zone | 2026-12-26 |
| F6.3 | Patrouille | **3 feste Grenzpunkte** ablaufen/markieren im **3-Tage-Zyklus** | 2026-12-26 |
| F6.4 | Jahreszeiten & Stürme | **Jahreszeiten-Zyklus alle 10–13 Spieltage** (`Frühling → Sommer → Herbst → Winter`) + **Stürme ausschließlich im Sommer** (währenddessen kann die Höhle nicht verlassen werden) | 2026-12-27 |
| F6.5 | Orientierung | **Dezente Naturbuch-Minikarte** im Tablet-HUD (verbundene Zonen & Patrouillen-Status) | 2026-12-26 |
