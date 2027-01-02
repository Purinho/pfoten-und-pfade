import type { GridPoint } from './iso';
import type { PlayerState } from './player';
import { type ZoneMap, isPositionWalkable } from './world';

export type PreyKind = 'mouse' | 'bird';
export type PreyBehavior = 'idle' | 'wandering' | 'alert' | 'fleeing' | 'caught';

export interface PreyEntity {
  id: string;
  kind: PreyKind;
  col: number;
  row: number;
  homeCol: number;
  homeRow: number;
  facingX: number;
  behavior: PreyBehavior;
  alertLevel: number;
  stateTimer: number;
  wanderTarget: GridPoint | null;
  fleeDirX: number;
  fleeDirY: number;
}

export interface PreyStepResult {
  prey: PreyEntity[];
  nearestPounceTarget: PreyEntity | null;
}

export type PounceReason =
  | 'caught'
  | 'missed'
  | 'mouth_full'
  | 'no_stamina'
  | 'out_of_range'
  | 'not_found';

export interface PounceResult {
  caught: boolean;
  reason: PounceReason;
  preyKind?: PreyKind;
  nextStamina: number;
  prey: PreyEntity[];
  lungeTo?: GridPoint;
}

export const MAX_MOUTH_PREY = 3;
export const POUNCE_RANGE = 1.95;
export const POUNCE_STAMINA_COST = 12;
export const PREY_DETECT_RADIUS = 5.2;

const PREY_WANDER_SPEED = 0.85;
const PREY_FLEE_SPEED = 3.6;
const RESPAWN_AFTER_CAUGHT_SEC = 8;
const FLEE_DURATION_SEC = 2.2;

function findWalkableAnchor(zone: ZoneMap, col: number, row: number): GridPoint {
  for (let radius = 0; radius <= 4; radius += 1) {
    for (let dr = -radius; dr <= radius; dr += 1) {
      for (let dc = -radius; dc <= radius; dc += 1) {
        const c = Math.floor(col) + dc;
        const r = Math.floor(row) + dr;
        if (c < 3 || r < 3 || c >= zone.width - 3 || r >= zone.height - 3) {
          continue;
        }
        const rowTiles = zone.tiles[r];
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
        if (isPositionWalkable(zone, c + 0.5, r + 0.5)) {
          return { col: c + 0.5, row: r + 0.5 };
        }
      }
    }
  }
  const defaultFallback = { col: zone.spawn.col + 3, row: zone.spawn.row };
  if (isPositionWalkable(zone, defaultFallback.col, defaultFallback.row)) {
    return defaultFallback;
  }
  if (isPositionWalkable(zone, zone.spawn.col, zone.spawn.row)) {
    return { col: zone.spawn.col, row: zone.spawn.row };
  }
  for (let r = 1; r < zone.height - 1; r += 1) {
    for (let c = 1; c < zone.width - 1; c += 1) {
      const tile = zone.tiles[r]?.[c];
      if (
        tile === 'exit' ||
        tile === 'water' ||
        tile === 'river_water' ||
        tile === 'road_asphalt' ||
        tile === 'cave_wall'
      ) {
        continue;
      }
      if (isPositionWalkable(zone, c + 0.5, r + 0.5)) {
        return { col: c + 0.5, row: r + 0.5 };
      }
    }
  }
  return { col: zone.spawn.col, row: zone.spawn.row };
}

function findRespawnAnchor(
  zone: ZoneMap,
  homeCol: number,
  homeRow: number,
  player: PlayerState,
): GridPoint {
  const homePos = findWalkableAnchor(zone, homeCol, homeRow);
  const playerDist = Math.hypot(player.col - homePos.col, player.row - homePos.row);
  if (playerDist >= 2.5) {
    return homePos;
  }

  // Player is standing near home — try deterministic offsets away from player
  const dx = homePos.col - player.col;
  const dy = homePos.row - player.row;
  const baseAngle = dx === 0 && dy === 0 ? 0 : Math.atan2(dy, dx);
  const offsets = [0, 0.8, -0.8, Math.PI];
  for (const offset of offsets) {
    const candidateCol = homePos.col + Math.cos(baseAngle + offset) * 3.2;
    const candidateRow = homePos.row + Math.sin(baseAngle + offset) * 3.2;
    const candidate = findWalkableAnchor(zone, candidateCol, candidateRow);
    if (Math.hypot(player.col - candidate.col, player.row - candidate.row) >= 2.5) {
      return candidate;
    }
  }

  return homePos;
}

export function createForestPrey(zone: ZoneMap): PreyEntity[] {
  if (zone.id !== 'forest') {
    return [];
  }

  const spawns: Array<{ id: string; kind: PreyKind; col: number; row: number }> = [
    { id: 'prey_mouse_1', kind: 'mouse', col: 9, row: 14 },
    { id: 'prey_mouse_2', kind: 'mouse', col: 15, row: 12 },
    { id: 'prey_mouse_3', kind: 'mouse', col: 21, row: 17 },
    { id: 'prey_bird_1', kind: 'bird', col: 25, row: 15 },
    { id: 'prey_bird_2', kind: 'bird', col: 16, row: 21 },
  ];

  return spawns.map((s, idx) => {
    const pos = findWalkableAnchor(zone, s.col, s.row);
    return {
      id: s.id,
      kind: s.kind,
      col: pos.col,
      row: pos.row,
      homeCol: pos.col,
      homeRow: pos.row,
      facingX: idx % 2 === 0 ? 1 : -1,
      behavior: 'idle',
      alertLevel: 0,
      stateTimer: 1.5 + idx * 0.6,
      wanderTarget: null,
      fleeDirX: 1,
      fleeDirY: 0,
    };
  });
}

function deterministicWanderPoint(
  zone: ZoneMap,
  homeCol: number,
  homeRow: number,
  seed: number,
): GridPoint {
  const angle = Math.sin(seed * 12.9898) * Math.PI * 2;
  const dist = 0.8 + ((Math.sin(seed * 78.233) + 1) * 0.5) * 1.6;
  const tc = homeCol + Math.cos(angle) * dist;
  const tr = homeRow + Math.sin(angle) * dist;
  if (isPositionWalkable(zone, tc, tr)) {
    return { col: tc, row: tr };
  }
  return { col: homeCol, row: homeRow };
}

export function stepPrey(
  preyList: readonly PreyEntity[],
  zone: ZoneMap,
  player: PlayerState,
  dtSeconds: number,
  elapsedSeconds: number,
): PreyStepResult {
  const dt = Number.isFinite(dtSeconds) ? Math.max(0, Math.min(dtSeconds, 0.1)) : 0;
  const elapsed = Number.isFinite(elapsedSeconds) ? elapsedSeconds : 0;
  const nextList: PreyEntity[] = [];
  let nearestPounceTarget: PreyEntity | null = null;
  let nearestDist = Number.POSITIVE_INFINITY;

  for (let i = 0; i < preyList.length; i += 1) {
    const p = preyList[i];

    if (p.behavior === 'caught') {
      const remaining = p.stateTimer - dt;
      if (remaining <= 0) {
        // Infinite hunting attempts (F4.5): respawn away from player if camping home
        const respawnPos = findRespawnAnchor(zone, p.homeCol, p.homeRow, player);
        nextList.push({
          ...p,
          col: respawnPos.col,
          row: respawnPos.row,
          behavior: 'idle',
          alertLevel: 0,
          stateTimer: 1.8,
          wanderTarget: null,
        });
      } else {
        nextList.push({ ...p, stateTimer: remaining });
      }
      continue;
    }

    if (p.behavior === 'fleeing') {
      const remaining = p.stateTimer - dt;
      const nc = p.col + p.fleeDirX * PREY_FLEE_SPEED * dt;
      const nr = p.row + p.fleeDirY * PREY_FLEE_SPEED * dt;
      let col = p.col;
      let row = p.row;
      if (isPositionWalkable(zone, nc, row)) col = nc;
      if (isPositionWalkable(zone, col, nr)) row = nr;

      if (remaining <= 0) {
        const respawnPos = findRespawnAnchor(zone, p.homeCol, p.homeRow, player);
        nextList.push({
          ...p,
          col: respawnPos.col,
          row: respawnPos.row,
          behavior: 'idle',
          alertLevel: 0,
          stateTimer: 2.0,
          wanderTarget: null,
        });
      } else {
        nextList.push({
          ...p,
          col,
          row,
          facingX: p.fleeDirX >= 0 ? 1 : -1,
          stateTimer: remaining,
        });
      }
      continue;
    }

    // Perception without wind direction (F4.4)
    const dist = Math.hypot(player.col - p.col, player.row - p.row);
    let alertLevel = Number.isFinite(p.alertLevel) ? Math.max(0, Math.min(1, p.alertLevel)) : 0;

    if (dist <= PREY_DETECT_RADIUS) {
      const proximityFactor = 1 + (PREY_DETECT_RADIUS - dist) / PREY_DETECT_RADIUS;
      if (player.inCover && player.isCrouching) {
        alertLevel = Math.max(0, alertLevel - 0.35 * dt);
      } else if (player.isCrouching) {
        if (dist < 3.8) {
          alertLevel = Math.min(1, alertLevel + 0.16 * proximityFactor * dt);
        } else {
          alertLevel = Math.max(0, alertLevel - 0.15 * dt);
        }
      } else if (player.isMoving) {
        alertLevel = Math.min(1, alertLevel + 0.85 * proximityFactor * dt);
      } else {
        alertLevel = Math.min(1, alertLevel + 0.35 * proximityFactor * dt);
      }
    } else {
      alertLevel = Math.max(0, alertLevel - 0.35 * dt);
    }

    if (alertLevel >= 1) {
      const dx = p.col - player.col;
      const dy = p.row - player.row;
      const mag = Math.hypot(dx, dy) || 1;
      nextList.push({
        ...p,
        behavior: 'fleeing',
        alertLevel: 1,
        stateTimer: FLEE_DURATION_SEC,
        fleeDirX: dx / mag,
        fleeDirY: dy / mag,
        facingX: dx >= 0 ? 1 : -1,
        wanderTarget: null,
      });
      continue;
    }

    let col = p.col;
    let row = p.row;
    let facingX = p.facingX;
    let behavior: PreyBehavior =
      alertLevel > 0.2 ? 'alert' : p.behavior === 'alert' ? 'idle' : p.behavior;
    let stateTimer = alertLevel > 0.2 ? Math.max(0, p.stateTimer - dt) : p.stateTimer - dt;
    let wanderTarget = alertLevel > 0.2 ? null : p.wanderTarget;

    if (alertLevel <= 0.2) {
      if (stateTimer <= 0) {
        if (behavior === 'wandering') {
          behavior = 'idle';
          wanderTarget = null;
          stateTimer = 1.6 + ((Math.sin(elapsed + i * 3.1) + 1) * 0.5) * 1.4;
        } else {
          behavior = 'wandering';
          wanderTarget = deterministicWanderPoint(
            zone,
            p.homeCol,
            p.homeRow,
            elapsed + i * 17.3,
          );
          stateTimer = 2.6;
        }
      }

      if (behavior === 'wandering' && wanderTarget) {
        const dx = wanderTarget.col - col;
        const dy = wanderTarget.row - row;
        const d = Math.hypot(dx, dy);
        if (d < 0.15) {
          behavior = 'idle';
          wanderTarget = null;
        } else {
          const step = Math.min(d, PREY_WANDER_SPEED * dt);
          const nc = col + (dx / d) * step;
          const nr = row + (dy / d) * step;
          if (isPositionWalkable(zone, nc, row)) col = nc;
          if (isPositionWalkable(zone, col, nr)) row = nr;
          facingX = dx >= 0 ? 1 : -1;
        }
      }
    }

    const updated: PreyEntity = {
      ...p,
      col,
      row,
      facingX,
      behavior,
      alertLevel,
      stateTimer,
      wanderTarget,
    };
    nextList.push(updated);

    const updatedDist = Math.hypot(player.col - updated.col, player.row - updated.row);
    if (updatedDist <= POUNCE_RANGE && updatedDist < nearestDist) {
      nearestDist = updatedDist;
      nearestPounceTarget = updated;
    }
  }

  return {
    prey: nextList,
    nearestPounceTarget,
  };
}

export function attemptPounce(
  player: PlayerState,
  preyList: readonly PreyEntity[],
  targetId: string,
  mouthPrey: number,
): PounceResult {
  const safeStamina = Number.isFinite(player.stamina) ? Math.max(0, player.stamina) : 0;
  const safeMouthPrey = Number.isFinite(mouthPrey) ? Math.max(0, mouthPrey) : 0;
  const target = preyList.find((p) => p.id === targetId);
  if (!target || target.behavior === 'caught' || target.behavior === 'fleeing') {
    return {
      caught: false,
      reason: 'not_found',
      nextStamina: safeStamina,
      prey: [...preyList],
    };
  }

  if (safeMouthPrey >= MAX_MOUTH_PREY) {
    return {
      caught: false,
      reason: 'mouth_full',
      nextStamina: safeStamina,
      prey: [...preyList],
    };
  }

  const dist = Math.hypot(target.col - player.col, target.row - player.row);
  if (!Number.isFinite(dist) || dist > POUNCE_RANGE) {
    return {
      caught: false,
      reason: 'out_of_range',
      nextStamina: safeStamina,
      prey: [...preyList],
    };
  }

  if (safeStamina < POUNCE_STAMINA_COST) {
    return {
      caught: false,
      reason: 'no_stamina',
      nextStamina: safeStamina,
      prey: [...preyList],
    };
  }

  const nextStamina = Math.max(0, safeStamina - POUNCE_STAMINA_COST);
  const success = player.isCrouching || dist <= 1.35 || target.alertLevel < 0.72;

  if (success) {
    const nextPrey = preyList.map((p) =>
      p.id === targetId
        ? {
            ...p,
            behavior: 'caught' as const,
            alertLevel: 0,
            stateTimer: RESPAWN_AFTER_CAUGHT_SEC,
            wanderTarget: null,
          }
        : p,
    );
    return {
      caught: true,
      reason: 'caught',
      preyKind: target.kind,
      nextStamina,
      prey: nextPrey,
      lungeTo: { col: target.col, row: target.row },
    };
  }

  const dx = target.col - player.col;
  const dy = target.row - player.row;
  const mag = Math.hypot(dx, dy) || 1;
  const nextPrey = preyList.map((p) =>
    p.id === targetId
      ? {
          ...p,
          behavior: 'fleeing' as const,
          alertLevel: 1,
          stateTimer: FLEE_DURATION_SEC,
          fleeDirX: dx / mag,
          fleeDirY: dy / mag,
          facingX: dx >= 0 ? 1 : -1,
          wanderTarget: null,
        }
      : p,
  );
  return {
    caught: false,
    reason: 'missed',
    preyKind: target.kind,
    nextStamina,
    prey: nextPrey,
    lungeTo: {
      col: player.col + (target.col - player.col) * 0.45,
      row: player.row + (target.row - player.row) * 0.45,
    },
  };
}
