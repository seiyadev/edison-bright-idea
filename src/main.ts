import '@fontsource/press-start-2p/latin-400.css';
import '@fontsource/nunito/latin-700.css';
import '@fontsource/nunito/latin-900.css';
import './style.css';

import { buildSprites } from './art/sprites';
import { MAX_W, MIN_W, VIEW_H } from './config';
import { INTRO_TOAST } from './content/facts';
import { pickQuestions } from './content/quiz';
import { audio } from './game/audio';
import { Game } from './game/game';
import { Input } from './game/input';
import { Renderer } from './game/render';
import { UI } from './ui/overlay';

const $ = (id: string) => document.getElementById(id)!;

const canvas = $('screen') as HTMLCanvasElement;
const ctx = canvas.getContext('2d')!;
const sprites = buildSprites();
const ui = new UI(sprites);
const input = new Input();
input.attach($('dpad'), $('jumpzone'), $('btn-left'), $('btn-right'), $('btn-jump'));

const QUIZ_SIZE = 3;

const game = new Game({
  onReveal(id) {
    input.reset();
    ui.setControls(false);
    ui.hideToast();
    audio.card();
    ui.showCard(id, game.found.size, () => {
      ui.hideOverlay();
      ui.setControls(true);
      game.resume();
    });
  },
  onHud() {
    ui.updateHud(game.bulbs, game.found);
  },
  onGoal() {
    input.reset();
    ui.setControls(false);
    ui.hideToast();
    audio.stopMusic();
  },
  onWinDone() {
    ui.setPlaying(false);
    ui.showSummary(game.found, game.bulbs, () => {
      ui.showQuiz(pickQuestions(QUIZ_SIZE), (score) => {
        ui.showResult(score, QUIZ_SIZE, startGame);
      });
    });
  },
});
const renderer = new Renderer(sprites, game.level);

function startGame(): void {
  audio.unlock();
  audio.startMusic();
  if (matchMedia('(pointer: coarse)').matches && document.fullscreenEnabled && !document.fullscreenElement) {
    void document.documentElement.requestFullscreen().catch(() => {});
  }
  game.reset();
  game.mode = 'play';
  ui.hideOverlay();
  ui.updateHud(game.bulbs, game.found);
  ui.setPlaying(true);
  ui.toast(INTRO_TOAST, 4500);
}

function resize(): void {
  const vw = window.innerWidth;
  const vh = window.innerHeight;
  const W = Math.max(MIN_W, Math.min(MAX_W, Math.round((VIEW_H * vw) / vh)));
  if (canvas.width !== W) {
    canvas.width = W;
    canvas.height = VIEW_H;
    ctx.imageSmoothingEnabled = false;
  }
  game.viewW = W;
  const scale = Math.min(vw / W, vh / VIEW_H);
  const cw = Math.round(W * scale);
  const ch = Math.round(VIEW_H * scale);
  canvas.style.width = `${cw}px`;
  canvas.style.height = `${ch}px`;
  canvas.style.left = `${Math.floor((vw - cw) / 2)}px`;
  canvas.style.top = `${Math.floor((vh - ch) / 2)}px`;
}
window.addEventListener('resize', resize);
window.addEventListener('orientationchange', () => setTimeout(resize, 200));
resize();

document.addEventListener('contextmenu', (e) => e.preventDefault());
document.addEventListener('gesturestart', (e) => e.preventDefault());
document.addEventListener('dblclick', (e) => e.preventDefault());

const STEP = 1 / 120;
let last = performance.now();
let acc = 0;
function frame(now: number): void {
  acc += Math.min(0.1, (now - last) / 1000);
  last = now;
  while (acc >= STEP) {
    game.update(STEP, input);
    acc -= STEP;
  }
  renderer.draw(ctx, game);
  requestAnimationFrame(frame);
}
requestAnimationFrame(frame);

ui.showTitle(startGame);
