[← Zurück zur Übersicht](./README.md) | **Status:** Abgeschlossen (Stand: 2026-12-27)

# 04 – Jagd- & Kampfsystem

## 1. Ausgangsbasis

Jagd und Kampf bilden das zentrale Risiko-Belohnungs-System außerhalb des Lagers. Die **Jagd** läuft flüssig in Echtzeit (Anpirschen + Fangsprung), während **Kämpfe** gegen Raubtiere oder Rivalen als **strikte 1-gegen-1-Turn-Duelle** mit **Schere-Stein-Papier-Prinzip und Gegner-Ansagen** ausgetragen werden.

---

## 2. Detaillierte Aspekte & Festgelegtes Design

### 2.1 Jagd (Anpirschen in Echtzeit, `F4.3`, `F4.4`, `F4.5`)
1. **Beute entdecken**: Beutetiere (z. B. Mäuse, Vögel, Kaninchen, Fische am Ufer) besitzen ein **Sicht- und Gehörfeld** *(bewusst ohne Windrichtung, `F4.4`)*.
2. **Anpirschen**: Über den **Ducken-Toggle-Button** (`F2.2`) arbeitet sich die Katze geduckt an die Beute heran, ohne deren **Flucht-/Aufschreck-Balken** zu füllen.
3. **Fangsprung**: Sobald die Katze in Sprungreichweite ist, leuchtet der **Pfoten-Knopf** auf — Drücken löst den gezielten Fangsprung aus.
4. **Erfolg/Fehlschlag & Beutewert (`F4.3`)**:
   - Jedes gefangene Beutetier zählt einheitlich als **1 Beutestück** (Maul-Limit unterwegs: **bis zu 3 Beutestücke** gleichzeitig, siehe `F3.3`).
   - **Unendlich viele Versuche (`F4.5`)**: Man hat **unendlich viele Versuche**, um Beute zu fangen — ein fehlgeschlagener Fangsprung kostet ggf. Ausdauer oder verscheucht das einzelne Tier, es gibt jedoch kein Versuchs-Limit.

### 2.2 Rundenbasierte 1-gegen-1-Kämpfe (`F4.1`)
- **Prinzip**: Strikte **1-gegen-1-Duelle** — es kämpft immer nur ein Gegner gleichzeitig (auch wenn ein Gefährte als Begleiter dabei ist, greift er nicht direkt ins Duell ein, siehe [05-clan-verwaltung-und-ausbildung.md](./05-clan-verwaltung-und-ausbildung.md)).
- **Schere-Stein-Papier mit gegnerischen Ansagen (Telegraphing, `F4.1`)**:
  - Vor jedem Zug zeigt der Gegner durch Pose/Symbol seine bevorstehende Aktion sichtbar an:
    - **Starker Schlag / Ausholen** (z. B. Dachs holt mit der Pranke aus) → **Ausweichen** verhindert den Treffer und kontert.
    - **Deckung / Geduckte Haltung** → **Durchbruch / Sprungangriff** bricht die Deckung auf.
    - **Schneller Schnapper / Hieb** → **Gegenhieb / Prankenhieb** stoppt den Angriff.
  - Zusätzlich berücksichtigt das Duell den **Energie-/Ausdauerhaushalt** (z. B. Luft holen / verschnaufen bei niedriger Energie).
- **Sieg / Niederlage (3-Treffer-Regel)**:
  - **3 erfolgreiche Treffer** vertreiben den Feind.
  - **3 erlittene Verletzungen** erzwingen den Rückzug (und hinterlassen je nach Gegner Kratzer, Blutungen oder tiefe Bisswunden → passendes Kraut nötig!).

### 2.3 Krallenfreier Kampf (`F4.2`)
- Die Ausbildung der Jungen nutzt exakt **dieselbe 1v1-Kampf-UI inklusive Gegner-Ansagen**, jedoch als **sanftes Übungsduell ohne Verletzungsrisiko**.

### 2.4 Raubtiere & Rivalen
- **Gegner-Arten**: **Dachs**, **Fuchs**, **Hund** (sowie rivalisierende Katzen bei Grenzkonflikten).
- Alle Raubtiere streifen in bestimmten Zonen umher und können **entweder im 1v1-Kampf vertrieben oder leise umgangen** werden.

| Gegner | Typisches Verhalten | Typische Wunde bei Niederlage / Treffer | Empfohlenes Kraut |
| :--- | :--- | :--- | :--- |
| **Fuchs** | Schnell, viele Finten/Schnapper | Kratzer / Bisswunde | Ampferblätter / Klettenwurzel |
| **Dachs** | Schwerfällig, telegrafierte harte Schläge | Tiefe Bisswunde / Infektionsrisiko | Klettenwurzel |
| **Hund** | Hoher Druck, lautes Bellen (schreckt Beute auf) | Blutung / starke Schmerzen | Schachtelhalm / Weidenrinde |

---

## 3. Historische Diskussionspunkte *(alle entschieden)*

Alle offenen Fragen dieses Dokuments sind verbindlich geklärt (siehe Tabelle unten):
- ~~**F4.1 – Konkrete Kampfaktionen**~~ → **Schere-Stein-Papier-Prinzip mit gegnerischen Ansagen** (Telegraphing, z. B. Ausholen → Ausweichen)
- ~~**F4.2 – Krallenfreier Kampf**~~ → **Dieselbe 1v1-Kampf-UI** inkl. Ansagen, aber **ohne Verletzungsrisiko**
- ~~**F4.3 – Beutearten & Nährwert**~~ → **Jedes gefangene Beutetier = 1 Beutestück** (Maul-Limit bis zu 3 Stück)
- ~~**F4.4 – Windrichtung bei der Jagd**~~ → **Ohne Windrichtung** — Sichtkegel & Geräusch genügen

---

## 4. Getroffene Entscheidungen

| ID | Thema | Entscheidung | Datum |
| --- | --- | --- | --- |
| F4.1 | 1v1-Kampfprinzip | **Schere-Stein-Papier-Prinzip mit gegnerischen Ansagen (Telegraphing)** unter 3-Treffer-Regel & Energieverbrauch | 2026-12-26 |
| F4.2 | Krallenfreier Kampf | Nutzt **dieselbe 1v1-Kampf-UI** (inkl. Ansagen), jedoch **ohne Verletzungsrisiko** | 2026-12-26 |
| F4.3 | Beute-Nährwert | Jedes gefangene Beutetier zählt einheitlich als **1 Beutestück** (Maul-Limit bis zu 3 Stück) | 2026-12-27 |
| F4.4 | Jagd-Sinne | **Sichtkegel & Geräusch** (ohne Windrichtung) | 2026-12-26 |
| F4.5 | Jagd-Versuche | **Unendlich viele Versuche**, um Beute zu fangen (kein Versuchs-Limit) | 2026-12-27 |
