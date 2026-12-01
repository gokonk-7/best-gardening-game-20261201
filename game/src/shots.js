// The screenshot scenes behind ?shot=cover|plant|harvest|winter. Each one plays the real
// rules forward from a fresh world: it buys seeds, plants, waters, ends days and harvests
// with the world's own actions, so the frame is what a real game looks like at that
// moment and the same seed always gives the same frame. The returned pointer puts the
// watering can (or the harvest basket) in hand over a bed, as a player would hold it.

import { bedRect } from './render.js';

/** Water every bed that holds a crop. */
function waterAll(world) {
  const state = world.state;
  for (let index = 0; index < state.tiles.length; index += 1) {
    if (state.tiles[index].crop) {
      state.canWater = 10;
      world.water(index);
    }
  }
}

/** Plant one seed of `id` in each listed bed, buying it first when the pouch is empty. */
function plantBeds(world, id, beds) {
  const state = world.state;
  for (const index of beds) {
    if (state.seeds[id] <= 0) world.buySeed(id);
    state.selectedSeed = id;
    world.plant(index);
  }
}

/** The pointer (logical canvas point + hovered bed) for the shot's tool in hand. */
function pointerOver(bedIndex, dx = 0, dy = 0) {
  const r = bedRect(bedIndex);
  return { x: r.x + r.w / 2 + dx, y: r.y + r.h / 2 + dy, hoverTile: bedIndex };
}

/**
 * Set `world` to the named scene and return the tool to hold and where to hold it.
 * Any other name stages the cover.
 */
export function stageShot(name, world) {
  const state = world.state;
  world.reset();
  state.coins = 240;

  if (name === 'plant') {
    state.selectedTool = 'water';
    state.selectedSeed = 'sunradish';
    plantBeds(world, 'sunradish', [0, 1, 6]);
    plantBeds(world, 'starcarrot', [2, 7]);
    plantBeds(world, 'embertomato', [12]);
    waterAll(world);
    world.endDay();
    waterAll(world);
    state.selectedTool = 'water';
    return { pointer: pointerOver(3, 10, -8) };
  }

  if (name === 'harvest') {
    state.selectedTool = 'water';
    // Late summer into autumn: pumpkins and berries planted early, ripening now.
    plantBeds(world, 'goldpumpkin', [12, 13]);
    plantBeds(world, 'dewberry', [6, 7, 8]);
    plantBeds(world, 'embertomato', [0, 1]);
    plantBeds(world, 'starcarrot', [18, 19]);
    for (let day = 0; day < 6; day += 1) {
      waterAll(world);
      world.endDay();
    }
    // Fresh autumn planting beside the ripe beds, for the stages to contrast.
    plantBeds(world, 'goldpumpkin', [14]);
    plantBeds(world, 'sunradish', [2, 3]);
    waterAll(world);
    world.endDay();
    waterAll(world);
    // Pick one ripe bed so the basket holds something to sell.
    state.selectedTool = 'harvest';
    world.harvest(0);
    state.selectedTool = 'harvest';
    return { pointer: pointerOver(12, 6, -6) };
  }

  if (name === 'winter') {
    state.selectedTool = 'water';
    // Moonpetal planted in late autumn, blooming through the winter it loves.
    plantBeds(world, 'moonpetal', [6, 7, 12, 13]);
    plantBeds(world, 'sunradish', [0, 1]);
    for (let day = 0; day < 3; day += 1) {
      waterAll(world);
      world.endDay();
    }
    // Push the calendar into winter and let the moonpetal finish there.
    while (state.day < 23) {
      waterAll(world);
      world.endDay();
    }
    waterAll(world);
    state.selectedTool = 'water';
    return { pointer: pointerOver(7, 8, -8) };
  }

  // Cover: a summer allotment at its fullest — beds at every stage, the can in hand,
  // a stocked seed pouch and a harvest basket with something to sell.
  state.selectedTool = 'water';
  plantBeds(world, 'starcarrot', [2, 3]);
  plantBeds(world, 'embertomato', [6, 7]);
  plantBeds(world, 'goldpumpkin', [12]);
  plantBeds(world, 'dewberry', [13, 14]);
  plantBeds(world, 'moonpetal', [18, 19]);
  for (let day = 0; day < 2; day += 1) {
    waterAll(world);
    world.endDay();
  }
  plantBeds(world, 'sunradish', [0, 1]);
  plantBeds(world, 'starcarrot', [4, 5]);
  for (let day = 0; day < 4; day += 1) {
    waterAll(world);
    world.endDay();
  }
  // Pick two ripe beds and replant them, so sprouts sit beside ripe crops.
  state.selectedTool = 'harvest';
  world.harvest(2);
  world.harvest(6);
  plantBeds(world, 'sunradish', [2, 6]);
  plantBeds(world, 'goldpumpkin', [8]);
  waterAll(world);
  world.endDay();
  waterAll(world);
  world.sellAll();
  // Pick two ripe beds so the basket holds a harvest, and buy seeds back so the
  // pouch is stocked: the cover shows both inventories with something in them.
  state.selectedTool = 'harvest';
  world.harvest(3);
  world.harvest(7);
  for (const id of ['sunradish', 'starcarrot', 'moonpetal', 'embertomato', 'dewberry', 'goldpumpkin']) {
    world.buySeed(id);
  }
  state.selectedTool = 'water';
  return { pointer: pointerOver(8, 10, -6) };
}
