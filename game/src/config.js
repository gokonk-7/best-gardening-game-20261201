// Emberbrook Allotments: every tuning number, crop, season and colour in one place.
// The playfield is a fixed 1280x720 logical area; the renderer scales it to the window,
// so no rule below depends on the screen size.

export const FIELD = { width: 1280, height: 720 };

/** A season lasts this many days; a year is four seasons. */
export const DAYS_PER_SEASON = 7;

/** How many beds the allotment holds: 4 rows of 6. */
export const BEDS = { cols: 6, rows: 4 };

/** Water the can holds each morning; it refills at dawn. */
export const CAN_CAPACITY = 10;

/** Coins a new gardener starts with. */
export const START_COINS = 40;

/** The seed pouch a new gardener starts with. */
export const START_SEEDS = { sunradish: 3, starcarrot: 2, embertomato: 1 };

/** Moisture a tile needs to grow at full speed, and below which it stalls. */
export const MOISTURE = { full: 40, stall: 10 };

/** Moisture one watering adds, and how much a day dries a tile (heatwave dries more). */
export const WATERING = { splash: 55, dryPerDay: 25, heatwaveDry: 45 };

/** Fertility a harvest costs, and what hoeing an empty bed restores. */
export const FERTILITY = { harvestCost: 15, hoeRestore: 30, lowYieldBelow: 30 };

/** A crop left thirsty this many days in a row withers and must be hoed clear. */
export const WITHER_DRY_DAYS = 2;

/**
 * The six crops. growDays is days of full watering to ripen; yield is how many the
 * harvest gives (fertility below FERTILITY.lowYieldBelow halves it, never below 1);
 * regrow, when set, grows the same plant back to stage 2 after harvest instead of
 * clearing the bed; fav is the season that grows it half as fast again, hate the
 * season it grows at half speed (winter stops every crop but moonpetal outright).
 */
export const CROPS = {
  sunradish: {
    id: 'sunradish', name: 'Sunradish', growDays: 2, yield: 2, seedPrice: 3, basePrice: 4,
    fav: 'spring', hate: 'winter', colour: '#e4572e', leaf: '#3f7d3a', blurb: 'Fast and cheap.',
  },
  starcarrot: {
    id: 'starcarrot', name: 'Star Carrot', growDays: 3, yield: 2, seedPrice: 5, basePrice: 7,
    fav: 'summer', hate: 'winter', colour: '#f08a1d', leaf: '#4c8a3f', blurb: 'Sweet summer roots.',
  },
  moonpetal: {
    id: 'moonpetal', name: 'Moonpetal', growDays: 3, yield: 1, seedPrice: 8, basePrice: 22,
    fav: 'winter', hate: 'summer', colour: '#b9a7ff', leaf: '#5a6fb0', blurb: 'Blooms in the cold dark.',
  },
  embertomato: {
    id: 'embertomato', name: 'Ember Tomato', growDays: 4, yield: 3, seedPrice: 7, basePrice: 9,
    fav: 'summer', hate: 'winter', colour: '#d92b2b', leaf: '#2f7a33', blurb: 'A heavy summer cropper.',
  },
  dewberry: {
    id: 'dewberry', name: 'Dewberry', growDays: 5, yield: 4, seedPrice: 10, basePrice: 8,
    fav: 'autumn', hate: 'winter', regrow: true, colour: '#7a4fd0', leaf: '#3d6b35', blurb: 'Fruits twice from one plant.',
  },
  goldpumpkin: {
    id: 'goldpumpkin', name: 'Gold Pumpkin', growDays: 6, yield: 1, seedPrice: 15, basePrice: 55,
    fav: 'autumn', hate: 'winter', colour: '#f2b705', leaf: '#2e6b2f', blurb: 'Slow, huge, worth the wait.',
  },
};

/** The order seeds appear in the shop and the seed pouch. */
export const CROP_ORDER = ['sunradish', 'starcarrot', 'moonpetal', 'embertomato', 'dewberry', 'goldpumpkin'];

/** The four seasons, in order, with the day count of the year they cover. */
export const SEASONS = [
  { id: 'spring', name: 'Spring', colour: '#7ec850', sky: '#bfe3a8', hint: 'Radishes race ahead.' },
  { id: 'summer', name: 'Summer', colour: '#f2b705', sky: '#ffe9a8', hint: 'Tomatoes & carrots thrive.' },
  { id: 'autumn', name: 'Autumn', colour: '#e07b39', sky: '#f5c99b', hint: 'Pumpkins & berries pay off.' },
  { id: 'winter', name: 'Winter', colour: '#8fb8dd', sky: '#cfe4f5', hint: 'Only moonpetal grows.' },
];

/** Weather rolled at each dawn: rain waters every bed free, heatwave bakes them dry. */
export const WEATHER = {
  sunny: { name: 'Sunny', icon: '☀', rain: false, dry: 0 },
  cloudy: { name: 'Cloudy', icon: '☁', rain: false, dry: 0 },
  rain: { name: 'Rain', icon: '☂', rain: true, dry: 0 },
  heatwave: { name: 'Heatwave', icon: '♨', rain: false, dry: 1 },
};

/** Odds of each weather, rolled with the world's own random source. */
export const WEATHER_ODDS = [
  ['sunny', 0.45],
  ['cloudy', 0.2],
  ['rain', 0.2],
  ['heatwave', 0.15],
];

/** Daily market prices wander this far around each crop's base price. */
export const MARKET = { low: 0.8, high: 1.3 };

/** The tools, in the order their keys and buttons run. */
export const TOOLS = {
  water: { id: 'water', name: 'Watering Can', key: '1', blurb: 'Click a bed to water it.' },
  plant: { id: 'plant', name: 'Trowel', key: '2', blurb: 'Click an empty bed to plant the chosen seed.' },
  harvest: { id: 'harvest', name: 'Harvest Basket', key: '3', blurb: 'Click a ripe crop to pick it.' },
  hoe: { id: 'hoe', name: 'Hoe', key: '4', blurb: 'Click a withered crop to clear it, an empty bed to feed its soil.' },
};

/** Where the best harvest is kept between visits (this browser only). */
export const BEST_KEY = 'emberbrook-allotments.best-coins';

export const PALETTE = {
  backdrop: '#20261c',
  topbar: '#2e3a28',
  panel: '#2b3325',
  panelEdge: '#4a5a3e',
  text: '#f4efe2',
  muted: '#b9c4a8',
  gold: '#f2c94c',
  soilDry: '#8a6b4a',
  soilWet: '#5d4227',
  bedEdge: '#6b4f30',
  bedReady: '#ffd94d',
  button: '#47603a',
  buttonHot: '#6d8f4e',
  danger: '#e5534b',
  water: '#5db7e8',
};

export const FONT = 'system-ui, -apple-system, "Segoe UI", sans-serif';
