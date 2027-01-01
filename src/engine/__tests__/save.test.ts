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
        survival: createInitialSurvivalState(),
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
});
