import { Application, Container, Graphics } from 'pixi.js';
import { TILE_HEIGHT, TILE_WIDTH, gridToIso } from '../engine/iso';

const GRID_SIZE = 12;
const BOARD_THICKNESS = 14;
const BG_COLOR = 0x1f2922;
const TILE_COLOR_A = 0x4b644a;
const TILE_COLOR_B = 0x557052;
const TILE_STROKE = 0x2f3e32;
const EDGE_LEFT_COLOR = 0x3b3328;
const EDGE_RIGHT_COLOR = 0x2c261e;
const EDGE_STROKE = 0x221d17;
const ACCENT_RING_COLOR = 0x8d9f7e;

export class SceneHost {
  private app: Application | null = null;
  private world: Container | null = null;
  private destroyed = false;
  private initialized = false;
  private width = 1280;
  private height = 800;

  async init(container: HTMLElement): Promise<void> {
    if (this.destroyed || this.app) {
      return;
    }

    const app = new Application();
    this.app = app;

    const initialWidth = Math.max(container.clientWidth, 1);
    const initialHeight = Math.max(container.clientHeight, 1);
    this.width = initialWidth;
    this.height = initialHeight;

    await app.init({
      width: initialWidth,
      height: initialHeight,
      backgroundColor: BG_COLOR,
      antialias: true,
      resolution: Math.min(window.devicePixelRatio || 1, 2),
      autoDensity: true,
    });

    if (this.destroyed) {
      app.destroy(true, { children: true });
      this.app = null;
      return;
    }

    container.appendChild(app.canvas);
    this.initialized = true;

    const world = new Container();
    this.world = world;
    app.stage.addChild(world);

    this.buildPlaceholderScene(world);
    this.layoutWorld();
  }

  private buildPlaceholderScene(world: Container): void {
    const board = new Graphics();
    const halfW = TILE_WIDTH / 2;
    const halfH = TILE_HEIGHT / 2;

    // 2.5D earthen cliff edges along the two front borders of the isometric grid
    const southEdgeCol = GRID_SIZE - 1;
    for (let row = 0; row < GRID_SIZE; row += 1) {
      const p = gridToIso(southEdgeCol, row);
      // Right-facing front edge (col = GRID_SIZE - 1)
      board
        .poly([
          p.x + halfW,
          p.y,
          p.x,
          p.y + halfH,
          p.x,
          p.y + halfH + BOARD_THICKNESS,
          p.x + halfW,
          p.y + BOARD_THICKNESS,
        ])
        .fill(EDGE_RIGHT_COLOR)
        .stroke({ color: EDGE_STROKE, width: 1, alpha: 0.65 });
    }

    const westEdgeRow = GRID_SIZE - 1;
    for (let col = 0; col < GRID_SIZE; col += 1) {
      const p = gridToIso(col, westEdgeRow);
      // Left-facing front edge (row = GRID_SIZE - 1)
      board
        .poly([
          p.x - halfW,
          p.y,
          p.x,
          p.y + halfH,
          p.x,
          p.y + halfH + BOARD_THICKNESS,
          p.x - halfW,
          p.y + BOARD_THICKNESS,
        ])
        .fill(EDGE_LEFT_COLOR)
        .stroke({ color: EDGE_STROKE, width: 1, alpha: 0.65 });
    }

    // Isometric moss & meadow tiles
    for (let row = 0; row < GRID_SIZE; row += 1) {
      for (let col = 0; col < GRID_SIZE; col += 1) {
        const p = gridToIso(col, row);
        const fill = (col + row) % 2 === 0 ? TILE_COLOR_A : TILE_COLOR_B;

        board
          .poly([
            p.x,
            p.y - halfH,
            p.x + halfW,
            p.y,
            p.x,
            p.y + halfH,
            p.x - halfW,
            p.y,
          ])
          .fill(fill)
          .stroke({ color: TILE_STROKE, width: 1, alpha: 0.55 });
      }
    }

    // Subtle center marker to orient the empty 2.5D scene
    const center = gridToIso((GRID_SIZE - 1) / 2, (GRID_SIZE - 1) / 2);
    const marker = new Graphics();
    marker
      .ellipse(center.x, center.y, TILE_WIDTH * 0.48, TILE_HEIGHT * 0.48)
      .stroke({ color: ACCENT_RING_COLOR, width: 2, alpha: 0.55 });

    world.addChild(board);
    world.addChild(marker);
  }

  private layoutWorld(): void {
    if (!this.world) {
      return;
    }

    const boardPixelWidth = GRID_SIZE * TILE_WIDTH;
    const boardPixelHeight = GRID_SIZE * TILE_HEIGHT + BOARD_THICKNESS;
    const centerY = ((GRID_SIZE - 1) * TILE_HEIGHT) / 2 + BOARD_THICKNESS / 2;

    const availableWidth = this.width * 0.84;
    const availableHeight = this.height * 0.78;
    const scale = Math.min(
      availableWidth / boardPixelWidth,
      availableHeight / boardPixelHeight,
      1.6,
    );

    this.world.scale.set(Math.max(scale, 0.25));
    this.world.position.set(
      this.width / 2,
      this.height / 2 - centerY * this.world.scale.y,
    );
  }

  resize(width: number, height: number): void {
    const safeWidth = Math.max(width, 1);
    const safeHeight = Math.max(height, 1);
    this.width = safeWidth;
    this.height = safeHeight;

    if (!this.initialized || !this.app || this.destroyed) {
      return;
    }

    this.app.renderer.resize(safeWidth, safeHeight);
    this.layoutWorld();
  }

  destroy(): void {
    if (this.destroyed) {
      return;
    }
    this.destroyed = true;

    if (this.app && this.initialized) {
      this.app.canvas.remove();
      this.app.destroy(true, { children: true });
      this.app = null;
      this.world = null;
      this.initialized = false;
    }
  }
}
