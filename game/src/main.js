// Boot and the one loop: input is read every frame, the world advances in fixed 1/60 s
// steps (several in a slow frame, none in a fast one), and the renderer paints what is
// there. The game moves between four screens: title, play, paused and game over.
//
// ?seed=N fixes the weather pattern. ?shot=cover|spring|harvest|festival (with &seed=N)
// stages that scene instead of running the loop, paints it twice and sets
// window.__shotReady for a screenshot.
import { BEST_KEY, CROPS, CROP_ORDER, STEP } from './config.js';
import { createRandom } from './random.js';
import { EVENT_DENY, EVENT_HARVEST, EVENT_OVER, EVENT_SEASON, EVENT_SELL, createWorld, plotAt, plotRect } from './world.js';
import { ACTION_CONFIRM, ACTION_END_DAY, ACTION_MUTE, ACTION_PAUSE, ACTION_REFILL, ACTION_SELL, createInput } from './input.js';
import { createSound } from './sound.js';
import { createRenderer, SCREEN_OVER, SCREEN_PAUSED, SCREEN_PLAY, SCREEN_TITLE, uiActionAt } from './render.js';
import { stageShot, stageTitle } from './shots.js';

/** The longest frame the loop catches up on; a longer stall (a hidden tab) is dropped, not replayed. */
const MAX_FRAME = 0.25;

const params = new URLSearchParams(window.location.search);
const shot = params.get('shot');
const seedParam = Number.parseInt(params.get('seed') ?? '', 10);
const seed = Number.isInteger(seedParam) ? seedParam : Math.floor(Math.random() * 4294967296);

const canvas = document.getElementById('game');
const status = document.getElementById('status');
const world = createWorld(createRandom(seed));
const renderer = createRenderer(canvas);
const sound = createSound();

function readBest() {
  try {
    return Number.parseInt(window.localStorage.getItem(BEST_KEY) ?? '0', 10) || 0;
  } catch {
    return 0;
  }
}

function saveBest(value) {
  try {
    window.localStorage.setItem(BEST_KEY, String(value));
  } catch {
    // Storage can be off (private windows): the best score then lasts this visit only.
  }
}

function runShot(name) {
  const scene = stageShot(name, world);
  let painted = 0;
  function paint() {
    renderer.draw(world.state, scene.screen, scene.best);
    painted += 1;
    if (painted < 2) requestAnimationFrame(paint);
    else window.__shotReady = true;
  }
  requestAnimationFrame(paint);
}

function runGame() {
  const input = createInput(canvas, renderer.toField, (code) => {
    // Seed, tool and sell picks (1–4, W, S) are handled here, outside the bit-flag actions.
    if (code === 'KeyW') world.state.selected = 'can';
    else if (code === 'KeyS') {
      const events = world.sellAll();
      if (events === EVENT_DENY) sound.deny();
      else sound.coins();
    }
    for (const id of CROP_ORDER) {
      if (code === `Digit${CROPS[id].key}` || code === `Numpad${CROPS[id].key}`) world.state.selected = id;
    }
  }, (point) => {
    // Clicks act at once, in event order; only while playing.
    if (screen === SCREEN_PLAY) handleClick(point);
  });
  let screen = SCREEN_TITLE;
  let best = readBest();
  let accumulator = 0;
  let last = performance.now();

  // The title screen shows the cover garden behind its panel.
  stageTitle(world);

  function announce(message) {
    status.textContent = message;
  }

  function startGame() {
    world.reset();
    accumulator = 0;
    screen = SCREEN_PLAY;
    announce('Playing. Plant seeds, water them, harvest when ripe.');
  }

  function endGame() {
    screen = SCREEN_OVER;
    if (world.state.earned > best) {
      best = world.state.earned;
      saveBest(best);
    }
    if (world.state.won) sound.fanfare();
    announce(world.state.won ? 'Harvest Festival! You won.' : 'Season over.');
  }

  /** Apply the selected tool to a plot: ripe crops are always picked first. */
  function usePlot(index) {
    const state = world.state;
    const plot = state.plots[index];
    if (!plot) return;
    let events = 0;
    if (plot.crop && plot.progress >= CROPS[plot.crop].days) {
      events = world.harvest(index);
      if (events & EVENT_HARVEST) sound.harvest();
    } else if (state.selected === 'can') {
      events = world.water(index);
      if (events === EVENT_DENY) sound.deny();
      else sound.water();
    } else {
      events = world.plant(index, state.selected);
      if (events === EVENT_DENY) sound.deny();
      else sound.plant();
    }
    if (events & EVENT_DENY) announce(state.toast);
  }

  function handleClick(click) {
    const hit = uiActionAt(click.x, click.y);
    if (!hit) {
      // A click on open ground walks the gardener there.
      world.state.gardener.tx = click.x;
      world.state.gardener.ty = click.y;
      return;
    }
    if (hit.action === 'plot') {
      world.state.gardener.tx = click.x;
      world.state.gardener.ty = click.y;
      usePlot(hit.plot);
    } else if (hit.action === 'seed') {
      world.state.selected = hit.crop;
    } else if (hit.action === 'can') {
      world.state.selected = 'can';
    } else if (hit.action === 'sell') {
      const events = world.sellAll();
      if (events === EVENT_DENY) sound.deny();
      else sound.coins();
    } else if (hit.action === 'endday') {
      closeDay();
    } else if (hit.action === 'refill') {
      const events = world.refill();
      if (events === EVENT_DENY) sound.deny();
    }
  }

  function closeDay() {
    const events = world.endDay();
    if (events & EVENT_OVER) {
      endGame();
      return;
    }
    sound.day();
    if (events & EVENT_SEASON) announce(`A new season begins — Day ${world.state.day}.`);
    else if (world.state.weather === 'rain') announce('Rain! Every bed is watered.');
    else announce(`Day ${world.state.day}.`);
  }

  function handleActions() {
    const actions = input.takeActions();
    if (actions & ACTION_MUTE) {
      const muted = sound.toggleMute();
      announce(muted ? 'Muted.' : 'Sound on.');
    }
    if (actions & ACTION_CONFIRM && (screen === SCREEN_TITLE || screen === SCREEN_OVER)) startGame();
    else if (actions & ACTION_PAUSE && screen === SCREEN_PLAY) {
      screen = SCREEN_PAUSED;
      announce('Paused.');
    } else if (actions & (ACTION_PAUSE | ACTION_CONFIRM) && screen === SCREEN_PAUSED) {
      screen = SCREEN_PLAY;
      announce('Playing.');
    }
    if (screen !== SCREEN_PLAY) return;
    if (actions & ACTION_END_DAY) closeDay();
    else if (actions & ACTION_SELL) {
      const events = world.sellAll();
      if (events === EVENT_DENY) sound.deny();
      else sound.coins();
    } else if (actions & ACTION_REFILL) {
      const events = world.refill();
      if (events === EVENT_DENY) sound.deny();
    }
    // Arrow keys walk the gardener; Space uses the tool on the plot under the cursor.
    const steer = input.steer();
    const g = world.state.gardener;
    if (steer.x !== 0 || steer.y !== 0) {
      g.tx = Math.min(1260, Math.max(20, g.tx + steer.x * 300 * STEP));
      g.ty = Math.min(340, Math.max(60, g.ty + steer.y * 300 * STEP));
    }
    if (actions & ACTION_CONFIRM) {
      const p = input.pointer;
      let index = plotAt(p.x, p.y);
      if (index < 0) {
        // No bed under the cursor: use the bed nearest the gardener.
        let bestDist = 140;
        for (let i = 0; i < world.state.plots.length; i += 1) {
          const rect = plotRect(i);
          const cx = rect.x + rect.w / 2;
          const cy = rect.y + rect.h / 2;
          const dist = Math.hypot(cx - g.x, cy - g.y);
          if (dist < bestDist) {
            bestDist = dist;
            index = i;
          }
        }
      }
      if (index >= 0) usePlot(index);
    }
  }

  function step() {
    if (screen === SCREEN_TITLE) {
      world.step(STEP);
      return;
    }
    world.step(STEP);
  }

  function frame(now) {
    requestAnimationFrame(frame);
    accumulator += Math.min((now - last) / 1000, MAX_FRAME);
    last = now;
    handleActions();
    if (screen === SCREEN_TITLE || screen === SCREEN_PLAY) {
      while (accumulator >= STEP && (screen === SCREEN_TITLE || screen === SCREEN_PLAY)) {
        step();
        accumulator -= STEP;
      }
    } else {
      accumulator = 0;
    }
    renderer.draw(world.state, screen, best);
  }

  // Leaving the tab pauses a running game rather than letting the day end unseen.
  document.addEventListener('visibilitychange', () => {
    if (document.hidden && screen === SCREEN_PLAY) {
      screen = SCREEN_PAUSED;
      announce('Paused.');
    }
  });

  announce('Sunpatch Garden. Press Space or click to start.');
  requestAnimationFrame(frame);
}

if (shot) runShot(shot);
else runGame();
