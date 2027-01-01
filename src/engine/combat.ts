import type { PlayerState } from './player';
import type { ConditionKind } from './survival';
import type { ZoneId } from './types';
import { type ZoneMap, isPositionWalkable } from './world';

export type PredatorKind = 'fox' | 'badger' | 'dog';
export type EnemyIntent = 'heavy_strike' | 'guard' | 'quick_snap';
export type CombatAction = 'dodge' | 'break' | 'counter' | 'rest';

export interface PredatorEntity {
  id: string;
  kind: PredatorKind;
  name: string;
  zoneId: ZoneId;
  col: number;
  row: number;
  homeCol: number;
  homeRow: number;
  facingX: number;
  defeatedToday: boolean;
  aggroCooldown: number;
}

export interface CombatState {
  predatorId: string;
  predatorKind: PredatorKind;
  predatorName: string;
  playerHits: number;
  enemyHits: number;
  maxHits: 3;
  round: number;
  playerStamina: number;
  maxStamina: number;
  enemyIntent: EnemyIntent;
  enemyTelegraph: string;
  lastOutcome: string | null;
  status: 'ongoing' | 'victory' | 'defeat';
  defeatWound: ConditionKind;
  isSparring?: boolean;
  sparringKitId?: string;
}

const PREDATOR_META: Record<
  PredatorKind,
  { name: string; defeatWound: ConditionKind; pattern: EnemyIntent[] }
> = {
  fox: {
    name: 'Fuchs',
    defeatWound: 'scratch',
    pattern: ['quick_snap', 'guard', 'heavy_strike'],
  },
  badger: {
    name: 'Dachs',
    defeatWound: 'deep_bite',
    pattern: ['heavy_strike', 'guard', 'heavy_strike', 'quick_snap'],
  },
  dog: {
    name: 'Hund',
    defeatWound: 'bleeding',
    pattern: ['quick_snap', 'heavy_strike', 'guard'],
  },
};

const INTENT_TELEGRAPH: Record<PredatorKind, Record<EnemyIntent, string>> = {
  fox: {
    heavy_strike: 'Der Fuchs holt weit zum Sprung aus!',
    guard: 'Der Fuchs duckt sich in enge Deckung.',
    quick_snap: 'Der Fuchs schnappt blitzschnell nach vorn!',
  },
  badger: {
    heavy_strike: 'Der Dachs holt schwer mit der Pranke aus!',
    guard: 'Der Dachs senkt den Kopf in feste Deckung.',
    quick_snap: 'Der Dachs macht einen kurzen Bissversuch!',
  },
  dog: {
    heavy_strike: 'Der Hund prescht mit vollem Gewicht los!',
    guard: 'Der Hund stemmt sich knurrend in Abwehr.',
    quick_snap: 'Der Hund schnappt schnell nach der Flanke!',
  },
};

function getSparringTelegraph(kitName: string, intent: EnemyIntent): string {
  switch (intent) {
    case 'heavy_strike':
      return `${kitName} holt verspielt zum großen Tatzenstoß aus!`;
    case 'guard':
      return `${kitName} duckt sich kichernd in enge Deckung.`;
    case 'quick_snap':
      return `${kitName} macht einen schnellen, sanften Sprung!`;
  }
}

function getSparringName(predatorName: string): string {
  return predatorName.replace(/\s*\(Übung\)$/, '');
}

export const COMBAT_ACTION_COST = 10;
export const COMBAT_REST_GAIN = 28;

function findSafeSpot(zone: ZoneMap, col: number, row: number): { col: number; row: number } {
  for (let r = 0; r <= 4; r += 1) {
    for (let dr = -r; dr <= r; dr += 1) {
      for (let dc = -r; dc <= r; dc += 1) {
        const c = Math.floor(col) + dc;
        const rr = Math.floor(row) + dr;
        if (c < 2 || rr < 2 || c >= zone.width - 2 || rr >= zone.height - 2) continue;
        const rowTiles = zone.tiles[rr];
        if (!rowTiles) continue;
        const tile = rowTiles[c];
        if (
          tile === 'exit' ||
          tile === 'water' ||
          tile === 'river_water' ||
          tile === 'road_asphalt' ||
          tile === 'cave_wall'
        ) {
          continue;
        }
        if (isPositionWalkable(zone, c + 0.5, rr + 0.5)) {
          return { col: c + 0.5, row: rr + 0.5 };
        }
      }
    }
  }
  return { col, row };
}

export function createZonePredators(zone: ZoneMap): PredatorEntity[] {
  if (zone.id === 'forest') {
    const foxPos = findSafeSpot(zone, 20, 10);
    const badgerPos = findSafeSpot(zone, 22, 21);
    return [
      {
        id: 'forest_fox_1',
        kind: 'fox',
        name: 'Fuchs',
        zoneId: 'forest',
        col: foxPos.col,
        row: foxPos.row,
        homeCol: foxPos.col,
        homeRow: foxPos.row,
        facingX: -1,
        defeatedToday: false,
        aggroCooldown: 0,
      },
      {
        id: 'forest_badger_1',
        kind: 'badger',
        name: 'Dachs',
        zoneId: 'forest',
        col: badgerPos.col,
        row: badgerPos.row,
        homeCol: badgerPos.col,
        homeRow: badgerPos.row,
        facingX: 1,
        defeatedToday: false,
        aggroCooldown: 0,
      },
    ];
  }

  if (zone.id === 'meadow') {
    const foxPos = findSafeSpot(zone, 16, 11);
    return [
      {
        id: 'meadow_fox_1',
        kind: 'fox',
        name: 'Fuchs',
        zoneId: 'meadow',
        col: foxPos.col,
        row: foxPos.row,
        homeCol: foxPos.col,
        homeRow: foxPos.row,
        facingX: 1,
        defeatedToday: false,
        aggroCooldown: 0,
      },
    ];
  }

  if (zone.id === 'road') {
    const dogPos = findSafeSpot(zone, 24, 11);
    return [
      {
        id: 'road_dog_1',
        kind: 'dog',
        name: 'Hund',
        zoneId: 'road',
        col: dogPos.col,
        row: dogPos.row,
        homeCol: dogPos.col,
        homeRow: dogPos.row,
        facingX: -1,
        defeatedToday: false,
        aggroCooldown: 0,
      },
    ];
  }

  return [];
}

export function stepPredators(
  predators: readonly PredatorEntity[],
  zone: ZoneMap,
  player: PlayerState,
  dtSeconds: number,
  elapsedSeconds: number,
): { predators: PredatorEntity[]; engagedPredator: PredatorEntity | null } {
  const dt = Number.isFinite(dtSeconds) ? Math.max(0, Math.min(dtSeconds, 0.1)) : 0;
  const elapsed = Number.isFinite(elapsedSeconds) ? elapsedSeconds : 0;
  let engagedPredator: PredatorEntity | null = null;

  const next = predators.map((p, idx) => {
    if (p.defeatedToday) {
      return p;
    }

    const aggroCooldown = Math.max(0, (Number.isFinite(p.aggroCooldown) ? p.aggroCooldown : 0) - dt);
    const targetCol = p.homeCol + Math.sin(elapsed * 0.55 + idx * 2.1) * 1.6;
    const targetRow = p.homeRow + Math.cos(elapsed * 0.45 + idx * 1.7) * 0.9;
    let col = p.col;
    let row = p.row;
    const dx = targetCol - col;
    const dy = targetRow - row;
    const d = Math.hypot(dx, dy);
    if (d > 0.05) {
      const step = Math.min(d, 0.75 * dt);
      const nc = col + (dx / d) * step;
      const nr = row + (dy / d) * step;
      if (isPositionWalkable(zone, nc, row)) col = nc;
      if (isPositionWalkable(zone, col, nr)) row = nr;
    }

    const updated: PredatorEntity = {
      ...p,
      col,
      row,
      facingX: dx >= 0 ? 1 : -1,
      aggroCooldown,
    };

    // Stealth bypass: crouching inside cover keeps predators from noticing you
    const canSee = !(player.inCover && player.isCrouching);
    const aggroRadius = player.isCrouching ? 1.0 : 1.85;
    if (
      canSee &&
      aggroCooldown <= 0 &&
      !engagedPredator &&
      Math.hypot(player.col - col, player.row - row) <= aggroRadius
    ) {
      engagedPredator = updated;
    }

    return updated;
  });

  return { predators: next, engagedPredator };
}

function nextEnemyIntent(kind: PredatorKind, round: number): EnemyIntent {
  const pattern = PREDATOR_META[kind].pattern;
  return pattern[(round - 1) % pattern.length];
}

export function startCombat(
  predator: PredatorEntity,
  playerStamina: number,
  maxStamina: number,
): CombatState {
  const safeMax = Number.isFinite(maxStamina) ? Math.max(1, maxStamina) : 100;
  const safeStamina = Number.isFinite(playerStamina)
    ? Math.max(0, Math.min(safeMax, playerStamina))
    : 0;
  const intent = nextEnemyIntent(predator.kind, 1);
  return {
    predatorId: predator.id,
    predatorKind: predator.kind,
    predatorName: predator.name,
    playerHits: 0,
    enemyHits: 0,
    maxHits: 3,
    round: 1,
    playerStamina: safeStamina,
    maxStamina: safeMax,
    enemyIntent: intent,
    enemyTelegraph: INTENT_TELEGRAPH[predator.kind][intent],
    lastOutcome: null,
    status: 'ongoing',
    defeatWound: PREDATOR_META[predator.kind].defeatWound,
  };
}

export function startSparringCombat(
  kitId: string,
  kitName: string,
  playerStamina: number,
  maxStamina: number,
): CombatState {
  const safeMax = Number.isFinite(maxStamina) ? Math.max(1, maxStamina) : 100;
  const minSparStamina = Math.min(40, safeMax);
  const safeStamina = Number.isFinite(playerStamina)
    ? Math.max(minSparStamina, Math.min(safeMax, playerStamina))
    : minSparStamina;
  const intent = nextEnemyIntent('fox', 1);
  return {
    predatorId: `spar_${kitId}`,
    predatorKind: 'fox',
    predatorName: `${kitName} (Übung)`,
    playerHits: 0,
    enemyHits: 0,
    maxHits: 3,
    round: 1,
    playerStamina: safeStamina,
    maxStamina: safeMax,
    enemyIntent: intent,
    enemyTelegraph: getSparringTelegraph(kitName, intent),
    lastOutcome: 'Krallenfreies Übungsduell — keine Verletzungsgefahr.',
    status: 'ongoing',
    defeatWound: 'scratch',
    isSparring: true,
    sparringKitId: kitId,
  };
}

export function resolveCombatTurn(
  combat: CombatState,
  action: CombatAction,
): CombatState {
  if (combat.status !== 'ongoing') {
    return combat;
  }

  let playerHits = combat.playerHits;
  let enemyHits = combat.enemyHits;
  const safeMax = Number.isFinite(combat.maxStamina) ? Math.max(1, combat.maxStamina) : 100;
  let stamina = Number.isFinite(combat.playerStamina)
    ? Math.max(0, Math.min(safeMax, combat.playerStamina))
    : 0;
  let outcome = '';

  const intent = combat.enemyIntent;

  if (action === 'rest') {
    stamina = Math.min(safeMax, stamina + COMBAT_REST_GAIN);
    if (intent === 'guard') {
      outcome = 'Beide halten inne — du holst tief Luft (+Ausdauer).';
    } else {
      enemyHits += 1;
      outcome = 'Du atmest durch, doch der Gegner trifft dich knapp!';
    }
  } else if (stamina < COMBAT_ACTION_COST) {
    enemyHits += 1;
    outcome = 'Zu erschöpft! Dein Zug geht ins Leere und du wirst getroffen.';
  } else {
    stamina = Math.max(0, stamina - COMBAT_ACTION_COST);
    const won =
      (action === 'dodge' && intent === 'heavy_strike') ||
      (action === 'break' && intent === 'guard') ||
      (action === 'counter' && intent === 'quick_snap');

    const draw =
      (action === 'dodge' && intent === 'guard') ||
      (action === 'break' && intent === 'quick_snap') ||
      (action === 'counter' && intent === 'heavy_strike');

    if (won) {
      playerHits += 1;
      outcome = 'Volltreffer! Dein Manöver hat perfekt gekontert.';
    } else if (draw) {
      outcome = 'Knapper Schlagabtausch — keiner landet einen Treffer.';
    } else {
      enemyHits += 1;
      outcome = 'Falsch reagiert! Der Gegner erwischt dich.';
    }
  }

  let status: CombatState['status'] = 'ongoing';
  const kitName = combat.isSparring ? getSparringName(combat.predatorName) : '';
  if (playerHits >= combat.maxHits) {
    status = 'victory';
    outcome = combat.isSparring
      ? `Übungsduell gewonnen! ${kitName} schnurrt begeistert.`
      : `${combat.predatorName} weicht zurück und flieht!`;
  } else if (enemyHits >= combat.maxHits) {
    status = 'defeat';
    outcome = combat.isSparring
      ? `Übungsduell beendet — ${kitName} hat sich tapfer geschlagen!`
      : `Du musst vor dem ${combat.predatorName} zurückweichen!`;
  }

  if (status !== 'ongoing') {
    return {
      ...combat,
      playerHits,
      enemyHits,
      playerStamina: stamina,
      lastOutcome: outcome,
      status,
    };
  }

  const nextRound = combat.round + 1;
  const nextIntent = nextEnemyIntent(combat.predatorKind, nextRound);
  const nextTelegraph = combat.isSparring
    ? getSparringTelegraph(kitName, nextIntent)
    : INTENT_TELEGRAPH[combat.predatorKind][nextIntent];

  return {
    ...combat,
    playerHits,
    enemyHits,
    round: nextRound,
    playerStamina: stamina,
    enemyIntent: nextIntent,
    enemyTelegraph: nextTelegraph,
    lastOutcome: outcome,
    status,
  };
}
