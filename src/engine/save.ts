import type { SaveDataV1, SaveSlotId, Season, ZoneId } from './types';

export const SAVE_VERSION = 1 as const;
export const SAVE_SLOTS: readonly SaveSlotId[] = [1, 2, 3];

const VALID_SEASONS: readonly Season[] = ['spring', 'summer', 'autumn', 'winter'];
const VALID_ZONES: readonly ZoneId[] = ['camp', 'forest', 'river', 'meadow', 'road', 'border'];

function isRecord(value: unknown): value is Record<string, unknown> {
  return typeof value === 'object' && value !== null && !Array.isArray(value);
}

function isValidSlotId(value: unknown): value is SaveSlotId {
  return value === 1 || value === 2 || value === 3;
}

function isValidSeason(value: unknown): value is Season {
  return typeof value === 'string' && VALID_SEASONS.includes(value as Season);
}

function isValidZone(value: unknown): value is ZoneId {
  return typeof value === 'string' && VALID_ZONES.includes(value as ZoneId);
}

export function createEmptySave(
  slotId: SaveSlotId,
  clanName: string,
  nowIso: string = new Date().toISOString(),
): SaveDataV1 {
  return {
    version: SAVE_VERSION,
    slotId,
    clanName: clanName.trim() || `Clan ${slotId}`,
    day: 1,
    season: 'spring',
    currentZone: 'camp',
    savedAt: nowIso,
  };
}

export function serializeSave(data: SaveDataV1): string {
  return JSON.stringify(data);
}

export function deserializeSave(raw: string): SaveDataV1 | null {
  let parsed: unknown;
  try {
    parsed = JSON.parse(raw);
  } catch {
    return null;
  }

  if (!isRecord(parsed)) {
    return null;
  }

  const { version, slotId, clanName, day, season, currentZone, savedAt } = parsed;

  if (version !== SAVE_VERSION) {
    return null;
  }
  if (!isValidSlotId(slotId)) {
    return null;
  }
  if (typeof clanName !== 'string' || clanName.trim().length === 0) {
    return null;
  }
  if (typeof day !== 'number' || !Number.isInteger(day) || day < 1) {
    return null;
  }
  if (!isValidSeason(season)) {
    return null;
  }
  if (!isValidZone(currentZone)) {
    return null;
  }
  if (typeof savedAt !== 'string' || savedAt.length === 0) {
    return null;
  }

  return {
    version: SAVE_VERSION,
    slotId,
    clanName,
    day,
    season,
    currentZone,
    savedAt,
  };
}
