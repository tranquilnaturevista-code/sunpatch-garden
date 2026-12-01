// Drawing only: the world's state and the current screen in, pixels out. The 1280x480
// playfield is scaled to fit the window and centred, the margin filled with the backdrop
// colour. Canvas shapes and text only — no image or font files, nothing over the network.
import { BAR, BASKET, BEDS, CAN_MAX, CROP_ORDER, CROPS, FESTIVAL_GOAL, FIELD, FONT, PALETTE, PATH, PLOT_COUNT, POND, SEASONS, SEED_SHOP, TOOLS } from './config.js';
import { plotAt, plotRect, pondAt, seasonDayOf, seasonIndexOf, stageOf } from './world.js';
import { drawCropIcon, drawPlant } from './plants.js';

export const SCREEN_TITLE = 'title';
export const SCREEN_PLAY = 'play';
export const SCREEN_PAUSED = 'paused';
export const SCREEN_OVER = 'over';

const TOPBAR_H = 52;

// Button rects, shared with input handling through uiActionAt().
const SELL_BTN = { x: BASKET.x + 212, y: BASKET.y + 62, w: 76, h: 30 };
const END_DAY_BTN = { x: TOOLS.x + 196, y: TOOLS.y + 12, w: 148, h: 40 };
const CAN_BTN = { x: TOOLS.x + 12, y: TOOLS.y + 12, w: 172, h: 40 };

function inRect(x, y, r) {
  return x >= r.x && x < r.x + r.w && y >= r.y && y < r.y + r.h;
}

/** What a click at field coordinates (x, y) means: a UI action, a plot index, or null. */
export function uiActionAt(x, y) {
  if (inRect(x, y, SELL_BTN)) return { action: 'sell' };
  if (inRect(x, y, END_DAY_BTN)) return { action: 'endday' };
  if (inRect(x, y, CAN_BTN)) return { action: 'can' };
  if (pondAt(x, y)) return { action: 'refill' };
  if (y >= SEED_SHOP.y && y < SEED_SHOP.y + SEED_SHOP.h) {
    for (let i = 0; i < CROP_ORDER.length; i += 1) {
      const r = { x: SEED_SHOP.x + 8 + i * 136, y: SEED_SHOP.y + 8, w: 128, h: 88 };
      if (inRect(x, y, r)) return { action: 'seed', crop: CROP_ORDER[i] };
    }
  }
  const plot = plotAt(x, y);
  if (plot >= 0) return { action: 'plot', plot };
  return null;
}

function roundRect(ctx, x, y, w, h, r) {
  ctx.beginPath();
  ctx.moveTo(x + r, y);
  ctx.arcTo(x + w, y, x + w, y + h, r);
  ctx.arcTo(x + w, y + h, x, y + h, r);
  ctx.arcTo(x, y + h, x, y, r);
  ctx.arcTo(x, y, x + w, y, r);
  ctx.closePath();
}

export function createRenderer(canvas) {
  const context = canvas.getContext('2d');
  const view = { scale: 1, x: 0, y: 0 };
  const fonts = new Map();

  function resize() {
    const ratio = window.devicePixelRatio || 1;
    const width = Math.round(window.innerWidth * ratio);
    const height = Math.round(window.innerHeight * ratio);
    canvas.width = width;
    canvas.height = height;
    view.scale = Math.min(width / FIELD.width, height / FIELD.height);
    view.x = (width - FIELD.width * view.scale) / 2;
    view.y = (height - FIELD.height * view.scale) / 2;
  }

  function text(value, x, y, size, color, align, weight) {
    const key = `${weight || ''}${size}`;
    if (!fonts.has(key)) fonts.set(key, `${weight || ''} ${size}px ${FONT}`);
    context.font = fonts.get(key);
    context.fillStyle = color;
    context.textAlign = align || 'left';
    context.fillText(value, x, y);
  }

  /** Window (client) coordinates to field coordinates. */
  function toField(clientX, clientY) {
    const rect = canvas.getBoundingClientRect();
    const ratio = window.devicePixelRatio || 1;
    const px = (clientX - rect.left) * ratio;
    const py = (clientY - rect.top) * ratio;
    return { x: (px - view.x) / view.scale, y: (py - view.y) / view.scale };
  }

  function drawCoinIcon(x, y, r) {
    context.fillStyle = PALETTE.coin;
    context.beginPath();
    context.arc(x, y, r, 0, Math.PI * 2);
    context.fill();
    context.strokeStyle = '#a86f00';
    context.lineWidth = 1.5;
    context.stroke();
    context.fillStyle = '#a86f00';
    context.font = `bold ${Math.round(r * 1.1)}px ${FONT}`;
    context.textAlign = 'center';
    context.fillText('C', x, y + r * 0.4);
  }

  function drawWeatherIcon(weather, x, y) {
    if (weather === 'sun') {
      context.fillStyle = '#ffb400';
      context.beginPath();
      context.arc(x, y, 9, 0, Math.PI * 2);
      context.fill();
      context.strokeStyle = '#ffb400';
      context.lineWidth = 2;
      for (let i = 0; i < 8; i += 1) {
        const a = (i / 8) * Math.PI * 2;
        context.beginPath();
        context.moveTo(x + Math.cos(a) * 12, y + Math.sin(a) * 12);
        context.lineTo(x + Math.cos(a) * 16, y + Math.sin(a) * 16);
        context.stroke();
      }
    } else {
      context.fillStyle = '#e8eef2';
      context.beginPath();
      context.arc(x - 5, y, 7, 0, Math.PI * 2);
      context.arc(x + 5, y, 8, 0, Math.PI * 2);
      context.arc(x, y - 5, 7, 0, Math.PI * 2);
      context.fill();
      if (weather === 'rain') {
        context.strokeStyle = '#2fa8e0';
        context.lineWidth = 2;
        for (const off of [-8, 0, 8]) {
          context.beginPath();
          context.moveTo(x + off, y + 10);
          context.lineTo(x + off - 2, y + 16);
          context.stroke();
        }
      }
    }
  }

  function drawSeasonCalendar(state) {
    const season = seasonIndexOf(state.day);
    const dayInSeason = seasonDayOf(state.day);
    const calX = 640;
    for (let i = 0; i < SEASONS.length; i += 1) {
      const s = SEASONS[i];
      const x = calX + i * 100;
      const y = 8;
      const current = i === season;
      context.fillStyle = current ? '#ffffff' : 'rgba(255,255,255,0.55)';
      roundRect(context, x, y, 92, 36, 7);
      context.fill();
      if (current) {
        context.strokeStyle = s.accent;
        context.lineWidth = 2.5;
        roundRect(context, x, y, 92, 36, 7);
        context.stroke();
      }
      text(s.short, x + 8, y + 15, 12, current ? '#3a2c17' : '#7a6a4f', 'left', 'bold');
      for (let d = 0; d < 7; d += 1) {
        const dx = x + 10 + d * 11;
        const dy = y + 27;
        const done = i < season || (current && d < dayInSeason);
        const isToday = current && d === dayInSeason - 1;
        context.fillStyle = isToday ? s.accent : done ? '#8a6d3b' : '#ffffff';
        context.beginPath();
        context.arc(dx, dy, isToday ? 4.5 : 3.5, 0, Math.PI * 2);
        context.fill();
        if (!done && !isToday) {
          context.strokeStyle = '#b09a6a';
          context.lineWidth = 1;
          context.stroke();
        }
      }
    }
  }

  function drawTopBar(state) {
    const season = SEASONS[seasonIndexOf(state.day)];
    context.fillStyle = season.sky;
    context.fillRect(0, 0, FIELD.width, TOPBAR_H);
    context.fillStyle = 'rgba(0,0,0,0.08)';
    context.fillRect(0, TOPBAR_H - 3, FIELD.width, 3);
    // Sun logo + title.
    context.fillStyle = '#ffb400';
    context.beginPath();
    context.arc(36, 26, 12, 0, Math.PI * 2);
    context.fill();
    text('Sunpatch Garden', 56, 33, 24, '#3a2c17', 'left', 'bold');
    // Coins.
    drawCoinIcon(300, 26, 11);
    text(`${state.coins}`, 316, 33, 22, '#3a2c17', 'left', 'bold');
    text(`Day ${state.day} / 28`, 378, 33, 20, '#3a2c17', 'left', 'bold');
    text(season.name, 505, 33, 20, '#3a2c17', 'left');
    drawSeasonCalendar(state);
    drawWeatherIcon(state.weather, 1080, 24);
    text(state.weather === 'rain' ? 'Rain — beds watered!' : state.weather === 'cloud' ? 'Cloudy' : 'Sunny', 1098, 31, 15, '#3a2c17', 'left');
  }

  function drawPlot(state, index) {
    const r = plotRect(index);
    const plot = state.plots[index];
    const stage = stageOf(plot);
    // Soil: darker and glossier when wet.
    context.fillStyle = plot.moisture > 0 ? PALETTE.wetSoil : PALETTE.drySoil;
    roundRect(context, r.x, r.y, r.w, r.h, 9);
    context.fill();
    if (plot.moisture <= 0 && plot.crop) {
      // Dry, cracked soil.
      context.strokeStyle = 'rgba(0,0,0,0.25)';
      context.lineWidth = 1.5;
      context.beginPath();
      context.moveTo(r.x + 20, r.y + 14);
      context.lineTo(r.x + 34, r.y + 26);
      context.lineTo(r.x + 28, r.y + 40);
      context.moveTo(r.x + 110, r.y + 10);
      context.lineTo(r.x + 98, r.y + 24);
      context.stroke();
    }
    if (plot.moisture > 0) {
      context.fillStyle = 'rgba(47,168,224,0.25)';
      roundRect(context, r.x + 3, r.y + 3, r.w - 6, 10, 5);
      context.fill();
    }
    if (stage >= 0) {
      const sway = Math.sin(state.elapsed * 1.4 + index * 1.7);
      const groundY = r.y + r.h - 10;
      for (const off of [-42, 0, 42]) {
        const jitter = ((index * 37 + (off + 42) * 13) % 7) - 3;
        drawPlant(context, plot.crop, stage, r.x + r.w / 2 + off, groundY + jitter * 0.4, sway);
      }
      if (stage === 4) {
        // Ripe: a warm glow so the eye finds it at once.
        const pulse = 0.5 + 0.3 * Math.sin(state.elapsed * 3 + index);
        context.strokeStyle = `rgba(255,196,0,${pulse})`;
        context.lineWidth = 3;
        roundRect(context, r.x + 2, r.y + 2, r.w - 4, r.h - 4, 8);
        context.stroke();
      }
    }
  }

  function drawPond(state) {
    context.fillStyle = '#7cc7e8';
    roundRect(context, POND.x, POND.y, POND.w, POND.h, 14);
    context.fill();
    context.fillStyle = '#4aa8d8';
    context.beginPath();
    context.ellipse(POND.x + 70, POND.y + 34, 46, 12, 0, 0, Math.PI * 2);
    context.ellipse(POND.x + 150, POND.y + 62, 56, 13, 0, 0, Math.PI * 2);
    context.fill();
    context.fillStyle = '#ffffff';
    context.beginPath();
    context.arc(POND.x + 60, POND.y + 30, 3, 0, Math.PI * 2);
    context.arc(POND.x + 160, POND.y + 58, 3, 0, Math.PI * 2);
    context.fill();
    text('Pond — refill can (R)', POND.x + POND.w / 2, POND.y + POND.h - 10, 13, '#14506e', 'center', 'bold');
    // A lily pad or two.
    context.fillStyle = '#3f9e4d';
    context.beginPath();
    context.arc(POND.x + 190, POND.y + 26, 10, 0, Math.PI * 2);
    context.fill();
    context.fillStyle = '#ff8fb3';
    context.beginPath();
    context.arc(POND.x + 190, POND.y + 26, 4, 0, Math.PI * 2);
    context.fill();
  }

  function drawWateringCan(ctx, x, y, tilt, scale) {
    ctx.save();
    ctx.translate(x, y);
    ctx.rotate(tilt);
    ctx.scale(scale, scale);
    // Body.
    ctx.fillStyle = '#2f8fc9';
    roundRect(ctx, -14, -10, 26, 20, 5);
    ctx.fill();
    ctx.fillStyle = '#2577a8';
    ctx.fillRect(-14, 6, 26, 4);
    // Spout.
    ctx.strokeStyle = '#2f8fc9';
    ctx.lineWidth = 5;
    ctx.lineCap = 'round';
    ctx.beginPath();
    ctx.moveTo(-13, -4);
    ctx.lineTo(-26, -14);
    ctx.stroke();
    ctx.fillStyle = '#2577a8';
    ctx.beginPath();
    ctx.arc(-27, -15, 3.5, 0, Math.PI * 2);
    ctx.fill();
    // Handle.
    ctx.strokeStyle = '#1d5f86';
    ctx.lineWidth = 3;
    ctx.beginPath();
    ctx.moveTo(12, -8);
    ctx.quadraticCurveTo(22, -2, 12, 8);
    ctx.stroke();
    ctx.restore();
  }

  function drawGardener(state) {
    const g = state.gardener;
    const x = g.x;
    const y = g.y;
    const watering = state.watering > 0;
    // Shadow.
    context.fillStyle = 'rgba(0,0,0,0.18)';
    context.beginPath();
    context.ellipse(x, y + 2, 20, 5, 0, 0, Math.PI * 2);
    context.fill();
    // Legs (green overalls).
    context.fillStyle = '#2f6b2e';
    context.fillRect(x - 9, y - 18, 7, 18);
    context.fillRect(x + 2, y - 18, 7, 18);
    context.fillStyle = '#5b3a1e';
    context.fillRect(x - 10, y - 2, 9, 4);
    context.fillRect(x + 1, y - 2, 9, 4);
    // Body: striped shirt + overalls.
    context.fillStyle = '#e2574c';
    roundRect(context, x - 12, y - 38, 24, 22, 6);
    context.fill();
    context.fillStyle = '#2f6b2e';
    context.fillRect(x - 12, y - 26, 24, 10);
    // Head.
    context.fillStyle = '#f2c89b';
    context.beginPath();
    context.arc(x, y - 44, 9, 0, Math.PI * 2);
    context.fill();
    // Straw hat.
    context.fillStyle = '#e8c85a';
    context.beginPath();
    context.ellipse(x, y - 49, 14, 4.5, 0, 0, Math.PI * 2);
    context.fill();
    context.beginPath();
    context.arc(x, y - 50, 8, Math.PI, 0);
    context.fill();
    context.fillStyle = '#c0392b';
    context.fillRect(x - 8, y - 51, 16, 2.5);
    // Arm + the watering can, held out toward the beds.
    context.strokeStyle = '#e2574c';
    context.lineWidth = 5;
    context.lineCap = 'round';
    context.beginPath();
    context.moveTo(x - 6, y - 32);
    context.lineTo(x - 20, y - 26);
    context.stroke();
    drawWateringCan(context, x - 24, y - 24, watering ? -0.7 : -0.25, 1);
    if (watering) {
      context.fillStyle = 'rgba(47,168,224,0.9)';
      for (let i = 0; i < 5; i += 1) {
        const t = (state.watering * 2 + i * 0.2) % 1;
        context.beginPath();
        context.arc(x - 52 - t * 26, y - 34 + t * 34, 2.5, 0, Math.PI * 2);
        context.fill();
      }
    }
  }

  function drawParticles(state) {
    for (const p of state.particles) {
      const alpha = Math.max(0, p.life / p.max);
      if (p.kind === 'drop') {
        context.fillStyle = `rgba(47,168,224,${alpha})`;
        context.beginPath();
        context.arc(p.x, p.y, 3, 0, Math.PI * 2);
        context.fill();
      } else {
        context.fillStyle = `rgba(255,215,0,${alpha})`;
        context.beginPath();
        context.arc(p.x, p.y, 2.5, 0, Math.PI * 2);
        context.fill();
      }
    }
  }

  function drawSeedShop(state) {
    context.fillStyle = 'rgba(255,248,231,0.92)';
    roundRect(context, SEED_SHOP.x, SEED_SHOP.y, SEED_SHOP.w, SEED_SHOP.h, 10);
    context.fill();
    text('SEED SHOP — click a packet, then a bed  (keys 1–4)', SEED_SHOP.x + 10, SEED_SHOP.y + 16, 13, PALETTE.muted, 'left', 'bold');
    for (let i = 0; i < CROP_ORDER.length; i += 1) {
      const id = CROP_ORDER[i];
      const crop = CROPS[id];
      const x = SEED_SHOP.x + 8 + i * 136;
      const y = SEED_SHOP.y + 24;
      const selected = state.selected === id;
      context.fillStyle = selected ? '#dff0c8' : '#ffffff';
      roundRect(context, x, y, 128, 72, 8);
      context.fill();
      context.strokeStyle = selected ? '#4c9a3f' : '#d8c9a3';
      context.lineWidth = selected ? 3 : 1.5;
      roundRect(context, x, y, 128, 72, 8);
      context.stroke();
      drawCropIcon(context, id, x + 24, y + 34, 34);
      text(crop.name, x + 46, y + 20, 13, PALETTE.text, 'left', 'bold');
      text(`${crop.cost} coins`, x + 46, y + 38, 13, state.coins >= crop.cost ? '#4c9a3f' : PALETTE.danger, 'left');
      text(`${crop.days}d · ${SEASONS[crop.best].name}`, x + 46, y + 55, 12, PALETTE.muted, 'left');
      // Hotkey badge in the packet's top-right corner.
      context.fillStyle = '#8a6d3b';
      context.beginPath();
      context.arc(x + 114, y + 13, 9, 0, Math.PI * 2);
      context.fill();
      text(crop.key, x + 114, y + 17, 11, '#ffffff', 'center', 'bold');
      const growing = state.plots.filter((p) => p.crop === id).length;
      text(`in ground: ${growing}`, x + 10, y + 70, 11, PALETTE.muted, 'left');
    }
  }

  function drawBasket(state) {
    context.fillStyle = 'rgba(255,248,231,0.92)';
    roundRect(context, BASKET.x, BASKET.y, BASKET.w, BASKET.h, 10);
    context.fill();
    text('HARVEST BASKET', BASKET.x + 10, BASKET.y + 16, 13, PALETTE.muted, 'left', 'bold');
    let total = 0;
    for (let i = 0; i < CROP_ORDER.length; i += 1) {
      const id = CROP_ORDER[i];
      const x = BASKET.x + 14 + i * 56;
      drawCropIcon(context, id, x + 14, BASKET.y + 42, 26);
      text(`×${state.basket[id]}`, x + 4, BASKET.y + 74, 14, PALETTE.text, 'left', 'bold');
      total += state.basket[id] * CROPS[id].value;
    }
    text(`worth ${total} coins`, BASKET.x + 10, BASKET.y + 94, 13, PALETTE.text, 'left');
    context.fillStyle = total > 0 ? PALETTE.button : '#b9a888';
    roundRect(context, SELL_BTN.x, SELL_BTN.y, SELL_BTN.w, SELL_BTN.h, 8);
    context.fill();
    text('Sell (S)', SELL_BTN.x + SELL_BTN.w / 2, SELL_BTN.y + 21, 14, '#ffffff', 'center', 'bold');
  }

  function drawTools(state) {
    context.fillStyle = 'rgba(255,248,231,0.92)';
    roundRect(context, TOOLS.x, TOOLS.y, TOOLS.w, TOOLS.h, 10);
    context.fill();
    const canSelected = state.selected === 'can';
    context.fillStyle = canSelected ? '#dff0c8' : '#ffffff';
    roundRect(context, CAN_BTN.x, CAN_BTN.y, CAN_BTN.w, CAN_BTN.h, 8);
    context.fill();
    context.strokeStyle = canSelected ? '#4c9a3f' : '#d8c9a3';
    context.lineWidth = canSelected ? 3 : 1.5;
    roundRect(context, CAN_BTN.x, CAN_BTN.y, CAN_BTN.w, CAN_BTN.h, 8);
    context.stroke();
    drawWateringCan(context, CAN_BTN.x + 26, CAN_BTN.y + 20, -0.2, 0.9);
    text('Watering can [W]', CAN_BTN.x + 48, CAN_BTN.y + 25, 14, PALETTE.text, 'left', 'bold');
    for (let i = 0; i < CAN_MAX; i += 1) {
      context.fillStyle = i < state.canWater ? PALETTE.water : '#d8d2c4';
      context.beginPath();
      context.arc(CAN_BTN.x + 50 + i * 10, CAN_BTN.y + 36, 3.5, 0, Math.PI * 2);
      context.fill();
    }
    context.fillStyle = PALETTE.button;
    roundRect(context, END_DAY_BTN.x, END_DAY_BTN.y, END_DAY_BTN.w, END_DAY_BTN.h, 8);
    context.fill();
    text('End Day (N) →', END_DAY_BTN.x + END_DAY_BTN.w / 2, END_DAY_BTN.y + 27, 16, '#ffffff', 'center', 'bold');
    text(`Goal: ${FESTIVAL_GOAL} coins by Day 28`, TOOLS.x + 196, TOOLS.y + 74, 11, PALETTE.text, 'left', 'bold');
    text(`earned ${state.earned} so far`, TOOLS.x + 196, TOOLS.y + 92, 11, PALETTE.muted, 'left');
  }

  function drawToast(state) {
    if (!state.toast || state.elapsed > state.toastUntil) return;
    context.font = `bold 15px ${FONT}`;
    const w = context.measureText(state.toast).width + 28;
    context.fillStyle = 'rgba(58,44,23,0.88)';
    roundRect(context, (FIELD.width - w) / 2, BAR.y - 34, w, 26, 13);
    context.fill();
    text(state.toast, FIELD.width / 2, BAR.y - 16, 15, '#fff8e7', 'center', 'bold');
  }

  function drawRain(state) {
    if (state.weather !== 'rain') return;
    context.strokeStyle = 'rgba(120,180,220,0.5)';
    context.lineWidth = 1.5;
    for (let i = 0; i < 40; i += 1) {
      const x = ((i * 97 + state.elapsed * 260) % 1300) - 10;
      const y = ((i * 53 + state.elapsed * 420) % 480);
      context.beginPath();
      context.moveTo(x, y);
      context.lineTo(x - 4, y + 12);
      context.stroke();
    }
  }

  function drawGarden(state) {
    const season = SEASONS[seasonIndexOf(state.day)];
    context.fillStyle = season.grass;
    context.fillRect(0, TOPBAR_H, FIELD.width, FIELD.height - TOPBAR_H);
    // Mown stripes.
    context.fillStyle = 'rgba(255,255,255,0.05)';
    for (let i = 0; i < 4; i += 1) context.fillRect(0, BEDS.y + i * 70, FIELD.width, 35);
    // Bed frames.
    for (let row = 0; row < BEDS.rows; row += 1) {
      context.fillStyle = '#8a6d3b';
      roundRect(context, BEDS.x - 6, BEDS.y + row * (BEDS.plotH + BEDS.gapY) - 5, BEDS.cols * (BEDS.plotW + BEDS.gapX) - BEDS.gapX + 12, BEDS.plotH + 10, 10);
      context.fill();
    }
    for (let index = 0; index < PLOT_COUNT; index += 1) drawPlot(state, index);
    drawPond(state);
    // The path.
    context.fillStyle = '#d9c49a';
    roundRect(context, PATH.x, PATH.y, PATH.w, PATH.h, 12);
    context.fill();
    context.fillStyle = 'rgba(0,0,0,0.06)';
    for (let i = 0; i < 5; i += 1) {
      context.beginPath();
      context.ellipse(PATH.x + 40 + (i % 2) * 140, PATH.y + 24 + i * 30, 26, 9, 0, 0, Math.PI * 2);
      context.fill();
    }
    text('Garden path', PATH.x + PATH.w / 2, PATH.y + 16, 12, '#8a6d3b', 'center', 'bold');
    drawGardener(state);
    drawParticles(state);
    drawRain(state);
  }

  function drawPanel(title, lines, prompt, best) {
    const width = 660;
    const height = 300;
    const x = (FIELD.width - width) / 2;
    const y = (FIELD.height - height) / 2;
    context.fillStyle = 'rgba(20,30,20,0.45)';
    context.fillRect(0, 0, FIELD.width, FIELD.height);
    context.fillStyle = PALETTE.panel;
    roundRect(context, x, y, width, height, 16);
    context.fill();
    context.strokeStyle = PALETTE.panelEdge;
    context.lineWidth = 3;
    roundRect(context, x, y, width, height, 16);
    context.stroke();
    text(title, FIELD.width / 2, y + 58, 40, PALETTE.text, 'center', 'bold');
    for (let i = 0; i < lines.length; i += 1) {
      text(lines[i], FIELD.width / 2, y + 108 + i * 30, 18, PALETTE.muted, 'center');
    }
    if (best !== undefined) text(`Best: ${best} coins earned`, FIELD.width / 2, y + 108 + lines.length * 30, 16, PALETTE.text, 'center');
    text(prompt, FIELD.width / 2, y + height - 30, 19, '#4c9a3f', 'center', 'bold');
  }

  /** Paint one frame: the garden, then the HUD or a panel for the screen the game is on. */
  function draw(state, screen, best) {
    context.setTransform(1, 0, 0, 1, 0, 0);
    context.fillStyle = PALETTE.backdrop;
    context.fillRect(0, 0, canvas.width, canvas.height);
    context.setTransform(view.scale, 0, 0, view.scale, view.x, view.y);
    drawGarden(state);
    drawTopBar(state);
    drawSeedShop(state);
    drawBasket(state);
    drawTools(state);
    drawToast(state);
    if (screen === SCREEN_TITLE) {
      drawPanel('Sunpatch Garden', [
        'Plant seeds, water them, harvest at the right moment.',
        'Seasons turn every 7 days — each crop loves one season best.',
        `Earn ${FESTIVAL_GOAL} coins by Day 28 to win the Harvest Festival.`,
        'Click a bed to plant or water · 1–4 seeds · W can · N next day',
      ], 'Press Space or click to start', best);
      return;
    }
    if (screen === SCREEN_PAUSED) {
      drawPanel('Paused', ['The garden will wait.'], 'Press P to keep gardening', undefined);
    } else if (screen === SCREEN_OVER) {
      const lines = state.won
        ? ['You earned ' + state.earned + ' coins — the Harvest Festival is yours!', 'The whole village eats well this winter.']
        : ['You earned ' + state.earned + ' coins — short of the ' + FESTIVAL_GOAL + '-coin festival goal.', 'The soil remembers. Plant smarter next season.'];
      drawPanel(state.won ? 'Harvest Festival!' : 'Season Over', lines, 'Press Space or click to play again', best);
    }
  }

  resize();
  window.addEventListener('resize', resize);
  return { draw, toField };
}
