import { GROUND_ROW, ROWS, TILE } from '../config';
import type { InventionId } from './facts';

export const T = {
  EMPTY: 0,
  GROUND: 1,
  BRICK: 2,
  IDEA: 3,
  USED: 4,
  CRATE: 5,
  BAT_L: 6,
  BAT_R: 7,
} as const;

export interface SignDef {
  col: number;
  lines: string[];
}

export interface Level {
  cols: number;
  rows: number;
  tiles: Uint8Array;
  ideas: Map<number, InventionId>; // key: row * cols + col
  coins: { x: number; y: number }[];
  enemies: { x: number; y: number }[];
  signs: SignDef[];
  goalCol: number;
  spawn: { x: number; y: number };
}

export function buildLevel(): Level {
  const cols = 176;
  const tiles = new Uint8Array(cols * ROWS);
  const ideas = new Map<number, InventionId>();
  const coins: Level['coins'] = [];
  const enemies: Level['enemies'] = [];
  const signs: SignDef[] = [];

  const row = (height: number) => GROUND_ROW - height;
  const set = (c: number, r: number, t: number) => {
    if (c >= 0 && c < cols && r >= 0 && r < ROWS) tiles[r * cols + c] = t;
  };
  const ground = (c0: number, c1: number) => {
    for (let c = c0; c <= c1; c++) for (let r = GROUND_ROW; r < ROWS; r++) set(c, r, T.GROUND);
  };
  const pit = (c0: number, c1: number) => {
    for (let c = c0; c <= c1; c++) for (let r = GROUND_ROW; r < ROWS; r++) set(c, r, T.EMPTY);
  };
  const bricks = (c0: number, c1: number, h: number) => {
    for (let c = c0; c <= c1; c++) set(c, row(h), T.BRICK);
  };
  const idea = (c: number, h: number, id: InventionId) => {
    set(c, row(h), T.IDEA);
    ideas.set(row(h) * cols + c, id);
  };
  const coinRow = (c0: number, c1: number, h: number) => {
    for (let c = c0; c <= c1; c++) coins.push({ x: c * TILE + 8, y: row(h) * TILE + 8 });
  };
  const enemy = (c: number) => enemies.push({ x: c * TILE + 2, y: GROUND_ROW * TILE - 12 });
  const battery = (c: number, h: number) => {
    for (let k = 1; k <= h; k++) {
      set(c, row(k), T.BAT_L);
      set(c + 1, row(k), T.BAT_R);
    }
  };
  const crates = (c: number, h: number) => {
    for (let k = 1; k <= h; k++) set(c, row(k), T.CRATE);
  };
  const sign = (col: number, ...lines: string[]) => signs.push({ col, lines });

  ground(0, cols - 1);

  sign(4, '1847', 'MILAN, OHIO', 'EDISON IS BORN');
  coinRow(8, 10, 1);
  bricks(13, 17, 4);
  coinRow(14, 16, 5);
  enemy(20);

  sign(23, 'AGE 7', 'HIS MOTHER', 'TEACHES HIM');
  battery(27, 2);
  coinRow(27, 28, 3);
  sign(31, 'AGE 10', 'HIS FIRST LAB');
  enemy(34);
  battery(37, 3);
  coinRow(37, 38, 4);
  pit(41, 42);

  sign(46, 'AGE 12', 'HE SELLS', 'NEWSPAPERS');
  bricks(50, 53, 4);
  bricks(56, 59, 7);
  coinRow(56, 59, 8);
  enemy(52);
  enemy(58);
  sign(62, 'AGE 16', 'TELEGRAPH', 'OPERATOR');
  battery(66, 2);
  enemy(69);
  battery(72, 3);
  enemy(75);
  battery(78, 4);
  coinRow(78, 79, 5);

  sign(82, '1869', 'NEW YORK CITY');
  coinRow(85, 87, 1);
  sign(90, '1876', 'MENLO PARK', 'LABORATORY');
  bricks(94, 94, 4);
  idea(95, 4, 'microphone');
  bricks(96, 96, 4);
  idea(102, 4, 'phonograph');
  coinRow(101, 103, 8);
  enemy(105);
  pit(109, 111);

  sign(114, '1879', 'THE LIGHT BULB');
  bricks(118, 118, 4);
  idea(119, 4, 'bulb');
  bricks(120, 120, 4);
  coinRow(118, 120, 5);
  battery(124, 2);
  enemy(127);

  sign(130, 'ELECTRICITY', 'FOR HOMES AND', 'BUSINESSES');
  bricks(134, 134, 4);
  idea(135, 4, 'electric');
  bricks(136, 137, 4);
  coinRow(136, 137, 5);
  enemy(140);

  sign(143, 'WEST ORANGE', 'NEW JERSEY');
  idea(148, 4, 'kinetoscope');
  coinRow(150, 152, 1);
  crates(155, 1);
  crates(156, 2);
  crates(157, 3);
  crates(158, 4);
  crates(159, 4);
  coinRow(156, 159, 6);

  return {
    cols,
    rows: ROWS,
    tiles,
    ideas,
    coins,
    enemies,
    signs,
    goalCol: 166,
    spawn: { x: 2 * TILE + 3, y: GROUND_ROW * TILE - 22 },
  };
}
