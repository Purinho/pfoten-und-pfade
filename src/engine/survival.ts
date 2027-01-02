import { type HerbId, createInitialHerbInventory } from './herbs';
import { MAX_MOUTH_PREY } from './hunting';
import type { Season } from './types';

export const SEASON_LENGTH_DAYS = 10;
export const SEASON_MIN_DAYS = 10;
export const SEASON_MAX_DAYS = 13;

export const SEASON_ORDER: readonly Season[] = ['spring', 'summer', 'autumn', 'winter'];

/**
 * Deterministic per-season durations within the 10-13 day spec (backlog.md, docs/06 F6.4).
 * Total year cycle: 10 + 12 + 11 + 13 = 46 days.
 */
export const SEASON_DURATIONS: Record<Season, number> = {
  spring: 10,
  summer: 12,
  autumn: 11,
  winter: 13,
};

const YEAR_LENGTH_DAYS =
  SEASON_DURATIONS.spring +
  SEASON_DURATIONS.summer +
  SEASON_DURATIONS.autumn +
  SEASON_DURATIONS.winter;

export function getSeasonForDay(day: number, fixedSeasonLengthDays?: number): Season {
  const safeDay = Number.isFinite(day) && day >= 1 ? Math.floor(day) : 1;
  if (fixedSeasonLengthDays !== undefined && Number.isFinite(fixedSeasonLengthDays)) {
    const clampedLen = Math.max(
      SEASON_MIN_DAYS,
      Math.min(SEASON_MAX_DAYS, Math.floor(fixedSeasonLengthDays)),
    );
    const idx = Math.floor((safeDay - 1) / clampedLen) % SEASON_ORDER.length;
    return SEASON_ORDER[idx];
  }

  let dayInYear = (safeDay - 1) % YEAR_LENGTH_DAYS;
  for (const season of SEASON_ORDER) {
    const duration = SEASON_DURATIONS[season];
    if (dayInYear < duration) {
      return season;
    }
    dayInYear -= duration;
  }
  return 'spring';
}

export const SEASON_LABELS: Record<Season, string> = {
  spring: 'Frühling',
  summer: 'Sommer',
  autumn: 'Herbst',
  winter: 'Winter',
};

export type ConditionKind = 'scratch' | 'deep_bite' | 'bleeding' | 'cold' | 'pain';

export interface ActiveCondition {
  id: string;
  kind: ConditionKind;
  name: string;
  cureHerbId: HerbId;
  daysUntreated: number;
  severity: 'mild' | 'severe';
}

export const CONDITION_CATALOG: Record<ConditionKind, { name: string; cureHerbId: HerbId }> = {
  scratch: { name: 'Kratzer', cureHerbId: 'sorrel' },
  deep_bite: { name: 'Tiefe Bisswunde', cureHerbId: 'burdock' },
  bleeding: { name: 'Blutung', cureHerbId: 'horsetail' },
  cold: { name: 'Erkältung / Fieber', cureHerbId: 'catmint' },
  pain: { name: 'Schmerzen', cureHerbId: 'willow_bark' },
};

export interface SurvivalState {
  day: number;
  season: Season;
  campPreyStock: number;
  mouthPrey: number;
  maxMouthPrey: number;
  hungerDaysWithoutFood: number;
  wetFur: boolean;
  conditions: ActiveCondition[];
  isGameOver: boolean;
  herbs: Record<HerbId, number>;
  trackedHerbId: HerbId | null;
  preyCaughtToday: number;
  herbsGatheredToday: number;
}

export interface DaySummary {
  completedDay: number;
  nextDay: number;
  season: Season;
  seasonChanged: boolean;
  preyConsumed: number;
  remainingPreyStock: number;
  preyCaughtToday: number;
  herbsGatheredToday: number;
  wasHungry: boolean;
  wasExhausted: boolean;
  wetFurBecameCold: boolean;
  escalatedConditions: string[];
  revivedWithStarHerb: boolean;
  revivedWithHealerSkill: boolean;
  isGameOver: boolean;
  nextMorningStamina: number;
}

export function createInitialSurvivalState(): SurvivalState {
  return {
    day: 1,
    season: 'spring',
    campPreyStock: 2,
    mouthPrey: 0,
    maxMouthPrey: MAX_MOUTH_PREY,
    hungerDaysWithoutFood: 0,
    wetFur: false,
    conditions: [],
    isGameOver: false,
    herbs: createInitialHerbInventory(),
    trackedHerbId: null,
    preyCaughtToday: 0,
    herbsGatheredToday: 0,
  };
}

export function depositMouthPrey(state: SurvivalState): {
  state: SurvivalState;
  deposited: number;
} {
  if (!Number.isFinite(state.mouthPrey) || state.mouthPrey <= 0) {
    return { state, deposited: 0 };
  }
  const safeStock =
    Number.isFinite(state.campPreyStock) && state.campPreyStock > 0
      ? state.campPreyStock
      : 0;
  const deposited = Math.floor(state.mouthPrey);
  if (deposited <= 0) {
    return { state, deposited: 0 };
  }
  return {
    deposited,
    state: {
      ...state,
      campPreyStock: safeStock + deposited,
      mouthPrey: 0,
    },
  };
}

export function addCondition(state: SurvivalState, kind: ConditionKind): SurvivalState {
  if (state.conditions.some((c) => c.kind === kind)) {
    return state;
  }
  const def = CONDITION_CATALOG[kind];
  const next: ActiveCondition = {
    id: `cond_${kind}_${state.day}`,
    kind,
    name: def.name,
    cureHerbId: def.cureHerbId,
    daysUntreated: 0,
    severity: 'mild',
  };
  return {
    ...state,
    conditions: [...state.conditions, next],
  };
}

export function treatCondition(
  state: SurvivalState,
  conditionId: string,
): { state: SurvivalState; curedName: string | null } {
  const target = state.conditions.find((c) => c.id === conditionId);
  if (!target) {
    return { state, curedName: null };
  }
  const owned = state.herbs[target.cureHerbId] ?? 0;
  if (!Number.isFinite(owned) || owned < 1) {
    return { state, curedName: null };
  }
  return {
    curedName: target.name,
    state: {
      ...state,
      herbs: {
        ...state.herbs,
        [target.cureHerbId]: owned - 1,
      },
      conditions: state.conditions.filter((c) => c.id !== conditionId),
    },
  };
}

export function dryOffAtCamp(state: SurvivalState): SurvivalState {
  if (!state.wetFur) {
    return state;
  }
  return {
    ...state,
    wetFur: false,
  };
}

export function advanceDay(
  state: SurvivalState,
  options?: {
    exhausted?: boolean;
    hasHealerReviveSkill?: boolean;
    hasHealer?: boolean;
    clanFoodNeed?: number;
    seasonLengthDays?: number;
  },
): { state: SurvivalState; summary: DaySummary } {
  if (state.isGameOver) {
    const safeStock =
      Number.isFinite(state.campPreyStock) && state.campPreyStock > 0
        ? state.campPreyStock
        : 0;
    return {
      state,
      summary: {
        completedDay: state.day,
        nextDay: state.day,
        season: state.season,
        seasonChanged: false,
        preyConsumed: 0,
        remainingPreyStock: safeStock,
        preyCaughtToday: 0,
        herbsGatheredToday: 0,
        wasHungry: safeStock <= 0,
        wasExhausted: Boolean(options?.exhausted),
        wetFurBecameCold: false,
        escalatedConditions: [],
        revivedWithStarHerb: false,
        revivedWithHealerSkill: false,
        isGameOver: true,
        nextMorningStamina: 0,
      },
    };
  }

  const wasExhausted = Boolean(options?.exhausted);
  const completedDay = Number.isFinite(state.day) && state.day >= 1 ? state.day : 1;
  const nextDay = completedDay + 1;

  // Auto-store carried prey on returning to camp for the night
  const safeCampStock =
    Number.isFinite(state.campPreyStock) && state.campPreyStock > 0
      ? state.campPreyStock
      : 0;
  const safeMouthPrey =
    Number.isFinite(state.mouthPrey) && state.mouthPrey > 0 ? state.mouthPrey : 0;
  const stockWithDeposited = safeCampStock + safeMouthPrey;
  let remainingPreyStock = stockWithDeposited;
  let preyConsumed = 0;
  let wasHungry = false;
  let hungerDaysWithoutFood =
    Number.isFinite(state.hungerDaysWithoutFood) && state.hungerDaysWithoutFood > 0
      ? state.hungerDaysWithoutFood
      : 0;

  const neededFood =
    options?.clanFoodNeed !== undefined && Number.isFinite(options.clanFoodNeed)
      ? Math.max(0, Math.floor(options.clanFoodNeed))
      : 1;

  if (neededFood === 0) {
    preyConsumed = 0;
    remainingPreyStock = stockWithDeposited;
    wasHungry = false;
    hungerDaysWithoutFood = 0;
  } else if (stockWithDeposited >= neededFood) {
    preyConsumed = neededFood;
    remainingPreyStock = stockWithDeposited - neededFood;
    hungerDaysWithoutFood = 0;
  } else {
    preyConsumed = stockWithDeposited;
    remainingPreyStock = 0;
    wasHungry = true;
    hungerDaysWithoutFood += 1;
  }

  // Wet fur requires 1 extra prey to warm up, else escalates to cold/fever
  let wetFurBecameCold = false;
  let nextConditions = state.conditions.map((c) => ({ ...c }));
  let contractedColdTonight = false;
  if (state.wetFur) {
    if (remainingPreyStock > 0) {
      remainingPreyStock -= 1;
      preyConsumed += 1;
    } else {
      wetFurBecameCold = true;
      contractedColdTonight = true;
    }
  }

  // 3/6-day untreated wound & illness timer on pre-existing conditions (docs/03 F3.5)
  const escalatedConditions: string[] = [];
  let fatalConditionHit = false;
  nextConditions = nextConditions.map((c) => {
    const currentDays =
      Number.isFinite(c.daysUntreated) && c.daysUntreated >= 0
        ? Math.floor(c.daysUntreated)
        : 0;
    const daysUntreated = currentDays + 1;
    const severity: 'mild' | 'severe' = daysUntreated >= 3 ? 'severe' : c.severity;
    if (daysUntreated === 3) {
      escalatedConditions.push(c.name);
    }
    if (daysUntreated >= 6) {
      fatalConditionHit = true;
    }
    return { ...c, daysUntreated, severity };
  });

  // Newly contracted cold starts fresh at daysUntreated: 0 on the morning after
  if (contractedColdTonight && !nextConditions.some((c) => c.kind === 'cold')) {
    const def = CONDITION_CATALOG.cold;
    nextConditions.push({
      id: `cond_cold_${nextDay}`,
      kind: 'cold',
      name: def.name,
      cureHerbId: def.cureHerbId,
      daysUntreated: 0,
      severity: 'mild',
    });
  }

  // Revival check via Healer skill or rare Sternenkraut with a Healer (docs/03 F3.2)
  const hasHealer = options?.hasHealer ?? true;
  const nextHerbs = { ...state.herbs };
  let revivedWithStarHerb = false;
  let revivedWithHealerSkill = false;
  let isGameOver = false;
  if (fatalConditionHit) {
    if (hasHealer && options?.hasHealerReviveSkill) {
      nextConditions = [];
      revivedWithHealerSkill = true;
    } else if (hasHealer && (nextHerbs.star_herb ?? 0) >= 1) {
      nextHerbs.star_herb -= 1;
      nextConditions = [];
      revivedWithStarHerb = true;
    } else {
      isGameOver = true;
    }
  }

  const nextSeason = getSeasonForDay(nextDay, options?.seasonLengthDays);
  const seasonChanged = nextSeason !== state.season;

  let conditionPenalty = 0;
  for (const c of nextConditions) {
    conditionPenalty += c.severity === 'severe' ? 25 : 10;
  }

  const baseMorningStamina = wasHungry
    ? Math.max(40, 100 - hungerDaysWithoutFood * 20)
    : 100;
  const nextMorningStamina = Math.max(
    35,
    baseMorningStamina - (wasExhausted ? 15 : 0) - conditionPenalty,
  );

  const nextState: SurvivalState = {
    ...state,
    day: nextDay,
    season: nextSeason,
    campPreyStock: remainingPreyStock,
    mouthPrey: 0,
    hungerDaysWithoutFood,
    wetFur: false,
    conditions: nextConditions,
    isGameOver,
    herbs: nextHerbs,
    preyCaughtToday: 0,
    herbsGatheredToday: 0,
  };

  return {
    state: nextState,
    summary: {
      completedDay,
      nextDay,
      season: nextSeason,
      seasonChanged,
      preyConsumed,
      remainingPreyStock,
      preyCaughtToday: state.preyCaughtToday,
      herbsGatheredToday: state.herbsGatheredToday,
      wasHungry,
      wasExhausted,
      wetFurBecameCold,
      escalatedConditions,
      revivedWithStarHerb,
      revivedWithHealerSkill,
      isGameOver,
      nextMorningStamina,
    },
  };
}
