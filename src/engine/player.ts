import type { GridPoint } from './iso';
import type { ZoneId } from './types';
import {
  type Interactable,
  type ZoneExit,
  type ZoneMap,
  findNearestInteractable,
  findTriggeredExit,
  getZone,
  isInCover,
  isPositionWalkable,
  isSwimmableTile,
} from './world';

export interface InputVector {
  x: number;
  y: number;
}

export interface PlayerState {
  zoneId: ZoneId;
  col: number;
  row: number;
  facingX: number;
  facingY: number;
  isMoving: boolean;
  isCrouching: boolean;
  isSwimming: boolean;
  paddleBoostTimer: number;
  isSprinting: boolean;
  inCover: boolean;
  stamina: number;
  maxStamina: number;
  exitCooldown: number;
}

export interface StepResult {
  state: PlayerState;
  nearestInteractable: Interactable | null;
  triggeredExit: ZoneExit | null;
}

const WALK_SPEED_TILES_PER_SEC = 4.4;
const CROUCH_SPEED_TILES_PER_SEC = 2.3;
const SPRINT_SPEED_TILES_PER_SEC = 6.2;
const SWIM_SPEED_BASE = 2.4;
const SWIM_SPEED_PADDLE = 4.2;
const RIVER_CURRENT_COL_PER_SEC = 1.45;
const PADDLE_BOOST_DURATION = 0.55;
const PADDLE_STAMINA_COST = 4;

const CROUCH_STAMINA_DRAIN_PER_SEC = 4;
const SWIM_STAMINA_DRAIN_PER_SEC = 6;
const SPRINT_STAMINA_DRAIN_PER_SEC = 18;
const STAMINA_REGEN_PER_SEC = 14;
const ROAD_PAUSE_REGEN_PER_SEC = 22;

const MAX_DT_SECONDS = 0.1;
const EXIT_COOLDOWN_SECONDS = 0.6;
const INPUT_DEADZONE = 0.04;

export function createInitialPlayerState(zone?: ZoneMap): PlayerState {
  const initialZone = zone ?? getZone('camp');
  return {
    zoneId: initialZone.id,
    col: initialZone.spawn.col,
    row: initialZone.spawn.row,
    facingX: 1,
    facingY: 0,
    isMoving: false,
    isCrouching: false,
    isSwimming: isSwimmableTile(initialZone, initialZone.spawn.col, initialZone.spawn.row),
    paddleBoostTimer: 0,
    isSprinting: false,
    inCover: isInCover(initialZone, initialZone.spawn.col, initialZone.spawn.row),
    stamina: 100,
    maxStamina: 100,
    exitCooldown: 0,
  };
}

export function triggerPaddle(state: PlayerState): PlayerState {
  if (
    !state.isSwimming ||
    !Number.isFinite(state.stamina) ||
    state.stamina < PADDLE_STAMINA_COST
  ) {
    return state;
  }
  return {
    ...state,
    paddleBoostTimer: PADDLE_BOOST_DURATION,
    stamina: Math.max(0, state.stamina - PADDLE_STAMINA_COST),
  };
}

export function screenInputToGridDelta(input: InputVector): GridPoint {
  if (!Number.isFinite(input.x) || !Number.isFinite(input.y)) {
    return { col: 0, row: 0 };
  }
  const rawMag = Math.hypot(input.x, input.y);
  if (rawMag < INPUT_DEADZONE) {
    return { col: 0, row: 0 };
  }

  const clampedMag = Math.min(1, rawMag);
  const sx = input.x / rawMag;
  const sy = input.y / rawMag;

  const rawCol = sx + sy;
  const rawRow = sy - sx;
  const gridMag = Math.hypot(rawCol, rawRow);

  if (gridMag === 0) {
    return { col: 0, row: 0 };
  }

  return {
    col: (rawCol / gridMag) * clampedMag,
    row: (rawRow / gridMag) * clampedMag,
  };
}

export function stepPlayer(
  state: PlayerState,
  zone: ZoneMap,
  input: InputVector,
  dtSeconds: number,
): StepResult {
  const dt = Number.isFinite(dtSeconds)
    ? Math.max(0, Math.min(dtSeconds, MAX_DT_SECONDS))
    : 0;
  const hasValidPosition = Number.isFinite(state.col) && Number.isFinite(state.row);
  const delta = hasValidPosition ? screenInputToGridDelta(input) : { col: 0, row: 0 };
  const isMoving = delta.col !== 0 || delta.row !== 0;

  const isSwimming = isSwimmableTile(zone, state.col, state.row);
  const isCrouching = isSwimming ? false : state.isCrouching;
  const paddleBoostTimer = Math.max(
    0,
    (Number.isFinite(state.paddleBoostTimer) ? state.paddleBoostTimer : 0) - dt,
  );
  const safeMaxStamina =
    Number.isFinite(state.maxStamina) && state.maxStamina > 0 ? state.maxStamina : 100;
  const safeStamina = Number.isFinite(state.stamina)
    ? Math.max(0, Math.min(safeMaxStamina, state.stamina))
    : 0;
  const canSprint = zone.id === 'road' && state.isSprinting && !isSwimming && safeStamina > 0;

  let nextCol = state.col;
  let nextRow = state.row;
  let facingX = state.facingX;
  let facingY = state.facingY;

  let speed = WALK_SPEED_TILES_PER_SEC;
  if (isSwimming) {
    speed = paddleBoostTimer > 0 ? SWIM_SPEED_PADDLE : SWIM_SPEED_BASE;
  } else if (canSprint) {
    speed = SPRINT_SPEED_TILES_PER_SEC;
  } else if (isCrouching) {
    speed = CROUCH_SPEED_TILES_PER_SEC;
  }

  let stepCol = isMoving ? delta.col * speed * dt : 0;
  const stepRow = isMoving ? delta.row * speed * dt : 0;

  // River current pushes downstream (+col); rhythmic paddling resists 60% of drift
  if (isSwimming) {
    const currentFactor = paddleBoostTimer > 0 ? 0.4 : 1.0;
    stepCol += RIVER_CURRENT_COL_PER_SEC * currentFactor * dt;
  }

  if (stepCol !== 0 || stepRow !== 0) {
    const candidateCol = nextCol + stepCol;
    if (isPositionWalkable(zone, candidateCol, nextRow)) {
      nextCol = candidateCol;
    }

    const candidateRow = nextRow + stepRow;
    if (isPositionWalkable(zone, nextCol, candidateRow)) {
      nextRow = candidateRow;
    }

    if (isMoving) {
      const inputMag = Math.hypot(input.x, input.y);
      if (inputMag >= INPUT_DEADZONE) {
        facingX = input.x / inputMag;
        facingY = input.y / inputMag;
      }
    }
  }

  let stamina = safeStamina;
  let nextIsSprinting = zone.id === 'road' ? state.isSprinting : false;
  if (isSwimming) {
    stamina = Math.max(0, stamina - SWIM_STAMINA_DRAIN_PER_SEC * dt);
  } else if (canSprint && isMoving) {
    stamina = Math.max(0, stamina - SPRINT_STAMINA_DRAIN_PER_SEC * dt);
    if (stamina <= 0) {
      nextIsSprinting = false;
    }
  } else if (isCrouching && isMoving) {
    stamina = Math.max(0, stamina - CROUCH_STAMINA_DRAIN_PER_SEC * dt);
  } else {
    const regen = zone.id === 'road' && !isMoving ? ROAD_PAUSE_REGEN_PER_SEC : STAMINA_REGEN_PER_SEC;
    stamina = Math.min(safeMaxStamina, stamina + regen * dt);
    if (zone.id === 'road' && stamina <= 0) {
      nextIsSprinting = false;
    }
  }

  const nextIsSwimming = isSwimmableTile(zone, nextCol, nextRow);
  const exitCooldown = Math.max(
    0,
    (Number.isFinite(state.exitCooldown) ? state.exitCooldown : 0) - dt,
  );
  const nextState: PlayerState = {
    ...state,
    col: nextCol,
    row: nextRow,
    facingX,
    facingY,
    isMoving,
    isCrouching: nextIsSwimming ? false : isCrouching,
    isSwimming: nextIsSwimming,
    paddleBoostTimer,
    isSprinting: nextIsSprinting,
    inCover: isInCover(zone, nextCol, nextRow),
    stamina,
    maxStamina: safeMaxStamina,
    exitCooldown,
  };

  const nearestInteractable = findNearestInteractable(zone, nextCol, nextRow);
  const triggeredExit =
    exitCooldown <= 0 ? findTriggeredExit(zone, nextCol, nextRow) : null;

  return {
    state: nextState,
    nearestInteractable,
    triggeredExit,
  };
}

export function transitionToZone(state: PlayerState, exit: ZoneExit): PlayerState {
  const targetZone = getZone(exit.targetZone);
  return {
    ...state,
    zoneId: targetZone.id,
    col: exit.targetCol,
    row: exit.targetRow,
    isMoving: false,
    isSwimming: isSwimmableTile(targetZone, exit.targetCol, exit.targetRow),
    paddleBoostTimer: 0,
    isSprinting: false,
    inCover: isInCover(targetZone, exit.targetCol, exit.targetRow),
    exitCooldown: EXIT_COOLDOWN_SECONDS,
  };
}
