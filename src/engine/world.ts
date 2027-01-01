import type { GridPoint } from './iso';
import type { ZoneId } from './types';

export type TileKind =
  | 'grass'
  | 'moss'
  | 'dirt_path'
  | 'stone'
  | 'cave_floor'
  | 'cave_wall'
  | 'water'
  | 'river_water'
  | 'road_asphalt'
  | 'road_median'
  | 'moss_bed'
  | 'prey_pile'
  | 'exit';

export type PropKind =
  | 'tree'
  | 'bush'
  | 'rock'
  | 'fern'
  | 'moss_bed'
  | 'prey_pile'
  | 'signpost';

export interface WorldProp {
  id: string;
  kind: PropKind;
  col: number;
  row: number;
  blocksMovement: boolean;
  providesCover: boolean;
  scale?: number;
  variant?: number;
}

export interface ZoneExit {
  id: string;
  col: number;
  row: number;
  radius: number;
  targetZone: ZoneId;
  targetCol: number;
  targetRow: number;
  label: string;
}

export interface Interactable {
  id: string;
  kind: 'moss_bed' | 'prey_pile' | 'exit' | 'signpost';
  col: number;
  row: number;
  radius: number;
  label: string;
  description: string;
  targetZone?: ZoneId;
  exitId?: string;
}

export interface ZoneMap {
  id: ZoneId;
  name: string;
  width: number;
  height: number;
  tiles: TileKind[][];
  props: WorldProp[];
  exits: ZoneExit[];
  interactables: Interactable[];
  spawn: GridPoint;
  ambientColor: number;
}

const NON_WALKABLE_TILES: ReadonlySet<TileKind> = new Set<TileKind>([
  'cave_wall',
  'water',
]);

function hash2D(col: number, row: number, seed: number): number {
  let n = col * 374761393 + row * 668265263 + seed * 1442695041;
  n = (n ^ (n >>> 13)) * 1274126177;
  n = n ^ (n >>> 16);
  return ((n >>> 0) % 1000) / 1000;
}

function createTileGrid(width: number, height: number, fill: TileKind): TileKind[][] {
  const tiles: TileKind[][] = [];
  for (let row = 0; row < height; row += 1) {
    const line: TileKind[] = [];
    for (let col = 0; col < width; col += 1) {
      line.push(fill);
    }
    tiles.push(line);
  }
  return tiles;
}

function paintDisk(
  tiles: TileKind[][],
  centerCol: number,
  centerRow: number,
  radius: number,
  kind: TileKind,
): void {
  const height = tiles.length;
  const width = tiles[0].length;
  const r2 = radius * radius;
  for (let row = 0; row < height; row += 1) {
    for (let col = 0; col < width; col += 1) {
      const dc = col - centerCol;
      const dr = row - centerRow;
      if (dc * dc + dr * dr <= r2) {
        tiles[row][col] = kind;
      }
    }
  }
}

function paintPath(
  tiles: TileKind[][],
  points: readonly GridPoint[],
  halfWidth: number,
  kind: TileKind = 'dirt_path',
): void {
  const height = tiles.length;
  const width = tiles[0].length;
  for (let i = 0; i < points.length - 1; i += 1) {
    const a = points[i];
    const b = points[i + 1];
    const steps = Math.max(
      1,
      Math.ceil(Math.hypot(b.col - a.col, b.row - a.row) * 3),
    );
    for (let s = 0; s <= steps; s += 1) {
      const t = s / steps;
      const c = a.col + (b.col - a.col) * t;
      const r = a.row + (b.row - a.row) * t;
      for (let row = Math.floor(r - halfWidth); row <= Math.ceil(r + halfWidth); row += 1) {
        for (let col = Math.floor(c - halfWidth); col <= Math.ceil(c + halfWidth); col += 1) {
          if (row >= 0 && row < height && col >= 0 && col < width) {
            if (Math.hypot(col - c, row - r) <= halfWidth) {
              tiles[row][col] = kind;
            }
          }
        }
      }
    }
  }
}

function isNearPoint(
  col: number,
  row: number,
  points: readonly GridPoint[],
  minDistance: number,
): boolean {
  const d2 = minDistance * minDistance;
  for (const p of points) {
    const dc = col - p.col;
    const dr = row - p.row;
    if (dc * dc + dr * dr < d2) {
      return true;
    }
  }
  return false;
}

function buildCampZone(): ZoneMap {
  const width = 26;
  const height = 26;
  const tiles = createTileGrid(width, height, 'moss');

  for (let row = 0; row < height; row += 1) {
    for (let col = 0; col < width; col += 1) {
      const noise = hash2D(col, row, 17);
      if (col + row > 25 && noise > 0.35) {
        tiles[row][col] = 'grass';
      } else if (noise > 0.72) {
        tiles[row][col] = 'grass';
      }
    }
  }

  paintDisk(tiles, 8, 9, 6.2, 'stone');
  paintDisk(tiles, 8, 9, 4.9, 'cave_floor');
  paintDisk(tiles, 12, 8, 3.2, 'cave_floor');

  for (let row = 0; row < height; row += 1) {
    for (let col = 0; col < width; col += 1) {
      const isEdge = row <= 1 || row >= height - 2 || col <= 1 || col >= width - 2;
      if (isEdge) {
        tiles[row][col] = 'cave_wall';
      }
    }
  }
  paintDisk(tiles, 3, 4, 3.5, 'cave_wall');
  paintDisk(tiles, 4, 21, 3.0, 'cave_wall');
  paintDisk(tiles, 21, 4, 2.8, 'cave_wall');
  paintDisk(tiles, 21, 22, 2.8, 'cave_wall');

  paintDisk(tiles, 10, 12, 2.3, 'dirt_path');
  paintPath(
    tiles,
    [
      { col: 8, row: 9 },
      { col: 10, row: 12 },
      { col: 14, row: 13 },
      { col: 19, row: 13 },
      { col: 25, row: 13 },
    ],
    1.15,
    'dirt_path',
  );

  tiles[8][7] = 'moss_bed';
  tiles[8][12] = 'prey_pile';

  for (let row = 12; row <= 14; row += 1) {
    tiles[row][24] = 'exit';
    tiles[row][25] = 'exit';
  }
  for (let row = 12; row <= 14; row += 1) {
    for (let col = 20; col <= 23; col += 1) {
      tiles[row][col] = 'dirt_path';
    }
  }

  const spawn: GridPoint = { col: 10.5, row: 12.5 };

  const exits: ZoneExit[] = [
    {
      id: 'camp_to_forest',
      col: 24,
      row: 13,
      radius: 1.15,
      targetZone: 'forest',
      targetCol: 3.5,
      targetRow: 15.5,
      label: 'Zum Wald',
    },
  ];

  const props: WorldProp[] = [
    { id: 'camp_moss_bed', kind: 'moss_bed', col: 7, row: 8, blocksMovement: false, providesCover: false, scale: 1.15 },
    { id: 'camp_prey_pile', kind: 'prey_pile', col: 12, row: 8, blocksMovement: false, providesCover: false, scale: 1.05 },
    { id: 'camp_rock_1', kind: 'rock', col: 5, row: 12, blocksMovement: true, providesCover: false, scale: 1.2 },
    { id: 'camp_rock_2', kind: 'rock', col: 14, row: 7, blocksMovement: true, providesCover: false, scale: 1.05 },
    { id: 'camp_rock_3', kind: 'rock', col: 16, row: 10, blocksMovement: true, providesCover: false, scale: 0.9 },
    { id: 'camp_rock_4', kind: 'rock', col: 8, row: 18, blocksMovement: true, providesCover: false, scale: 1.15 },
    { id: 'camp_rock_5', kind: 'rock', col: 18, row: 18, blocksMovement: true, providesCover: false, scale: 0.95 },
    { id: 'camp_bush_1', kind: 'bush', col: 14, row: 16, blocksMovement: false, providesCover: true, scale: 1.1 },
    { id: 'camp_bush_2', kind: 'bush', col: 15, row: 16, blocksMovement: false, providesCover: true, scale: 0.95 },
    { id: 'camp_bush_3', kind: 'bush', col: 18, row: 10, blocksMovement: false, providesCover: true, scale: 1.05 },
    { id: 'camp_bush_4', kind: 'bush', col: 11, row: 17, blocksMovement: false, providesCover: true, scale: 1.0 },
    { id: 'camp_bush_5', kind: 'bush', col: 20, row: 16, blocksMovement: false, providesCover: true, scale: 1.0 },
    { id: 'camp_fern_1', kind: 'fern', col: 6, row: 14, blocksMovement: false, providesCover: false, scale: 0.95 },
    { id: 'camp_fern_2', kind: 'fern', col: 9, row: 15, blocksMovement: false, providesCover: false, scale: 0.9 },
    { id: 'camp_fern_3', kind: 'fern', col: 16, row: 19, blocksMovement: false, providesCover: false, scale: 1.0 },
    { id: 'camp_fern_4', kind: 'fern', col: 19, row: 8, blocksMovement: false, providesCover: false, scale: 0.9 },
    { id: 'camp_fern_5', kind: 'fern', col: 21, row: 10, blocksMovement: false, providesCover: false, scale: 1.05 },
    { id: 'camp_fern_6', kind: 'fern', col: 13, row: 19, blocksMovement: false, providesCover: false, scale: 0.85 },
  ];

  const treeCandidates: GridPoint[] = [
    { col: 17, row: 5 }, { col: 19, row: 6 }, { col: 21, row: 8 },
    { col: 22, row: 9 }, { col: 22, row: 17 }, { col: 20, row: 19 },
    { col: 18, row: 21 }, { col: 15, row: 21 }, { col: 12, row: 22 },
    { col: 9, row: 21 }, { col: 6, row: 19 }, { col: 4, row: 17 },
    { col: 4, row: 15 }, { col: 15, row: 4 }, { col: 12, row: 3 },
  ];

  treeCandidates.forEach((pt, idx) => {
    if (!NON_WALKABLE_TILES.has(tiles[pt.row][pt.col])) {
      props.push({
        id: `camp_tree_${idx + 1}`,
        kind: 'tree',
        col: pt.col,
        row: pt.row,
        blocksMovement: true,
        providesCover: false,
        scale: 0.92 + hash2D(pt.col, pt.row, 9) * 0.3,
        variant: idx % 3,
      });
    }
  });

  const interactables: Interactable[] = [
    {
      id: 'interact_moss_bed',
      kind: 'moss_bed',
      col: 7,
      row: 8,
      radius: 1.65,
      label: 'Moosbett',
      description: 'Ein weiches, geschütztes Moosbett. Hier ruht der Clan, wenn der Tag endet.',
    },
    {
      id: 'interact_prey_pile',
      kind: 'prey_pile',
      col: 12,
      row: 8,
      radius: 1.65,
      label: 'Vorratsplatz',
      description: 'Der Vorratsplatz des Clans. Frisch gejagte Beute wird hier für alle abgelegt.',
    },
    {
      id: 'interact_exit_forest',
      kind: 'exit',
      col: 24,
      row: 13,
      radius: 2.0,
      label: 'Zum Wald',
      description: 'Der Waldpfad führt hinaus in das dichte Jagdgebiet.',
      targetZone: 'forest',
      exitId: 'camp_to_forest',
    },
  ];

  return {
    id: 'camp',
    name: 'Höhle & Lager',
    width,
    height,
    tiles,
    props,
    exits,
    interactables,
    spawn,
    ambientColor: 0x222c23,
  };
}

function buildForestZone(): ZoneMap {
  const width = 32;
  const height = 32;
  const tiles = createTileGrid(width, height, 'grass');

  for (let row = 0; row < height; row += 1) {
    for (let col = 0; col < width; col += 1) {
      const n = hash2D(col, row, 41);
      const n2 = hash2D(Math.floor(col / 2), Math.floor(row / 2), 97);
      if (n2 > 0.55 || n > 0.72) {
        tiles[row][col] = 'moss';
      }
    }
  }

  const mainTrail: GridPoint[] = [
    { col: 0, row: 15.5 },
    { col: 5, row: 15.5 },
    { col: 10, row: 15 },
    { col: 16, row: 14 },
    { col: 22, row: 15 },
    { col: 31, row: 16 },
  ];
  const northTrail: GridPoint[] = [
    { col: 16, row: 14 },
    { col: 16, row: 9 },
    { col: 16, row: 1 },
  ];
  const southTrail: GridPoint[] = [
    { col: 16, row: 14 },
    { col: 15, row: 20 },
    { col: 15, row: 31 },
  ];

  paintPath(tiles, mainTrail, 1.15, 'dirt_path');
  paintPath(tiles, northTrail, 1.05, 'dirt_path');
  paintPath(tiles, southTrail, 1.05, 'dirt_path');

  paintDisk(tiles, 25, 16, 3.0, 'moss');
  paintDisk(tiles, 25, 16, 1.6, 'grass');

  // Decorative woodland brook along southeast edge (non-walkable water)
  paintPath(
    tiles,
    [
      { col: 23, row: 30 },
      { col: 25, row: 26 },
      { col: 27, row: 22 },
      { col: 30, row: 21 },
    ],
    1.1,
    'water',
  );

  // West exit corridor (to camp)
  for (let row = 14; row <= 17; row += 1) {
    tiles[row][0] = 'exit';
    tiles[row][1] = 'exit';
    for (let col = 2; col <= 5; col += 1) {
      tiles[row][col] = 'dirt_path';
    }
  }
  // North exit corridor (to meadow)
  for (let col = 15; col <= 17; col += 1) {
    tiles[0][col] = 'exit';
    tiles[1][col] = 'exit';
    for (let row = 2; row <= 4; row += 1) {
      tiles[row][col] = 'dirt_path';
    }
  }
  // South exit corridor (to river)
  for (let col = 14; col <= 16; col += 1) {
    tiles[30][col] = 'exit';
    tiles[31][col] = 'exit';
    for (let row = 27; row <= 29; row += 1) {
      tiles[row][col] = 'dirt_path';
    }
  }
  // East exit corridor (to road)
  for (let row = 15; row <= 17; row += 1) {
    tiles[row][30] = 'exit';
    tiles[row][31] = 'exit';
    for (let col = 27; col <= 29; col += 1) {
      tiles[row][col] = 'dirt_path';
    }
  }

  const spawn: GridPoint = { col: 3.5, row: 15.5 };

  const exits: ZoneExit[] = [
    {
      id: 'forest_to_camp',
      col: 1,
      row: 15.5,
      radius: 1.15,
      targetZone: 'camp',
      targetCol: 21.5,
      targetRow: 13,
      label: 'Zur Höhle',
    },
    {
      id: 'forest_to_meadow',
      col: 16,
      row: 1,
      radius: 1.15,
      targetZone: 'meadow',
      targetCol: 14,
      targetRow: 23.5,
      label: 'Richtung Wiese',
    },
    {
      id: 'forest_to_river',
      col: 15,
      row: 30,
      radius: 1.15,
      targetZone: 'river',
      targetCol: 15,
      targetRow: 3.5,
      label: 'Richtung Flussufer',
    },
    {
      id: 'forest_to_road',
      col: 30,
      row: 16,
      radius: 1.15,
      targetZone: 'road',
      targetCol: 3.5,
      targetRow: 14,
      label: 'Zur Straße',
    },
  ];

  const protectedPoints: GridPoint[] = [
    spawn,
    { col: 1, row: 15.5 },
    { col: 16, row: 1 },
    { col: 16, row: 3.5 },
    { col: 15, row: 30 },
    { col: 15, row: 27 },
    { col: 30, row: 16 },
    { col: 27.5, row: 16 },
    { col: 16, row: 14 },
    { col: 25, row: 16 },
  ];

  const props: WorldProp[] = [];
  let propCounter = 1;
  for (let row = 0; row < height; row += 1) {
    for (let col = 0; col < width; col += 1) {
      const tile = tiles[row][col];
      if (tile === 'dirt_path' || tile === 'exit' || tile === 'water') {
        continue;
      }
      if (isNearPoint(col, row, protectedPoints, 2.3)) {
        continue;
      }

      const isBorder = row <= 1 || row >= height - 2 || col <= 1 || col >= width - 2;
      const r = hash2D(col, row, 211);
      const r2 = hash2D(col, row, 307);

      if (isBorder) {
        if (
          (col <= 2 && row >= 13 && row <= 18) ||
          (row <= 2 && col >= 13 && col <= 19) ||
          (row >= height - 3 && col >= 12 && col <= 18) ||
          (col >= width - 3 && row >= 13 && row <= 19)
        ) {
          continue;
        }
        if (r > 0.22) {
          props.push({
            id: `forest_tree_${propCounter++}`,
            kind: 'tree',
            col,
            row,
            blocksMovement: true,
            providesCover: false,
            scale: 0.95 + r2 * 0.35,
            variant: Math.floor(r2 * 3),
          });
        }
        continue;
      }

      const checkerSpacing = (col + row) % 2 === 0;
      if (checkerSpacing && r > 0.8) {
        props.push({
          id: `forest_tree_${propCounter++}`,
          kind: 'tree',
          col,
          row,
          blocksMovement: true,
          providesCover: false,
          scale: 0.9 + r2 * 0.35,
          variant: Math.floor(r2 * 3),
        });
      } else if (r > 0.62 && r <= 0.72) {
        props.push({
          id: `forest_bush_${propCounter++}`,
          kind: 'bush',
          col,
          row,
          blocksMovement: false,
          providesCover: true,
          scale: 0.9 + r2 * 0.3,
          variant: Math.floor(r2 * 2),
        });
      } else if (r < 0.045) {
        props.push({
          id: `forest_rock_${propCounter++}`,
          kind: 'rock',
          col,
          row,
          blocksMovement: true,
          providesCover: false,
          scale: 0.8 + r2 * 0.4,
          variant: Math.floor(r2 * 2),
        });
      } else if (r >= 0.045 && r < 0.13) {
        props.push({
          id: `forest_fern_${propCounter++}`,
          kind: 'fern',
          col,
          row,
          blocksMovement: false,
          providesCover: false,
          scale: 0.8 + r2 * 0.35,
        });
      }
    }
  }

  const keyBushes: GridPoint[] = [
    { col: 7, row: 13 },
    { col: 9, row: 17 },
    { col: 13, row: 12 },
    { col: 19, row: 12 },
    { col: 22, row: 17 },
  ];
  keyBushes.forEach((pt, idx) => {
    if (tiles[pt.row][pt.col] !== 'water' && tiles[pt.row][pt.col] !== 'exit') {
      props.push({
        id: `forest_key_bush_${idx + 1}`,
        kind: 'bush',
        col: pt.col,
        row: pt.row,
        blocksMovement: false,
        providesCover: true,
        scale: 1.1,
        variant: idx % 2,
      });
    }
  });

  const interactables: Interactable[] = [
    {
      id: 'interact_exit_camp',
      kind: 'exit',
      col: 1,
      row: 15.5,
      radius: 2.1,
      label: 'Zur Höhle',
      description: 'Der schmale Pfad führt zurück ins sichere Clan-Lager.',
      targetZone: 'camp',
      exitId: 'forest_to_camp',
    },
    {
      id: 'interact_exit_meadow',
      kind: 'exit',
      col: 16,
      row: 1,
      radius: 2.0,
      label: 'Wiese',
      description: 'Zur sonnigen Wiese und Lichtung.',
      targetZone: 'meadow',
      exitId: 'forest_to_meadow',
    },
    {
      id: 'interact_exit_river',
      kind: 'exit',
      col: 15,
      row: 30,
      radius: 2.0,
      label: 'Flussufer',
      description: 'Hinunter ans kühle Flussufer mit starker Strömung.',
      targetZone: 'river',
      exitId: 'forest_to_river',
    },
    {
      id: 'interact_exit_road',
      kind: 'exit',
      col: 30,
      row: 16,
      radius: 2.0,
      label: 'Straße',
      description: 'Hinaus zur gefährlichen zweispurigen Straße.',
      targetZone: 'road',
      exitId: 'forest_to_road',
    },
  ];

  return {
    id: 'forest',
    name: 'Wald',
    width,
    height,
    tiles,
    props,
    exits,
    interactables,
    spawn,
    ambientColor: 0x1a241c,
  };
}

function buildRiverZone(): ZoneMap {
  const width = 30;
  const height = 28;
  const tiles = createTileGrid(width, height, 'moss');

  for (let row = 0; row < height; row += 1) {
    for (let col = 0; col < width; col += 1) {
      if (row <= 10 || row >= 17) {
        if (hash2D(col, row, 71) > 0.45) {
          tiles[row][col] = 'grass';
        }
      }
      if (row >= 11 && row <= 16) {
        tiles[row][col] = 'river_water';
      }
    }
  }

  // Stony banks
  for (let col = 0; col < width; col += 1) {
    tiles[10][col] = 'stone';
    tiles[17][col] = 'stone';
  }
  // Small resting stone island mid-stream
  paintDisk(tiles, 15, 13.5, 1.8, 'stone');

  // North trail from forest exit down to bank
  paintPath(
    tiles,
    [
      { col: 15, row: 0 },
      { col: 15, row: 10 },
    ],
    1.15,
    'dirt_path',
  );
  // South bank exploration trail
  paintPath(
    tiles,
    [
      { col: 15, row: 17 },
      { col: 15, row: 23 },
      { col: 21, row: 23 },
    ],
    1.0,
    'dirt_path',
  );

  // North exit back to forest
  for (let col = 14; col <= 16; col += 1) {
    tiles[0][col] = 'exit';
    tiles[1][col] = 'exit';
  }

  const spawn: GridPoint = { col: 15, row: 3.5 };
  const exits: ZoneExit[] = [
    {
      id: 'river_to_forest',
      col: 15,
      row: 1,
      radius: 1.15,
      targetZone: 'forest',
      targetCol: 15,
      targetRow: 27,
      label: 'Zum Wald',
    },
  ];

  const props: WorldProp[] = [];
  let idx = 1;
  for (let row = 0; row < height; row += 1) {
    for (let col = 0; col < width; col += 1) {
      const tile = tiles[row][col];
      if (tile === 'river_water' || tile === 'dirt_path' || tile === 'exit') {
        continue;
      }
      if (isNearPoint(col, row, [{ col: 15, row: 1 }, { col: 15, row: 3.5 }, { col: 15, row: 13.5 }], 2.2)) {
        continue;
      }
      const isBorder = col <= 1 || col >= width - 2 || row === height - 1;
      const r = hash2D(col, row, 501);
      if (isBorder && (col <= 1 || col >= width - 2) && row >= 11 && row <= 16) {
        continue;
      }
      if (isBorder && r > 0.25) {
        props.push({
          id: `river_tree_${idx++}`,
          kind: 'tree',
          col,
          row,
          blocksMovement: true,
          providesCover: false,
          scale: 0.95 + r * 0.25,
          variant: idx % 3,
        });
      } else if (row === 10 || row === 17) {
        if (r > 0.88 && Math.abs(col - 15) > 2) {
          props.push({ id: `river_rock_${idx++}`, kind: 'rock', col, row, blocksMovement: true, providesCover: false, scale: 0.9 });
        }
      } else if (r > 0.84) {
        props.push({ id: `river_bush_${idx++}`, kind: 'bush', col, row, blocksMovement: false, providesCover: true, scale: 1.0 });
      } else if (r < 0.08) {
        props.push({ id: `river_fern_${idx++}`, kind: 'fern', col, row, blocksMovement: false, providesCover: false, scale: 0.95 });
      }
    }
  }

  const interactables: Interactable[] = [
    {
      id: 'interact_river_to_forest',
      kind: 'exit',
      col: 15,
      row: 1,
      radius: 2.0,
      label: 'Zum Wald',
      description: 'Zurück in den schattigen Wald.',
      targetZone: 'forest',
      exitId: 'river_to_forest',
    },
  ];

  return {
    id: 'river',
    name: 'Fluss & Ufer',
    width,
    height,
    tiles,
    props,
    exits,
    interactables,
    spawn,
    ambientColor: 0x192930,
  };
}

function buildMeadowZone(): ZoneMap {
  const width = 28;
  const height = 28;
  const tiles = createTileGrid(width, height, 'grass');

  for (let row = 0; row < height; row += 1) {
    for (let col = 0; col < width; col += 1) {
      if (hash2D(col, row, 131) > 0.78) {
        tiles[row][col] = 'moss';
      }
    }
  }

  paintPath(
    tiles,
    [
      { col: 14, row: 27 },
      { col: 14, row: 17 },
      { col: 12, row: 10 },
      { col: 18, row: 9 },
    ],
    1.1,
    'dirt_path',
  );

  for (let col = 13; col <= 15; col += 1) {
    tiles[26][col] = 'exit';
    tiles[27][col] = 'exit';
  }

  const spawn: GridPoint = { col: 14, row: 23.5 };
  const exits: ZoneExit[] = [
    {
      id: 'meadow_to_forest',
      col: 14,
      row: 26,
      radius: 1.15,
      targetZone: 'forest',
      targetCol: 16,
      targetRow: 3.5,
      label: 'Zum Wald',
    },
  ];

  const props: WorldProp[] = [];
  let idx = 1;
  for (let row = 0; row < height; row += 1) {
    for (let col = 0; col < width; col += 1) {
      const tile = tiles[row][col];
      if (tile === 'dirt_path' || tile === 'exit') {
        continue;
      }
      if (isNearPoint(col, row, [spawn, { col: 14, row: 26 }, { col: 14, row: 12 }], 2.4)) {
        continue;
      }
      const isBorder = row <= 1 || col <= 1 || col >= width - 2 || row >= height - 2;
      const r = hash2D(col, row, 613);
      if (isBorder) {
        if (row >= height - 3 && col >= 12 && col <= 16) {
          continue;
        }
        if (r > 0.25) {
          props.push({
            id: `meadow_tree_${idx++}`,
            kind: 'tree',
            col,
            row,
            blocksMovement: true,
            providesCover: false,
            scale: 0.9 + r * 0.25,
            variant: idx % 3,
          });
        }
      } else if (r > 0.9) {
        props.push({
          id: `meadow_bush_${idx++}`,
          kind: 'bush',
          col,
          row,
          blocksMovement: false,
          providesCover: true,
          scale: 0.95,
        });
      } else if (r < 0.03) {
        props.push({
          id: `meadow_rock_${idx++}`,
          kind: 'rock',
          col,
          row,
          blocksMovement: true,
          providesCover: false,
          scale: 0.85,
        });
      } else if (r > 0.72 && r < 0.79) {
        props.push({
          id: `meadow_fern_${idx++}`,
          kind: 'fern',
          col,
          row,
          blocksMovement: false,
          providesCover: false,
          scale: 0.85,
        });
      }
    }
  }

  const interactables: Interactable[] = [
    {
      id: 'interact_meadow_to_forest',
      kind: 'exit',
      col: 14,
      row: 26,
      radius: 2.0,
      label: 'Zum Wald',
      description: 'Zurück in den schützenden Wald.',
      targetZone: 'forest',
      exitId: 'meadow_to_forest',
    },
  ];

  return {
    id: 'meadow',
    name: 'Wiese & Lichtung',
    width,
    height,
    tiles,
    props,
    exits,
    interactables,
    spawn,
    ambientColor: 0x263120,
  };
}

function buildRoadZone(): ZoneMap {
  const width = 30;
  const height = 28;
  const tiles = createTileGrid(width, height, 'moss');

  for (let row = 0; row < height; row += 1) {
    for (let col = 0; col < width; col += 1) {
      if (col < 11 || col > 18) {
        if (hash2D(col, row, 257) > 0.5) {
          tiles[row][col] = 'grass';
        }
      }
      if ((col >= 11 && col <= 13) || (col >= 16 && col <= 18)) {
        tiles[row][col] = 'road_asphalt';
      } else if (col === 14 || col === 15) {
        tiles[row][col] = 'road_median';
      }
    }
  }

  // West approach trail and east border trail
  paintPath(
    tiles,
    [
      { col: 0, row: 14 },
      { col: 10, row: 14 },
    ],
    1.1,
    'dirt_path',
  );
  paintPath(
    tiles,
    [
      { col: 19, row: 14 },
      { col: 25, row: 14 },
      { col: 25, row: 8 },
    ],
    1.0,
    'dirt_path',
  );

  for (let row = 13; row <= 15; row += 1) {
    tiles[row][0] = 'exit';
    tiles[row][1] = 'exit';
  }

  const spawn: GridPoint = { col: 3.5, row: 14 };
  const exits: ZoneExit[] = [
    {
      id: 'road_to_forest',
      col: 1,
      row: 14,
      radius: 1.15,
      targetZone: 'forest',
      targetCol: 27.5,
      targetRow: 16,
      label: 'Zum Wald',
    },
  ];

  const props: WorldProp[] = [];
  let idx = 1;
  for (let row = 0; row < height; row += 1) {
    for (let col = 0; col < width; col += 1) {
      const tile = tiles[row][col];
      if (tile === 'road_asphalt' || tile === 'road_median' || tile === 'dirt_path' || tile === 'exit') {
        continue;
      }
      if (isNearPoint(col, row, [spawn, { col: 1, row: 14 }, { col: 23, row: 14 }], 2.2)) {
        continue;
      }
      const isOuterSide = col <= 1 || col >= width - 2;
      const r = hash2D(col, row, 719);
      if (isOuterSide && !(col <= 2 && row >= 12 && row <= 16) && r > 0.3) {
        props.push({
          id: `road_tree_${idx++}`,
          kind: 'tree',
          col,
          row,
          blocksMovement: true,
          providesCover: false,
          scale: 0.95,
          variant: idx % 3,
        });
      } else if (Math.abs(col - 10) >= 2 && Math.abs(col - 19) >= 2 && r > 0.87) {
        props.push({
          id: `road_bush_${idx++}`,
          kind: 'bush',
          col,
          row,
          blocksMovement: false,
          providesCover: true,
          scale: 0.95,
        });
      } else if (r < 0.04 && (col < 9 || col > 20)) {
        props.push({
          id: `road_rock_${idx++}`,
          kind: 'rock',
          col,
          row,
          blocksMovement: true,
          providesCover: false,
          scale: 0.85,
        });
      }
    }
  }

  const interactables: Interactable[] = [
    {
      id: 'interact_road_to_forest',
      kind: 'exit',
      col: 1,
      row: 14,
      radius: 2.0,
      label: 'Zum Wald',
      description: 'Zurück in den sicheren Wald.',
      targetZone: 'forest',
      exitId: 'road_to_forest',
    },
  ];

  return {
    id: 'road',
    name: 'Straße & Grenzland',
    width,
    height,
    tiles,
    props,
    exits,
    interactables,
    spawn,
    ambientColor: 0x26282a,
  };
}

const ZONE_CACHE: Partial<Record<ZoneId, ZoneMap>> = {};
const BLOCKED_LOOKUP_CACHE = new WeakMap<ZoneMap, Uint8Array>();

function buildBlockedLookup(zone: ZoneMap): Uint8Array {
  const lookup = new Uint8Array(zone.width * zone.height);
  for (let r = 0; r < zone.height; r += 1) {
    const row = zone.tiles[r];
    for (let c = 0; c < zone.width; c += 1) {
      const tile = row?.[c];
      if (!tile || NON_WALKABLE_TILES.has(tile)) {
        lookup[r * zone.width + c] = 1;
      }
    }
  }
  for (const prop of zone.props) {
    if (!prop.blocksMovement) {
      continue;
    }
    const c = Math.floor(prop.col);
    const r = Math.floor(prop.row);
    if (c >= 0 && r >= 0 && c < zone.width && r < zone.height) {
      lookup[r * zone.width + c] = 1;
    }
  }
  return lookup;
}

function getOrBuildZone(key: ZoneId, builder: () => ZoneMap): ZoneMap {
  let zone = ZONE_CACHE[key];
  if (!zone) {
    zone = builder();
    ZONE_CACHE[key] = zone;
    BLOCKED_LOOKUP_CACHE.set(zone, buildBlockedLookup(zone));
  }
  return zone;
}

export function getZone(zoneId: ZoneId): ZoneMap {
  if (zoneId === 'forest') {
    return getOrBuildZone('forest', buildForestZone);
  }
  if (zoneId === 'river') {
    return getOrBuildZone('river', buildRiverZone);
  }
  if (zoneId === 'meadow') {
    return getOrBuildZone('meadow', buildMeadowZone);
  }
  if (zoneId === 'road' || zoneId === 'border') {
    return getOrBuildZone('road', buildRoadZone);
  }
  return getOrBuildZone('camp', buildCampZone);
}

export function isSwimmableTile(zone: ZoneMap, col: number, row: number): boolean {
  if (!Number.isFinite(col) || !Number.isFinite(row)) {
    return false;
  }
  const c = Math.floor(col);
  const r = Math.floor(row);
  if (c < 0 || r < 0 || c >= zone.width || r >= zone.height) {
    return false;
  }
  return zone.tiles[r]?.[c] === 'river_water';
}

export function isTileWalkable(zone: ZoneMap, col: number, row: number): boolean {
  if (!Number.isFinite(col) || !Number.isFinite(row)) {
    return false;
  }
  const c = Math.floor(col);
  const r = Math.floor(row);
  if (c < 0 || r < 0 || c >= zone.width || r >= zone.height) {
    return false;
  }

  const cachedLookup = BLOCKED_LOOKUP_CACHE.get(zone);
  if (cachedLookup) {
    return cachedLookup[r * zone.width + c] === 0;
  }

  const tile = zone.tiles[r]?.[c];
  if (!tile || NON_WALKABLE_TILES.has(tile)) {
    return false;
  }

  for (const prop of zone.props) {
    if (!prop.blocksMovement) {
      continue;
    }
    if (Math.floor(prop.col) === c && Math.floor(prop.row) === r) {
      return false;
    }
  }

  return true;
}

export function isPositionWalkable(
  zone: ZoneMap,
  col: number,
  row: number,
  radius: number = 0.26,
): boolean {
  if (
    !Number.isFinite(col) ||
    !Number.isFinite(row) ||
    !Number.isFinite(radius) ||
    radius < 0
  ) {
    return false;
  }
  const offsets = [
    [-radius, -radius],
    [radius, -radius],
    [-radius, radius],
    [radius, radius],
  ];

  for (const [dc, dr] of offsets) {
    if (!isTileWalkable(zone, col + dc, row + dr)) {
      return false;
    }
  }

  return true;
}

export function isInCover(zone: ZoneMap, col: number, row: number): boolean {
  if (!Number.isFinite(col) || !Number.isFinite(row)) {
    return false;
  }
  const coverRadiusSq = 0.85 * 0.85;
  for (const prop of zone.props) {
    if (!prop.providesCover) {
      continue;
    }
    const dc = col - (prop.col + 0.5);
    const dr = row - (prop.row + 0.5);
    const dcCenter = col - prop.col;
    const drCenter = row - prop.row;
    if (dc * dc + dr * dr <= coverRadiusSq || dcCenter * dcCenter + drCenter * drCenter <= coverRadiusSq) {
      return true;
    }
  }
  return false;
}

export function findNearestInteractable(
  zone: ZoneMap,
  col: number,
  row: number,
): Interactable | null {
  if (!Number.isFinite(col) || !Number.isFinite(row)) {
    return null;
  }
  let best: Interactable | null = null;
  let bestDist = Number.POSITIVE_INFINITY;

  for (const item of zone.interactables) {
    const dist = Math.hypot(col - item.col, row - item.row);
    if (dist <= item.radius && dist < bestDist) {
      best = item;
      bestDist = dist;
    }
  }

  return best;
}

export function findTriggeredExit(
  zone: ZoneMap,
  col: number,
  row: number,
): ZoneExit | null {
  if (!Number.isFinite(col) || !Number.isFinite(row)) {
    return null;
  }
  for (const exit of zone.exits) {
    if (Math.hypot(col - exit.col, row - exit.row) <= exit.radius) {
      return exit;
    }
  }
  return null;
}
