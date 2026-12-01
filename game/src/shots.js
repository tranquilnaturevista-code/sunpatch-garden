// The screenshot scenes behind ?shot=cover|spring|harvest|festival. Each one plays the
// real rules forward from a fresh world for a fixed number of days — planting, watering,
// harvesting and selling through the world's own functions — so the frame is what a real
// game looks like and the same seed always gives the same frame.
import { BEDS, CROP_ORDER, CROPS } from './config.js';
import { plotRect, stageOf } from './world.js';
import { SCREEN_OVER, SCREEN_PLAY, SCREEN_TITLE } from './render.js';

function waterAll(world) {
  const state = world.state;
  for (let i = 0; i < state.plots.length; i += 1) {
    if (!state.plots[i].crop) continue;
    if (state.canWater <= 0) world.refill();
    world.water(i);
  }
  world.refill();
}

function harvestRipe(world) {
  const state = world.state;
  for (let i = 0; i < state.plots.length; i += 1) {
    if (stageOf(state.plots[i]) === 4) world.harvest(i);
  }
}

function plantInRow(world, row, cropId, count) {
  let planted = 0;
  for (let col = 0; col < BEDS.cols && planted < count; col += 1) {
    const index = row * BEDS.cols + col;
    if (world.plant(index, cropId) & 1) planted += 1;
  }
  return planted;
}

/** One day of tending: water everything, then close the day. */
function tendDay(world) {
  waterAll(world);
  return world.endDay();
}

/** Stand the gardener beside a plot, holding the named tool. */
function poseGardener(world, plotIndex, selected) {
  const state = world.state;
  const r = plotRect(plotIndex);
  state.gardener.x = r.x + r.w + 16;
  state.gardener.y = r.y + r.h - 10;
  state.gardener.tx = state.gardener.x;
  state.gardener.ty = state.gardener.y;
  state.selected = selected;
  state.toast = '';
}

/** The cover garden: ten days of real play, ending on a summer morning with beds at
 *  all five stages — fresh seeds, sprouts, growing vines, nearly ripe tomatoes, ripe
 *  sunflowers and carrots — the basket holding the morning's pick, the can in hand
 *  mid-pour. */
function stageCover(world) {
  // Day 1 (Spring): carrots in bed 1, tomatoes in bed 2.
  plantInRow(world, 0, 'carrot', 6);
  plantInRow(world, 1, 'tomato', 4);
  tendDay(world);
  // Day 2: water and wait; the carrots ripen.
  tendDay(world);
  // Day 3: pick the carrots, sell them, start sunflowers and a pumpkin.
  harvestRipe(world);
  world.sellAll();
  plantInRow(world, 2, 'sunflower', 4);
  plantInRow(world, 0, 'pumpkin', 1);
  tendDay(world);
  // Day 4: water and wait.
  tendDay(world);
  // Day 5: two more carrots in bed 4.
  plantInRow(world, 3, 'carrot', 2);
  tendDay(world);
  // Day 6: water and wait; the tomatoes and the first carrots ripen.
  tendDay(world);
  // Day 7: pick tomatoes and carrots, sell, replant all three beds.
  harvestRipe(world);
  world.sellAll();
  plantInRow(world, 1, 'tomato', 4);
  plantInRow(world, 0, 'pumpkin', 1);
  plantInRow(world, 3, 'carrot', 4);
  tendDay(world);
  // Day 8 (Summer): two more tomatoes in bed 2, then water and wait.
  plantInRow(world, 1, 'tomato', 2);
  tendDay(world);
  // Day 9: water and wait; the sunflowers and carrots ripen.
  tendDay(world);
  // Day 10 (Summer): pick two carrots, sow one more sunflower and one fresh carrot.
  world.harvest(18);
  world.harvest(19);
  plantInRow(world, 2, 'sunflower', 1);
  plantInRow(world, 0, 'carrot', 1);
  // The gardener stands by the tomato bed, can in hand, mid-pour.
  poseGardener(world, 8, 'can');
  world.water(8);
  return { screen: SCREEN_PLAY, best: 0 };
}

/** Early spring: young beds — seeds just sown beside sprouting sunflowers and ripe carrots. */
function stageSpring(world) {
  // Day 1 (Spring): sunflowers in bed 3, carrots in bed 1; water and wait.
  plantInRow(world, 2, 'sunflower', 4);
  plantInRow(world, 0, 'carrot', 3);
  tendDay(world);
  // Day 2: sow one tomato; water and wait.
  plantInRow(world, 1, 'tomato', 1);
  tendDay(world);
  // Day 3: the gardener is about to plant more carrots in bed 4.
  poseGardener(world, 18, 'carrot');
  return { screen: SCREEN_PLAY, best: 0 };
}

/** Pick every ripe crop in one bed row into the basket. */
function harvestRow(world, row) {
  for (let col = 0; col < BEDS.cols; col += 1) {
    const index = row * BEDS.cols + col;
    if (stageOf(world.state.plots[index]) === 4) world.harvest(index);
  }
}

/** Mid-autumn: the morning pick — every ripe crop gathered into a full basket. */
function stageHarvest(world) {
  stageCover(world);
  // Days 10–15: tend daily but pick nothing, so the beds ripen together — the
  // tomatoes, sunflowers, carrots and pumpkins all stand ripe on the same morning.
  for (let day = 10; day <= 15; day += 1) tendDay(world);
  // Day 16 (Autumn): pick the tomato and sunflower beds into the basket; the ripe
  // pumpkins and carrots stay glowing in their beds.
  harvestRow(world, 1);
  harvestRow(world, 2);
  poseGardener(world, 2, 'pumpkin');
  return { screen: SCREEN_PLAY, best: 0 };
}

/** The festival: play the whole season through and let the last day judge the earnings. */
function stageFestival(world) {
  stageHarvest(world);
  // Days 16–27: each morning pick, sell, replant the empty beds with the season's
  // favourite crop, water, and close the day.
  for (let day = 0; day < 12; day += 1) {
    harvestRipe(world);
    world.sellAll();
    const season = Math.floor((world.state.day - 1) / 7);
    const best = CROP_ORDER.find((id) => CROPS[id].best === season) || 'carrot';
    for (let row = 0; row < BEDS.rows; row += 1) plantInRow(world, row, best, 6);
    tendDay(world);
  }
  harvestRipe(world);
  world.sellAll();
  world.endDay();
  return { screen: SCREEN_OVER, best: world.state.earned };
}

/**
 * Set `world` to the named scene (cover, spring, harvest or festival; any other name is
 * the cover) and return the screen to draw over it and the best score to show.
 */
export function stageShot(name, world) {
  world.reset();
  let scene;
  if (name === 'spring') scene = stageSpring(world);
  else if (name === 'harvest') scene = stageHarvest(world);
  else if (name === 'festival') scene = stageFestival(world);
  else scene = stageCover(world);
  // Staging spawns sparkles and droplets; a still frame never ages them, so they
  // would hang frozen in the air — clear them and let the watering arc speak.
  world.state.particles.length = 0;
  return scene;
}

/** The title screen's backdrop: the cover garden, drawn behind the title panel. */
export function stageTitle(world) {
  world.reset();
  stageCover(world);
  return { screen: SCREEN_TITLE, best: 0 };
}
