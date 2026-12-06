import { inventionCanvas, type Sprites } from '../art/sprites';
import { FINAL_FACT, INVENTIONS, INVENTION_BY_ID, type InventionId } from '../content/facts';
import type { PickedQuestion } from '../content/quiz';
import { audio } from '../game/audio';

const $ = <T extends HTMLElement = HTMLElement>(id: string) => document.getElementById(id) as T;

const ICON_SOUND_ON =
  '<svg viewBox="0 0 16 16"><path d="M2 6h3l4-3v10l-4-3H2z"/><path d="M11 5q2 3 0 6M13 3q4 5 0 10" fill="none" stroke="currentColor" stroke-width="1.5"/></svg>';
const ICON_SOUND_OFF =
  '<svg viewBox="0 0 16 16"><path d="M2 6h3l4-3v10l-4-3H2z"/><path d="M11 5l4 6M15 5l-4 6" fill="none" stroke="currentColor" stroke-width="1.5"/></svg>';
const ICON_FS =
  '<svg viewBox="0 0 16 16" fill="none" stroke="currentColor" stroke-width="2"><path d="M1 5V1h4M11 1h4v4M15 11v4h-4M5 15H1v-4"/></svg>';
const STAR = (on: boolean) =>
  `<svg class="star ${on ? 'on' : ''}" viewBox="0 0 10 10"><path d="M5 0.5 6.3 3.6 9.6 3.8 7 6 7.9 9.3 5 7.5 2.1 9.3 3 6 0.4 3.8 3.7 3.6Z"/></svg>`;

function pixelCanvas(c: HTMLCanvasElement, cls: string): HTMLCanvasElement {
  c.className = `px ${cls}`;
  return c;
}

export class UI {
  private overlay = $('overlay');
  private hud = $('hud');
  private controls = $('controls');
  private toastEl = $('toast');
  private bulbsEl = $('hud-bulbs');
  private slots = new Map<InventionId, HTMLElement>();
  private toastTimer = 0;
  private sprites: Sprites;

  constructor(sprites: Sprites) {
    this.sprites = sprites;
    $('hud-bulb-icon').append(pixelCanvas(copyCanvas(sprites.coin), 'hud-coin'));
    const slotWrap = $('hud-slots');
    for (const inv of INVENTIONS) {
      const el = document.createElement('div');
      el.className = 'slot';
      el.append(pixelCanvas(inventionCanvas(inv.id, false), 'slot-img'));
      slotWrap.append(el);
      this.slots.set(inv.id, el);
    }

    const mute = $('btn-mute');
    const paintMute = () => (mute.innerHTML = audio.muted ? ICON_SOUND_OFF : ICON_SOUND_ON);
    paintMute();
    mute.addEventListener('click', () => {
      audio.setMuted(!audio.muted);
      paintMute();
    });

    const fs = $('btn-fs');
    fs.innerHTML = ICON_FS;
    if (!document.fullscreenEnabled) fs.style.display = 'none';
    fs.addEventListener('click', () => {
      if (document.fullscreenElement) void document.exitFullscreen();
      else void document.documentElement.requestFullscreen().catch(() => {});
    });
  }

  setPlaying(on: boolean): void {
    this.hud.classList.toggle('hidden', !on);
    this.controls.classList.toggle('hidden', !on);
  }

  setControls(on: boolean): void {
    this.controls.classList.toggle('hidden', !on);
  }

  updateHud(bulbs: number, found: Set<InventionId>): void {
    this.bulbsEl.textContent = String(bulbs);
    for (const [id, el] of this.slots) {
      const has = found.has(id);
      if (has === el.classList.contains('found')) continue;
      el.classList.toggle('found', has);
      el.replaceChildren(pixelCanvas(inventionCanvas(id, has), 'slot-img'));
    }
  }

  toast(text: string, ms = 3500): void {
    this.toastEl.textContent = text;
    this.toastEl.classList.add('show');
    window.clearTimeout(this.toastTimer);
    this.toastTimer = window.setTimeout(() => this.toastEl.classList.remove('show'), ms);
  }

  hideToast(): void {
    this.toastEl.classList.remove('show');
  }

  hideOverlay(): void {
    this.overlay.classList.remove('show');
    this.overlay.replaceChildren();
  }

  private show(panel: HTMLElement, focus?: HTMLElement): void {
    this.overlay.replaceChildren(panel);
    this.overlay.classList.add('show');
    requestAnimationFrame(() => focus?.focus({ preventScroll: true }));
  }

  private button(label: string, onClick: () => void, cls = ''): HTMLButtonElement {
    const b = document.createElement('button');
    b.className = `big-btn ${cls}`;
    b.textContent = label;
    let used = false;
    b.addEventListener('click', () => {
      if (used) return;
      used = true;
      audio.click();
      onClick();
    });
    return b;
  }

  showTitle(onStart: () => void): void {
    const panel = document.createElement('div');
    panel.className = 'panel title-panel pop-in';

    const art = document.createElement('div');
    art.className = 'title-art';
    const hero = this.sprites.edisonGrid('jump');
    art.append(pixelCanvas(hero.toCanvas(), 'title-edison'), pixelCanvas(inventionCanvas('bulb'), 'title-bulb'));

    const text = document.createElement('div');
    text.className = 'title-text';
    text.innerHTML = `
      <h1>Edison's<br><span>Bright Idea</span></h1>
      <p class="lead">Run, jump and discover the inventions of <b>Thomas Alva Edison</b>!</p>
      <ul class="howto">
        <li><span class="key"><svg viewBox="0 0 10 10"><path d="M7 1 L2 5 L7 9 Z"/></svg><svg viewBox="0 0 10 10"><path d="M3 1 L8 5 L3 9 Z"/></svg></span> Move</li>
        <li><span class="key key-jump">JUMP</span> Jump</li>
        <li><span class="key key-idea"></span> Hit the idea blocks!</li>
      </ul>`;
    text.querySelector('.key-idea')!.append(pixelCanvas(copyCanvas(this.sprites.idea[1]), 'idea-icon'));
    const start = this.button('START', onStart, 'pulse');
    text.append(start);
    panel.append(art, text);
    this.show(panel, start);
  }

  showCard(id: InventionId, n: number, onClose: () => void): void {
    const inv = INVENTION_BY_ID[id];
    const panel = document.createElement('div');
    panel.className = 'panel card pop-in';
    const icon = document.createElement('div');
    icon.className = 'card-icon';
    icon.append(pixelCanvas(inventionCanvas(id), 'card-img'));
    const body = document.createElement('div');
    body.className = 'card-body';
    body.innerHTML = `
      <div class="card-tag">Invention ${n} of 5 · ${inv.tag}</div>
      <h2>${inv.name}</h2>
      <p>${inv.lines.join('<br>')}</p>`;
    const ok = this.button('OK!', onClose);
    body.append(ok);
    panel.append(icon, body);
    this.show(panel, ok);
  }

  showSummary(found: Set<InventionId>, bulbs: number, onNext: () => void): void {
    const panel = document.createElement('div');
    panel.className = 'panel summary pop-in';
    panel.innerHTML = `
      <h2>You did it!</h2>
      <p>${FINAL_FACT.join('<br>')}</p>`;
    const row = document.createElement('div');
    row.className = 'inv-row';
    for (const inv of INVENTIONS) {
      const fig = document.createElement('figure');
      fig.className = found.has(inv.id) ? 'found' : 'missed';
      fig.append(pixelCanvas(inventionCanvas(inv.id, true), 'sum-img'));
      const cap = document.createElement('figcaption');
      cap.innerHTML = `<b>${inv.name}</b><span>${inv.short}</span>`;
      fig.append(cap);
      row.append(fig);
    }
    const stats = document.createElement('p');
    stats.className = 'stats';
    stats.textContent = `You found ${found.size} of 5 inventions and ${bulbs} light bulbs.`;
    const next = this.button('QUIZ TIME!', onNext, 'pulse');
    panel.append(row, stats, next);
    this.show(panel, next);
  }

  showQuiz(questions: PickedQuestion[], onDone: (score: number) => void): void {
    let i = 0;
    let score = 0;
    const ask = () => {
      const q = questions[i];
      const panel = document.createElement('div');
      panel.className = 'panel quiz pop-in';
      panel.innerHTML = `<div class="quiz-count">Question ${i + 1} of ${questions.length}</div><h2>${q.q}</h2>`;
      const answers = document.createElement('div');
      answers.className = 'answers';
      const feedback = document.createElement('div');
      feedback.className = 'feedback';
      const next = this.button(i + 1 < questions.length ? 'NEXT' : 'FINISH', () => {
        i++;
        if (i < questions.length) ask();
        else onDone(score);
      });
      next.classList.add('hidden');
      const buttons = q.answers.map((a, k) => {
        const b = document.createElement('button');
        b.className = 'ans';
        b.innerHTML = `<span class="letter">${'ABC'[k]}</span>${a}`;
        b.addEventListener('click', () => {
          if (answers.classList.contains('done')) return;
          answers.classList.add('done');
          const right = k === q.correct;
          if (right) score++;
          b.classList.add(right ? 'right' : 'wrong');
          buttons[q.correct].classList.add('right');
          feedback.textContent = right ? 'Correct! Well done!' : `Not quite! The answer is: ${q.answers[q.correct]}`;
          feedback.classList.add(right ? 'good' : 'bad');
          if (right) audio.correct();
          else audio.wrong();
          next.classList.remove('hidden');
          next.focus({ preventScroll: true });
        });
        return b;
      });
      answers.append(...buttons);
      panel.append(answers, feedback, next);
      this.show(panel, buttons[0]);
    };
    ask();
  }

  showResult(score: number, total: number, onReplay: () => void): void {
    const panel = document.createElement('div');
    panel.className = 'panel result pop-in';
    const msg = score === total ? 'Excellent!' : score >= total - 1 ? 'Great job!' : 'Nice try!';
    panel.innerHTML = `
      <h2>${msg}</h2>
      <div class="stars">${Array.from({ length: total }, (_, k) => STAR(k < score)).join('')}</div>
      <p>You answered <b>${score} of ${total}</b> questions correctly.</p>
      <p class="small">Thomas Alva Edison: 1847 – 1931</p>`;
    const again = this.button('PLAY AGAIN', onReplay, 'pulse');
    panel.append(again);
    this.show(panel, again);
  }
}

function copyCanvas(src: HTMLCanvasElement): HTMLCanvasElement {
  const c = document.createElement('canvas');
  c.width = src.width;
  c.height = src.height;
  c.getContext('2d')!.drawImage(src, 0, 0);
  return c;
}
