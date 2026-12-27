export type SaveSlotId = 1 | 2 | 3;

export type Season = 'spring' | 'summer' | 'autumn' | 'winter';

export type ZoneId = 'camp' | 'forest' | 'river' | 'meadow' | 'road' | 'border';

export interface SaveDataV1 {
  version: 1;
  slotId: SaveSlotId;
  clanName: string;
  day: number;
  season: Season;
  currentZone: ZoneId;
  savedAt: string;
}
