import { TILE } from '../config';
import { T, type Level } from '../content/level';
import type { InventionId } from '../content/facts';

export interface Body {
  x: number;
  y: number;
  w: number;
  h: number;
}

export class World {
  cols: number;
  rows: number;
  tiles: Uint8Array;
  ideas: Map<number, InventionId>;

  constructor(level: Level) {
    this.cols = level.cols;
    this.rows = level.rows;
    this.tiles = level.tiles.slice();
    this.ideas = new Map(level.ideas);
  }

  get pixelWidth(): number {
    return this.cols * TILE;
  }

  tile(c: number, r: number): number {
    if (c < 0 || c >= this.cols) return T.GROUND;
    if (r < 0 || r >= this.rows) return T.EMPTY;
    return this.tiles[r * this.cols + c];
  }

  solid(c: number, r: number): boolean {
    return this.tile(c, r) !== T.EMPTY;
  }

  setTile(c: number, r: number, t: number): void {
    if (c >= 0 && c < this.cols && r >= 0 && r < this.rows) this.tiles[r * this.cols + c] = t;
  }

  ideaAt(c: number, r: number): InventionId | undefined {
    return this.ideas.get(r * this.cols + c);
  }
}

export function moveX(w: World, b: Body, dx: number): boolean {
  if (dx === 0) return false;
  b.x += dx;
  const top = Math.floor(b.y / TILE);
  const bot = Math.floor((b.y + b.h - 0.01) / TILE);
  if (dx > 0) {
    const c = Math.floor((b.x + b.w - 0.01) / TILE);
    for (let r = top; r <= bot; r++)
      if (w.solid(c, r)) {
        b.x = c * TILE - b.w;
        return true;
      }
  } else {
    const c = Math.floor(b.x / TILE);
    for (let r = top; r <= bot; r++)
      if (w.solid(c, r)) {
        b.x = (c + 1) * TILE;
        return true;
      }
  }
  return false;
}

export interface YHit {
  hit: boolean;
  row: number;
  cols: number[];
}

export function moveY(w: World, b: Body, dy: number): YHit {
  const res: YHit = { hit: false, row: -1, cols: [] };
  if (dy === 0) return res;
  b.y += dy;
  const left = Math.floor(b.x / TILE);
  const right = Math.floor((b.x + b.w - 0.01) / TILE);
  const r = dy > 0 ? Math.floor((b.y + b.h - 0.01) / TILE) : Math.floor(b.y / TILE);
  for (let c = left; c <= right; c++) if (w.solid(c, r)) res.cols.push(c);
  if (res.cols.length) {
    res.hit = true;
    res.row = r;
    b.y = dy > 0 ? r * TILE - b.h : (r + 1) * TILE;
  }
  return res;
}

export function overlap(a: Body, b: Body): boolean {
  return a.x < b.x + b.w && a.x + a.w > b.x && a.y < b.y + b.h && a.y + a.h > b.y;
}
