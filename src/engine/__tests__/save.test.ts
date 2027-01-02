import { describe, expect, it } from 'vitest';
import {
  ACTIVE_SLOT_STORAGE_KEY,
  SAVE_SLOTS,
  SAVE_VERSION,
  createEmptySave,
  deserializeSave,
  getSaveSlotKey,
  serializeSave,
} from '../save';
import { createInitialClanState } from '../clan';
import { createInitialPlayerState } from '../player';
import { createInitialQuestState } from '../quests';
import { createInitialSurvivalState } from '../survival';
import { createInitialTerritoryState } from '../territory';
import { getZone } from '../world';

describe('save serialization', () => {
  it('exposes exactly three save slots', () => {
    expect(SAVE_SLOTS).toEqual([1, 2, 3]);
  });

  it('creates and roundtrips a valid SaveDataV1 record', () => {
    const save = createEmptySave(2, 'Moosclan', '2026-12-27T12:00:00.000Z');
    expect(save).toEqual({
      version: SAVE_VERSION,
      slotId: 2,
      clanName: 'Moosclan',
      day: 1,
      season: 'spring',
      currentZone: 'camp',
      savedAt: '2026-12-27T12:00:00.000Z',
    });

    const roundtrip = deserializeSave(serializeSave(save));
    expect(roundtrip).toEqual(save);
  });

  it('falls back to default clan name when blank', () => {
    const save = createEmptySave(3, '   ', '2026-12-27T12:00:00.000Z');
    expect(save.clanName).toBe('Clan 3');
  });

  it('rejects invalid JSON, wrong version, bad slotId, and invalid fields', () => {
    expect(deserializeSave('{broken json')).toBeNull();
    expect(deserializeSave('null')).toBeNull();
    expect(
      deserializeSave(
        JSON.stringify({
          version: 2,
          slotId: 1,
          clanName: 'A',
          day: 1,
          season: 'spring',
          currentZone: 'camp',
          savedAt: '2026-12-27T12:00:00.000Z',
        }),
      ),
    ).toBeNull();
    expect(
      deserializeSave(
        JSON.stringify({
          version: 1,
          slotId: 4,
          clanName: 'A',
          day: 1,
          season: 'spring',
          currentZone: 'camp',
          savedAt: '2026-12-27T12:00:00.000Z',
        }),
      ),
    ).toBeNull();
    expect(
      deserializeSave(
        JSON.stringify({
          version: 1,
          slotId: 1,
          clanName: 'A',
          day: 0,
          season: 'spring',
          currentZone: 'camp',
          savedAt: '2026-12-27T12:00:00.000Z',
        }),
      ),
    ).toBeNull();
    expect(
      deserializeSave(
        JSON.stringify({
          version: 1,
          slotId: 1,
          clanName: 'A',
          day: 1,
          season: 'monsoon',
          currentZone: 'camp',
          savedAt: '2026-12-27T12:00:00.000Z',
        }),
      ),
    ).toBeNull();

    // Rejects invalid ISO savedAt, whitespace clanName, non-integer day, extra fields stripped
    expect(
      deserializeSave(
        JSON.stringify({
          version: 1,
          slotId: 1,
          clanName: 'A',
          day: 1,
          season: 'spring',
          currentZone: 'camp',
          savedAt: 'not-a-date',
        }),
      ),
    ).toBeNull();
    expect(
      deserializeSave(
        JSON.stringify({
          version: 1,
          slotId: 1,
          clanName: '   ',
          day: 1,
          season: 'spring',
          currentZone: 'camp',
          savedAt: '2026-12-27T12:00:00.000Z',
        }),
      ),
    ).toBeNull();
    expect(
      deserializeSave(
        JSON.stringify({
          version: 1,
          slotId: 1,
          clanName: 'A',
          day: 1.5,
          season: 'spring',
          currentZone: 'camp',
          savedAt: '2026-12-27T12:00:00.000Z',
        }),
      ),
    ).toBeNull();

    // Trims clanName and strips unknown properties
    const cleaned = deserializeSave(
      JSON.stringify({
        version: 1,
        slotId: 1,
        clanName: '  Moosclan  ',
        day: 5,
        season: 'autumn',
        currentZone: 'river',
        savedAt: '2026-12-27T12:00:00.000Z',
        unexpected: 'ignored',
      }),
    );
    expect(cleaned).toEqual({
      version: 1,
      slotId: 1,
      clanName: 'Moosclan',
      day: 5,
      season: 'autumn',
      currentZone: 'river',
      savedAt: '2026-12-27T12:00:00.000Z',
    });
  });

  it('roundtrips a full SaveDataV1 with GameSavePayload and exposes slot keys', () => {
    expect(getSaveSlotKey(1)).toBe('slot_1');
    expect(getSaveSlotKey(2)).toBe('slot_2');
    expect(getSaveSlotKey(3)).toBe('slot_3');
    expect(ACTIVE_SLOT_STORAGE_KEY).toBe('active_slot');

    const zone = getZone('forest');
    const save = {
      ...createEmptySave(1, 'Sternenpfad', '2027-01-01T12:00:00.000Z'),
      day: 4,
      season: 'summer' as const,
      currentZone: 'forest' as const,
      payload: {
        player: createInitialPlayerState(zone),
        survival: {
          ...createInitialSurvivalState(),
          day: 4,
          season: 'summer' as const,
        },
        clan: createInitialClanState(),
        territory: createInitialTerritoryState(),
        quests: createInitialQuestState(),
        fedStreakDays: 3,
        wasWetThisDay: true,
        stealthBypassedToday: false,
      },
    };

    const roundtrip = deserializeSave(serializeSave(save));
    expect(roundtrip).toEqual(save);
    expect(roundtrip?.payload?.fedStreakDays).toBe(3);
    expect(roundtrip?.payload?.wasWetThisDay).toBe(true);
    expect(roundtrip?.payload?.stealthBypassedToday).toBe(false);
  });

  it('rejects non-ISO savedAt strings and corrupted or mismatched payloads', () => {
    const base = {
      version: 1 as const,
      slotId: 1 as const,
      clanName: 'Moosclan',
      day: 2,
      season: 'spring' as const,
      currentZone: 'camp' as const,
      savedAt: '2026-12-27T12:00:00.000Z',
    };

    for (const badDate of ['1', '2026', '2026-12-27', 'yesterday']) {
      expect(deserializeSave(JSON.stringify({ ...base, savedAt: badDate }))).toBeNull();
    }

    const validPayload = {
      player: createInitialPlayerState(getZone('camp')),
      survival: { ...createInitialSurvivalState(), day: 2, season: 'spring' as const },
      clan: createInitialClanState(),
      territory: createInitialTerritoryState(),
      quests: createInitialQuestState(),
      fedStreakDays: 0,
      wasWetThisDay: false,
      stealthBypassedToday: false,
    };

    // Valid baseline succeeds
    expect(deserializeSave(JSON.stringify({ ...base, payload: validPayload }))).not.toBeNull();

    // Non-object / empty payload rejected
    expect(deserializeSave(JSON.stringify({ ...base, payload: null }))).toBeNull();
    expect(deserializeSave(JSON.stringify({ ...base, payload: {} }))).toBeNull();

    // Metadata mismatches rejected
    expect(
      deserializeSave(
        JSON.stringify({
          ...base,
          day: 9,
          payload: validPayload,
        }),
      ),
    ).toBeNull();
    expect(
      deserializeSave(
        JSON.stringify({
          ...base,
          season: 'winter',
          payload: validPayload,
        }),
      ),
    ).toBeNull();
    expect(
      deserializeSave(
        JSON.stringify({
          ...base,
          currentZone: 'forest',
          payload: validPayload,
        }),
      ),
    ).toBeNull();

    // Missing required arrays or bad herbs record rejected
    expect(
      deserializeSave(
        JSON.stringify({
          ...base,
          payload: { ...validPayload, survival: { ...validPayload.survival, conditions: 'bad' } },
        }),
      ),
    ).toBeNull();
    expect(
      deserializeSave(
        JSON.stringify({
          ...base,
          payload: { ...validPayload, survival: { ...validPayload.survival, herbs: null } },
        }),
      ),
    ).toBeNull();
    expect(
      deserializeSave(
        JSON.stringify({
          ...base,
          payload: { ...validPayload, clan: { ...validPayload.clan, companions: {} } },
        }),
      ),
    ).toBeNull();
    expect(
      deserializeSave(
        JSON.stringify({
          ...base,
          payload: { ...validPayload, clan: { ...validPayload.clan, kits: null } },
        }),
      ),
    ).toBeNull();
    expect(
      deserializeSave(
        JSON.stringify({
          ...base,
          payload: { ...validPayload, clan: { ...validPayload.clan, strays: null } },
        }),
      ),
    ).toBeNull();
    expect(
      deserializeSave(
        JSON.stringify({
          ...base,
          payload: {
            ...validPayload,
            territory: { ...validPayload.territory, borderPoints: null },
          },
        }),
      ),
    ).toBeNull();
    expect(
      deserializeSave(
        JSON.stringify({
          ...base,
          payload: {
            ...validPayload,
            territory: { ...validPayload.territory, markedTodayIds: 'none' },
          },
        }),
      ),
    ).toBeNull();
    expect(
      deserializeSave(
        JSON.stringify({
          ...base,
          payload: { ...validPayload, quests: { ...validPayload.quests, activeIds: null } },
        }),
      ),
    ).toBeNull();
    expect(
      deserializeSave(
        JSON.stringify({
          ...base,
          payload: { ...validPayload, quests: { ...validPayload.quests, completedIds: {} } },
        }),
      ),
    ).toBeNull();

    // Non-finite numbers (serialized as null in JSON) rejected
    expect(
      deserializeSave(
        JSON.stringify({
          ...base,
          payload: { ...validPayload, player: { ...validPayload.player, stamina: Number.NaN } },
        }),
      ),
    ).toBeNull();
    expect(
      deserializeSave(
        JSON.stringify({
          ...base,
          payload: { ...validPayload, player: { ...validPayload.player, maxStamina: 0 } },
        }),
      ),
    ).toBeNull();
    expect(
      deserializeSave(
        JSON.stringify({
          ...base,
          payload: {
            ...validPayload,
            survival: {
              ...validPayload.survival,
              conditions: [
                {
                  id: 'c1',
                  kind: 'scratch',
                  name: 'Kratzer',
                  cureHerbId: 'sorrel',
                  daysUntreated: Number.NaN,
                  severity: 'mild',
                },
              ],
            },
          },
        }),
      ),
    ).toBeNull();
  });
});
