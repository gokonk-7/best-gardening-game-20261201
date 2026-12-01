// The renderer: one canvas, everything drawn from the world's state. The beds are the
// hero in the middle; the season calendar sits left, the tools, seed pouch and harvest
// basket right, and the market stall runs along the bottom. Plants are drawn per crop
// and per stage, so a bed reads at a glance. No images, no fonts loaded: shapes and
// system text only.

import {
  BEDS, CROPS, CROP_ORDER, DAYS_PER_SEASON, FIELD, FONT, PALETTE, SEASONS, TOOLS, WEATHER,
} from './config.js';
import { growthStage, isRipe, seasonDayOf, seasonOf } from './world.js';

export const SCREEN_PLAY = 0;

/** Fixed layout, in logical pixels. input.js reads the same numbers. */
export const LAYOUT = {
  topbar: { x: 0, y: 0, w: 1280, h: 56 },
  endDay: { x: 1136, y: 10, w: 132, h: 36 },
  calendar: { x: 8, y: 64, w: 188, h: 648 },
  beds: { x: 204, y: 64, tileW: 128, tileH: 112, gap: 8, cols: BEDS.cols, rows: BEDS.rows },
  market: { x: 204, y: 544, w: 808, h: 88 },
  sellAll: { x: 900, y: 592, w: 104, h: 30 },
  hints: { x: 204, y: 640, w: 808, h: 72 },
  side: { x: 1020, y: 64, w: 252, h: 648 },
  tools: { x: 1020, y: 64, w: 252, h: 148 },
  seeds: { x: 1020, y: 220, w: 252, h: 232 },
  harvest: { x: 1020, y: 460, w: 252, h: 252 },
};

/** Which bed, if any, sits under logical point (x, y); -1 when none. */
export function bedIndexAt(x, y) {
  const b = LAYOUT.beds;
  const col = Math.floor((x - b.x) / (b.tileW + b.gap));
  const row = Math.floor((y - b.y) / (b.tileH + b.gap));
  if (col < 0 || col >= b.cols || row < 0 || row >= b.rows) return -1;
  const lx = x - b.x - col * (b.tileW + b.gap);
  const ly = y - b.y - row * (b.tileH + b.gap);
  if (lx > b.tileW || ly > b.tileH) return -1;
  return row * b.cols + col;
}

/** The rectangle of one bed, in logical pixels. */
export function bedRect(index) {
  const b = LAYOUT.beds;
  const col = index % b.cols;
  const row = Math.floor(index / b.cols);
  return { x: b.x + col * (b.tileW + b.gap), y: b.y + row * (b.tileH + b.gap), w: b.tileW, h: b.tileH };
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

function text(ctx, str, x, y, size, colour, align = 'left', weight = '') {
  ctx.fillStyle = colour;
  ctx.font = `${weight} ${size}px ${FONT}`;
  ctx.textAlign = align;
  ctx.textBaseline = 'alphabetic';
  ctx.fillText(str, x, y);
}

/** One plant, drawn at (cx, baseY) with the given height, for its crop and stage. */
export function drawPlant(ctx, crop, stage, cx, baseY, size) {
  const s = size / 44;
  ctx.save();
  ctx.translate(cx, baseY);
  ctx.scale(s, s);
  if (stage === 0) {
    ctx.fillStyle = '#6b4f30';
    ctx.beginPath(); ctx.ellipse(0, -2, 9, 3, 0, 0, Math.PI * 2); ctx.fill();
    ctx.fillStyle = '#d9c08a';
    ctx.beginPath(); ctx.arc(-4, -3, 1.6, 0, Math.PI * 2); ctx.arc(3, -4, 1.6, 0, Math.PI * 2); ctx.arc(0, -2, 1.6, 0, Math.PI * 2); ctx.fill();
  } else if (stage === 1) {
    ctx.strokeStyle = crop.leaf;
    ctx.lineWidth = 2.5;
    ctx.beginPath(); ctx.moveTo(0, 0); ctx.quadraticCurveTo(0, -10, 0, -14); ctx.stroke();
    ctx.fillStyle = crop.leaf;
    ctx.beginPath(); ctx.ellipse(-6, -12, 7, 3.5, -0.5, 0, Math.PI * 2); ctx.fill();
    ctx.beginPath(); ctx.ellipse(6, -12, 7, 3.5, 0.5, 0, Math.PI * 2); ctx.fill();
  } else if (stage === 2) {
    ctx.strokeStyle = crop.leaf;
    ctx.lineWidth = 3;
    ctx.beginPath(); ctx.moveTo(0, 0); ctx.quadraticCurveTo(2, -14, 0, -26); ctx.stroke();
    ctx.fillStyle = crop.leaf;
    for (const [dx, dy, rot] of [[-10, -16, -0.7], [10, -18, 0.7], [-7, -26, -0.4], [8, -27, 0.4]]) {
      ctx.beginPath(); ctx.ellipse(dx, dy, 9, 4, rot, 0, Math.PI * 2); ctx.fill();
    }
    ctx.fillStyle = crop.colour;
    ctx.beginPath(); ctx.arc(0, -28, 3.5, 0, Math.PI * 2); ctx.fill();
  } else {
    drawRipePlant(ctx, crop);
  }
  ctx.restore();
}

function drawRipePlant(ctx, crop) {
  ctx.strokeStyle = crop.leaf;
  ctx.lineWidth = 3.5;
  ctx.beginPath(); ctx.moveTo(0, 0); ctx.quadraticCurveTo(3, -16, 0, -30); ctx.stroke();
  ctx.fillStyle = crop.leaf;
  for (const [dx, dy, rot] of [[-12, -18, -0.7], [12, -20, 0.7], [-8, -30, -0.4], [9, -31, 0.4]]) {
    ctx.beginPath(); ctx.ellipse(dx, dy, 10, 4.5, rot, 0, Math.PI * 2); ctx.fill();
  }
  ctx.fillStyle = crop.colour;
  if (crop.id === 'sunradish') {
    ctx.beginPath(); ctx.arc(0, -8, 11, 0, Math.PI * 2); ctx.fill();
    ctx.fillStyle = '#fff3e0';
    ctx.beginPath(); ctx.arc(-4, -11, 3, 0, Math.PI * 2); ctx.fill();
  } else if (crop.id === 'starcarrot') {
    ctx.beginPath(); ctx.moveTo(-8, -6); ctx.lineTo(8, -6); ctx.lineTo(0, 12); ctx.closePath(); ctx.fill();
    ctx.fillStyle = '#ffcf8a';
    ctx.beginPath(); ctx.moveTo(-5, -6); ctx.lineTo(5, -6); ctx.lineTo(0, 6); ctx.closePath(); ctx.fill();
  } else if (crop.id === 'moonpetal') {
    ctx.fillStyle = '#e8ddff';
    for (let i = 0; i < 5; i += 1) {
      const a = (i / 5) * Math.PI * 2 - Math.PI / 2;
      ctx.beginPath(); ctx.ellipse(Math.cos(a) * 8, -30 + Math.sin(a) * 8, 6, 3.5, a, 0, Math.PI * 2); ctx.fill();
    }
    ctx.fillStyle = crop.colour;
    ctx.beginPath(); ctx.arc(0, -30, 5, 0, Math.PI * 2); ctx.fill();
  } else if (crop.id === 'embertomato') {
    for (const [dx, dy] of [[-9, -26], [8, -30], [0, -22]]) {
      ctx.beginPath(); ctx.arc(dx, dy, 6, 0, Math.PI * 2); ctx.fill();
    }
    ctx.fillStyle = '#ff8a7a';
    ctx.beginPath(); ctx.arc(-11, -28, 2, 0, Math.PI * 2); ctx.arc(6, -32, 2, 0, Math.PI * 2); ctx.fill();
  } else if (crop.id === 'dewberry') {
    for (const [dx, dy] of [[-10, -24], [9, -28], [0, -20], [-3, -32]]) {
      ctx.beginPath(); ctx.arc(dx, dy, 5, 0, Math.PI * 2); ctx.fill();
    }
    ctx.fillStyle = '#c9a7ff';
    ctx.beginPath(); ctx.arc(-12, -26, 1.8, 0, Math.PI * 2); ctx.arc(7, -30, 1.8, 0, Math.PI * 2); ctx.fill();
  } else {
    ctx.beginPath(); ctx.ellipse(0, -14, 15, 12, 0, 0, Math.PI * 2); ctx.fill();
    ctx.fillStyle = '#ffe27a';
    ctx.beginPath(); ctx.ellipse(-4, -17, 6, 4.5, -0.3, 0, Math.PI * 2); ctx.fill();
    ctx.strokeStyle = '#8a5a00';
    ctx.lineWidth = 2;
    ctx.beginPath(); ctx.moveTo(0, -26); ctx.quadraticCurveTo(2, -32, 6, -33); ctx.stroke();
  }
}

/** The watering can, drawn at the cursor while the can is the selected tool. */
function drawWateringCan(ctx, x, y, size) {
  const s = size / 40;
  ctx.save();
  ctx.translate(x, y);
  ctx.scale(s, s);
  ctx.fillStyle = '#7fb3d5';
  ctx.strokeStyle = '#3f6d8a';
  ctx.lineWidth = 2;
  roundRect(ctx, -14, -12, 26, 20, 5);
  ctx.fill(); ctx.stroke();
  ctx.beginPath(); ctx.moveTo(12, -6); ctx.lineTo(24, 2); ctx.lineTo(24, 6); ctx.lineTo(12, 0); ctx.closePath(); ctx.fill(); ctx.stroke();
  ctx.fillStyle = '#5db7e8';
  ctx.fillRect(22, 2, 5, 4);
  ctx.beginPath(); ctx.moveTo(-14, -8); ctx.quadraticCurveTo(-24, -8, -24, 2); ctx.lineTo(-20, 2); ctx.quadraticCurveTo(-20, -4, -14, -4); ctx.closePath(); ctx.fill(); ctx.stroke();
  ctx.fillStyle = '#3f6d8a';
  ctx.fillRect(-8, -16, 14, 5);
  ctx.restore();
}

function drawDroplets(ctx, x, y, time) {
  ctx.fillStyle = 'rgba(93, 183, 232, 0.85)';
  for (let i = 0; i < 5; i += 1) {
    const t = ((time / 350 + i * 0.2) % 1);
    const dx = 18 + i * 5 + t * 6;
    const dy = 4 + t * 26;
    ctx.beginPath(); ctx.arc(x + dx, y + dy, 2.2, 0, Math.PI * 2); ctx.fill();
  }
}

export function createRenderer(canvas) {
  const ctx = canvas.getContext('2d');
  canvas.width = FIELD.width;
  canvas.height = FIELD.height;

  function drawTopbar(state) {
    const season = seasonOf(state.day);
    const weather = WEATHER[state.weather];
    ctx.fillStyle = PALETTE.topbar;
    ctx.fillRect(0, 0, FIELD.width, LAYOUT.topbar.h);
    text(ctx, 'EMBERBROOK ALLOTMENTS', 16, 26, 21, PALETTE.text, 'left', '700');
    text(ctx, 'a quiet garden game', 16, 45, 12, PALETTE.muted);
    text(ctx, `Day ${state.day}  ·  Year ${Math.floor((state.day - 1) / 28) + 1}`, 480, 26, 17, PALETTE.text, 'center', '700');
    text(ctx, `${season.name} ${weather.icon} ${weather.name}`, 480, 45, 13, season.colour, 'center');
    text(ctx, `🪙 ${state.coins} coins`, 1010, 27, 18, PALETTE.gold, 'right', '700');
    text(ctx, `earned ${state.earned}c`, 1010, 45, 12, PALETTE.muted, 'right');
    ctx.fillStyle = PALETTE.buttonHot;
    roundRect(ctx, LAYOUT.endDay.x, LAYOUT.endDay.y, LAYOUT.endDay.w, LAYOUT.endDay.h, 8);
    ctx.fill();
    text(ctx, 'End Day ⏾', LAYOUT.endDay.x + 66, LAYOUT.endDay.y + 24, 15, '#fff', 'center', '700');
  }

  /** Wrap a line into rows of at most `max` characters, breaking on spaces. */
  function wrapLine(line, max) {
    const words = line.split(' ');
    const rows = [''];
    for (const word of words) {
      const row = rows[rows.length - 1];
      if (row.length > 0 && row.length + 1 + word.length > max) rows.push(word);
      else rows[rows.length - 1] = row.length > 0 ? `${row} ${word}` : word;
    }
    return rows;
  }

  function drawCalendar(state) {
    const p = LAYOUT.calendar;
    ctx.fillStyle = PALETTE.panel;
    roundRect(ctx, p.x, p.y, p.w, p.h, 10);
    ctx.fill();
    ctx.strokeStyle = PALETTE.panelEdge;
    ctx.lineWidth = 1;
    ctx.stroke();
    text(ctx, 'SEASON CALENDAR', p.x + 14, p.y + 24, 14, PALETTE.text, 'left', '700');
    const season = seasonOf(state.day);
    const dayInSeason = seasonDayOf(state.day);
    let y = p.y + 40;
    for (const s of SEASONS) {
      const active = s.id === season.id;
      text(ctx, s.name.toUpperCase(), p.x + 14, y + 14, 12, active ? s.colour : PALETTE.muted, 'left', active ? '700' : '');
      for (let d = 0; d < DAYS_PER_SEASON; d += 1) {
        const cx = p.x + 92 + d * 13;
        const isToday = active && d + 1 === dayInSeason;
        const isPast = active && d + 1 < dayInSeason;
        ctx.fillStyle = isToday ? s.colour : isPast ? '#55663f' : '#3a4531';
        roundRect(ctx, cx, y + 2, 11, 14, 3);
        ctx.fill();
        if (isToday) {
          ctx.fillStyle = '#20261c';
          ctx.font = `700 9px ${FONT}`;
          ctx.textAlign = 'center';
          ctx.fillText(String(d + 1), cx + 5.5, y + 13);
        }
      }
      y += 26;
    }
    text(ctx, `${season.name} — day ${dayInSeason} of ${DAYS_PER_SEASON}`, p.x + 14, y + 12, 12, season.colour, 'left', '700');
    y += 30;
    ctx.fillStyle = '#3a4531';
    roundRect(ctx, p.x + 10, y, p.w - 20, 1, 1);
    ctx.fill();
    text(ctx, 'This season', p.x + 14, y + 22, 12, PALETTE.muted, 'left', '700');
    const lines = seasonHintLines(season).flatMap((line) => wrapLine(line, 27));
    lines.forEach((line, i) => text(ctx, line, p.x + 14, y + 42 + i * 18, 12, PALETTE.text));
    y += 42 + lines.length * 18 + 8;
    text(ctx, 'Weather today', p.x + 14, y + 14, 12, PALETTE.muted, 'left', '700');
    const w = WEATHER[state.weather];
    text(ctx, `${w.icon} ${w.name}`, p.x + 14, y + 36, 14, PALETTE.text, 'left', '700');
    text(ctx, weatherHint(state.weather), p.x + 14, y + 56, 12, PALETTE.muted);
    y += 78;
    text(ctx, 'Garden wisdom', p.x + 14, y + 14, 12, PALETTE.muted, 'left', '700');
    const wisdom = [
      'Watered soil grows; dry soil stalls.',
      'A ripe crop waits — but thirst kills.',
      'Plant for the season, sell at the peak.',
      'Hoe an empty bed to feed its soil.',
    ];
    wisdom.flatMap((line) => wrapLine(line, 27)).forEach((line, i) => text(ctx, '• ' + line, p.x + 14, y + 34 + i * 18, 11.5, PALETTE.text));
  }

  function seasonHintLines(season) {
    const favs = CROP_ORDER.filter((id) => CROPS[id].fav === season.id).map((id) => CROPS[id].name);
    const hates = CROP_ORDER.filter((id) => CROPS[id].hate === season.id).map((id) => CROPS[id].name);
    const lines = [`Thrives: ${favs.join(', ')}.`];
    if (season.id === 'winter') lines.push('Everything else sleeps in the cold.');
    else if (hates.length > 0) lines.push(`Struggles: ${hates.join(', ')}.`);
    else lines.push('Struggles: none — all grow.');
    return lines;
  }

  function weatherHint(weather) {
    if (weather === 'rain') return 'Rain soaks every bed for free.';
    if (weather === 'heatwave') return 'Beds dry fast — water twice.';
    if (weather === 'cloudy') return 'A mild day for growing.';
    return 'A bright day for growing.';
  }

  function drawBeds(state, ui, time) {
    const season = seasonOf(state.day);
    ctx.fillStyle = season.sky;
    roundRect(ctx, LAYOUT.beds.x - 8, LAYOUT.beds.y - 8, 824, 488, 12);
    ctx.fill();
    for (let index = 0; index < state.tiles.length; index += 1) {
      const tile = state.tiles[index];
      const r = bedRect(index);
      const wet = tile.moisture / 100;
      ctx.fillStyle = tile.withered ? '#4a3a28' : wet > 0.5 ? PALETTE.soilWet : PALETTE.soilDry;
      roundRect(ctx, r.x, r.y, r.w, r.h, 8);
      ctx.fill();
      ctx.strokeStyle = PALETTE.bedEdge;
      ctx.lineWidth = 2;
      ctx.stroke();
      if (isRipe(tile)) {
        ctx.strokeStyle = PALETTE.bedReady;
        ctx.lineWidth = 3;
        roundRect(ctx, r.x + 2, r.y + 2, r.w - 4, r.h - 4, 7);
        ctx.stroke();
      }
      if (ui.hoverTile === index) {
        ctx.strokeStyle = 'rgba(255,255,255,0.85)';
        ctx.lineWidth = 2;
        roundRect(ctx, r.x + 1, r.y + 1, r.w - 2, r.h - 2, 7);
        ctx.stroke();
      }
      // Soil furrows.
      ctx.strokeStyle = 'rgba(0,0,0,0.18)';
      ctx.lineWidth = 2;
      for (let f = 1; f <= 3; f += 1) {
        ctx.beginPath(); ctx.moveTo(r.x + 10, r.y + 18 + f * 22); ctx.lineTo(r.x + r.w - 10, r.y + 18 + f * 22); ctx.stroke();
      }
      if (tile.crop) {
        const crop = CROPS[tile.crop];
        if (tile.withered) {
          ctx.strokeStyle = '#8a7a5a';
          ctx.lineWidth = 3;
          ctx.beginPath(); ctx.moveTo(r.x + 58, r.y + 78); ctx.lineTo(r.x + 62, r.y + 48); ctx.stroke();
          ctx.beginPath(); ctx.moveTo(r.x + 70, r.y + 78); ctx.lineTo(r.x + 66, r.y + 52); ctx.stroke();
          text(ctx, 'withered — hoe it', r.x + 64, r.y + 100, 11, '#d8c9a8', 'center');
        } else {
          drawPlant(ctx, crop, growthStage(tile), r.x + r.w / 2, r.y + 78, 52);
          if (isRipe(tile)) text(ctx, 'RIPE!', r.x + r.w / 2, r.y + 22, 13, PALETTE.bedReady, 'center', '700');
          else text(ctx, crop.name, r.x + r.w / 2, r.y + 20, 11, 'rgba(244,239,226,0.9)', 'center');
        }
      } else {
        text(ctx, 'empty bed', r.x + r.w / 2, r.y + 56, 12, 'rgba(244,239,226,0.55)', 'center');
      }
      // Moisture bar (blue) and fertility dots (green) along the bottom of the bed.
      ctx.fillStyle = 'rgba(0,0,0,0.35)';
      roundRect(ctx, r.x + 8, r.y + r.h - 14, r.w - 16, 6, 3);
      ctx.fill();
      ctx.fillStyle = PALETTE.water;
      roundRect(ctx, r.x + 8, r.y + r.h - 14, (r.w - 16) * (tile.moisture / 100), 6, 3);
      ctx.fill();
      ctx.fillStyle = tile.fertility < 30 ? PALETTE.danger : '#7ec850';
      ctx.font = `11px ${FONT}`;
      ctx.textAlign = 'left';
      ctx.fillText(`♥ ${Math.round(tile.fertility)}%`, r.x + 8, r.y + r.h - 18);
      if (state.canWater > 0 && state.selectedTool === 'water' && ui.hoverTile === index && tile.moisture < 100) {
        drawDroplets(ctx, r.x + 20, r.y + 8, time);
      }
    }
  }

  function drawMarket(state) {
    const m = LAYOUT.market;
    ctx.fillStyle = PALETTE.panel;
    roundRect(ctx, m.x, m.y, m.w, m.h, 10);
    ctx.fill();
    ctx.strokeStyle = PALETTE.panelEdge;
    ctx.lineWidth = 1;
    ctx.stroke();
    text(ctx, 'MARKET STALL — today’s prices (sell from the basket →)', m.x + 14, m.y + 22, 13, PALETTE.text, 'left', '700');
    const chipW = 118;
    CROP_ORDER.forEach((id, i) => {
      const crop = CROPS[id];
      const x = m.x + 14 + i * chipW;
      const price = state.prices[id];
      const dir = price > crop.basePrice ? '▲' : price < crop.basePrice ? '▼' : '—';
      const colour = price > crop.basePrice ? '#8fd97a' : price < crop.basePrice ? '#e88a7a' : PALETTE.muted;
      ctx.fillStyle = '#242c1f';
      roundRect(ctx, x, m.y + 32, chipW - 8, 44, 7);
      ctx.fill();
      ctx.fillStyle = crop.colour;
      ctx.beginPath(); ctx.arc(x + 14, m.y + 54, 6, 0, Math.PI * 2); ctx.fill();
      text(ctx, crop.name, x + 26, m.y + 50, 11.5, PALETTE.text, 'left', '700');
      text(ctx, `${price}c ${dir}`, x + 26, m.y + 68, 12, colour, 'left');
    });
    ctx.fillStyle = PALETTE.button;
    roundRect(ctx, LAYOUT.sellAll.x, LAYOUT.sellAll.y, LAYOUT.sellAll.w, LAYOUT.sellAll.h, 7);
    ctx.fill();
    text(ctx, 'Sell all', LAYOUT.sellAll.x + 52, LAYOUT.sellAll.y + 20, 13, '#fff', 'center', '700');
  }

  function drawHints(state) {
    const h = LAYOUT.hints;
    ctx.fillStyle = PALETTE.panel;
    roundRect(ctx, h.x, h.y, h.w, h.h, 10);
    ctx.fill();
    const tool = TOOLS[state.selectedTool];
    const seed = CROPS[state.selectedSeed];
    text(ctx, `Tool: ${tool.name}  [${tool.key}]`, h.x + 14, h.y + 22, 13, PALETTE.text, 'left', '700');
    text(ctx, tool.blurb, h.x + 14, h.y + 42, 12, PALETTE.muted);
    text(ctx, `Seed pouch: ${seed.name} ×${state.seeds[seed.id]}  ·  Can: ${state.canWater}/10 splashes`, h.x + 14, h.y + 60, 12, PALETTE.muted);
    const lines = state.log.slice(0, 2);
    lines.forEach((line, i) => text(ctx, line, h.x + 420, h.y + 22 + i * 20, 12.5, i === 0 ? PALETTE.text : PALETTE.muted, 'left', i === 0 ? '700' : ''));
    text(ctx, 'Keys: 1-4 tools · 5-0 seeds · Space end day · H help', h.x + h.w - 14, h.y + 60, 11, PALETTE.muted, 'right');
  }

  function drawSide(state, ui) {
    const s = LAYOUT.side;
    // Tools.
    const t = LAYOUT.tools;
    ctx.fillStyle = PALETTE.panel;
    roundRect(ctx, t.x, t.y, t.w, t.h, 10);
    ctx.fill();
    ctx.strokeStyle = PALETTE.panelEdge;
    ctx.stroke();
    text(ctx, 'TOOLS', t.x + 14, t.y + 24, 14, PALETTE.text, 'left', '700');
    const toolIds = ['water', 'plant', 'harvest', 'hoe'];
    toolIds.forEach((id, i) => {
      const tool = TOOLS[id];
      const bx = t.x + 10 + i * 61;
      const by = t.y + 34;
      const selected = state.selectedTool === id;
      ctx.fillStyle = selected ? PALETTE.buttonHot : '#242c1f';
      roundRect(ctx, bx, by, 55, 62, 8);
      ctx.fill();
      if (selected) {
        ctx.strokeStyle = PALETTE.gold;
        ctx.lineWidth = 2;
        ctx.stroke();
      }
      drawToolIcon(ctx, id, bx + 27, by + 24);
      text(ctx, tool.name.split(' ')[0], bx + 27, by + 50, 10, PALETTE.text, 'center', '700');
      text(ctx, `[${tool.key}]`, bx + 27, by + 60 - 4, 9, PALETTE.muted, 'center');
    });
    text(ctx, TOOLS[state.selectedTool].blurb, t.x + 14, t.y + 118, 11.5, PALETTE.muted);
    if (state.selectedTool === 'water') text(ctx, `Can: ${state.canWater} splashes left today`, t.x + 14, t.y + 136, 11.5, PALETTE.water, 'left', '700');

    // Seed pouch.
    const p = LAYOUT.seeds;
    ctx.fillStyle = PALETTE.panel;
    roundRect(ctx, p.x, p.y, p.w, p.h, 10);
    ctx.fill();
    ctx.strokeStyle = PALETTE.panelEdge;
    ctx.stroke();
    text(ctx, 'SEED POUCH — click to plant with', p.x + 14, p.y + 24, 13, PALETTE.text, 'left', '700');
    CROP_ORDER.forEach((id, i) => {
      const crop = CROPS[id];
      const y = p.y + 36 + i * 32;
      const selected = state.selectedSeed === id;
      if (selected) {
        ctx.fillStyle = 'rgba(242, 201, 76, 0.15)';
        roundRect(ctx, p.x + 8, y - 4, p.w - 16, 28, 6);
        ctx.fill();
      }
      ctx.fillStyle = crop.colour;
      ctx.beginPath(); ctx.arc(p.x + 24, y + 10, 7, 0, Math.PI * 2); ctx.fill();
      text(ctx, crop.name, p.x + 38, y + 14, 12.5, PALETTE.text, 'left', selected ? '700' : '');
      text(ctx, `×${state.seeds[id]}`, p.x + 148, y + 14, 12.5, PALETTE.text, 'left');
      text(ctx, `buy ${crop.seedPrice}c`, p.x + p.w - 16, y + 14, 11.5, PALETTE.gold, 'right');
    });

    // Harvest basket.
    const b = LAYOUT.harvest;
    ctx.fillStyle = PALETTE.panel;
    roundRect(ctx, b.x, b.y, b.w, b.h, 10);
    ctx.fill();
    ctx.strokeStyle = PALETTE.panelEdge;
    ctx.stroke();
    text(ctx, 'HARVEST BASKET — click to sell', b.x + 14, b.y + 24, 13, PALETTE.text, 'left', '700');
    CROP_ORDER.forEach((id, i) => {
      const crop = CROPS[id];
      const y = b.y + 36 + i * 32;
      ctx.fillStyle = crop.colour;
      ctx.beginPath(); ctx.arc(b.x + 24, y + 10, 7, 0, Math.PI * 2); ctx.fill();
      text(ctx, crop.name, b.x + 38, y + 14, 12.5, PALETTE.text);
      text(ctx, `×${state.harvest[id]}`, b.x + 148, y + 14, 12.5, PALETTE.text, 'left');
      text(ctx, state.harvest[id] > 0 ? `sell ${state.prices[id]}c` : '—', b.x + b.w - 16, y + 14, 11.5, state.harvest[id] > 0 ? PALETTE.gold : PALETTE.muted, 'right');
    });
    const total = CROP_ORDER.reduce((sum, id) => sum + state.harvest[id], 0);
    text(ctx, `Basket: ${total} crops · ${state.harvested} picked all season`, b.x + 14, b.y + b.h - 14, 11.5, PALETTE.muted);
  }

  function drawToolIcon(ctx, id, cx, cy) {
    ctx.save();
    ctx.translate(cx, cy);
    if (id === 'water') {
      drawWateringCan(ctx, 0, 2, 30);
    } else if (id === 'plant') {
      ctx.strokeStyle = '#c9a06a';
      ctx.lineWidth = 3;
      ctx.beginPath(); ctx.moveTo(-8, 10); ctx.lineTo(6, -8); ctx.stroke();
      ctx.fillStyle = '#8a8f96';
      ctx.beginPath(); ctx.moveTo(6, -8); ctx.lineTo(12, -2); ctx.lineTo(8, 4); ctx.lineTo(2, -2); ctx.closePath(); ctx.fill();
    } else if (id === 'harvest') {
      ctx.strokeStyle = '#c9a06a';
      ctx.lineWidth = 2.5;
      ctx.beginPath(); ctx.arc(0, 2, 9, 0.15 * Math.PI, 0.85 * Math.PI); ctx.stroke();
      ctx.beginPath(); ctx.moveTo(-9, 2); ctx.lineTo(9, 2); ctx.stroke();
      ctx.fillStyle = '#e4572e';
      ctx.beginPath(); ctx.arc(-3, -4, 3, 0, Math.PI * 2); ctx.arc(4, -5, 3, 0, Math.PI * 2); ctx.fill();
    } else {
      ctx.strokeStyle = '#c9a06a';
      ctx.lineWidth = 3;
      ctx.beginPath(); ctx.moveTo(-10, 10); ctx.lineTo(8, -8); ctx.stroke();
      ctx.strokeStyle = '#8a8f96';
      ctx.lineWidth = 3.5;
      ctx.beginPath(); ctx.moveTo(8, -8); ctx.lineTo(13, -3); ctx.lineTo(10, 2); ctx.lineTo(4, -4); ctx.closePath(); ctx.stroke();
    }
    ctx.restore();
  }

  function drawCursorCan(state, ui) {
    if (ui.mouseX === null) return;
    if (state.selectedTool === 'water') {
      drawWateringCan(ctx, ui.mouseX, ui.mouseY - 6, 34);
      if (ui.hoverTile >= 0) {
        const r = bedRect(ui.hoverTile);
        ctx.fillStyle = 'rgba(93, 183, 232, 0.9)';
        ctx.font = `700 11px ${FONT}`;
        ctx.textAlign = 'center';
        ctx.fillText(state.canWater > 0 ? 'water' : 'empty!', r.x + r.w / 2, r.y - 6);
      }
      return;
    }
    // The other tools ride at the cursor too, so the hand always shows its work.
    if (state.selectedTool === 'plant' || state.selectedTool === 'harvest' || state.selectedTool === 'hoe') {
      ctx.save();
      ctx.translate(ui.mouseX, ui.mouseY - 8);
      ctx.scale(1.4, 1.4);
      drawToolIcon(ctx, state.selectedTool, 0, 0);
      ctx.restore();
    }
  }

  function drawHelp(state) {
    ctx.fillStyle = 'rgba(20, 24, 16, 0.88)';
    ctx.fillRect(0, 0, FIELD.width, FIELD.height);
    ctx.fillStyle = PALETTE.panel;
    roundRect(ctx, 340, 110, 600, 500, 12);
    ctx.fill();
    ctx.strokeStyle = PALETTE.panelEdge;
    ctx.stroke();
    text(ctx, 'How to play Emberbrook', 640, 150, 22, PALETTE.text, 'center', '700');
    const lines = [
      'You tend 24 beds through four seasons. Plant seeds,',
      'water them, harvest when ripe, and sell at the stall.',
      '',
      '• Watered soil grows; dry soil stalls; thirst kills.',
      '• Each crop loves one season and hates another.',
      '• Winter stops everything except Moonpetal.',
      '• Harvests feed the soil — hoe empty beds to enrich it.',
      '• Prices move every dawn: sell when the stall pays well.',
      '• Dewberry bushes fruit twice from a single plant.',
      '• Gold Pumpkins take 6 days but pay 55c and more.',
      '',
      'Mouse: click beds, tools, seeds and the basket.',
      'Keys: 1-4 tools · 5-0 choose a seed · Space ends the day.',
      'Press H or click anywhere to close this help.',
    ];
    lines.forEach((line, i) => text(ctx, line, 380, 190 + i * 26, 15, PALETTE.text));
  }

  /** Paint one frame. `ui` carries the pointer and the help overlay flag. */
  function draw(state, ui, time) {
    ctx.fillStyle = PALETTE.backdrop;
    ctx.fillRect(0, 0, FIELD.width, FIELD.height);
    drawTopbar(state);
    drawCalendar(state);
    drawBeds(state, ui, time);
    drawMarket(state);
    drawHints(state);
    drawSide(state, ui);
    drawCursorCan(state, ui);
    if (ui.showHelp) drawHelp(state);
  }

  return { draw };
}
