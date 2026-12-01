// Pointer and keyboard input, translated into game actions. The canvas is scaled to the
// window, so mouse positions are mapped back into the 1280x720 logical field before any
// hit test. Clicks on panels (tools, seeds, basket, End Day, Sell All) are resolved here;
// clicks on beds are handed to the caller with the bed index.

import { CROP_ORDER, FIELD, TOOLS } from './config.js';
import { LAYOUT, bedIndexAt } from './render.js';

export const ACTION_END_DAY = 1;
export const ACTION_HELP = 2;

/** True when (x, y) lies inside rect r. */
function inside(x, y, r) {
  return x >= r.x && x < r.x + r.w && y >= r.y && y < r.y + r.h;
}

export function createInput(canvas, handlers) {
  const ui = { mouseX: null, mouseY: null, hoverTile: -1, showHelp: true };
  const actions = { flags: 0 };

  function toLogical(event) {
    const rect = canvas.getBoundingClientRect();
    return {
      x: ((event.clientX - rect.left) / rect.width) * FIELD.width,
      y: ((event.clientY - rect.top) / rect.height) * FIELD.height,
    };
  }

  function toolButtonAt(x, y) {
    const t = LAYOUT.tools;
    const ids = ['water', 'plant', 'harvest', 'hoe'];
    for (let i = 0; i < ids.length; i += 1) {
      if (inside(x, y, { x: t.x + 10 + i * 61, y: t.y + 34, w: 55, h: 62 })) return ids[i];
    }
    return null;
  }

  function seedRowAt(x, y) {
    const p = LAYOUT.seeds;
    if (!inside(x, y, { x: p.x, y: p.y + 32, w: p.w, h: CROP_ORDER.length * 32 })) return -1;
    return Math.floor((y - (p.y + 32)) / 32);
  }

  function harvestRowAt(x, y) {
    const b = LAYOUT.harvest;
    if (!inside(x, y, { x: b.x, y: b.y + 32, w: b.w, h: CROP_ORDER.length * 32 })) return -1;
    return Math.floor((y - (b.y + 32)) / 32);
  }

  function handleClick(x, y) {
    if (ui.showHelp) {
      ui.showHelp = false;
      return;
    }
    if (inside(x, y, LAYOUT.endDay)) {
      actions.flags |= ACTION_END_DAY;
      return;
    }
    if (inside(x, y, LAYOUT.sellAll)) {
      handlers.onSellAll();
      return;
    }
    const tool = toolButtonAt(x, y);
    if (tool) {
      handlers.onSelectTool(tool);
      return;
    }
    const seedRow = seedRowAt(x, y);
    if (seedRow >= 0 && seedRow < CROP_ORDER.length) {
      const id = CROP_ORDER[seedRow];
      // Clicking the buy price (right side) buys a seed; the row itself selects it.
      if (x > LAYOUT.seeds.x + LAYOUT.seeds.w - 70) handlers.onBuySeed(id);
      else handlers.onSelectSeed(id);
      return;
    }
    const harvestRow = harvestRowAt(x, y);
    if (harvestRow >= 0 && harvestRow < CROP_ORDER.length) {
      handlers.onSellCrop(CROP_ORDER[harvestRow]);
      return;
    }
    const bed = bedIndexAt(x, y);
    if (bed >= 0) handlers.onUseTool(bed);
  }

  canvas.addEventListener('mousemove', (event) => {
    const p = toLogical(event);
    ui.mouseX = p.x;
    ui.mouseY = p.y;
    ui.hoverTile = bedIndexAt(p.x, p.y);
  });
  canvas.addEventListener('mouseleave', () => {
    ui.mouseX = null;
    ui.mouseY = null;
    ui.hoverTile = -1;
  });
  canvas.addEventListener('click', (event) => {
    const p = toLogical(event);
    handleClick(p.x, p.y);
  });
  canvas.addEventListener('contextmenu', (event) => event.preventDefault());

  document.addEventListener('keydown', (event) => {
    if (event.repeat) return;
    const key = event.key.toLowerCase();
    if (key === ' ') {
      event.preventDefault();
      if (!ui.showHelp) actions.flags |= ACTION_END_DAY;
      else ui.showHelp = false;
      return;
    }
    if (key === 'h') {
      ui.showHelp = !ui.showHelp;
      return;
    }
    if (key === 'escape') {
      ui.showHelp = false;
      return;
    }
    const toolIds = Object.keys(TOOLS);
    for (const id of toolIds) {
      if (key === TOOLS[id].key) {
        handlers.onSelectTool(id);
        return;
      }
    }
    const seedIndex = Number.parseInt(key, 10) - 5;
    if (seedIndex >= 0 && seedIndex < CROP_ORDER.length) handlers.onSelectSeed(CROP_ORDER[seedIndex]);
  });

  function takeActions() {
    const flags = actions.flags;
    actions.flags = 0;
    return flags;
  }

  return { ui, takeActions };
}
