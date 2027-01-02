import { type HerbId, type HerbNode, getHerbDefinition } from './herbs';
import type { GridPoint } from './iso';
import { type ZoneMap, isTileWalkable } from './world';

export interface ScentTarget {
  target: GridPoint;
  label: string;
  isCrossZone: boolean;
}

function tileKey(col: number, row: number): string {
  return `${col},${row}`;
}

function snapToWalkableTile(zone: ZoneMap, pt: GridPoint): GridPoint | null {
  if (
    zone.width <= 0 ||
    zone.height <= 0 ||
    !Number.isFinite(pt.col) ||
    !Number.isFinite(pt.row)
  ) {
    return null;
  }
  const baseCol = Math.max(0, Math.min(zone.width - 1, Math.floor(pt.col)));
  const baseRow = Math.max(0, Math.min(zone.height - 1, Math.floor(pt.row)));

  if (isTileWalkable(zone, baseCol, baseRow)) {
    return { col: baseCol, row: baseRow };
  }

  for (let radius = 1; radius <= 4; radius += 1) {
    let best: GridPoint | null = null;
    let bestDist = Number.POSITIVE_INFINITY;

    for (let dr = -radius; dr <= radius; dr += 1) {
      for (let dc = -radius; dc <= radius; dc += 1) {
        if (Math.abs(dc) !== radius && Math.abs(dr) !== radius) {
          continue;
        }
        const c = baseCol + dc;
        const r = baseRow + dr;
        if (!isTileWalkable(zone, c, r)) {
          continue;
        }
        const dist = Math.hypot(c + 0.5 - pt.col, r + 0.5 - pt.row);
        if (dist < bestDist) {
          bestDist = dist;
          best = { col: c, row: r };
        }
      }
    }

    if (best) {
      return best;
    }
  }

  return null;
}

const NEIGHBORS_4: readonly GridPoint[] = [
  { col: 1, row: 0 },
  { col: -1, row: 0 },
  { col: 0, row: 1 },
  { col: 0, row: -1 },
];

export function findGridPath(
  zone: ZoneMap,
  start: GridPoint,
  goal: GridPoint,
): GridPoint[] {
  const startTile = snapToWalkableTile(zone, start);
  const goalTile = snapToWalkableTile(zone, goal);
  if (!startTile || !goalTile) {
    return [];
  }

  const startK = tileKey(startTile.col, startTile.row);
  const goalK = tileKey(goalTile.col, goalTile.row);
  if (startK === goalK) {
    return [{ col: goalTile.col + 0.5, row: goalTile.row + 0.5 }];
  }

  const open: GridPoint[] = [startTile];
  const openSet = new Set<string>([startK]);
  const closed = new Set<string>();
  const cameFrom = new Map<string, string>();
  const gScore = new Map<string, number>([[startK, 0]]);
  const fScore = new Map<string, number>([
    [startK, Math.abs(goalTile.col - startTile.col) + Math.abs(goalTile.row - startTile.row)],
  ]);

  while (open.length > 0) {
    // Select node in open set with lowest fScore (max 1024 tiles -> fast linear scan)
    let bestIdx = 0;
    let bestF = fScore.get(tileKey(open[0].col, open[0].row)) ?? Number.POSITIVE_INFINITY;
    for (let i = 1; i < open.length; i += 1) {
      const f = fScore.get(tileKey(open[i].col, open[i].row)) ?? Number.POSITIVE_INFINITY;
      if (f < bestF) {
        bestF = f;
        bestIdx = i;
      }
    }

    const current = open.splice(bestIdx, 1)[0];
    const currentK = tileKey(current.col, current.row);
    openSet.delete(currentK);

    if (currentK === goalK) {
      const path: GridPoint[] = [];
      let cursor: string | undefined = goalK;
      while (cursor) {
        const [cStr, rStr] = cursor.split(',');
        path.push({ col: Number(cStr) + 0.5, row: Number(rStr) + 0.5 });
        cursor = cameFrom.get(cursor);
      }
      path.reverse();
      return path;
    }

    closed.add(currentK);

    const currentG = gScore.get(currentK) ?? Number.POSITIVE_INFINITY;
    for (const dir of NEIGHBORS_4) {
      const nc = current.col + dir.col;
      const nr = current.row + dir.row;
      const nK = tileKey(nc, nr);
      if (closed.has(nK) || !isTileWalkable(zone, nc, nr)) {
        continue;
      }

      const tentativeG = currentG + 1;
      if (tentativeG < (gScore.get(nK) ?? Number.POSITIVE_INFINITY)) {
        cameFrom.set(nK, currentK);
        gScore.set(nK, tentativeG);
        const h = Math.abs(goalTile.col - nc) + Math.abs(goalTile.row - nr);
        fScore.set(nK, tentativeG + h);
        if (!openSet.has(nK)) {
          open.push({ col: nc, row: nr });
          openSet.add(nK);
        }
      }
    }
  }

  return [];
}

export function resolveScentTarget(
  zone: ZoneMap,
  herbId: HerbId,
  herbNodes: readonly HerbNode[],
  playerPos: GridPoint,
): ScentTarget | null {
  if (!Number.isFinite(playerPos.col) || !Number.isFinite(playerPos.row)) {
    return null;
  }

  const herbDef = getHerbDefinition(herbId);
  if (!herbDef) {
    return null;
  }

  // 1) Nearest unharvested herb node of the requested type in the current zone
  let bestNode: HerbNode | null = null;
  let bestDist = Number.POSITIVE_INFINITY;
  for (const node of herbNodes) {
    if (node.zoneId !== zone.id || node.herbId !== herbId || node.harvested) {
      continue;
    }
    const dist = Math.hypot(node.col - playerPos.col, node.row - playerPos.row);
    if (dist < bestDist) {
      bestDist = dist;
      bestNode = node;
    }
  }

  if (bestNode) {
    return {
      target: { col: bestNode.col, row: bestNode.row },
      label: herbDef.name,
      isCrossZone: false,
    };
  }

  // 2) Route out of camp into the forest
  if (zone.id === 'camp') {
    const exit = zone.exits.find((e) => e.id === 'camp_to_forest') ?? zone.exits[0];
    if (!exit) {
      return null;
    }
    return {
      target: { col: exit.col, row: exit.row },
      label: exit.label,
      isCrossZone: true,
    };
  }

  // 3) From forest, guide toward the matching outer biome exit
  if (zone.id === 'forest') {
    const exitForZone = (targetZone: HerbNode['zoneId']) =>
      zone.exits.find((e) => e.targetZone === targetZone);

    // Prefer an explicit unharvested node in another zone if callers supplied cross-zone nodes
    const remoteNode = herbNodes.find(
      (n) => n.zoneId !== zone.id && n.herbId === herbId && !n.harvested,
    );
    const preferredZone =
      herbDef.primaryZone !== 'forest'
        ? herbDef.primaryZone
        : remoteNode?.zoneId ?? (herbId === 'burdock' ? 'road' : undefined);

    if (preferredZone === 'meadow' || preferredZone === 'river' || preferredZone === 'road') {
      const exit = exitForZone(preferredZone);
      if (exit) {
        return {
          target: { col: exit.col, row: exit.row },
          label: exit.label,
          isCrossZone: true,
        };
      }
    }
  }

  // 4) From outer biomes, route back through forest toward another zone
  if (zone.id === 'river' || zone.id === 'meadow' || zone.id === 'road' || zone.id === 'border') {
    const toForest = zone.exits.find((e) => e.targetZone === 'forest');
    if (toForest && herbDef.primaryZone !== zone.id) {
      return {
        target: { col: toForest.col, row: toForest.row },
        label: toForest.label,
        isCrossZone: true,
      };
    }
  }

  return null;
}
