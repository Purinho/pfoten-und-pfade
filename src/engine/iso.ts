export const TILE_WIDTH = 64;
export const TILE_HEIGHT = 32;

export interface GridPoint {
  col: number;
  row: number;
}

export interface ScreenPoint {
  x: number;
  y: number;
}

export function gridToIso(
  col: number,
  row: number,
  tileWidth: number = TILE_WIDTH,
  tileHeight: number = TILE_HEIGHT,
): ScreenPoint {
  return {
    x: (col - row) * (tileWidth / 2),
    y: (col + row) * (tileHeight / 2),
  };
}

export function isoToGrid(
  x: number,
  y: number,
  tileWidth: number = TILE_WIDTH,
  tileHeight: number = TILE_HEIGHT,
): GridPoint {
  const halfW = tileWidth / 2;
  const halfH = tileHeight / 2;
  return {
    col: (x / halfW + y / halfH) / 2,
    row: (y / halfH - x / halfW) / 2,
  };
}

export function depthKey(col: number, row: number): number {
  return col + row;
}
