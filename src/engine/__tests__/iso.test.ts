import { describe, expect, it } from 'vitest';
import { TILE_HEIGHT, TILE_WIDTH, depthKey, gridToIso, isoToGrid } from '../iso';

describe('iso projection helpers', () => {
  it('maps grid origin to screen origin', () => {
    expect(gridToIso(0, 0)).toEqual({ x: 0, y: 0 });
  });

  it('projects col and row along isometric axes', () => {
    expect(gridToIso(1, 0)).toEqual({ x: TILE_WIDTH / 2, y: TILE_HEIGHT / 2 });
    expect(gridToIso(0, 1)).toEqual({ x: -TILE_WIDTH / 2, y: TILE_HEIGHT / 2 });
    expect(gridToIso(2, 2)).toEqual({ x: 0, y: 2 * TILE_HEIGHT });
  });

  it('roundtrips gridToIso and isoToGrid accurately', () => {
    const samples = [
      { col: 0, row: 0 },
      { col: 3, row: 7 },
      { col: 11.5, row: 4.25 },
      { col: -2, row: 5 },
    ];

    for (const point of samples) {
      const screen = gridToIso(point.col, point.row);
      const back = isoToGrid(screen.x, screen.y);
      expect(back.col).toBeCloseTo(point.col, 10);
      expect(back.row).toBeCloseTo(point.row, 10);
    }
  });

  it('orders depth keys from back to front', () => {
    expect(depthKey(0, 0)).toBeLessThan(depthKey(1, 0));
    expect(depthKey(1, 0)).toBe(depthKey(0, 1));
    expect(depthKey(3, 4)).toBeLessThan(depthKey(5, 3));
  });
});
