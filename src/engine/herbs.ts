import type { ZoneId } from './types';
import { type ZoneMap, isPositionWalkable } from './world';

export type HerbId =
  | 'burdock'
  | 'sorrel'
  | 'horsetail'
  | 'catmint'
  | 'willow_bark'
  | 'star_herb';

export interface HerbDefinition {
  id: HerbId;
  name: string;
  effect: string;
  biomeLabel: string;
  primaryZone: ZoneId;
  rare: boolean;
  colorHex: string;
  colorInt: number;
}

export interface HerbNode {
  id: string;
  herbId: HerbId;
  zoneId: ZoneId;
  col: number;
  row: number;
  harvested: boolean;
}

export const HERB_CATALOG: readonly HerbDefinition[] = [
  {
    id: 'burdock',
    name: 'Klettenwurzel',
    effect: 'Heilt tiefe Bisswunden und Infektionen',
    biomeLabel: 'Wald / Waldrand',
    primaryZone: 'forest',
    rare: false,
    colorHex: '#8d5ca6',
    colorInt: 0x8d5ca6,
  },
  {
    id: 'sorrel',
    name: 'Ampferblätter',
    effect: 'Behandelt oberflächliche Kratzer und Schürfwunden',
    biomeLabel: 'Wiese / Lichtung',
    primaryZone: 'meadow',
    rare: false,
    colorHex: '#6ea352',
    colorInt: 0x6ea352,
  },
  {
    id: 'horsetail',
    name: 'Schachtelhalm',
    effect: 'Stoppt Blutungen und stärkt schwache Glieder',
    biomeLabel: 'Flussufer / Feuchtgebiet',
    primaryZone: 'river',
    rare: false,
    colorHex: '#4b9b8e',
    colorInt: 0x4b9b8e,
  },
  {
    id: 'catmint',
    name: 'Katzenminze',
    effect: 'Senkt Fieber und lindert Husten',
    biomeLabel: 'Wiese / nahe Straße',
    primaryZone: 'meadow',
    rare: false,
    colorHex: '#6f8ad6',
    colorInt: 0x6f8ad6,
  },
  {
    id: 'willow_bark',
    name: 'Weidenrinde',
    effect: 'Lindert Schmerzen bei Verletzungen',
    biomeLabel: 'Flussufer / Weidenhain',
    primaryZone: 'river',
    rare: false,
    colorHex: '#b48a54',
    colorInt: 0xb48a54,
  },
  {
    id: 'star_herb',
    name: 'Sternenkraut',
    effect: 'Wiederbelebung einer gefallenen Katze (bei der Heilerin)',
    biomeLabel: 'Flussufer · nach Sommer-Stürmen',
    primaryZone: 'river',
    rare: true,
    colorHex: '#f1d46b',
    colorInt: 0xf1d46b,
  },
];

const HERB_MAP: Record<HerbId, HerbDefinition> = HERB_CATALOG.reduce(
  (acc, def) => {
    acc[def.id] = def;
    return acc;
  },
  {} as Record<HerbId, HerbDefinition>,
);

export function getHerbDefinition(id: HerbId): HerbDefinition {
  return HERB_MAP[id];
}

export function createInitialHerbInventory(): Record<HerbId, number> {
  return {
    burdock: 0,
    sorrel: 0,
    horsetail: 0,
    catmint: 0,
    willow_bark: 0,
    star_herb: 0,
  };
}

function findNearestWalkableSpot(
  zone: ZoneMap,
  targetCol: number,
  targetRow: number,
  used: ReadonlySet<string>,
): { col: number; row: number } | null {
  for (let radius = 0; radius <= 5; radius += 1) {
    for (let dr = -radius; dr <= radius; dr += 1) {
      for (let dc = -radius; dc <= radius; dc += 1) {
        if (radius > 0 && Math.abs(dc) !== radius && Math.abs(dr) !== radius) {
          continue;
        }
        const col = Math.floor(targetCol) + dc;
        const row = Math.floor(targetRow) + dr;
        if (col < 2 || row < 2 || col >= zone.width - 2 || row >= zone.height - 2) {
          continue;
        }
        const tile = zone.tiles[row][col];
        if (
          tile === 'exit' ||
          tile === 'water' ||
          tile === 'river_water' ||
          tile === 'road_asphalt' ||
          tile === 'cave_wall'
        ) {
          continue;
        }
        const key = `${col},${row}`;
        if (used.has(key)) {
          continue;
        }
        if (isPositionWalkable(zone, col + 0.5, row + 0.5)) {
          return { col: col + 0.5, row: row + 0.5 };
        }
      }
    }
  }
  return null;
}

export function createZoneHerbNodes(
  zone: ZoneMap,
  options?: { includeStarHerb?: boolean },
): HerbNode[] {
  const includeStarHerb = options?.includeStarHerb ?? true;
  const specsByZone: Partial<Record<ZoneMap['id'], Array<{ id: string; herbId: HerbId; col: number; row: number }>>> = {
    forest: [
      { id: 'forest_burdock_1', herbId: 'burdock', col: 8, row: 14 },
      { id: 'forest_burdock_2', herbId: 'burdock', col: 14, row: 11 },
      { id: 'forest_burdock_3', herbId: 'burdock', col: 19, row: 15 },
      { id: 'forest_burdock_4', herbId: 'burdock', col: 15, row: 21 },
      { id: 'forest_sorrel_1', herbId: 'sorrel', col: 25, row: 15 },
      { id: 'forest_sorrel_2', herbId: 'sorrel', col: 24, row: 17 },
      { id: 'forest_horsetail_1', herbId: 'horsetail', col: 23, row: 25 },
      { id: 'forest_horsetail_2', herbId: 'horsetail', col: 25, row: 22 },
    ],
    river: [
      { id: 'river_horsetail_1', herbId: 'horsetail', col: 9, row: 10 },
      { id: 'river_horsetail_2', herbId: 'horsetail', col: 20, row: 17 },
      { id: 'river_willow_1', herbId: 'willow_bark', col: 11, row: 21 },
      { id: 'river_willow_2', herbId: 'willow_bark', col: 22, row: 22 },
      { id: 'river_star_herb_1', herbId: 'star_herb', col: 24, row: 24 },
    ],
    meadow: [
      { id: 'meadow_sorrel_1', herbId: 'sorrel', col: 10, row: 16 },
      { id: 'meadow_sorrel_2', herbId: 'sorrel', col: 19, row: 15 },
      { id: 'meadow_catmint_1', herbId: 'catmint', col: 12, row: 9 },
      { id: 'meadow_catmint_2', herbId: 'catmint', col: 20, row: 8 },
    ],
    road: [
      { id: 'road_catmint_1', herbId: 'catmint', col: 22, row: 16 },
      { id: 'road_burdock_1', herbId: 'burdock', col: 25, row: 7 },
    ],
  };

  const specs = specsByZone[zone.id];
  if (!specs) {
    return [];
  }

  const used = new Set<string>();
  const nodes: HerbNode[] = [];

  for (const spec of specs) {
    if (spec.herbId === 'star_herb' && !includeStarHerb) {
      continue;
    }
    const spot = findNearestWalkableSpot(zone, spec.col, spec.row, used);
    if (!spot) {
      continue;
    }
    used.add(`${Math.floor(spot.col)},${Math.floor(spot.row)}`);
    nodes.push({
      id: spec.id,
      herbId: spec.herbId,
      zoneId: zone.id,
      col: spot.col,
      row: spot.row,
      harvested: false,
    });
  }

  return nodes;
}

export function findNearestHerbNode(
  nodes: readonly HerbNode[],
  col: number,
  row: number,
  radius: number = 1.5,
): HerbNode | null {
  if (
    !Number.isFinite(col) ||
    !Number.isFinite(row) ||
    !Number.isFinite(radius) ||
    radius < 0
  ) {
    return null;
  }
  let best: HerbNode | null = null;
  let bestDist = Number.POSITIVE_INFINITY;

  for (const node of nodes) {
    if (node.harvested) {
      continue;
    }
    const dist = Math.hypot(col - node.col, row - node.row);
    if (dist <= radius && dist < bestDist) {
      best = node;
      bestDist = dist;
    }
  }

  return best;
}
