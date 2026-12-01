// Every tuning number, colour and layout slot in one place. The playfield is a fixed
// 1280x480 logical area; the renderer scales it to the window, so no rule below depends
// on the screen size. Screenshots are taken at 1280x480, so the field fills the frame.
export const FIELD = { width: 1280, height: 480 };

/** The simulation's fixed step, in seconds: 60 updates a second whatever the display's rate. */
export const STEP = 1 / 60;

/** A season lasts this many days; four seasons make one game (28 days). */
export const DAYS_PER_SEASON = 7;
export const SEASON_COUNT = 4;
export const TOTAL_DAYS = DAYS_PER_SEASON * SEASON_COUNT;

/** Coins earned by selling harvests before the last day ends to win the festival. */
export const FESTIVAL_GOAL = 500;

export const START_COINS = 40;
export const CAN_MAX = 12;

export const SEASONS = [
  { id: 'spring', name: 'Spring', short: 'SPR', sky: '#aee3f5', grass: '#7ec850', soil: '#6b4a2f', accent: '#ff8fb3' },
  { id: 'summer', name: 'Summer', short: 'SUM', sky: '#8fd4ff', grass: '#5fb53e', soil: '#7a5233', accent: '#ffb400' },
  { id: 'autumn', name: 'Autumn', short: 'AUT', sky: '#f2c48d', grass: '#c98f3d', soil: '#6e4526', accent: '#e86a1c' },
  { id: 'winter', name: 'Winter', short: 'WIN', sky: '#cfdce8', grass: '#b9c4a8', soil: '#5d4030', accent: '#7fb2e5' },
];

/**
 * The four crops. days: watering-days to mature. cost: coins to plant one seed.
 * value: coins one harvested crop sells for. best: the season it loves (grows a full
 * day per watered day); out of season it grows half as fast. yield: crops per harvest.
 */
export const CROPS = {
  carrot:    { id: 'carrot',    name: 'Carrot',    days: 2, cost: 3, value: 6,  yield: 1, best: 0, color: '#ff7a2f', leaf: '#3f9e4d', key: '1' },
  tomato:    { id: 'tomato',    name: 'Tomato',    days: 3, cost: 5, value: 12, yield: 1, best: 1, color: '#e8382a', leaf: '#2f7d32', key: '2' },
  sunflower: { id: 'sunflower', name: 'Sunflower', days: 4, cost: 6, value: 15, yield: 1, best: 1, color: '#ffc21c', leaf: '#4c8a2f', key: '3' },
  pumpkin:   { id: 'pumpkin',   name: 'Pumpkin',   days: 5, cost: 8, value: 22, yield: 1, best: 2, color: '#ff8c1a', leaf: '#2e6b2a', key: '4' },
};
export const CROP_ORDER = ['carrot', 'tomato', 'sunflower', 'pumpkin'];

/** The garden: 4 beds x 6 plots. */
export const BEDS = { rows: 4, cols: 6, x: 24, y: 62, plotW: 156, plotH: 62, gapX: 10, gapY: 8 };
export const PLOT_COUNT = BEDS.rows * BEDS.cols;

/** Right-hand strip: the pond (refills the can) and the path the gardener walks. */
export const POND = { x: 1032, y: 66, w: 224, h: 92 };
export const PATH = { x: 1032, y: 170, w: 224, h: 178 };

/** Bottom bar: seed shop, harvest basket, tools. */
export const BAR = { y: 356, height: 124 };
export const SEED_SHOP = { x: 16, y: 364, w: 560, h: 104 };
export const BASKET = { x: 592, y: 364, w: 300, h: 104 };
export const TOOLS = { x: 908, y: 364, w: 356, h: 104 };

export const GARDENER = { width: 34, height: 52, speed: 260 };

export const PALETTE = {
  backdrop: '#2e4a2f',
  panel: '#fff8e7',
  panelEdge: '#8a6d3b',
  text: '#3a2c17',
  muted: '#7a6a4f',
  coin: '#ffb400',
  water: '#2fa8e0',
  drySoil: '#8a6a45',
  wetSoil: '#5d4128',
  grassDark: '#4a7a33',
  button: '#4c9a3f',
  buttonText: '#ffffff',
  danger: '#c0392b',
};

export const FONT = 'system-ui, -apple-system, "Segoe UI", sans-serif';

/** Where the best result is kept between visits (this browser only). */
export const BEST_KEY = 'sunpatch-garden.best';
