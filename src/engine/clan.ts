import { type HerbId, getHerbDefinition } from './herbs';
import type { Season, ZoneId } from './types';

const FORAGEABLE_HERBS: readonly HerbId[] = [
  'burdock',
  'sorrel',
  'horsetail',
  'catmint',
  'willow_bark',
];

export type DailyTask = 'rest' | 'hunt' | 'herbs' | 'guard';

export interface Companion {
  id: string;
  name: string;
  coatColor: number;
  isHealer: boolean;
  hasReviveSkill: boolean;
  dailyTask: DailyTask;
  isFollowing: boolean;
  injured: boolean;
  dialogueLines: readonly string[];
}

export interface Kit {
  id: string;
  name: string;
  ageDays: number;
  trainedHunt: boolean;
  trainedSwim: boolean;
  trainedSpar: boolean;
  graduated: boolean;
}

export interface StrayEncounter {
  id: string;
  name: string;
  zoneId: ZoneId;
  col: number;
  row: number;
  coatColor: number;
  requirement: 'prey' | 'herb' | 'talk';
  requiredHerbId?: HerbId;
  recruited: boolean;
  isMentor?: boolean;
  talkedTo?: boolean;
  promptText: string;
  thankText: string;
}

export interface ClanState {
  companions: Companion[];
  kits: Kit[];
  mentorMet: boolean;
  strays: StrayEncounter[];
  campUpgrades: {
    mossBedLevel: number;
    preyPileLevel: number;
    herbStoreLevel: number;
  };
}

export const MAX_COMPANIONS = 5;
export const MAX_KITS = 3;
export const KIT_TRAINING_AGE_DAYS = 3;

export const DAILY_TASK_LABELS: Record<DailyTask, string> = {
  rest: 'Ruhen',
  hunt: 'Jagen',
  herbs: 'Kräuter',
  guard: 'Lagerwache',
};

export function createInitialClanState(): ClanState {
  return {
    companions: [],
    kits: [],
    mentorMet: false,
    strays: [
      {
        id: 'mentor_silberstreif',
        name: 'Silberstreif',
        zoneId: 'forest',
        col: 12,
        row: 15,
        coatColor: 0x9fa5a8,
        requirement: 'talk',
        recruited: false,
        isMentor: true,
        talkedTo: false,
        promptText: 'Sprich mit deiner Mentorkatze Silberstreif.',
        thankText:
          'Silberstreif: „Du hast den Weg gefunden! Halte deine Sinne scharf, folge den Pfaden und achte auf deine Gefährten.“',
      },
      {
        id: 'stray_nebelpfote',
        name: 'Nebelpfote',
        zoneId: 'forest',
        col: 19,
        row: 17,
        coatColor: 0x8f98a1,
        requirement: 'prey',
        recruited: false,
        promptText: 'Nebelpfote hat Hunger (1 Beute aus dem Maul nötig).',
        thankText: 'Nebelpfote schließt sich voller Vertrauen deinem Clan an!',
      },
      {
        id: 'stray_birkenschweif',
        name: 'Birkenschweif',
        zoneId: 'meadow',
        col: 13,
        row: 15,
        coatColor: 0xcbb692,
        requirement: 'herb',
        requiredHerbId: 'sorrel',
        recruited: false,
        promptText: 'Birkenschweif hat einen Kratzer (1× Ampferblätter nötig).',
        thankText: 'Dank der Ampferblätter schließt sich Birkenschweif deinem Clan an!',
      },
      {
        id: 'stray_schilfherz',
        name: 'Schilfherz',
        zoneId: 'river',
        col: 12,
        row: 20,
        coatColor: 0x8f765a,
        requirement: 'herb',
        requiredHerbId: 'horsetail',
        recruited: false,
        promptText: 'Schilfherz ist geschwächt (1× Schachtelhalm nötig).',
        thankText: 'Schilfherz dankt dir für den Schachtelhalm und kommt mit ins Lager!',
      },
      {
        id: 'stray_felskrall',
        name: 'Felskrall',
        zoneId: 'road',
        col: 22,
        row: 13,
        coatColor: 0x625f5c,
        requirement: 'prey',
        recruited: false,
        promptText: 'Felskrall teilt das Grenzland (1 Beute aus dem Maul nötig).',
        thankText: 'Felskrall nimmt die Beute an und verstärkt ab sofort dein Rudel!',
      },
      {
        id: 'stray_eichenfell',
        name: 'Eichenfell',
        zoneId: 'forest',
        col: 15,
        row: 23,
        coatColor: 0x7d5333,
        requirement: 'herb',
        requiredHerbId: 'burdock',
        recruited: false,
        promptText: 'Eichenfell hat eine Bisswunde (1× Klettenwurzel nötig).',
        thankText: 'Eichenfell ist geheilt und tritt deinem Clan bei!',
      },
    ],
    campUpgrades: {
      mossBedLevel: 1,
      preyPileLevel: 1,
      herbStoreLevel: 1,
    },
  };
}

export function meetMentor(clan: ClanState): ClanState {
  return {
    ...clan,
    mentorMet: true,
    strays: clan.strays.map((s) => (s.isMentor ? { ...s, talkedTo: true } : s)),
  };
}

const COMPANION_PERSONALITY_LINES: Readonly<Record<string, readonly string[]>> = {
  stray_nebelpfote: [
    '„Die Spuren im Moos verraten viel — schau genau hin.“',
    '„Im Wald sind die Mäuse heute besonders wachsam.“',
    '„Lass uns bald wieder gemeinsam auf Pirsch gehen.“',
    '„Eine Heilerin gibt uns allen Sicherheit, besonders bei schweren Wunden.“',
  ],
  stray_birkenschweif: [
    '„Auf der Lichtung riecht die Luft heute wunderbar nach Ampfer.“',
    '„Geduld fängt mehr Beute als hastige Sprünge.“',
    '„Denk an die Grenzmarkierungen — alle drei Tage müssen wir patrouillieren.“',
    '„Ein warmes Moosbett nach langem Lauf tut wirklich gut.“',
  ],
  stray_schilfherz: [
    '„Der Fluss singt heute lauter als sonst — bleib nah am Ufer.“',
    '„Nach dem Schwimmen sollten wir uns im Lager gründlich trocknen.“',
    '„Schachtelhalm wächst fast immer dort, wo das Ufer feucht ist.“',
    '„Gemeinsam ist keine Strömung zu stark für unseren Clan.“',
  ],
  stray_felskrall: [
    '„Das Grenzland ist rau, aber wir halten zusammen.“',
    '„Vor einem Raubtier hilft ein kühler Kopf mehr als blinde Wut.“',
    '„Bei der Straße erst schauen, dann sprinten — niemals zögern!“',
    '„Ich halte gern ein Auge auf unsere Grenzen.“',
  ],
  stray_eichenfell: [
    '„Unter den alten Eichen findet sich fast immer Klettenwurzel.“',
    '„Ein voller Vorratsplatz macht den ganzen Clan ruhiger.“',
    '„Wenn die Jungen wachsen, wird das Lager erst richtig lebendig.“',
    '„Gut, dass wir endlich ein sicheres Zuhause haben.“',
  ],
};

export function recruitStray(
  clan: ClanState,
  strayId: string,
): { clan: ClanState; recruited: Companion | null } {
  const stray = clan.strays.find((s) => s.id === strayId);
  if (!stray || stray.isMentor || stray.recruited) {
    return { clan, recruited: null };
  }
  const recruitedStrayCount = clan.strays.filter((s) => s.recruited).length;
  if (recruitedStrayCount >= MAX_COMPANIONS) {
    return { clan, recruited: null };
  }

  const companion: Companion = {
    id: `comp_${stray.id}`,
    name: stray.name,
    coatColor: stray.coatColor,
    isHealer: false,
    hasReviveSkill: false,
    dailyTask: 'rest',
    isFollowing: false,
    injured: false,
    dialogueLines: COMPANION_PERSONALITY_LINES[stray.id] ?? [
      '„Schön, Teil des Clans zu sein.“',
      '„Im Wald sind die Mäuse heute besonders wachsam.“',
      '„Denk an die Grenzmarkierungen — alle drei Tage müssen wir patrouillieren.“',
      '„Eine Heilerin gibt uns allen Sicherheit, besonders bei schweren Wunden.“',
    ],
  };

  return {
    recruited: companion,
    clan: {
      ...clan,
      companions: [...clan.companions, companion],
      strays: clan.strays.map((s) => (s.id === strayId ? { ...s, recruited: true } : s)),
    },
  };
}

export function assignHealer(clan: ClanState, companionId: string): ClanState {
  const target = clan.companions.find((c) => c.id === companionId);
  if (!target) {
    return clan;
  }
  const alreadySoleHealer =
    target.isHealer && clan.companions.every((c) => (c.id === companionId ? c.isHealer : !c.isHealer));
  if (alreadySoleHealer) {
    return clan;
  }
  const hasRevive = clan.companions.some((c) => c.hasReviveSkill);
  return {
    ...clan,
    companions: clan.companions.map((c) => ({
      ...c,
      isHealer: c.id === companionId,
      hasReviveSkill: c.id === companionId ? hasRevive : false,
    })),
  };
}

export function unlockHealerReviveSkill(clan: ClanState): ClanState {
  const healer = clan.companions.find((c) => c.isHealer);
  if (!healer || healer.hasReviveSkill) {
    return clan;
  }
  return {
    ...clan,
    companions: clan.companions.map((c) =>
      c.id === healer.id ? { ...c, hasReviveSkill: true } : c,
    ),
  };
}

export function setCompanionTask(
  clan: ClanState,
  companionId: string,
  dailyTask: DailyTask,
): ClanState {
  const target = clan.companions.find((c) => c.id === companionId);
  if (!target || target.dailyTask === dailyTask) {
    return clan;
  }
  return {
    ...clan,
    companions: clan.companions.map((c) =>
      c.id === companionId ? { ...c, dailyTask } : c,
    ),
  };
}

export function toggleCompanionFollower(
  clan: ClanState,
  companionId: string,
): ClanState {
  const target = clan.companions.find((c) => c.id === companionId);
  if (!target) {
    return clan;
  }
  const willFollow = !target.isFollowing;
  return {
    ...clan,
    companions: clan.companions.map((c) => ({
      ...c,
      isFollowing: c.id === companionId ? willFollow : false,
    })),
  };
}

export function startKitLitter(clan: ClanState): ClanState {
  if (clan.companions.length < 1 || clan.kits.length > 0) {
    return clan;
  }
  const kits: Kit[] = [
    { id: 'kit_1', name: 'Moospfote', ageDays: 1, trainedHunt: false, trainedSwim: false, trainedSpar: false, graduated: false },
    { id: 'kit_2', name: 'Farnpfote', ageDays: 1, trainedHunt: false, trainedSwim: false, trainedSpar: false, graduated: false },
    { id: 'kit_3', name: 'Bachpfote', ageDays: 1, trainedHunt: false, trainedSwim: false, trainedSpar: false, graduated: false },
  ];
  return { ...clan, kits };
}

export function trainKitDiscipline(
  clan: ClanState,
  kitId: string,
  discipline: 'hunt' | 'swim' | 'spar',
): { clan: ClanState; ok: boolean } {
  const kit = clan.kits.find((k) => k.id === kitId);
  if (!kit || kit.graduated || kit.ageDays < KIT_TRAINING_AGE_DAYS) {
    return { clan, ok: false };
  }
  const alreadyTrained =
    (discipline === 'hunt' && kit.trainedHunt) ||
    (discipline === 'swim' && kit.trainedSwim) ||
    (discipline === 'spar' && kit.trainedSpar);
  if (alreadyTrained) {
    return { clan, ok: false };
  }
  return {
    ok: true,
    clan: {
      ...clan,
      kits: clan.kits.map((k) => {
        if (k.id !== kitId) return k;
        if (discipline === 'hunt') return { ...k, trainedHunt: true };
        if (discipline === 'swim') return { ...k, trainedSwim: true };
        return { ...k, trainedSpar: true };
      }),
    },
  };
}

export function completeMentorExam(
  clan: ClanState,
  kitId: string,
): { clan: ClanState; graduated: boolean } {
  const kit = clan.kits.find((k) => k.id === kitId);
  if (
    !kit ||
    kit.graduated ||
    kit.ageDays < KIT_TRAINING_AGE_DAYS ||
    !kit.trainedHunt ||
    !kit.trainedSwim ||
    !kit.trainedSpar
  ) {
    return { clan, graduated: false };
  }

  // Per docs/05 §2.3, graduated kits always become full clan members (never silently dropped)
  // even if all 5 wild stray slots (MAX_COMPANIONS) are already filled.
  const nextCompanions: Companion[] = [
    ...clan.companions,
    {
      id: `comp_grad_${kit.id}`,
      name: kit.name,
      coatColor: 0xbd8d59,
      isHealer: false,
      hasReviveSkill: false,
      dailyTask: 'rest',
      isFollowing: false,
      injured: false,
      dialogueLines: [
        '„Ich bin stolz, jetzt vollwertiges Mitglied des Clans zu sein!“',
        '„Soll ich heute jagen oder Kräuter suchen?“',
      ],
    },
  ];

  return {
    graduated: true,
    clan: {
      ...clan,
      companions: nextCompanions,
      kits: clan.kits.map((k) => (k.id === kitId ? { ...k, graduated: true } : k)),
    },
  };
}

export function getCompanionDialogue(
  companion: Companion,
  ctx: {
    season: Season;
    isStorm: boolean;
    campPreyStock: number;
    injuredCount: number;
    day: number;
  },
): string {
  if (ctx.isStorm) {
    return `${companion.name}: „Hörst du den Sommer-Sturm? Bleib heute sicher in der Höhle.“`;
  }
  if (companion.injured) {
    return `${companion.name}: „Meine Pfote schmerzt noch etwas — morgen bin ich wieder fit.“`;
  }
  if (companion.isHealer) {
    if (ctx.injuredCount > 0) {
      return `${companion.name}: „Es gibt Verletzte im Lager. Prüfe die Heilzeile für Kräuter!“`;
    }
    return `${companion.name}: „Als Heilerin wache ich über den Clan${companion.hasReviveSkill ? ' — auch mit der Kraft der Wiederbelebung' : ''}.“`;
  }
  if (ctx.campPreyStock <= 1) {
    return `${companion.name}: „Unsere Vorräte werden knapp. Lass uns heute im Wald jagen!“`;
  }
  if (ctx.season === 'winter') {
    return `${companion.name}: „Der Winter ist eisig. Gut, dass wir ein trockenes Moosbett haben.“`;
  }
  const lines = companion.dialogueLines;
  if (!lines || lines.length === 0) {
    return `${companion.name}: „Alles ruhig im Lager.“`;
  }
  const safeDay = Number.isFinite(ctx.day) ? Math.abs(Math.trunc(ctx.day)) : 0;
  const line = lines[safeDay % lines.length];
  return `${companion.name}: ${line}`;
}

export function resolveClanDayEnd(
  clan: ClanState,
  day: number,
): {
  clan: ClanState;
  preyGained: number;
  herbsGained: Partial<Record<HerbId, number>>;
  taskReports: string[];
} {
  const safeDay = Number.isFinite(day) ? Math.max(0, Math.trunc(day)) : 0;
  let preyGained = 0;
  const herbsGained: Partial<Record<HerbId, number>> = {};
  const taskReports: string[] = [];
  const hasHealer = clan.companions.some((c) => c.isHealer);

  const nextCompanions = clan.companions.map((c, idx) => {
    let injured = c.injured;
    if (injured && (hasHealer || c.dailyTask === 'rest')) {
      injured = false;
      taskReports.push(`${c.name} hat sich erholt.`);
      return { ...c, injured };
    }

    if (injured) {
      taskReports.push(`${c.name} arbeitet trotz Verletzung weiter — weise Ruhe oder eine Heilerin zu.`);
    }

    if (c.dailyTask === 'hunt') {
      preyGained += 1;
      if ((safeDay + idx) % 7 === 0) {
        injured = true;
        taskReports.push(`${c.name} brachte 1 Beute, hat sich aber leicht verletzt.`);
      } else {
        taskReports.push(`${c.name} brachte 1 Beute von der Jagd.`);
      }
    } else if (c.dailyTask === 'herbs') {
      const herbId: HerbId = FORAGEABLE_HERBS[(safeDay + idx) % FORAGEABLE_HERBS.length];
      herbsGained[herbId] = (herbsGained[herbId] ?? 0) + 1;
      taskReports.push(`${c.name} sammelte 1× ${getHerbDefinition(herbId).name}.`);
    } else if (c.dailyTask === 'guard') {
      taskReports.push(`${c.name} hielt treu Lagerwache.`);
    }

    return { ...c, injured };
  });

  const nextKits = clan.kits.map((k) =>
    k.graduated ? k : { ...k, ageDays: k.ageDays + 1 },
  );

  return {
    clan: {
      ...clan,
      companions: nextCompanions,
      kits: nextKits,
    },
    preyGained,
    herbsGained,
    taskReports,
  };
}
