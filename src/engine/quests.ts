export type QuestTrigger =
  | 'collect_moss'
  | 'catch_prey'
  | 'meet_mentor'
  | 'enter_new_zone'
  | 'recruit_companion'
  | 'complete_patrol'
  | 'swim_river'
  | 'cross_river'
  | 'dry_wet_fur'
  | 'stealth_bypass'
  | 'defeat_fox'
  | 'cross_road'
  | 'defeat_badger'
  | 'defeat_dog'
  | 'harvest_herb_tracked'
  | 'assign_healer'
  | 'cure_scratch'
  | 'cure_deep_bite'
  | 'cure_bleeding'
  | 'cure_cold'
  | 'cure_pain'
  | 'survive_storm'
  | 'find_star_herb'
  | 'start_litter'
  | 'fed_streak_3'
  | 'train_hunt'
  | 'train_swim'
  | 'train_spar'
  | 'mentor_exam'
  | 'assign_task'
  | 'unlock_revive'
  | 'five_companions'
  | 'winter_stock'
  | 'survive_winter'
  | 'safe_borders'
  | 'full_camp';

export interface QuestDefinition {
  id: number;
  chapter: 1 | 2 | 3 | 4 | 5;
  title: string;
  goal: string;
  reward: string;
  trigger: QuestTrigger;
}

export interface QuestState {
  completedIds: number[];
  activeIds: number[];
  achievedTriggers?: QuestTrigger[];
}

export const QUEST_CATALOG: readonly QuestDefinition[] = [
  // Kapitel I – linear (1–5)
  { id: 1, chapter: 1, title: 'Moos sammeln', goal: 'Prüfe dein Moosbett oder sammle Moos im Wald.', reward: 'Moosbett Stufe 1', trigger: 'collect_moss' },
  { id: 2, chapter: 1, title: 'Erste Jagd', goal: 'Pirsche dich geduckt an eine Beute an und fange sie.', reward: '+1 Beute, Eintrag „Jagd“', trigger: 'catch_prey' },
  { id: 3, chapter: 1, title: 'Finde deine Mentorkatze', goal: 'Suche Silberstreif im Wald und sprich mit ihr.', reward: 'Mentorkatze & Clan-Wissen', trigger: 'meet_mentor' },
  { id: 4, chapter: 1, title: 'Erkundung', goal: 'Betritt eine neue Biom-Zone.', reward: 'Minikarte erweitert', trigger: 'enter_new_zone' },
  { id: 5, chapter: 1, title: 'Rudelwachstum', goal: 'Rekrutiere deinen ersten Gefährten.', reward: '1. Gefährte & Clan-Tafel', trigger: 'recruit_companion' },
  // Kapitel II – Territorium & Kampf (6–14)
  { id: 6, chapter: 2, title: 'Erste Grenzpatrouille', goal: 'Erneuere alle 3 Grenzpunkte an einem Tag.', reward: 'Patrouillen-Marker im HUD', trigger: 'complete_patrol' },
  { id: 7, chapter: 2, title: 'Uferläufer', goal: 'Betritt das Flusswasser.', reward: 'Eintrag „Schwimmen“', trigger: 'swim_river' },
  { id: 8, chapter: 2, title: 'Gegen die Strömung', goal: 'Paddle gegen die Flussströmung.', reward: 'Ufer-Erfahrung', trigger: 'cross_river' },
  { id: 9, chapter: 2, title: 'Trocken ins Lager', goal: 'Gleiche nasses Fell im Lager aus.', reward: 'Trockenplatz-Tipp', trigger: 'dry_wet_fur' },
  { id: 10, chapter: 2, title: 'Schleichender Schatten', goal: 'Schleiche im Unterholz an einem Raubtier vorbei.', reward: 'Wissen „Fährtenlesen“', trigger: 'stealth_bypass' },
  { id: 11, chapter: 2, title: 'Fuchs-Begegnung', goal: 'Vertreibe einen Fuchs im 1v1-Duell.', reward: 'Eintrag „Fuchs“', trigger: 'defeat_fox' },
  { id: 12, chapter: 2, title: 'Die laute Straße', goal: 'Erreiche das Grenzland hinter der Straße.', reward: 'Zugang Grenzland-Pfad', trigger: 'cross_road' },
  { id: 13, chapter: 2, title: 'Dachs im Unterholz', goal: 'Vertreibe einen Dachs im 1v1-Duell.', reward: 'Eintrag „Dachs“ & Ausbau „Lagerwache“', trigger: 'defeat_badger' },
  { id: 14, chapter: 2, title: 'Fremde Krallen', goal: 'Vertreibe den Hund im Grenzland.', reward: 'Eintrag „Hund“ & Vertrauen', trigger: 'defeat_dog' },
  // Kapitel III – Medizin & Krisen (15–23)
  { id: 15, chapter: 3, title: 'Heilkunde', goal: 'Folge der gelben Geruchsspur und ernte ein Kraut.', reward: 'Eintrag „Geruchsspur“', trigger: 'harvest_herb_tracked' },
  { id: 16, chapter: 3, title: 'Erste Heilerin', goal: 'Ernenne einen Gefährten zur Heilerin.', reward: 'Clan-Rolle „Heilerin“', trigger: 'assign_healer' },
  { id: 17, chapter: 3, title: 'Kratzer versorgen', goal: 'Heile einen Kratzer mit Ampferblättern.', reward: '+2 Ampferblätter', trigger: 'cure_scratch' },
  { id: 18, chapter: 3, title: 'Tiefe Wunden', goal: 'Behandle eine tiefe Bisswunde mit Klettenwurzel.', reward: 'Kräuterplatz Stufe 1', trigger: 'cure_deep_bite' },
  { id: 19, chapter: 3, title: 'Blutung stillen', goal: 'Behandle eine Blutung mit Schachtelhalm.', reward: '+2 Schachtelhalm', trigger: 'cure_bleeding' },
  { id: 20, chapter: 3, title: 'Fieber senken', goal: 'Kuriere eine Erkältung mit Katzenminze.', reward: 'Wissen „Fieberschutz“', trigger: 'cure_cold' },
  { id: 21, chapter: 3, title: 'Schmerzen lindern', goal: 'Lindere Schmerzen mit Weidenrinde.', reward: 'Kräuterplatz Stufe 2', trigger: 'cure_pain' },
  { id: 22, chapter: 3, title: 'Im Sturm bestehen', goal: 'Überstehe einen Sommer-Sturm in der Höhle.', reward: 'Wetterfestes Höhlendach', trigger: 'survive_storm' },
  { id: 23, chapter: 3, title: 'Seltener Glanz', goal: 'Finde das seltene Sternenkraut.', reward: 'Eintrag „Sternenkraut“', trigger: 'find_star_herb' },
  // Kapitel IV – Ausbildung & Lehre (24–30)
  { id: 24, chapter: 4, title: 'Neues Leben', goal: 'Ziehe deinen ersten Wurf (3 Junge) auf.', reward: 'Kinderstube in der Höhle', trigger: 'start_litter' },
  { id: 25, chapter: 4, title: 'Hungrige Mäuler', goal: 'Versorge den Clan 3 Tage ohne Hunger.', reward: 'Vorratsplatz Stufe 2', trigger: 'fed_streak_3' },
  { id: 26, chapter: 4, title: 'Die Geduld', goal: 'Schließe das Jagd-Training eines Jungen ab.', reward: 'Trainingserfolg Jagd', trigger: 'train_hunt' },
  { id: 27, chapter: 4, title: 'Mut im Wasser', goal: 'Schließe das Schwimm-Training eines Jungen ab.', reward: 'Trainingserfolg Schwimmen', trigger: 'train_swim' },
  { id: 28, chapter: 4, title: 'Ohne Krallen', goal: 'Bestehe ein krallenfreies 1v1-Übungsduell.', reward: 'Trainingserfolg Kampf', trigger: 'train_spar' },
  { id: 29, chapter: 4, title: 'Mentor-Prüfung', goal: 'Bestehe die Mentor-Prüfung für ein Junges.', reward: 'Erwachsenes Clanmitglied', trigger: 'mentor_exam' },
  { id: 30, chapter: 4, title: 'Erste eigene Aufgabe', goal: 'Weise einem Gefährten eine tägliche Aufgabe zu.', reward: 'Clan-Effizienz', trigger: 'assign_task' },
  // Kapitel V – Clan-Meisterschaft (31–36)
  { id: 31, chapter: 5, title: 'Wiederbelebung lernen', goal: 'Schalte den Wiederbelebungs-Skill bei der Heilerin frei.', reward: 'Lebensretter-Skill', trigger: 'unlock_revive' },
  { id: 32, chapter: 5, title: 'Wachsendes Rudel', goal: 'Rekrutiere alle 5 Gefährten.', reward: 'Maximale Clan-Stärke', trigger: 'five_companions' },
  { id: 33, chapter: 5, title: 'Wintervorräte', goal: 'Lagere mindestens 8 Beutestücke im Lager.', reward: 'Winterfestes Lager', trigger: 'winter_stock' },
  { id: 34, chapter: 5, title: 'Den Winter überstehen', goal: 'Überlebe einen kompletten Winter.', reward: 'Winter-Abzeichen', trigger: 'survive_winter' },
  { id: 35, chapter: 5, title: 'Sichere Grenzen', goal: 'Halte alle 3 Grenzen frisch markiert.', reward: 'Ruhige Grenzen', trigger: 'safe_borders' },
  { id: 36, chapter: 5, title: 'Heimat in voller Blüte', goal: 'Meistere alle Kapitel des Naturbuchs.', reward: 'Clan-Meisterschaft', trigger: 'full_camp' },
];

const CHAPTER_1_IDS = [1, 2, 3, 4, 5];

// One-time or hard-to-repeat milestone triggers in Chapters II–V that should
// retroactively complete once their quest becomes eligible (prevents soft-locks).
const MILESTONE_TRIGGERS = new Set<QuestTrigger>([
  'assign_healer',
  'unlock_revive',
  'start_litter',
  'train_hunt',
  'train_swim',
  'train_spar',
  'mentor_exam',
  'five_companions',
  'find_star_herb',
  'survive_storm',
  'survive_winter',
]);

function refillActiveQuests(
  completedIds: number[],
  achievedSet: ReadonlySet<QuestTrigger>,
  newlyCompleted: QuestDefinition[],
): { activeIds: number[]; completedIds: number[] } {
  const completedSet = new Set(completedIds);
  const nextCompleted = [...completedSet];

  // Strictly linear through Chapter I (1–5) per F7.1
  for (const id of CHAPTER_1_IDS) {
    if (!completedSet.has(id)) {
      return { activeIds: [id], completedIds: nextCompleted };
    }
  }

  // Chapters II–V: keep up to 3 parallel open quests, retroactively completing
  // any one-time milestone quests already satisfied earlier.
  const active: number[] = [];
  for (const q of QUEST_CATALOG) {
    if (q.chapter === 1 || completedSet.has(q.id)) continue;
    if (achievedSet.has(q.trigger)) {
      completedSet.add(q.id);
      nextCompleted.push(q.id);
      newlyCompleted.push(q);
      continue;
    }
    active.push(q.id);
    if (active.length >= 3) break;
  }
  return { activeIds: active, completedIds: nextCompleted };
}

export function createInitialQuestState(): QuestState {
  return {
    completedIds: [],
    activeIds: [1],
    achievedTriggers: [],
  };
}

export function getActiveQuests(state: QuestState): QuestDefinition[] {
  const seen = new Set<number>();
  const active: QuestDefinition[] = [];
  for (const id of state.activeIds) {
    if (seen.has(id)) continue;
    const def = QUEST_CATALOG.find((q) => q.id === id);
    if (def) {
      seen.add(id);
      active.push(def);
    }
  }
  return active;
}

export function advanceQuestsByTrigger(
  state: QuestState,
  trigger: QuestTrigger,
): { state: QuestState; newlyCompleted: QuestDefinition[] } {
  const newlyCompleted: QuestDefinition[] = [];
  const completedSet = new Set(state.completedIds);
  const completedIds = Array.from(completedSet);
  const achievedSet = new Set(state.achievedTriggers ?? []);
  let achievedChanged = false;

  for (const activeId of state.activeIds) {
    const def = QUEST_CATALOG.find((q) => q.id === activeId);
    if (def && def.trigger === trigger && !completedSet.has(def.id)) {
      completedIds.push(def.id);
      completedSet.add(def.id);
      newlyCompleted.push(def);
    }
  }

  // Record one-time Chapter II–V milestones fired before their quest enters activeIds
  // (never records or auto-completes linear Chapter I quests).
  if (newlyCompleted.length === 0 && MILESTONE_TRIGGERS.has(trigger) && !achievedSet.has(trigger)) {
    achievedSet.add(trigger);
    achievedChanged = true;
  }

  if (newlyCompleted.length === 0 && !achievedChanged) {
    return { state, newlyCompleted };
  }

  if (newlyCompleted.length === 0 && achievedChanged) {
    return {
      newlyCompleted,
      state: {
        ...state,
        achievedTriggers: Array.from(achievedSet),
      },
    };
  }

  const refilled = refillActiveQuests(completedIds, achievedSet, newlyCompleted);

  return {
    newlyCompleted,
    state: {
      completedIds: refilled.completedIds,
      activeIds: refilled.activeIds,
      achievedTriggers: Array.from(achievedSet),
    },
  };
}
