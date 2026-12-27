import { describe, expect, it } from 'vitest';
import {
  SAVE_SLOTS,
  SAVE_VERSION,
  createEmptySave,
  deserializeSave,
  serializeSave,
} from '../save';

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
  });
});
