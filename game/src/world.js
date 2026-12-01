// The game's rules and state, with no drawing and no browser in it: the beds, their soil
// moisture and fertility, the crops growing in them, the seasons, the weather, the market
// and the coins. Actions return what happened as bit flags plus a message line, so the
// caller can play a sound and show the line without the world knowing about screens.

import {
  BEDS, CAN_CAPACITY, CROPS, CROP_ORDER, DAYS_PER_SEASON, FERTILITY, MARKET,
  MOISTURE, SEASONS, START_COINS, START_SEEDS, WATERING, WEATHER, WEATHER_ODDS, WITHER_DRY_DAYS,
} from './config.js';
import { pickWeighted } from './random.js';

export const EVENT_PLANT = 1;
export const EVENT_WATER = 2;
export const EVENT_HARVEST = 4;
export const EVENT_COIN = 8;
export const EVENT_WITHER = 16;
export const EVENT_DAY = 32;
export const EVENT_FAIL = 64;

/** Growth stages a plant shows: 0 seed, 1 sprout, 2 growing, 3 ripe. */
export const STAGE_SEED = 0;
export const STAGE_SPROUT = 1;
export const STAGE_GROWING = 2;
export const STAGE_RIPE = 3;

function emptyTile() {
  return { crop: null, progress: 0, dryDays: 0, moisture: 50, fertility: 100, withered: false };
}

export function seasonOf(day) {
  return SEASONS[Math.floor((day - 1) / DAYS_PER_SEASON) % SEASONS.length];
}

export function seasonDayOf(day) {
  return ((day - 1) % DAYS_PER_SEASON) + 1;
}

/** How fast a crop grows in this season: favoured 1.5x, hated 0.5x, winter stops all but moonpetal. */
export function seasonMultiplier(crop, season) {
  if (season.id === 'winter' && crop.fav !== 'winter') return 0;
  if (crop.fav === season.id) return 1.5;
  if (crop.hate === season.id) return 0.5;
  return 1;
}

/** Stage 0-3 from growth progress. */
export function growthStage(tile) {
  if (!tile.crop) return STAGE_SEED;
  const crop = CROPS[tile.crop];
  return Math.min(STAGE_RIPE, Math.floor((tile.progress / crop.growDays) * 4));
}

export function isRipe(tile) {
  return tile.crop !== null && !tile.withered && tile.progress >= CROPS[tile.crop].growDays;
}

export function createWorld(random) {
  const tiles = [];
  for (let index = 0; index < BEDS.cols * BEDS.rows; index += 1) tiles.push(emptyTile());

  const state = {
    day: 1,
    weather: 'sunny',
    coins: START_COINS,
    canWater: CAN_CAPACITY,
    seeds: { ...START_SEEDS },
    harvest: {},
    tiles,
    prices: {},
    log: [],
    earned: 0,
    harvested: 0,
    planted: 0,
    selectedTool: 'water',
    selectedSeed: 'sunradish',
  };
  for (const id of CROP_ORDER) {
    if (state.seeds[id] === undefined) state.seeds[id] = 0;
    state.harvest[id] = 0;
  }

  function rollPrices() {
    for (const id of CROP_ORDER) {
      state.prices[id] = Math.max(1, Math.round(CROPS[id].basePrice * (MARKET.low + random() * (MARKET.high - MARKET.low))));
    }
  }

  function rollWeather() {
    const season = seasonOf(state.day);
    if (season.id === 'winter') return pickWeighted(random, [['sunny', 0.4], ['cloudy', 0.25], ['rain', 0.35]]);
    return pickWeighted(random, WEATHER_ODDS);
  }

  function say(message) {
    state.log.unshift(message);
    if (state.log.length > 4) state.log.length = 4;
  }

  function reset() {
    state.day = 1;
    state.weather = 'sunny';
    state.coins = START_COINS;
    state.canWater = CAN_CAPACITY;
    state.seeds = { ...START_SEEDS };
    state.harvest = {};
    for (const id of CROP_ORDER) {
      if (state.seeds[id] === undefined) state.seeds[id] = 0;
      state.harvest[id] = 0;
    }
    for (const tile of state.tiles) Object.assign(tile, emptyTile());
    state.log = [];
    state.earned = 0;
    state.harvested = 0;
    state.planted = 0;
    state.selectedTool = 'water';
    state.selectedSeed = 'sunradish';
    rollPrices();
  }

  function tileAt(index) {
    return state.tiles[index] ?? null;
  }

  function plant(index) {
    const tile = tileAt(index);
    const crop = CROPS[state.selectedSeed];
    if (!tile) return { events: EVENT_FAIL, message: '' };
    if (tile.crop !== null || tile.withered) return { events: EVENT_FAIL, message: 'That bed is taken — hoe it clear first.' };
    if (state.seeds[crop.id] <= 0) return { events: EVENT_FAIL, message: `No ${crop.name} seeds left — buy more at the stall.` };
    state.seeds[crop.id] -= 1;
    tile.crop = crop.id;
    tile.progress = 0;
    tile.dryDays = 0;
    state.planted += 1;
    const season = seasonOf(state.day);
    const hint = seasonMultiplier(crop, season) === 0
      ? ` ${crop.name} will not grow in ${season.name} — it waits for a kinder season.`
      : seasonMultiplier(crop, season) > 1 ? ` ${crop.name} loves ${season.name}!` : '';
    return { events: EVENT_PLANT, message: `Planted ${crop.name}.${hint}` };
  }

  function water(index) {
    const tile = tileAt(index);
    if (!tile) return { events: EVENT_FAIL, message: '' };
    if (state.canWater <= 0) return { events: EVENT_FAIL, message: 'The can is empty — it refills at dawn.' };
    if (tile.moisture >= 100) return { events: EVENT_FAIL, message: 'That soil is soaked already.' };
    state.canWater -= 1;
    tile.moisture = Math.min(100, tile.moisture + WATERING.splash);
    tile.dryDays = 0;
    return { events: EVENT_WATER, message: tile.crop ? `Watered the ${CROPS[tile.crop].name}.` : 'Watered the bed.' };
  }

  function harvest(index) {
    const tile = tileAt(index);
    if (!tile) return { events: EVENT_FAIL, message: '' };
    if (!isRipe(tile)) {
      if (tile.crop === null) return { events: EVENT_FAIL, message: 'Nothing grows here yet.' };
      return { events: EVENT_FAIL, message: `The ${CROPS[tile.crop].name} is not ripe yet.` };
    }
    const crop = CROPS[tile.crop];
    let count = crop.yield;
    if (tile.fertility < FERTILITY.lowYieldBelow) count = Math.max(1, Math.floor(count / 2));
    state.harvest[crop.id] += count;
    state.harvested += count;
    tile.fertility = Math.max(0, tile.fertility - FERTILITY.harvestCost);
    if (crop.regrow) {
      tile.progress = crop.growDays * 0.5;
      tile.dryDays = 0;
      return { events: EVENT_HARVEST, message: `Picked ${count} ${crop.name} — the bush grows back!` };
    }
    tile.crop = null;
    tile.progress = 0;
    tile.dryDays = 0;
    return { events: EVENT_HARVEST, message: `Picked ${count} ${crop.name}.` };
  }

  function hoe(index) {
    const tile = tileAt(index);
    if (!tile) return { events: EVENT_FAIL, message: '' };
    if (tile.withered) {
      tile.withered = false;
      tile.crop = null;
      tile.progress = 0;
      tile.dryDays = 0;
      tile.fertility = Math.min(100, tile.fertility + FERTILITY.hoeRestore);
      return { events: EVENT_PLANT, message: 'Cleared the withered plant and fed the soil.' };
    }
    if (tile.crop !== null) return { events: EVENT_FAIL, message: 'Something grows here — harvest it first.' };
    if (tile.fertility >= 100) return { events: EVENT_FAIL, message: 'This soil is already rich.' };
    tile.fertility = Math.min(100, tile.fertility + FERTILITY.hoeRestore);
    return { events: EVENT_PLANT, message: 'Hoed the bed — the soil is richer now.' };
  }

  /** Apply the selected tool to a bed; returns its events and message. */
  function useTool(index) {
    let result;
    if (state.selectedTool === 'water') result = water(index);
    else if (state.selectedTool === 'plant') result = plant(index);
    else if (state.selectedTool === 'harvest') result = harvest(index);
    else result = hoe(index);
    if (result.message) say(result.message);
    return result;
  }

  function buySeed(id) {
    const crop = CROPS[id];
    if (state.coins < crop.seedPrice) {
      say(`Not enough coins for ${crop.name} seeds (${crop.seedPrice}c).`);
      return { events: EVENT_FAIL, message: '' };
    }
    state.coins -= crop.seedPrice;
    state.seeds[id] += 1;
    say(`Bought 1 ${crop.name} seed for ${crop.seedPrice}c.`);
    return { events: EVENT_COIN, message: '' };
  }

  function sellCrop(id) {
    const count = state.harvest[id];
    if (count <= 0) {
      say(`No ${CROPS[id].name} in the harvest basket to sell.`);
      return { events: EVENT_FAIL, message: '' };
    }
    const gain = count * state.prices[id];
    state.harvest[id] = 0;
    state.coins += gain;
    state.earned += gain;
    say(`Sold ${count} ${CROPS[id].name} for ${gain}c.`);
    return { events: EVENT_COIN, message: '' };
  }

  function sellAll() {
    let gain = 0;
    let count = 0;
    for (const id of CROP_ORDER) {
      gain += state.harvest[id] * state.prices[id];
      count += state.harvest[id];
      state.harvest[id] = 0;
    }
    if (count === 0) {
      say('The harvest basket is empty — nothing to sell.');
      return { events: EVENT_FAIL, message: '' };
    }
    state.coins += gain;
    state.earned += gain;
    say(`Sold the whole harvest for ${gain}c.`);
    return { events: EVENT_COIN, message: '' };
  }

  /** End the day: grow what is watered, dry or soak the soil, roll tomorrow's weather and prices. */
  function endDay() {
    const season = seasonOf(state.day);
    const weather = WEATHER[state.weather];
    let withered = 0;
    for (const tile of state.tiles) {
      if (weather.rain) tile.moisture = 100;
      else tile.moisture = Math.max(0, tile.moisture - WATERING.dryPerDay - (weather.dry ? WATERING.heatwaveDry : 0));
      if (tile.crop === null || tile.withered) continue;
      const crop = CROPS[tile.crop];
      const rate = tile.moisture >= MOISTURE.full ? 1 : tile.moisture >= MOISTURE.stall ? 0.5 : 0;
      tile.progress += rate * seasonMultiplier(crop, season);
      if (rate === 0) {
        tile.dryDays += 1;
        if (tile.dryDays >= WITHER_DRY_DAYS) {
          tile.withered = true;
          withered += 1;
        }
      } else {
        tile.dryDays = 0;
      }
    }
    state.day += 1;
    state.weather = rollWeather();
    state.canWater = CAN_CAPACITY;
    rollPrices();
    const nextSeason = seasonOf(state.day);
    let message = `Day ${state.day} — ${nextSeason.name}, ${WEATHER[state.weather].name}.`;
    if (nextSeason.id !== season.id) message = `A new season! Day ${state.day} — ${nextSeason.name}, ${WEATHER[state.weather].name}.`;
    if (withered > 0) message += ` ${withered} plant${withered > 1 ? 's' : ''} withered from thirst.`;
    say(message);
    return { events: EVENT_DAY | (withered > 0 ? EVENT_WITHER : 0), message };
  }

  reset();
  return {
    state, reset, useTool, plant, water, harvest, hoe, buySeed, sellCrop, sellAll, endDay,
    tileAt, seasonOf, seasonDayOf, growthStage, isRipe,
  };
}
