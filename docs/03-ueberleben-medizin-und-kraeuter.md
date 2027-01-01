[← Zurück zur Übersicht](./README.md) | **Status:** Abgeschlossen (Stand: 2026-12-27)

# 03 – Überleben, Medizin & Kräuter

## 1. Ausgangsbasis

**Pfoten und Pfade** verfolgt ein **anspruchsvolles Survival-Balancing** (`F3.1`): Ressourcenknappheit, nasses Fell, Verletzungen, Krankheiten und mangelnde Versorgung führen zu **echter Gefahr** bis hin zum **Verlust von Clanmitgliedern** oder zum Neustart des Spiels.

---

## 2. Detaillierte Aspekte & Festgelegtes Design

### 2.1 Schwimmen, nasses Fell & Unterkühlung
- Jeder Aufenthalt im Wasser setzt den Zustand **`nasses Fell`**.
- **Folge nach Rückkehr ins Lager**: Eine nasse Katze verbraucht zwingend **ein Beutestück** *oder* **kräftigende Kräuter** (alternativ: **Trocknen am Moosbett / Fellpflege**, falls ausreichend Zeit und Wärme vorhanden sind).
- **Ohne Ausgleich**: Der Status eskaliert über **Unterkühlung → Erkältung/Schwäche** (niedrigere maximale Ausdauer, Husten, Fieber).

### 2.2 Medizinisches Nachschlagewerk (Heilzeile) & Geruchsspur
In der **Kräuterübersicht (Heilzeile)** werden für jede Pflanze angezeigt:
1. **Name & Illustration** der Pflanze (im Naturbuch-Stil).
2. **Heilwirkung / Einsatzgebiet** (klare Zuordnung zu Symptomen).
3. **Fundort** (Biom, z. B. *Wald*, *Flussufer*, *Wiese*).

**Geruchsspur-Mechanik**:
- Wird eine Pflanze im Nachschlagewerk ausgewählt, erscheint auf dem Boden der 2.5D-Welt eine **dünne, gelbe Linie**, die als visuelle **Geruchsspur** direkt zum nächsten Fundort (bzw. zum passenden Zonenübergang) führt.
- Vor Ort wird die Pflanze über den **Pfoten-Knopf** geerntet.

### 2.3 Kräuterkatalog (5 + 1 seltenes Kraut, `F3.4`)

| Kraut | Heilwirkung / Einsatzgebiet | Fundort / Biom |
| :--- | :--- | :--- |
| **Klettenwurzel** | Heilt tiefe Bisswunden und Infektionen | Wald / Waldrand |
| **Ampferblätter** | Behandelt oberflächliche Kratzer und Schürfwunden | Wiese / Lichtung |
| **Schachtelhalm** | Stoppt Blutungen und stärkt schwache Glieder | Flussufer / Feuchtgebiet |
| **Katzenminze** | Senkt Fieber und lindert Husten | Wiese / nahe Straße *(seltener)* |
| **Weidenrinde** | Lindert Schmerzen bei Verletzungen | Flussufer / Weidenhain |
| **Sternenkraut** *(selten)* | **Wiederbelebung einer gefallenen Katze** (bei der Heilerin) | Flussufer *(sehr selten / nach Sommer-Stürmen)* |

### 2.4 Inventar & Maul-Limit (`F3.3`)
- **Kräuter-Inventar**: **Unbegrenzt** — gesammelte Kräuter lassen sich auf Ausflügen ohne künstliches Limit mitnehmen.
- **Beute-Limit (Maul)**: Limit von **bis zu 3 Beutestücken** gleichzeitig im Maul. Jedes gefangene Tier zählt als **1 Beutestück** (Details siehe [04-jagd-und-kampfsystem.md](./04-jagd-und-kampfsystem.md)). Ist das Maul voll, muss die Katze ins Lager zurückkehren und ablegen.

### 2.5 Anspruchsvolle Survival-Konsequenzen, Timer & Wiederbelebung (`F3.1`, `F3.2`, `F3.5`)
- **Hunger / Vorräte**: Clanmitglieder (Spielerkatze, Gefährten, Junge) verbrauchen täglich Beute. Leere Vorräte senken Energie und Moral und führen zu Schwäche/Krankheit.
- **Krankheits- & Wund-Timer (`F3.5`)**:
  - **Tag 1–2**: Leichte Beeinträchtigung (reduzierte Ausdauer/Tempo, noch gut behandelbar).
  - **Ab Tag 3 (unbehandelt)**: Eskalation zu **schwerem Zustand** (starke Ausdauer-/Kampfeinbuße, Infektion/Fieber).
  - **Ab Tag 6 (unbehandelt)**: **Tödlich**.
- **Verlust von Clanmitgliedern**: Gefährten oder Junge können sterben, wenn sie unbehandelt oder ohne Nahrung bleiben.
- **Tod & Wiederbelebung der Spielerkatze (`F3.2`)**:
  - Stirbt die Hauptkatze, kann sie **wiederbelebt** werden, **falls** entweder:
    1. im Clan eine Katze mit dem erlernten **Wiederbelebungs-Skill** beheimatet ist, **oder**
    2. die **Heilerin** das seltene Kraut **Sternenkraut** besitzt (wird dabei verbraucht).
  - Ist **keine** dieser beiden Bedingungen erfüllt, ist der Lauf beendet und das Spiel muss **neu gestartet** werden (kein Zurückspulen über den Clan-Slot, siehe `F2.4`).

---

## 3. Historische Diskussionspunkte *(alle entschieden)*

Alle offenen Fragen dieses Dokuments sind verbindlich geklärt (siehe Tabelle unten):
- ~~**F3.2 – Game-Over-Regel für die Spielerkatze**~~ → **Wiederbelebung** nur über Clan-Katze mit **Wiederbelebungs-Skill** oder **Sternenkraut** bei der Heilerin — sonst **Neustart**
- ~~**F3.3 – Inventar- & Maul-Kapazität**~~ → **Unbegrenztes Kräuter-Inventar**, aber **Maul-Limit von bis zu 3 Beutestücken**
- ~~**F3.4 – Kräuterkatalog & Wiederbelebungspflanze**~~ → Die 5 bestehenden Kräuter + **6. seltenes Kraut „Sternenkraut“** (sehr selten am Flussufer / nach Sommer-Stürmen)
- ~~**F3.5 – Krankheits-Timer**~~ → Unbehandelte Wunden/Krankheiten nach **3 Tagen schwer**, nach **6 Tagen tödlich**

---

## 4. Getroffene Entscheidungen

| ID | Thema | Entscheidung | Datum |
| --- | --- | --- | --- |
| F3.1 | Survival-Schärfe | **Anspruchsvolles Survival** (echte Gefahr von Hunger, Krankheit und Verlust von Clanmitgliedern) | 2026-12-26 |
| F3.2 | Tod & Wiederbelebung | Stirbt die Hauptkatze, **Wiederbelebung** nur möglich bei Clan-Katze mit **Wiederbelebungs-Skill** oder **Sternenkraut** bei der Heilerin — sonst **Neustart** | 2026-12-26 |
| F3.3 | Inventar unterwegs | **Unbegrenztes Kräuter-Inventar**, aber **Maul-Limit von bis zu 3 Beutestücken** gleichzeitig | 2026-12-27 |
| F3.4 | Wiederbelebungs-Kraut | **6. seltenes Kraut „Sternenkraut“** (sehr selten am Flussufer / nach Sommer-Stürmen), zusätzlich zu den 5 Standard-Kräutern | 2026-12-27 |
| F3.5 | Krankheits-Timer | Unbehandelte Wunden/Krankheiten eskalieren nach **3 Spieltagen zu schwer** und sind nach **6 Spieltagen tödlich** | 2026-12-26 |
