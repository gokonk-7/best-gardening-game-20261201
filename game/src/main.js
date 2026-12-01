// Boot and the one loop: input is read every frame, the world answers at once (a
// turn-based garden, so there is no simulation tick to run), and the renderer paints
// what is there. The game opens straight into play, with a help overlay on top that
// the first click dismisses.
//
// ?seed=N fixes the weather and market rolls. ?shot=cover|plant|harvest|winter (with
// &seed=N) stages that scene instead of running the loop, paints it twice and sets
// window.__shotReady for a screenshot.

import { BEST_KEY } from './config.js';
import { createRandom } from './random.js';
import {
  createWorld, EVENT_COIN, EVENT_DAY, EVENT_FAIL, EVENT_HARVEST, EVENT_PLANT, EVENT_WATER,
} from './world.js';
import { ACTION_END_DAY, createInput } from './input.js';
import { createAudio } from './audio.js';
import { createRenderer } from './render.js';
import { stageShot } from './shots.js';

const params = new URLSearchParams(window.location.search);
const shot = params.get('shot');
const seedParam = Number.parseInt(params.get('seed') ?? '', 10);
const seed = Number.isInteger(seedParam) ? seedParam : Math.floor(Math.random() * 4294967296);

const canvas = document.getElementById('game');
const status = document.getElementById('status');
const world = createWorld(createRandom(seed));
const renderer = createRenderer(canvas);
const audio = createAudio();

// Test hook: the live game's world, for automated playtests only. The game itself
// never reads it.
window.__emberbrook = world;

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
    // Storage can be off (private windows): the best then lasts this visit only.
  }
}

/** Play the sound for a world's event flags, and announce failures for screen readers. */
function reactTo(events, message) {
  if (events & EVENT_PLANT) audio.plant();
  if (events & EVENT_WATER) audio.water();
  if (events & EVENT_HARVEST) audio.harvest();
  if (events & EVENT_COIN) audio.coin();
  if (events & EVENT_DAY) audio.day();
  if (events & EVENT_FAIL) {
    audio.fail();
    if (message) status.textContent = message;
  }
}

function runShot(name) {
  const scene = stageShot(name, world);
  const input = createInput(canvas, {});
  input.ui.showHelp = false;
  input.ui.mouseX = scene.pointer.x;
  input.ui.mouseY = scene.pointer.y;
  input.ui.hoverTile = scene.pointer.hoverTile;
  let painted = 0;
  function paint(now) {
    renderer.draw(world.state, input.ui, now);
    painted += 1;
    if (painted < 2) requestAnimationFrame(paint);
    else window.__shotReady = true;
  }
  requestAnimationFrame(paint);
}

function runGame() {
  const input = createInput(canvas, {
    onSelectTool(id) {
      world.state.selectedTool = id;
      audio.unlock();
      status.textContent = `${id} selected.`;
    },
    onSelectSeed(id) {
      world.state.selectedSeed = id;
      world.state.selectedTool = 'plant';
      audio.unlock();
      status.textContent = `Planting ${id}.`;
    },
    onBuySeed(id) {
      audio.unlock();
      reactTo(world.buySeed(id).events, '');
    },
    onSellCrop(id) {
      audio.unlock();
      reactTo(world.sellCrop(id).events, '');
    },
    onSellAll() {
      audio.unlock();
      reactTo(world.sellAll().events, '');
    },
    onUseTool(bed) {
      audio.unlock();
      const result = world.useTool(bed);
      reactTo(result.events, result.message);
    },
  });
  let best = readBest();

  function frame(now) {
    requestAnimationFrame(frame);
    const actions = input.takeActions();
    if (actions & ACTION_END_DAY) {
      const result = world.endDay();
      reactTo(result.events, result.message);
      if (world.state.coins > best) {
        best = world.state.coins;
        saveBest(best);
      }
    }
    renderer.draw(world.state, input.ui, now);
  }

  // Leaving the tab is harmless: the garden only moves when its gardener acts.
  status.textContent = 'Emberbrook Allotments. Click anywhere to begin — H for help.';
  requestAnimationFrame(frame);
}

if (shot) runShot(shot);
else runGame();
