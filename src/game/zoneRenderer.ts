import { Container, Graphics, GraphicsContext, Text } from 'pixi.js';
import {
  type GridPoint,
  type HerbId,
  type HerbNode,
  type PlayerState,
  type PredatorEntity,
  type PreyEntity,
  type Season,
  type TileKind,
  type VehicleEntity,
  type WorldProp,
  type ZoneMap,
  TILE_HEIGHT,
  TILE_WIDTH,
  depthKey,
  getHerbDefinition,
  gridToIso,
} from '../engine';

const BOARD_THICKNESS = 18;
const CAVE_WALL_HEIGHT = 28;
const EDGE_LEFT_COLOR = 0x3b3125;
const EDGE_RIGHT_COLOR = 0x2a231b;
const EDGE_STROKE = 0x1d1812;

export type WeatherKind = 'none' | 'storm' | 'snow';

export interface CoverBushRef {
  col: number;
  row: number;
  container: Container;
}

export interface HerbVisualRef {
  id: string;
  herbId: HerbId;
  col: number;
  row: number;
  container: Container;
  glow: Graphics;
}

export interface PreyVisualRef {
  id: string;
  container: Container;
  body: Graphics;
  alertBar: Graphics;
  lastAlertPct: number;
  lastAlertVisible: boolean;
}

export interface PredatorVisualRef {
  id: string;
  container: Container;
  body: Graphics;
}

export interface VehicleVisualRef {
  id: string;
  container: Container;
}

export interface NpcCatRef {
  id: string;
  col: number;
  row: number;
  container: Container;
  bodyGroup: Container;
  tail: Graphics;
}

export interface BorderMarkerRef {
  id: string;
  col: number;
  row: number;
  container: Container;
  banner: Graphics;
  ring: Graphics;
}

export interface WeatherOverlayRef {
  root: Container;
  veil: Graphics;
  flash: Graphics;
  dropsLayer: Container;
  drops: Array<{
    g: Graphics;
    seedX: number;
    seedY: number;
    speed: number;
    drift: number;
  }>;
  lastWidth: number;
  lastHeight: number;
  lastKind: WeatherKind;
}

export interface RenderedZone {
  root: Container;
  groundLayer: Container;
  entityLayer: Container;
  coverBushes: CoverBushRef[];
  exitMarkers: Graphics[];
  waterOverlay: Graphics;
  currentLayerA: Graphics;
  currentLayerB: Graphics;
  scentTrail: Graphics;
  interactRing: Graphics;
  herbVisuals: Map<string, HerbVisualRef>;
  preyVisuals: Map<string, PreyVisualRef>;
  predatorVisuals: Map<string, PredatorVisualRef>;
  vehicleVisuals: Map<string, VehicleVisualRef>;
  npcVisuals: Map<string, NpcCatRef>;
  borderVisuals: Map<string, BorderMarkerRef>;
}

export interface PlayerVisual {
  root: Container;
  bodyGroup: Container;
  tail: Graphics;
  shadow: Graphics;
  swimRipple: Graphics;
}

function hashTile(col: number, row: number, seed: number = 13): number {
  let n = col * 374761393 + row * 668265263 + seed * 2147483647;
  n = (n ^ (n >>> 13)) * 1274126177;
  n = n ^ (n >>> 16);
  return ((n >>> 0) % 1000) / 1000;
}

function clampByte(n: number): number {
  return Math.max(0, Math.min(255, Math.round(n)));
}

function blendColor(a: number, b: number, t: number): number {
  const k = Math.max(0, Math.min(1, t));
  const ar = (a >> 16) & 0xff;
  const ag = (a >> 8) & 0xff;
  const ab = a & 0xff;
  const br = (b >> 16) & 0xff;
  const bg = (b >> 8) & 0xff;
  const bb = b & 0xff;
  const r = clampByte(ar + (br - ar) * k);
  const g = clampByte(ag + (bg - ag) * k);
  const bl = clampByte(ab + (bb - ab) * k);
  return (r << 16) | (g << 8) | bl;
}

function shadeColor(color: number, factor: number): number {
  const r = clampByte(((color >> 16) & 0xff) * factor);
  const g = clampByte(((color >> 8) & 0xff) * factor);
  const b = clampByte((color & 0xff) * factor);
  return (r << 16) | (g << 8) | b;
}

export function getSeasonAmbientColor(
  baseColor: number,
  season: Season,
  isStorm: boolean = false,
): number {
  if (isStorm) {
    return blendColor(baseColor, 0x16212b, 0.72);
  }
  switch (season) {
    case 'summer':
      return blendColor(baseColor, 0x383a24, 0.25);
    case 'autumn':
      return blendColor(baseColor, 0x3a2a1e, 0.34);
    case 'winter':
      return blendColor(baseColor, 0x26343e, 0.52);
    default:
      return baseColor;
  }
}

function tilePalette(
  kind: TileKind,
  alt: number,
  season: Season,
  isStorm: boolean,
): { fill: number; stroke: number } {
  let base: { fill: number; stroke: number };
  switch (kind) {
    case 'grass':
      base = {
        fill: alt < 0.33 ? 0x5c774d : alt < 0.66 ? 0x647f53 : 0x567048,
        stroke: 0x3e5235,
      };
      break;
    case 'moss':
      base = {
        fill: alt < 0.33 ? 0x466045 : alt < 0.66 ? 0x4d694b : 0x3f583f,
        stroke: 0x2f4330,
      };
      break;
    case 'dirt_path':
      base = {
        fill: alt < 0.5 ? 0x9c825c : 0x937954,
        stroke: 0x6f593c,
      };
      break;
    case 'stone':
      base = {
        fill: alt < 0.5 ? 0x77746c : 0x6d6a62,
        stroke: 0x4e4b45,
      };
      break;
    case 'cave_floor':
      base = {
        fill: alt < 0.5 ? 0x5f5549 : 0x574e43,
        stroke: 0x3d362e,
      };
      break;
    case 'cave_wall':
      base = {
        fill: alt < 0.5 ? 0x4c4844 : 0x45413d,
        stroke: 0x2d2a27,
      };
      break;
    case 'water':
      base = {
        fill: alt < 0.5 ? 0x44788d : 0x3d6d82,
        stroke: 0x2b5061,
      };
      break;
    case 'river_water':
      base = {
        fill: alt < 0.5 ? 0x387898 : 0x326d8b,
        stroke: 0x25536b,
      };
      break;
    case 'road_asphalt':
      base = {
        fill: alt < 0.5 ? 0x47494d : 0x414347,
        stroke: 0x313337,
      };
      break;
    case 'road_median':
      base = {
        fill: alt < 0.5 ? 0x6d7d57 : 0x64744f,
        stroke: 0x49553b,
      };
      break;
    case 'moss_bed':
      base = { fill: 0x5f7b4c, stroke: 0x3c5230 };
      break;
    case 'prey_pile':
      base = { fill: 0x76644c, stroke: 0x4f4130 };
      break;
    case 'exit':
      base = isStorm
        ? { fill: 0x7b6352, stroke: 0x4d3a2d }
        : { fill: 0xc2a25f, stroke: 0x7c6230 };
      break;
  }

  if (kind === 'grass' || kind === 'moss' || kind === 'road_median') {
    if (season === 'summer') {
      base = {
        fill: blendColor(base.fill, 0x7a8a46, isStorm ? 0.08 : 0.22),
        stroke: shadeColor(blendColor(base.stroke, 0x4d5a2b, 0.2), isStorm ? 0.88 : 1),
      };
    } else if (season === 'autumn') {
      base = {
        fill: blendColor(base.fill, alt > 0.5 ? 0x9b7444 : 0x7d6b42, 0.36),
        stroke: blendColor(base.stroke, 0x534029, 0.34),
      };
    } else if (season === 'winter') {
      base = {
        fill: blendColor(base.fill, alt > 0.45 ? 0xcad3d6 : 0xa5b4b8, 0.48),
        stroke: blendColor(base.stroke, 0x7a8a92, 0.45),
      };
    }
  } else if (kind === 'dirt_path' && season === 'winter') {
    base = {
      fill: blendColor(base.fill, 0xbac2c6, 0.32),
      stroke: blendColor(base.stroke, 0x7c8488, 0.28),
    };
  } else if (kind === 'water' || kind === 'river_water') {
    if (season === 'winter') {
      base = {
        fill: blendColor(base.fill, 0x7da4b8, 0.36),
        stroke: blendColor(base.stroke, 0x4b7085, 0.32),
      };
    } else if (isStorm) {
      base = {
        fill: blendColor(base.fill, 0x264152, 0.42),
        stroke: blendColor(base.stroke, 0x1b2e3a, 0.4),
      };
    }
  } else if (kind === 'stone' && season === 'winter') {
    base = {
      fill: blendColor(base.fill, 0xbfc8cc, 0.25),
      stroke: blendColor(base.stroke, 0x6f797e, 0.2),
    };
  }

  return base;
}

function createPropContainer(prop: WorldProp, season: Season): Container {
  const container = new Container();
  const pos = gridToIso(prop.col, prop.row);
  container.position.set(pos.x, pos.y);
  const isFlatProp =
    prop.kind === 'moss_bed' || prop.kind === 'prey_pile' || prop.kind === 'fern';
  container.zIndex = isFlatProp
    ? depthKey(prop.col, prop.row) - 0.5
    : depthKey(prop.col, prop.row);

  const scale = prop.scale ?? 1;
  const g = new Graphics();

  switch (prop.kind) {
    case 'tree': {
      g.ellipse(4, 3, 24 * scale, 12 * scale).fill({ color: 0x162017, alpha: 0.34 });
      g.roundRect(-6 * scale, -34 * scale, 12 * scale, 36 * scale, 4)
        .fill(0x5b422d)
        .stroke({ color: 0x3a281a, width: 1.5 });
      g.roundRect(-2 * scale, -31 * scale, 3.5 * scale, 30 * scale, 2).fill({
        color: 0x775a3f,
        alpha: 0.55,
      });

      const variant = prop.variant ?? 0;
      let darkColor = variant === 0 ? 0x2d4a31 : variant === 1 ? 0x35502f : 0x284534;
      let midColor = variant === 0 ? 0x3f673f : variant === 1 ? 0x4d6b3b : 0x375f44;
      let lightColor = variant === 0 ? 0x5c8550 : variant === 1 ? 0x6f8c4e : 0x527d58;

      if (season === 'summer') {
        midColor = blendColor(midColor, 0x4f7837, 0.25);
        lightColor = blendColor(lightColor, 0x89a24c, 0.25);
      } else if (season === 'autumn') {
        darkColor = variant === 0 ? 0x663822 : variant === 1 ? 0x6b4b22 : 0x4a3d24;
        midColor = variant === 0 ? 0x9c5328 : variant === 1 ? 0xa9742c : 0x715a2d;
        lightColor = variant === 0 ? 0xc87b3a : variant === 1 ? 0xcfa042 : 0x9c7b38;
      } else if (season === 'winter') {
        darkColor = blendColor(darkColor, 0x3e5259, 0.45);
        midColor = blendColor(midColor, 0x5e767d, 0.42);
        lightColor = 0xdbe5e8;
      }

      g.circle(-11 * scale, -38 * scale, 16 * scale)
        .fill(darkColor)
        .stroke({ color: 0x1f3322, width: 1.2 });
      g.circle(12 * scale, -39 * scale, 15 * scale)
        .fill(darkColor)
        .stroke({ color: 0x1f3322, width: 1.2 });
      g.circle(0, -52 * scale, 19 * scale)
        .fill(midColor)
        .stroke({ color: 0x223824, width: 1.2 });
      g.circle(-5 * scale, -57 * scale, 11 * scale).fill({
        color: lightColor,
        alpha: season === 'winter' ? 0.85 : 0.9,
      });
      g.circle(6 * scale, -44 * scale, 9 * scale).fill({
        color: lightColor,
        alpha: season === 'winter' ? 0.65 : 0.55,
      });
      break;
    }

    case 'bush': {
      g.ellipse(1, 2, 18 * scale, 9 * scale).fill({ color: 0x182218, alpha: 0.28 });
      let tone = (prop.variant ?? 0) === 0 ? 0x3c633b : 0x456b3a;
      let highlight = (prop.variant ?? 0) === 0 ? 0x5c8750 : 0x6a9152;
      if (season === 'autumn') {
        tone = blendColor(tone, 0x7a562f, 0.42);
        highlight = blendColor(highlight, 0xa87439, 0.42);
      } else if (season === 'winter') {
        tone = blendColor(tone, 0x5d7278, 0.45);
        highlight = 0xd6e1e4;
      }
      g.circle(-9 * scale, -6 * scale, 10 * scale)
        .fill(tone)
        .stroke({ color: 0x243b24, width: 1.2 });
      g.circle(9 * scale, -6 * scale, 9.5 * scale)
        .fill(tone)
        .stroke({ color: 0x243b24, width: 1.2 });
      g.circle(0, -11 * scale, 11.5 * scale)
        .fill(highlight)
        .stroke({ color: 0x243b24, width: 1.2 });
      if (season !== 'winter') {
        const berry = season === 'autumn' ? 0xd96b38 : 0xc85e4e;
        g.circle(-3 * scale, -10 * scale, 1.8 * scale).fill(berry);
        g.circle(5 * scale, -8 * scale, 1.6 * scale).fill(berry);
      }
      break;
    }

    case 'rock': {
      g.ellipse(2, 3, 17 * scale, 9 * scale).fill({ color: 0x1c1c19, alpha: 0.3 });
      g.poly([
        -15 * scale, 2 * scale,
        -12 * scale, -12 * scale,
        -2 * scale, -17 * scale,
        11 * scale, -11 * scale,
        15 * scale, 1 * scale,
        4 * scale, 6 * scale,
      ])
        .fill(0x7c7870)
        .stroke({ color: 0x47443e, width: 1.4 });
      g.poly([
        -10 * scale, -10 * scale,
        -2 * scale, -15 * scale,
        7 * scale, -9 * scale,
        -1 * scale, -4 * scale,
      ]).fill({ color: season === 'winter' ? 0xdde5e8 : 0x9c978d, alpha: season === 'winter' ? 0.85 : 0.65 });
      break;
    }

    case 'fern': {
      g.ellipse(0, 1, 10 * scale, 4.5 * scale).fill({ color: 0x1c281b, alpha: 0.22 });
      const fernColor =
        season === 'autumn' ? 0x9b7a3f : season === 'winter' ? 0x7e9694 : 0x5d8a4b;
      const angles = [-2.4, -1.7, -1.0, -0.4, 0.35, 2.5];
      for (const angle of angles) {
        const len = 12 * scale;
        const tx = Math.cos(angle) * len;
        const ty = Math.sin(angle) * len * 0.55 - 3 * scale;
        g.moveTo(0, 0)
          .lineTo(tx, ty)
          .stroke({ color: fernColor, width: 2.5 * scale });
      }
      break;
    }

    case 'moss_bed': {
      g.ellipse(0, 2, 26 * scale, 13 * scale)
        .fill(0x3f5832)
        .stroke({ color: 0x2a3b22, width: 1.5 });
      g.ellipse(0, -1, 22 * scale, 10 * scale)
        .fill(0x719256)
        .stroke({ color: 0x4a6439, width: 1.2 });
      g.ellipse(-4 * scale, -2, 11 * scale, 5 * scale).fill({ color: 0x89ab68, alpha: 0.7 });
      g.circle(-14 * scale, -2 * scale, 4.2 * scale).fill(0x527141);
      g.circle(14 * scale, -1 * scale, 4.5 * scale).fill(0x527141);
      break;
    }

    case 'prey_pile': {
      g.ellipse(0, 2, 22 * scale, 11 * scale).fill({ color: 0x28211a, alpha: 0.35 });
      g.ellipse(0, 0, 19 * scale, 9.5 * scale)
        .fill(0x836b4b)
        .stroke({ color: 0x4e3f2b, width: 1.4 });
      g.ellipse(-6 * scale, -2 * scale, 6 * scale, 3.2 * scale).fill(0x6b5d52);
      g.ellipse(5 * scale, -3 * scale, 5.5 * scale, 3 * scale).fill(0x8e6b4f);
      g.ellipse(1 * scale, 2 * scale, 5 * scale, 2.8 * scale).fill(0x796e62);
      break;
    }

    case 'signpost': {
      g.ellipse(1, 3, 10 * scale, 5 * scale).fill({ color: 0x1a2018, alpha: 0.32 });
      g.roundRect(-2.5 * scale, -28 * scale, 5 * scale, 30 * scale, 2)
        .fill(0x6b4f34)
        .stroke({ color: 0x3f2d1d, width: 1.2 });
      g.poly([
        -12 * scale, -25 * scale,
        10 * scale, -25 * scale,
        15 * scale, -20 * scale,
        10 * scale, -15 * scale,
        -12 * scale, -15 * scale,
      ])
        .fill(0xcab282)
        .stroke({ color: 0x5c462b, width: 1.3 });
      break;
    }
  }

  container.addChild(g);
  return container;
}

function drawStarPoly(
  g: Graphics,
  cx: number,
  cy: number,
  outerR: number,
  innerR: number,
  points: number,
): Graphics {
  const verts: number[] = [];
  for (let i = 0; i < points * 2; i += 1) {
    const angle = -Math.PI / 2 + (i * Math.PI) / points;
    const r = i % 2 === 0 ? outerR : innerR;
    verts.push(cx + Math.cos(angle) * r, cy + Math.sin(angle) * r);
  }
  return g.poly(verts);
}

function createHerbVisual(node: HerbNode): HerbVisualRef {
  const def = getHerbDefinition(node.herbId);
  const container = new Container();
  const pos = gridToIso(node.col, node.row);
  container.position.set(pos.x, pos.y);
  container.zIndex = depthKey(node.col, node.row) - 0.05;
  container.visible = !node.harvested;

  const glow = new Graphics();
  glow
    .ellipse(0, 0, node.herbId === 'star_herb' ? 22 : 18, node.herbId === 'star_herb' ? 11.5 : 9.5)
    .fill({ color: def.colorInt, alpha: node.herbId === 'star_herb' ? 0.28 : 0.18 })
    .stroke({
      color: node.herbId === 'star_herb' ? 0xf9e384 : 0xe6c656,
      width: node.herbId === 'star_herb' ? 2.1 : 1.6,
      alpha: 0.72,
    });

  const plant = new Graphics();
  plant.ellipse(0, 2, 10, 5).fill({ color: 0x172116, alpha: 0.25 });

  switch (node.herbId) {
    case 'star_herb':
      plant
        .moveTo(0, 1)
        .lineTo(0, -12)
        .stroke({ color: 0x628c6b, width: 2.2, cap: 'round' });
      plant.ellipse(-6, -3, 5.2, 2.4).fill(0x5d8d67);
      plant.ellipse(6, -3, 5.2, 2.4).fill(0x5d8d67);
      drawStarPoly(plant, 0, -15, 7.2, 3.1, 5)
        .fill(0xf7dc6f)
        .stroke({ color: 0x7c5b1e, width: 1 });
      plant.circle(0, -15, 2.1).fill(0xfffbe6);
      break;

    case 'horsetail':
      plant.roundRect(-1.5, -19, 3, 18, 1.5).fill(def.colorInt);
      plant.roundRect(-7, -15, 2.5, 13, 1).fill(0x5fb0a3);
      plant.roundRect(4.5, -14, 2.5, 12, 1).fill(0x5fb0a3);
      plant
        .moveTo(-2, -13).lineTo(2, -13)
        .moveTo(-2, -7).lineTo(2, -7)
        .moveTo(-7.5, -9).lineTo(-4, -9)
        .moveTo(4, -8).lineTo(7.5, -8)
        .stroke({ color: 0x264c45, width: 1 });
      break;

    case 'burdock':
      plant.ellipse(-7, -3, 6.2, 3.2).fill(0x466d3e).stroke({ color: 0x263b22, width: 0.9 });
      plant.ellipse(7, -3, 6.2, 3.2).fill(0x466d3e).stroke({ color: 0x263b22, width: 0.9 });
      plant
        .moveTo(0, 1).lineTo(-5, -11)
        .moveTo(0, 1).lineTo(0, -14)
        .moveTo(0, 1).lineTo(5, -10)
        .stroke({ color: 0x3b6036, width: 2.1, cap: 'round' });
      plant.circle(-5, -12, 3.8).fill(def.colorInt).stroke({ color: 0x362040, width: 0.9 });
      plant.circle(0, -15, 4.3).fill(def.colorInt).stroke({ color: 0x362040, width: 0.9 });
      plant.circle(5, -11, 3.6).fill(def.colorInt).stroke({ color: 0x362040, width: 0.9 });
      plant.circle(0, -15.5, 1.3).fill(0xdcc2eb);
      break;

    case 'sorrel':
      plant
        .moveTo(0, 1).lineTo(-6, -8)
        .moveTo(0, 1).lineTo(0, -12)
        .moveTo(0, 1).lineTo(6, -8)
        .stroke({ color: 0x3c6936, width: 1.9, cap: 'round' });
      plant.ellipse(-6.5, -9.5, 5.2, 3.6).fill(def.colorInt).stroke({ color: 0x2d4a26, width: 0.9 });
      plant.ellipse(6.5, -9.5, 5.2, 3.6).fill(def.colorInt).stroke({ color: 0x2d4a26, width: 0.9 });
      plant.ellipse(0, -14, 5.8, 4.1).fill(0x82b862).stroke({ color: 0x2d4a26, width: 0.9 });
      break;

    case 'catmint':
      plant
        .moveTo(0, 1).lineTo(-6, -15)
        .moveTo(0, 1).lineTo(0, -19)
        .moveTo(0, 1).lineTo(6, -14)
        .stroke({ color: 0x4b7454, width: 2, cap: 'round' });
      plant.ellipse(-6, -14, 2.7, 5.8).fill(def.colorInt).stroke({ color: 0x2f3b5e, width: 0.8 });
      plant.ellipse(0, -17.5, 3, 6.4).fill(0x839ce0).stroke({ color: 0x2f3b5e, width: 0.8 });
      plant.ellipse(6, -13.5, 2.6, 5.2).fill(def.colorInt).stroke({ color: 0x2f3b5e, width: 0.8 });
      plant.ellipse(-5, -3, 4.5, 2.2).fill(0x5b8265);
      plant.ellipse(5, -3, 4.5, 2.2).fill(0x5b8265);
      break;

    case 'willow_bark':
      plant.roundRect(-7, -8, 14, 4.5, 2).fill(def.colorInt).stroke({ color: 0x5c4223, width: 1 });
      plant.roundRect(-5, -13, 12, 4, 2).fill(0xc99c62).stroke({ color: 0x5c4223, width: 1 });
      plant.ellipse(-8, -11, 2.4, 6.2).fill(0x6d8e52).stroke({ color: 0x2f4324, width: 0.8 });
      plant.ellipse(8.5, -10, 2.4, 5.8).fill(0x6d8e52).stroke({ color: 0x2f4324, width: 0.8 });
      break;
  }

  container.addChild(glow);
  container.addChild(plant);
  return { id: node.id, herbId: node.herbId, col: node.col, row: node.row, container, glow };
}

function createPreyVisual(prey: PreyEntity): PreyVisualRef {
  const container = new Container();
  const pos = gridToIso(prey.col, prey.row);
  container.position.set(pos.x, pos.y);
  container.zIndex = depthKey(prey.col, prey.row);

  const body = new Graphics();
  if (prey.kind === 'mouse') {
    body.ellipse(0, 1.5, 8.5, 4.2).fill({ color: 0x161c14, alpha: 0.3 });
    body
      .moveTo(-7, -2)
      .quadraticCurveTo(-14, -1, -15, -5)
      .stroke({ color: 0xc89a95, width: 1.8, cap: 'round' });
    body.ellipse(0, -3.5, 7.2, 4.8).fill(0x8e7c6c).stroke({ color: 0x45392f, width: 1.1 });
    body.circle(6, -5, 3.6).fill(0x9a8877).stroke({ color: 0x45392f, width: 1 });
    body.circle(4, -8.5, 2).fill(0xc99c96);
    body.circle(7.2, -8, 1.8).fill(0x8e7c6c);
    body.circle(9.2, -4.5, 0.9).fill(0x2a1f1b);
  } else {
    body.ellipse(0, 1.5, 7.5, 3.8).fill({ color: 0x161c14, alpha: 0.28 });
    body.ellipse(0, -5, 6.5, 4.5).fill(0x6e8599).stroke({ color: 0x2e3b46, width: 1.1 });
    body.ellipse(1.5, -3.5, 4.2, 2.8).fill(0xd6a66e);
    body.circle(5.5, -8.5, 3.8).fill(0x7c93a8).stroke({ color: 0x2e3b46, width: 1 });
    body.poly([8.5, -9, 13, -7.8, 8.5, -6.5]).fill(0xe1b44c);
    body.circle(6.8, -9, 0.9).fill(0x1f2224);
  }

  const alertBar = new Graphics();
  alertBar.visible = false;
  container.addChild(body);
  container.addChild(alertBar);
  return {
    id: prey.id,
    container,
    body,
    alertBar,
    lastAlertPct: -1,
    lastAlertVisible: false,
  };
}

function createPredatorVisual(pred: PredatorEntity): PredatorVisualRef {
  const container = new Container();
  const pos = gridToIso(pred.col, pred.row);
  container.position.set(pos.x, pos.y);
  container.zIndex = depthKey(pred.col, pred.row) + 0.02;

  const body = new Graphics();
  body.ellipse(0, 3, 18, 9).fill({ color: 0x141a14, alpha: 0.42 });

  if (pred.kind === 'fox') {
    body.ellipse(-16, -9, 10, 5.5).fill(0xb94f2d).stroke({ color: 0x522112, width: 1.4 });
    body.ellipse(-22, -9.5, 4.5, 3.5).fill(0xf3e8d2);
    body.ellipse(0, -10, 15, 9).fill(0xc45834).stroke({ color: 0x522112, width: 1.6 });
    body.circle(12, -18, 8.5).fill(0xc95d38).stroke({ color: 0x522112, width: 1.6 });
    body.poly([6, -24, 9, -34, 13, -25]).fill(0xa84324).stroke({ color: 0x42180c, width: 1.3 });
    body.poly([12, -25, 16, -34, 18, -23]).fill(0xa84324).stroke({ color: 0x42180c, width: 1.3 });
    body.circle(15.5, -19, 1.6).fill(0xf5d469);
  } else if (pred.kind === 'badger') {
    body.ellipse(0, -11, 18, 11).fill(0x525250).stroke({ color: 0x262625, width: 1.8 });
    body.ellipse(13, -15, 9.5, 7.5).fill(0xeae5da).stroke({ color: 0x262625, width: 1.6 });
    body.roundRect(7, -21, 11, 4.2, 2).fill(0x282725);
    body.roundRect(7, -13, 11, 3.4, 1.5).fill(0x282725);
    body.circle(16, -15.5, 1.5).fill(0x1f1a17);
  } else {
    body.ellipse(0, -13, 18, 11).fill(0x7c5c3e).stroke({ color: 0x3b2a1b, width: 1.8 });
    body.circle(13, -22, 9.5).fill(0x8c6947).stroke({ color: 0x3b2a1b, width: 1.6 });
    body.ellipse(7, -21, 3.8, 7.2).fill(0x543c26);
    body.circle(16.5, -23, 1.6).fill(0x261a12);
    body.roundRect(18, -21, 6, 4.2, 2).fill(0x4b3826);
  }

  const label = new Text({
    text: `! ${pred.name}`,
    style: {
      fontFamily: 'Georgia, serif',
      fontSize: 11,
      fontWeight: 'bold',
      fill: 0xfbe5d4,
      stroke: { color: 0x4a1d11, width: 3 },
    },
  });
  label.anchor.set(0.5, 1);
  label.position.set(0, -34);

  container.addChild(body);
  container.addChild(label);
  return { id: pred.id, container, body };
}

function createVehicleVisual(v: VehicleEntity): VehicleVisualRef {
  const container = new Container();
  const g = new Graphics();

  // Headlight cones projecting in travel direction along iso row axis
  if (v.direction === 1) {
    g.poly([-22, 1, -48, 15, -29, 25, -4, 9]).fill({ color: 0xf7e49e, alpha: 0.14 });
  } else {
    g.poly([6, -15, 32, -29, 51, -19, 24, -5]).fill({ color: 0xf7e49e, alpha: 0.14 });
  }

  g.ellipse(0, 6, 36, 18).fill({ color: 0x161719, alpha: 0.42 });

  const leftSide = shadeColor(v.colorInt, 0.56);
  const rightSide = shadeColor(v.colorInt, 0.72);
  g.poly([-28, -4, 0, -18, 30, -3, 2, 12])
    .fill(v.colorInt)
    .stroke({ color: 0x22201d, width: 1.8 });
  g.poly([-28, -4, 2, 12, 2, 20, -28, 4])
    .fill(leftSide)
    .stroke({ color: 0x1c1b19, width: 1.2 });
  g.poly([2, 12, 30, -3, 30, 5, 2, 20])
    .fill(rightSide)
    .stroke({ color: 0x1c1b19, width: 1.2 });

  // Cabin roof
  g.poly([-14, -14, 2, -22, 17, -14, 1, -6])
    .fill(0xd9d4c6)
    .stroke({ color: 0x2b2926, width: 1.4 });

  // Dual headlights (front) & taillights (rear) clearly telegraphing travel direction
  if (v.direction === 1) {
    g.circle(-21, 1, 2.8).fill(0xfbeea6);
    g.circle(-7, 8.5, 2.8).fill(0xfbeea6);
    g.circle(8, -14, 2.1).fill(0xcf4a3a);
    g.circle(22, -7, 2.1).fill(0xcf4a3a);
  } else {
    g.circle(8, -14, 2.8).fill(0xfbeea6);
    g.circle(22, -7, 2.8).fill(0xfbeea6);
    g.circle(-21, 1, 2.1).fill(0xcf4a3a);
    g.circle(-7, 8.5, 2.1).fill(0xcf4a3a);
  }

  container.addChild(g);
  return { id: v.id, container };
}

export function createNpcCatSprite(
  id: string,
  name: string,
  coatColor: number,
  col: number,
  row: number,
  scale: number = 1,
  badgeColor: number = 0xf7ebd0,
): NpcCatRef {
  const container = new Container();
  const pos = gridToIso(col, row);
  container.position.set(pos.x, pos.y);
  container.zIndex = depthKey(col, row) + 0.008;

  const bodyGroup = new Container();
  const shadow = new Graphics();
  shadow.ellipse(0, 2, 11 * scale, 5.5 * scale).fill({ color: 0x141b15, alpha: 0.34 });

  const tail = new Graphics();
  tail
    .moveTo(-7 * scale, -5 * scale)
    .quadraticCurveTo(-16 * scale, -12 * scale, -13 * scale, -20 * scale)
    .stroke({ color: coatColor, width: 3.6 * scale, cap: 'round' });

  const g = new Graphics();
  g.ellipse(0, -7 * scale, 10.5 * scale, 6.8 * scale)
    .fill(coatColor)
    .stroke({ color: 0x3b2f24, width: 1.3 });
  g.circle(8 * scale, -13 * scale, 6.5 * scale)
    .fill(coatColor)
    .stroke({ color: 0x3b2f24, width: 1.3 });
  g.poly([4 * scale, -17 * scale, 5.5 * scale, -24 * scale, 8.5 * scale, -18 * scale]).fill(coatColor);
  g.poly([8.5 * scale, -18 * scale, 11.5 * scale, -24 * scale, 12.5 * scale, -17 * scale]).fill(coatColor);
  g.circle(10.8 * scale, -14 * scale, 1.2 * scale).fill(0x283622);

  bodyGroup.addChild(tail);
  bodyGroup.addChild(g);

  const label = new Text({
    text: name,
    style: {
      fontFamily: 'Georgia, serif',
      fontSize: 10.5,
      fontWeight: 'bold',
      fill: badgeColor,
      stroke: { color: 0x241d15, width: 3 },
    },
  });
  label.anchor.set(0.5, 1);
  label.position.set(0, -26 * scale);

  container.addChild(shadow);
  container.addChild(bodyGroup);
  container.addChild(label);
  return { id, col, row, container, bodyGroup, tail };
}

export function createBorderMarkerSprite(
  id: string,
  labelText: string,
  col: number,
  row: number,
  isOverdue: boolean,
  markedToday: boolean = !isOverdue,
): BorderMarkerRef {
  const container = new Container();
  const pos = gridToIso(col, row);
  container.position.set(pos.x, pos.y);
  container.zIndex = depthKey(col, row) + 0.015;

  const ring = new Graphics();
  const post = new Graphics();
  post.ellipse(0, 2, 12, 6).fill({ color: 0x161f16, alpha: 0.35 });
  post.roundRect(-3, -34, 6, 36, 2).fill(0x6b4f34).stroke({ color: 0x3b2b1d, width: 1.3 });

  const banner = new Graphics();
  redrawBorderBanner(banner, isOverdue, ring, markedToday);

  const label = new Text({
    text: labelText,
    style: {
      fontFamily: 'Georgia, serif',
      fontSize: 10,
      fontWeight: 'bold',
      fill: 0xf7ebd0,
      stroke: { color: 0x261d14, width: 3 },
    },
  });
  label.anchor.set(0.5, 1);
  label.position.set(0, -38);

  container.addChild(ring);
  container.addChild(post);
  container.addChild(banner);
  container.addChild(label);
  return { id, col, row, container, banner, ring };
}

export function redrawBorderBanner(
  banner: Graphics,
  isOverdue: boolean,
  ring?: Graphics,
  markedToday: boolean = !isOverdue,
): void {
  banner.clear();
  const color = isOverdue ? 0xd95f36 : markedToday ? 0x7cb05e : 0xdba84b;
  const stroke = isOverdue ? 0x6e2311 : markedToday ? 0x2e4a21 : 0x6e4e18;
  banner
    .poly([2, -32, 20, -26, 2, -20])
    .fill(color)
    .stroke({ color: stroke, width: 1.2 });

  if (ring) {
    ring.clear();
    ring
      .ellipse(0, 1, 22, 11)
      .fill({ color, alpha: isOverdue ? 0.18 : markedToday ? 0.09 : 0.12 })
      .stroke({
        color,
        width: isOverdue ? 2 : 1.4,
        alpha: isOverdue ? 0.78 : markedToday ? 0.45 : 0.55,
      });
  }
}

export function createWeatherOverlay(): WeatherOverlayRef {
  const root = new Container();
  root.eventMode = 'none';
  root.visible = false;

  const veil = new Graphics();
  const flash = new Graphics();
  flash.alpha = 0;
  const dropsLayer = new Container();

  const drops: WeatherOverlayRef['drops'] = [];
  for (let i = 0; i < 36; i += 1) {
    const g = new Graphics();
    const s1 = hashTile(i, 3, 71);
    const s2 = hashTile(i, 11, 29);
    dropsLayer.addChild(g);
    drops.push({
      g,
      seedX: s1,
      seedY: s2,
      speed: 0.55 + (i % 5) * 0.12,
      drift: 0.25 + (i % 3) * 0.08,
    });
  }

  root.addChild(veil);
  root.addChild(dropsLayer);
  root.addChild(flash);

  return {
    root,
    veil,
    flash,
    dropsLayer,
    drops,
    lastWidth: 0,
    lastHeight: 0,
    lastKind: 'none',
  };
}

export function updateWeatherOverlay(
  overlay: WeatherOverlayRef,
  kind: WeatherKind,
  width: number,
  height: number,
  elapsedSeconds: number,
): void {
  if (kind === 'none') {
    if (overlay.lastKind !== 'none') {
      overlay.root.visible = false;
      overlay.lastKind = 'none';
    }
    return;
  }

  overlay.root.visible = true;
  const w = Math.max(1, width);
  const h = Math.max(1, height);

  if (overlay.lastWidth !== w || overlay.lastHeight !== h || overlay.lastKind !== kind) {
    overlay.lastWidth = w;
    overlay.lastHeight = h;
    overlay.lastKind = kind;

    overlay.veil.clear();
    overlay.flash.clear();
    if (kind === 'storm') {
      overlay.veil.rect(0, 0, w, h).fill({ color: 0x162433, alpha: 0.26 });
      overlay.flash.rect(0, 0, w, h).fill({ color: 0xe6f2fa, alpha: 1 });
    } else {
      overlay.veil.rect(0, 0, w, h).fill({ color: 0xcfe0e8, alpha: 0.08 });
    }

    for (const d of overlay.drops) {
      d.g.clear();
      if (kind === 'storm') {
        d.g
          .moveTo(0, 0)
          .lineTo(-10, 26)
          .stroke({ color: 0xb7dcf0, width: 1.5, alpha: 0.44 });
      } else {
        d.g.circle(0, 0, 1.8 + d.drift * 2.2).fill({ color: 0xf4f8fa, alpha: 0.58 });
      }
    }
  }

  if (kind === 'storm') {
    const pad = 60;
    for (const d of overlay.drops) {
      const px =
        (((d.seedX * (w + pad * 2) - elapsedSeconds * 210 * d.speed) % (w + pad * 2)) +
          (w + pad * 2)) %
          (w + pad * 2) -
        pad;
      const py = ((d.seedY * (h + pad) + elapsedSeconds * 540 * d.speed) % (h + pad)) - pad * 0.5;
      d.g.position.set(px, py);
    }
    // Subtle occasional distant lightning shimmer inside storm cycle (~7s period)
    const cycle = elapsedSeconds % 7.5;
    overlay.flash.alpha =
      cycle > 6.8 && cycle < 6.96 ? 0.14 * Math.sin(((cycle - 6.8) / 0.16) * Math.PI) : 0;
  } else {
    overlay.flash.alpha = 0;
    for (const d of overlay.drops) {
      const sway = Math.sin(elapsedSeconds * 1.1 + d.seedX * 12) * 18;
      const rawX = d.seedX * w + sway + elapsedSeconds * 16 * d.drift;
      const px = ((rawX % w) + w) % w;
      const py = (((d.seedY * h + elapsedSeconds * 34 * d.speed) % h) + h) % h;
      d.g.position.set(px, py);
    }
  }
}

const caveWallContextCache = new Map<boolean, readonly [GraphicsContext, GraphicsContext]>();

function getCaveWallContexts(isWinter: boolean): readonly [GraphicsContext, GraphicsContext] {
  const cached = caveWallContextCache.get(isWinter);
  if (cached) return cached;

  const halfW = TILE_WIDTH / 2;
  const halfH = TILE_HEIGHT / 2;
  const topShades = isWinter ? [0x8d979c, 0x7f898e] : [0x625d56, 0x58534c];

  const pair = topShades.map((topColor) =>
    new GraphicsContext()
      .poly([
        0, -halfH - CAVE_WALL_HEIGHT,
        halfW, -CAVE_WALL_HEIGHT,
        0, halfH - CAVE_WALL_HEIGHT,
        -halfW, -CAVE_WALL_HEIGHT,
      ])
      .fill(topColor)
      .stroke({ color: 0x2c2824, width: 1, alpha: 0.65 })
      .poly([
        -halfW, -CAVE_WALL_HEIGHT,
        0, halfH - CAVE_WALL_HEIGHT,
        0, halfH,
        -halfW, 0,
      ])
      .fill(0x45403a)
      .stroke({ color: 0x26221e, width: 1, alpha: 0.55 })
      .poly([
        halfW, -CAVE_WALL_HEIGHT,
        0, halfH - CAVE_WALL_HEIGHT,
        0, halfH,
        halfW, 0,
      ])
      .fill(0x35312c)
      .stroke({ color: 0x1e1b17, width: 1, alpha: 0.55 }),
  ) as [GraphicsContext, GraphicsContext];

  caveWallContextCache.set(isWinter, pair);
  return pair;
}

export function buildZoneScene(
  zone: ZoneMap,
  herbNodes: readonly HerbNode[] = [],
  preyEntities: readonly PreyEntity[] = [],
  predators: readonly PredatorEntity[] = [],
  vehicles: readonly VehicleEntity[] = [],
  season: Season = 'spring',
  isStorm: boolean = false,
): RenderedZone {
  const root = new Container();
  const groundLayer = new Container();
  const entityLayer = new Container();
  entityLayer.sortableChildren = true;

  const board = new Graphics();
  const waterOverlay = new Graphics();
  const currentLayerA = new Graphics();
  const currentLayerB = new Graphics();
  const halfW = TILE_WIDTH / 2;
  const halfH = TILE_HEIGHT / 2;

  const eastCol = zone.width - 1;
  for (let row = 0; row < zone.height; row += 1) {
    const p = gridToIso(eastCol, row);
    board
      .poly([
        p.x + halfW, p.y,
        p.x, p.y + halfH,
        p.x, p.y + halfH + BOARD_THICKNESS,
        p.x + halfW, p.y + BOARD_THICKNESS,
      ])
      .fill(EDGE_RIGHT_COLOR)
      .stroke({ color: EDGE_STROKE, width: 1, alpha: 0.65 });
  }

  const southRow = zone.height - 1;
  for (let col = 0; col < zone.width; col += 1) {
    const p = gridToIso(col, southRow);
    board
      .poly([
        p.x - halfW, p.y,
        p.x, p.y + halfH,
        p.x, p.y + halfH + BOARD_THICKNESS,
        p.x - halfW, p.y + BOARD_THICKNESS,
      ])
      .fill(EDGE_LEFT_COLOR)
      .stroke({ color: EDGE_STROKE, width: 1, alpha: 0.65 });
  }

  for (let row = 0; row < zone.height; row += 1) {
    for (let col = 0; col < zone.width; col += 1) {
      const kind = zone.tiles[row][col];
      const p = gridToIso(col, row);
      const { fill, stroke } = tilePalette(kind, hashTile(col, row), season, isStorm);

      board
        .poly([
          p.x, p.y - halfH,
          p.x + halfW, p.y,
          p.x, p.y + halfH,
          p.x - halfW, p.y,
        ])
        .fill(fill)
        .stroke({ color: stroke, width: 1, alpha: 0.32 });

      if (kind === 'water') {
        waterOverlay
          .moveTo(p.x - 14, p.y - 4)
          .lineTo(p.x + 12, p.y + 4)
          .stroke({ color: 0xafe0ef, width: 1.3, alpha: 0.42 });
      } else if (kind === 'river_water') {
        // Directional +col flow streaks split across two staggered layers; kept within tile diamond under drift
        const target = (col + row) % 2 === 0 ? currentLayerA : currentLayerB;
        target
          .moveTo(p.x - 8, p.y - 4)
          .lineTo(p.x + 5, p.y + 2.5)
          .stroke({ color: 0xc2ecf7, width: 1.8, alpha: 0.62, cap: 'round' });
        if (hashTile(col, row, 91) > 0.55) {
          target
            .moveTo(p.x + 1, p.y + 3.2)
            .lineTo(p.x + 5.2, p.y + 2.5)
            .lineTo(p.x + 3.0, p.y - 0.2)
            .stroke({ color: 0xe3f7fc, width: 1.3, alpha: 0.68, join: 'round', cap: 'round' });
        }
      }
      if (kind === 'road_asphalt' && (col === 12 || col === 17) && row % 2 === 0) {
        board
          .moveTo(p.x + 5, p.y - 2.5)
          .lineTo(p.x - 6, p.y + 3.2)
          .stroke({ color: 0xe8d99c, width: 2.2, alpha: 0.62 });
      }
    }
  }

  // Cozy den lighting pool around moss bed inside camp
  if (zone.id === 'camp') {
    const bed = gridToIso(7, 8);
    const denGlow = new Graphics();
    const glowAlpha = isStorm ? 0.2 : 0.11;
    denGlow.ellipse(bed.x, bed.y + 4, 150, 78).fill({ color: 0xf0be66, alpha: glowAlpha * 0.45 });
    denGlow.ellipse(bed.x, bed.y + 2, 92, 48).fill({ color: 0xf5cc7a, alpha: glowAlpha * 0.72 });
    denGlow.ellipse(bed.x, bed.y, 46, 25).fill({ color: 0xfce0a2, alpha: glowAlpha });
    groundLayer.addChild(denGlow);
  }

  const wallContexts = getCaveWallContexts(season === 'winter');
  for (let row = 0; row < zone.height; row += 1) {
    for (let col = 0; col < zone.width; col += 1) {
      if (zone.tiles[row][col] !== 'cave_wall') {
        continue;
      }
      const p = gridToIso(col, row);
      const shade = hashTile(col, row, 55);
      const block = new Graphics(shade > 0.5 ? wallContexts[0] : wallContexts[1]);
      block.position.set(p.x, p.y);
      block.zIndex = depthKey(col, row) - 0.15;
      entityLayer.addChild(block);
    }
  }

  const exitMarkers: Graphics[] = [];
  for (const exit of zone.exits) {
    const p = gridToIso(exit.col, exit.row);
    const stormLocked = zone.id === 'camp' && isStorm;
    const glow = new Graphics();
    glow
      .ellipse(p.x, p.y, TILE_WIDTH * 0.68, TILE_HEIGHT * 0.68)
      .fill({ color: stormLocked ? 0xa1513e : 0xe6c656, alpha: stormLocked ? 0.22 : 0.2 })
      .stroke({
        color: stormLocked ? 0xd9735b : 0xe6c656,
        width: 2.2,
        alpha: stormLocked ? 0.82 : 0.78,
      });
    groundLayer.addChild(glow);
    exitMarkers.push(glow);

    const label = new Text({
      text: stormLocked ? 'Gesperrt (Sturm)' : `→ ${exit.label}`,
      style: {
        fontFamily: 'Georgia, serif',
        fontSize: 13,
        fontWeight: 'bold',
        fill: stormLocked ? 0xf7cbbd : 0xf7ebd0,
        stroke: { color: stormLocked ? 0x3b1b13 : 0x2a2117, width: 3 },
      },
    });
    label.anchor.set(0.5, 1);
    label.position.set(p.x, p.y - 20);
    label.zIndex = depthKey(exit.col, exit.row) + 5;
    entityLayer.addChild(label);
  }

  const scentTrail = new Graphics();
  const interactRing = new Graphics();
  interactRing
    .ellipse(0, 0, TILE_WIDTH * 0.52, TILE_HEIGHT * 0.52)
    .stroke({ color: 0xe6c656, width: 2.6, alpha: 0.88 });
  interactRing.visible = false;

  // Keep board at bottom of groundLayer, with overlays & scent trail stacked cleanly above it
  groundLayer.addChildAt(board, 0);
  groundLayer.addChild(waterOverlay);
  groundLayer.addChild(currentLayerA);
  groundLayer.addChild(currentLayerB);
  groundLayer.addChild(scentTrail);
  groundLayer.addChild(interactRing);

  const coverBushes: CoverBushRef[] = [];
  for (const prop of zone.props) {
    const container = createPropContainer(prop, season);
    entityLayer.addChild(container);
    if (prop.providesCover) {
      coverBushes.push({ col: prop.col, row: prop.row, container });
    }
  }

  const herbVisuals = new Map<string, HerbVisualRef>();
  for (const node of herbNodes) {
    const ref = createHerbVisual(node);
    herbVisuals.set(node.id, ref);
    entityLayer.addChild(ref.container);
  }

  const preyVisuals = new Map<string, PreyVisualRef>();
  for (const prey of preyEntities) {
    const ref = createPreyVisual(prey);
    preyVisuals.set(prey.id, ref);
    entityLayer.addChild(ref.container);
  }

  const predatorVisuals = new Map<string, PredatorVisualRef>();
  for (const pred of predators) {
    const ref = createPredatorVisual(pred);
    predatorVisuals.set(pred.id, ref);
    entityLayer.addChild(ref.container);
  }

  const vehicleVisuals = new Map<string, VehicleVisualRef>();
  for (const v of vehicles) {
    const ref = createVehicleVisual(v);
    vehicleVisuals.set(v.id, ref);
    entityLayer.addChild(ref.container);
  }

  root.addChild(groundLayer);
  root.addChild(entityLayer);

  return {
    root,
    groundLayer,
    entityLayer,
    coverBushes,
    exitMarkers,
    waterOverlay,
    currentLayerA,
    currentLayerB,
    scentTrail,
    interactRing,
    herbVisuals,
    preyVisuals,
    predatorVisuals,
    vehicleVisuals,
    npcVisuals: new Map(),
    borderVisuals: new Map(),
  };
}

export function drawScentTrail(graphics: Graphics, path: readonly GridPoint[]): void {
  graphics.clear();
  if (path.length < 2) {
    return;
  }

  const pts = path.map((pt) => gridToIso(pt.col, pt.row));

  graphics.moveTo(pts[0].x, pts[0].y);
  for (let i = 1; i < pts.length; i += 1) {
    graphics.lineTo(pts[i].x, pts[i].y);
  }
  graphics.stroke({ color: 0xf4dc76, width: 6, alpha: 0.24, join: 'round', cap: 'round' });

  graphics.moveTo(pts[0].x, pts[0].y);
  for (let i = 1; i < pts.length; i += 1) {
    graphics.lineTo(pts[i].x, pts[i].y);
  }
  graphics.stroke({ color: 0xe6c656, width: 2.5, alpha: 0.9, join: 'round', cap: 'round' });

  const end = pts[pts.length - 1];
  graphics.ellipse(end.x, end.y, 12, 6).stroke({ color: 0xf6df78, width: 2.2, alpha: 0.92 });
}

export function updatePreyVisuals(
  rendered: RenderedZone,
  preyList: readonly PreyEntity[],
  elapsedSeconds: number,
): void {
  for (const prey of preyList) {
    const ref = rendered.preyVisuals.get(prey.id);
    if (!ref) continue;
    if (prey.behavior === 'caught') {
      ref.container.visible = false;
      continue;
    }

    ref.container.visible = true;
    const pos = gridToIso(prey.col, prey.row);
    const hop =
      prey.behavior === 'wandering' || prey.behavior === 'fleeing'
        ? Math.abs(Math.sin(elapsedSeconds * (prey.behavior === 'fleeing' ? 18 : 9))) *
          (prey.behavior === 'fleeing' ? 6 : 2.5)
        : 0;
    ref.container.position.set(pos.x, pos.y);
    ref.container.zIndex = depthKey(prey.col, prey.row) + 0.005;
    ref.body.position.y = -hop;
    ref.body.scale.x = prey.facingX < 0 ? -1 : 1;

    const showAlert = prey.alertLevel > 0.08;
    if (!showAlert) {
      if (ref.lastAlertVisible) {
        ref.alertBar.visible = false;
        ref.lastAlertVisible = false;
        ref.lastAlertPct = -1;
      }
      continue;
    }

    const quantizedPct = Math.round(Math.max(0, Math.min(1, prey.alertLevel)) * 20) / 20;
    if (!ref.lastAlertVisible || quantizedPct !== ref.lastAlertPct) {
      ref.lastAlertVisible = true;
      ref.lastAlertPct = quantizedPct;
      ref.alertBar.clear();
      ref.alertBar.visible = true;
      const barW = 24;
      const barH = 4;
      const fillColor = quantizedPct > 0.65 ? 0xc94e36 : 0xe4b84b;
      ref.alertBar.roundRect(-barW / 2, -22, barW, barH, 2).fill({ color: 0x261f18, alpha: 0.78 });
      ref.alertBar
        .roundRect(-barW / 2 + 0.5, -21.5, Math.max(2, (barW - 1) * quantizedPct), barH - 1, 1.5)
        .fill(fillColor);
    }
  }
}

export function updatePredatorVisuals(
  rendered: RenderedZone,
  predators: readonly PredatorEntity[],
  elapsedSeconds: number,
): void {
  for (const pred of predators) {
    const ref = rendered.predatorVisuals.get(pred.id);
    if (!ref) continue;
    ref.container.visible = !pred.defeatedToday;
    if (pred.defeatedToday) continue;

    const pos = gridToIso(pred.col, pred.row);
    ref.container.position.set(pos.x, pos.y);
    ref.container.zIndex = depthKey(pred.col, pred.row) + 0.02;
    ref.body.scale.x = pred.facingX < 0 ? -1 : 1;
    ref.body.position.y = -Math.abs(Math.sin(elapsedSeconds * 3.5)) * 1.4;
  }
}

export function updateVehicleVisuals(
  rendered: RenderedZone,
  vehicles: readonly VehicleEntity[],
): void {
  for (const v of vehicles) {
    const ref = rendered.vehicleVisuals.get(v.id);
    if (!ref) continue;
    const pos = gridToIso(v.laneCol, v.row);
    ref.container.position.set(pos.x, pos.y);
    ref.container.zIndex = depthKey(v.laneCol, v.row) + 0.04;
  }
}

export function createPlayerCat(): PlayerVisual {
  const root = new Container();
  const bodyGroup = new Container();

  const shadow = new Graphics();
  shadow.ellipse(0, 2, 13, 6.5).fill({ color: 0x141b15, alpha: 0.38 });

  const swimRipple = new Graphics();
  swimRipple.ellipse(0, 1, 20, 10).stroke({ color: 0xbfeaf7, width: 2.2, alpha: 0.72 });
  swimRipple.visible = false;

  const tail = new Graphics();
  tail
    .moveTo(-9, -6)
    .quadraticCurveTo(-20, -14, -17, -23)
    .stroke({ color: 0xb97a45, width: 4.5, cap: 'round' });
  tail
    .moveTo(-16.5, -20)
    .lineTo(-17.3, -24)
    .stroke({ color: 0xf1dec0, width: 4.5, cap: 'round' });

  const body = new Graphics();
  body.ellipse(0, -8, 12.5, 8).fill(0xc5854b).stroke({ color: 0x5c3c22, width: 1.5 });
  body.ellipse(7, -6.5, 5, 4.5).fill(0xf0dfc4);
  body
    .moveTo(-5, -14)
    .lineTo(-4, -8)
    .moveTo(0, -15)
    .lineTo(0.5, -9)
    .stroke({ color: 0x8d572a, width: 1.6 });
  body.circle(10, -15, 7.6).fill(0xcc8d52).stroke({ color: 0x5c3c22, width: 1.5 });
  body.poly([5, -20, 6.5, -28, 10.5, -21]).fill(0xb97a45).stroke({ color: 0x5c3c22, width: 1.2 });
  body
    .poly([10, -21, 13.5, -28, 15.5, -19.5])
    .fill(0xb97a45)
    .stroke({ color: 0x5c3c22, width: 1.2 });
  body.poly([6.5, -21.5, 7.2, -25.2, 9.5, -21.5]).fill(0xe4b7a3);
  body.poly([11.2, -21.2, 13.2, -25.2, 14.3, -20.5]).fill(0xe4b7a3);
  body.circle(13.2, -16, 1.45).fill(0x2d3b22);
  body.circle(16.8, -13.5, 1.1).fill(0xa95f55);
  body.ellipse(-6, -1.5, 3.2, 2.2).fill(0xebd8bc);
  body.ellipse(6.5, -1.5, 3.2, 2.2).fill(0xebd8bc);

  bodyGroup.addChild(tail);
  bodyGroup.addChild(body);
  root.addChild(shadow);
  root.addChild(swimRipple);
  root.addChild(bodyGroup);

  return { root, bodyGroup, tail, shadow, swimRipple };
}

export function updatePlayerCatVisual(
  visual: PlayerVisual,
  state: PlayerState,
  elapsedSeconds: number,
  lungeProgress: number = 0,
): void {
  const iso = gridToIso(state.col, state.row);
  visual.root.position.set(iso.x, iso.y);
  visual.root.zIndex = depthKey(state.col, state.row) + 0.01;

  if (state.facingX < -0.1) {
    visual.bodyGroup.scale.x = -1;
  } else if (state.facingX > 0.1) {
    visual.bodyGroup.scale.x = 1;
  }

  visual.bodyGroup.scale.y = state.isCrouching ? 0.72 : 1;

  const walkBob = state.isSwimming
    ? Math.sin(elapsedSeconds * 5) * 1.6
    : state.isMoving
      ? Math.abs(Math.sin(elapsedSeconds * (state.isSprinting ? 16 : state.isCrouching ? 7 : 11))) *
        (state.isCrouching ? 1.8 : 3.5)
      : Math.sin(elapsedSeconds * 2.4) * 0.6;
  const lungeArc = lungeProgress > 0 ? Math.sin(lungeProgress * Math.PI) * 16 : 0;
  visual.bodyGroup.position.y =
    (state.isSwimming ? 4 : state.isCrouching ? 3 - walkBob * 0.5 : -walkBob) - lungeArc;

  visual.tail.rotation = Math.sin(elapsedSeconds * (state.isMoving ? 8 : 2.8)) * 0.14;
  visual.bodyGroup.alpha = state.inCover ? (state.isCrouching ? 0.62 : 0.82) : 1;
  visual.shadow.visible = !state.isSwimming;
  visual.swimRipple.visible = state.isSwimming;
  if (state.isSwimming) {
    const s = 0.9 + Math.sin(elapsedSeconds * 6) * 0.14;
    visual.swimRipple.scale.set(s);
    visual.swimRipple.alpha = 0.5 + Math.cos(elapsedSeconds * 6) * 0.25;
  }
}
