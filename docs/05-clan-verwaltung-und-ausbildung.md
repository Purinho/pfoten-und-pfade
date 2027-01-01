[← Zurück zur Übersicht](./README.md) | **Status:** Abgeschlossen (Stand: 2026-12-27)

# 05 – Clan-Verwaltung & Ausbildung

## 1. Ausgangsbasis

Ein eigener Clan ist das Herzstück von **Pfoten und Pfade**: Aus einer einzelnen Katze in einer Höhle wächst ein lebendiges Rudel mit bis zu **5 Gefährten** und eigenem **Nachwuchs** heran.

---

## 2. Detaillierte Aspekte & Festgelegtes Design

### 2.1 Rekrutierung & Rolle der Gefährten (`F5.1`, `F5.2`, `F5.3`, `F5.4`, `F5.6`)
- Bis zu **5 Gefährten** können in den Clan aufgenommen werden.
- **Rekrutierung (`F5.3`)**: Durch eine kleine **Vertrauens-Hilfe** in den Biom-Zonen (z. B. einem Streuner Beute bringen oder eine Wunde mit dem passenden Kraut heilen).
- **Rollen & Heilerin (`F5.2`)**: Gefährten haben **keine festen Aufgaben oder Spezialisierungs-Rollen** (kein *Fährtenleser*, *Wächter*, *Jäger* o. Ä.).
  - **Ausnahme — Heilerin**: Es gibt eine **Heilerin** im Clan *(zuständig für Heilung, Einsatz von **Sternenkraut** und den **Wiederbelebungs-Skill**, siehe `F3.2`)*.
  - Alle anderen Gefährten bleiben flexibel ohne feste Rolle.
- **Gespräche mit Gefährten (`F5.6`)**: Mit Gefährten kann direkt **gesprochen** werden (über den Pfoten-Knopf im Lager sowie unterwegs mit dem Begleiter) — für Dialoge, Clan-Atmosphäre und hilfreiche Hinweise zu Zustand, Vorräten, Wetter oder Umgebung.
- **Sichtbarkeit im Lager**: Alle rekrutierten Gefährten und Jungen sind im Höhlen-/Lager-Bereich sichtbar und zeigen ihren Zustand (gesund, hungrig, nass, krank, ruhend).
- **Tägliche Clan-Aufgaben (`F5.4`)**: Erwachsene Gefährten im Lager können **pro Tag einer Clan-Aufgabe** zugewiesen werden (z. B. *Jagen*, *Kräuter sammeln*, *Lagerwache*). Die Auswertung erfolgt beim Tageswechsel und trägt ein **kleines Verletzungsrisiko**.
- **Aktiver Begleiter unterwegs (`F5.1`)**: Bis zu **1 Gefährte** kann auf **Patrouille oder Jagd** mitgenommen werden.
  - Er läuft sichtbar in der 2.5D-Welt mit.
  - **Wichtig für das Kampf-Prinzip**: In 1-gegen-1-Duellen kämpft er **nicht** direkt mit (strikte 1v1-Regel). Er unterstützt stattdessen passiv durch Warnungen, Trage-Unterstützung und Gespräche.

### 2.2 Nachwuchs (Junge) & Alterung (`F5.5`)
- Pro Wurf können bis zu **3 Junge** großgezogen werden.
- Junge verbrauchen Nahrung und sind empfindlicher gegen Kälte, Hunger und Krankheiten — das erhöht die Spannung im anspruchsvollen Survival-Modus.
- **Feste Alterung (`F5.5`)**: Junge **altern fest nach `X` Spieltagen** und können ihre drei Ausbildungsdisziplinen sowie die Mentor-Prüfung **erst ab Tag `Y`** ablegen.

### 2.3 Ausbildung der Jungen (3 Disziplinen + Mentor-Prüfung)
Bevor ein Junges erwachsen wird, muss es (ab Tag `Y`) in drei Disziplinen geschult werden:
1. **Jagd** (Anpirschen & Fangsprung üben)
2. **Schwimmen** (Rhythmisches Paddeln & Strömung meistern)
3. **Krallenfreier Kampf** (1v1-Übungsduell mit Gegner-Ansagen, ohne Verletzungsrisiko — siehe `F4.2`)

**Abschluss**:
- Nach allen drei Disziplinen folgt die **Mentor-Prüfung**.
- Bei Erfolg wird das Junge zum vollwertigen Clanmitglied, kann flexibel im Clan mithelfen und eigene **tägliche Clan-Aufgaben** übernehmen.

---

## 3. Historische Diskussionspunkte *(alle entschieden)*

Alle offenen Fragen dieses Dokuments sind verbindlich geklärt (siehe Tabelle unten):
- ~~**F5.2 – Rollen / Spezialisierungen**~~ → Gefährten haben **keine festen Aufgaben/Rollen** (kein *Fährtenleser*, *Wächter* o. Ä.) — einzige feste Rolle im Clan ist die **Heilerin**
- ~~**F5.3 – Rekrutierungsbedingungen**~~ → Kleine **Vertrauens-Hilfe** in der Welt (z. B. Beute bringen oder Wunde heilen)
- ~~**F5.4 – Automatisierte Clan-Aufgaben**~~ → Erwachsene Gefährten im Lager **täglich einer Clan-Aufgabe zuweisbar** (*Jagen*, *Kräuter sammeln*, *Lagerwache*) mit **kleinem Verletzungsrisiko**
- ~~**F5.5 – Wachstum der Jungen**~~ → Junge **altern fest nach `X` Spieltagen**; Prüfungen erst **ab Tag `Y`**

---

## 4. Getroffene Entscheidungen

| ID | Thema | Entscheidung | Datum |
| --- | --- | --- | --- |
| F5.1 | Rolle von Gefährten & Jungen | **Im Lager sichtbar** + **bis zu 1 Gefährte** auf Patrouille/Jagd (**kämpft nicht im 1v1 mit**) | 2026-12-26 |
| F5.2 | Rollen & Heilerin | Gefährten haben **keine festen Aufgaben/Rollen** (kein *Fährtenleser*, *Wächter* o. Ä.) — einzige feste Rolle im Clan ist die **Heilerin** (inkl. Wiederbelebung/Sternenkraut) | 2026-12-27 |
| F5.3 | Rekrutierung | Durch kleine **Vertrauens-Hilfe** (z. B. Beute bringen oder Wunde heilen) | 2026-12-26 |
| F5.4 | Tägliche Clan-Aufgaben | Erwachsene Gefährten können **pro Tag einer Aufgabe zugewiesen** werden (*Jagen*, *Kräuter*, *Lagerwache*) mit **kleinem Verletzungsrisiko** | 2026-12-26 |
| F5.5 | Alterung der Jungen | Junge **altern fest nach `X` Spieltagen**; Disziplinen & Mentor-Prüfung erst **ab Tag `Y`** | 2026-12-26 |
| F5.6 | Gespräche mit Gefährten | Mit Gefährten kann im Lager und unterwegs direkt **gesprochen** werden (Dialog-Interaktion über den Pfoten-Knopf) | 2026-12-27 |
