import type { GameSavePayload, SaveDataV1, SaveSlotId, Season, ZoneId } from './types';

export const SAVE_VERSION = 1 as const;
export const SAVE_SLOTS: readonly SaveSlotId[] = [1, 2, 3];
export const ACTIVE_SLOT_STORAGE_KEY = 'active_slot';

const VALID_SEASONS: readonly Season[] = ['spring', 'summer', 'autumn', 'winter'];
const VALID_ZONES: readonly ZoneId[] = ['camp', 'forest', 'river', 'meadow', 'road', 'border'];

export function getSaveSlotKey(slotId: SaveSlotId): string {
  return `slot_${slotId}`;
}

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

function parsePayload(value: unknown): GameSavePayload | undefined {
  if (!isRecord(value)) {
    return undefined;
  }
  const { player, survival, clan, territory, quests, fedStreakDays, wasWetThisDay, stealthBypassedToday } =
    value;
  if (
    !isRecord(player) ||
    !isRecord(survival) ||
    !isRecord(clan) ||
    !isRecord(territory) ||
    !isRecord(quests)
  ) {
    return undefined;
  }
  return {
    player: player as unknown as GameSavePayload['player'],
    survival: survival as unknown as GameSavePayload['survival'],
    clan: clan as unknown as GameSavePayload['clan'],
    territory: territory as unknown as GameSavePayload['territory'],
    quests: quests as unknown as GameSavePayload['quests'],
    fedStreakDays:
      typeof fedStreakDays === 'number' && Number.isFinite(fedStreakDays)
        ? Math.max(0, Math.floor(fedStreakDays))
        : 0,
    wasWetThisDay: Boolean(wasWetThisDay),
    stealthBypassedToday: Boolean(stealthBypassedToday),
  };
}

export function createEmptySave(
  slotId: SaveSlotId,
  clanName: string,
  nowIso: string = new Date().toISOString(),
): SaveDataV1 {
  const safeSavedAt =
    typeof nowIso === 'string' && nowIso.trim().length > 0
      ? nowIso.trim()
      : new Date().toISOString();
  return {
    version: SAVE_VERSION,
    slotId,
    clanName: clanName.trim() || `Clan ${slotId}`,
    day: 1,
    season: 'spring',
    currentZone: 'camp',
    savedAt: safeSavedAt,
  };
}

export function serializeSave(data: SaveDataV1): string {
  return JSON.stringify(data);
}

export function deserializeSave(raw: string): SaveDataV1 | null {
  if (typeof raw !== 'string') {
    return null;
  }
  let parsed: unknown;
  try {
    parsed = JSON.parse(raw);
  } catch {
    return null;
  }

  if (!isRecord(parsed)) {
    return null;
  }

  const { version, slotId, clanName, day, season, currentZone, savedAt, payload } = parsed;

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
  if (
    typeof savedAt !== 'string' ||
    savedAt.trim().length === 0 ||
    !Number.isFinite(Date.parse(savedAt))
  ) {
    return null;
  }

  const parsedPayload = parsePayload(payload);
  const result: SaveDataV1 = {
    version: SAVE_VERSION,
    slotId,
    clanName: clanName.trim(),
    day,
    season,
    currentZone,
    savedAt: savedAt.trim(),
  };
  if (parsedPayload) {
    result.payload = parsedPayload;
  }
  return result;
}
