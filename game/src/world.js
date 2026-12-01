// The game's rules and state, with no drawing and no browser in it: the garden beds, the
// four crops, water and seasons, the seed shop and the harvest basket, the festival goal.
// step() advances one fixed step (the gardener walks, droplets fall) and endDay() closes a
// day: watered crops grow, soil dries, the season may turn, the weather may rain.
import { BEDS, CAN_MAX, CROPS, CROP_ORDER, DAYS_PER_SEASON, FESTIVAL_GOAL, GARDENER, PATH, PLOT_COUNT, POND, SEASON_COUNT, START_COINS, TOTAL_DAYS } from './config.js';

export const EVENT_PLANT = 1;
export const EVENT_WATER = 2;
export const EVENT_HARVEST = 4;
export const EVENT_SELL = 8;
export const EVENT_DAY = 16;
export const EVENT_SEASON = 32;
export const EVENT_OVER = 64;
export const EVENT_DENY = 128;

export function seasonIndexOf(day) {
  return Math.min(SEASON_COUNT - 1, Math.floor((day - 1) / DAYS_PER_SEASON));
}
export function seasonDayOf(day) {
  return ((day - 1) % DAYS_PER_SEASON) + 1;
}

/** Growth stage of a plot: -1 empty, 0 seed, 1 sprout, 2 growing, 3 nearly ripe, 4 ready. */
export function stageOf(plot) {
  if (!plot.crop) return -1;
  const crop = CROPS[plot.crop];
  if (plot.progress >= crop.days) return 4;
  return Math.floor((plot.progress / crop.days) * 4);
}

export function plotRect(index) {
  const row = Math.floor(index / BEDS.cols);
  const col = index % BEDS.cols;
  return {
    x: BEDS.x + col * (BEDS.plotW + BEDS.gapX),
    y: BEDS.y + row * (BEDS.plotH + BEDS.gapY),
    w: BEDS.plotW,
    h: BEDS.plotH,
  };
}

export function plotAt(x, y) {
  for (let index = 0; index < PLOT_COUNT; index += 1) {
    const r = plotRect(index);
    if (x >= r.x && x < r.x + r.w && y >= r.y && y < r.y + r.h) return index;
  }
  return -1;
}

function rollWeather(random) {
  const roll = random();
  if (roll < 0.55) return 'sun';
  if (roll < 0.8) return 'cloud';
  return 'rain';
}

export function createWorld(random) {
  const plots = [];
  for (let index = 0; index < PLOT_COUNT; index += 1) {
    plots.push({ crop: null, progress: 0, moisture: 0 });
  }
  const basket = {};
  for (const id of CROP_ORDER) basket[id] = 0;

  const state = {
    day: 1,
    coins: START_COINS,
    earned: 0,
    harvestedCount: 0,
    plots,
    basket,
    canWater: CAN_MAX,
    selected: 'can',
    weather: 'sun',
    gardener: { x: PATH.x + PATH.w / 2, y: PATH.y + PATH.h - 40, tx: PATH.x + PATH.w / 2, ty: PATH.y + PATH.h - 40 },
    particles: [],
    toast: '',
    toastUntil: 0,
    elapsed: 0,
    over: false,
    won: false,
    watering: 0,
    wateringPlot: -1,
  };

  function reset() {
    state.day = 1;
    state.coins = START_COINS;
    state.earned = 0;
    state.harvestedCount = 0;
    for (const plot of plots) {
      plot.crop = null;
      plot.progress = 0;
      plot.moisture = 0;
    }
    for (const id of CROP_ORDER) basket[id] = 0;
    state.canWater = CAN_MAX;
    state.selected = 'can';
    state.weather = 'sun';
    state.gardener.x = PATH.x + PATH.w / 2;
    state.gardener.y = PATH.y + PATH.h - 40;
    state.gardener.tx = state.gardener.x;
    state.gardener.ty = state.gardener.y;
    state.particles.length = 0;
    state.toast = '';
    state.toastUntil = 0;
    state.elapsed = 0;
    state.over = false;
    state.won = false;
    state.watering = 0;
    state.wateringPlot = -1;
  }

  function say(text) {
    state.toast = text;
    state.toastUntil = state.elapsed + 2.2;
  }

  function spawnDroplets(plotIndex) {
    const r = plotRect(plotIndex);
    const gx = state.gardener.x;
    const gy = state.gardener.y - 18;
    for (let i = 0; i < 14; i += 1) {
      const tx = r.x + 14 + random() * (r.w - 28);
      const ty = r.y + r.h * 0.4 + random() * 18;
      state.particles.push({
        kind: 'drop',
        x: gx + (random() - 0.5) * 10,
        y: gy,
        vx: (tx - gx) / 0.45 + (random() - 0.5) * 30,
        vy: (ty - gy) / 0.45 - 60,
        life: 0.45,
        max: 0.45,
      });
    }
  }

  function spawnSparkles(plotIndex) {
    const r = plotRect(plotIndex);
    for (let i = 0; i < 10; i += 1) {
      state.particles.push({
        kind: 'spark',
        x: r.x + 16 + random() * (r.w - 32),
        y: r.y + 8 + random() * (r.h - 20),
        vx: (random() - 0.5) * 24,
        vy: -30 - random() * 30,
        life: 0.7,
        max: 0.7,
      });
    }
  }

  /** Plant one seed of the selected crop on an empty plot; the seed's price comes off the coins. */
  function plant(index, cropId) {
    const plot = plots[index];
    const crop = CROPS[cropId];
    if (!crop) return EVENT_DENY;
    if (plot.crop) {
      say('That bed is already planted.');
      return EVENT_DENY;
    }
    if (state.coins < crop.cost) {
      say(`Not enough coins for ${crop.name} seeds (${crop.cost}).`);
      return EVENT_DENY;
    }
    state.coins -= crop.cost;
    plot.crop = cropId;
    plot.progress = 0;
    spawnSparkles(index);
    return EVENT_PLANT;
  }

  /** Pour one can-load of water on a planted plot; a dry can must be refilled at the pond. */
  function water(index) {
    const plot = plots[index];
    if (!plot.crop) {
      say('Nothing planted there to water.');
      return EVENT_DENY;
    }
    if (state.canWater <= 0) {
      say('The can is empty — refill at the pond (R).');
      return EVENT_DENY;
    }
    if (plot.moisture >= 1) {
      say('That bed is already soaked.');
      return EVENT_DENY;
    }
    state.canWater -= 1;
    plot.moisture = 1;
    state.watering = 0.45;
    state.wateringPlot = index;
    spawnDroplets(index);
    return EVENT_WATER;
  }

  /** Pick a ripe crop into the harvest basket. */
  function harvest(index) {
    const plot = plots[index];
    if (!plot.crop) return EVENT_DENY;
    if (stageOf(plot) < 4) {
      say(`${CROPS[plot.crop].name} is not ripe yet.`);
      return EVENT_DENY;
    }
    const crop = CROPS[plot.crop];
    basket[crop.id] += crop.yield;
    state.harvestedCount += crop.yield;
    plot.crop = null;
    plot.progress = 0;
    plot.moisture = 0;
    spawnSparkles(index);
    return EVENT_HARVEST;
  }

  /** Sell everything in the basket; the coins count toward the festival goal. */
  function sellAll() {
    let total = 0;
    for (const id of CROP_ORDER) {
      total += basket[id] * CROPS[id].value;
      basket[id] = 0;
    }
    if (total === 0) {
      say('The basket is empty — harvest something first.');
      return EVENT_DENY;
    }
    state.coins += total;
    state.earned += total;
    say(`Sold the harvest for ${total} coins.`);
    return EVENT_SELL;
  }

  function refill() {
    if (state.canWater >= CAN_MAX) {
      say('The can is already full.');
      return EVENT_DENY;
    }
    state.canWater = CAN_MAX;
    say('Can refilled at the pond.');
    return EVENT_WATER;
  }

  /**
   * Close the day: watered crops grow (a full day in their favourite season, half a day
   * out of it), soil dries, the next day's weather is rolled — rain soaks every bed.
   * After day 28 the festival judges the earnings.
   */
  function endDay() {
    if (state.over) return EVENT_DENY;
    const seasonBefore = seasonIndexOf(state.day);
    for (const plot of plots) {
      if (!plot.crop) continue;
      // Only soil that is still properly wet (half or more) feeds growth: a bed
      // watered yesterday is merely damp today and must be watered again.
      if (plot.moisture >= 0.5) {
        const crop = CROPS[plot.crop];
        plot.progress += seasonIndexOf(state.day) === crop.best ? 1 : 0.5;
      }
      plot.moisture = Math.max(0, plot.moisture - 0.6);
    }
    if (state.day >= TOTAL_DAYS) {
      state.over = true;
      state.won = state.earned >= FESTIVAL_GOAL;
      return EVENT_DAY | EVENT_OVER;
    }
    state.day += 1;
    state.weather = rollWeather(random);
    if (state.weather === 'rain') {
      for (const plot of plots) plot.moisture = 1;
    }
    let events = EVENT_DAY;
    if (seasonIndexOf(state.day) !== seasonBefore) events |= EVENT_SEASON;
    return events;
  }

  /** One fixed step: the gardener walks toward the target, droplets and sparkles age. */
  function step(dt) {
    state.elapsed += dt;
    if (state.watering > 0) state.watering = Math.max(0, state.watering - dt);
    const g = state.gardener;
    const dx = g.tx - g.x;
    const dy = g.ty - g.y;
    const dist = Math.hypot(dx, dy);
    if (dist > 2) {
      const move = Math.min(dist, GARDENER.speed * dt);
      g.x += (dx / dist) * move;
      g.y += (dy / dist) * move;
    }
    for (let i = state.particles.length - 1; i >= 0; i -= 1) {
      const p = state.particles[i];
      p.life -= dt;
      if (p.life <= 0) {
        state.particles.splice(i, 1);
        continue;
      }
      p.x += p.vx * dt;
      p.y += p.vy * dt;
      if (p.kind === 'drop') p.vy += 520 * dt;
      else p.vy -= 20 * dt;
    }
  }

  reset();
  return { state, reset, plant, water, harvest, sellAll, refill, endDay, step };
}

// Pond hit-test, shared by input and the renderer.
export function pondAt(x, y) {
  return x >= POND.x && x < POND.x + POND.w && y >= POND.y && y < POND.y + POND.h;
}
