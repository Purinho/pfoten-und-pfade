import type { ClanState } from './clan';
import type { PlayerState } from './player';
import type { QuestState } from './quests';
import type { SurvivalState } from './survival';
import type { TerritoryState } from './territory';

export type SaveSlotId = 1 | 2 | 3;

export type Season = 'spring' | 'summer' | 'autumn' | 'winter';

export type ZoneId = 'camp' | 'forest' | 'river' | 'meadow' | 'road' | 'border';

export interface GameSavePayload {
  player: PlayerState;
  survival: SurvivalState;
  clan: ClanState;
  territory: TerritoryState;
  quests: QuestState;
  fedStreakDays: number;
  wasWetThisDay: boolean;
  stealthBypassedToday: boolean;
}

export interface SaveDataV1 {
  version: 1;
  slotId: SaveSlotId;
  clanName: string;
  day: number;
  season: Season;
  currentZone: ZoneId;
  savedAt: string;
  payload?: GameSavePayload;
}
