// Everything the eye sees, painted on one canvas in a fixed 1280x720 logical
// space that scales to the window. The garden beds are the hero: the panels
// frame them, never crowd them. All art is drawn with canvas paths — no images,
// no fonts loaded from anywhere. Hit regions live here too, so input clicks
// land exactly where the paint is.

import {
  CROPS, DAYS_PER_SEASON, GARDEN, GOAL_COINS, TOOL_HARVEST, TOOL_PLANT, TOOL_WATER,
  VIEW, YEAR_DAYS, cropById, seasonOfDay,
} from './config.js';

export const SCREEN_TITLE = 'title';
export const SCREEN_PLAY = 'play';
export const SCREEN_OVER = 'over';

const FONT = `'Trebuchet MS', Verdana, sans-serif`;

const PANEL = { x: 12, y: 72, w: 202, h: 588 };
const RIGHT = { x: 992, y: 72, w: 276, h: 588 };
const TOPBAR = { x: 0, y: 0, w: VIEW.width, h: 60 };
const BOTTOM = { y: 664, h: 48 };

function roundRect(ctx, x, y, w, h, r) {
  ctx.beginPath();
  ctx.moveTo(x + r, y);
  ctx.arcTo(x + w, y, x + w, y + h, r);
  ctx.arcTo(x + w, y + h, x, y + h, r);
  ctx.arcTo(x, y + h, x, y, r);
  ctx.arcTo(x, y, x + w, y, r);
  ctx.closePath();
}

function text(ctx, str, x, y, size, color, weight = 'bold', align = 'left') {
  ctx.fillStyle = color;
  ctx.font = `${weight} ${size}px ${FONT}`;
  ctx.textAlign = align;
  ctx.textBaseline = 'middle';
  ctx.fillText(str, x, y);
}

function circle(ctx, x, y, r, color) {
  ctx.fillStyle = color;
  ctx.beginPath();
  ctx.arc(x, y, r, 0, Math.PI * 2);
  ctx.fill();
}

function ellipse(ctx, x, y, rx, ry, color) {
  ctx.fillStyle = color;
  ctx.beginPath();
  ctx.ellipse(x, y, rx, ry, 0, 0, Math.PI * 2);
  ctx.fill();
}

export function plotRect(col, row) {
  return {
    x: GARDEN.x + col * (GARDEN.plot + GARDEN.gap),
    y: GARDEN.y + row * (GARDEN.plot + GARDEN.gap),
    w: GARDEN.plot,
    h: GARDEN.plot,
  };
}

export function seedCardRect(i) {
  return { x: PANEL.x + 8, y: 128 + i * 88, w: PANEL.w - 16, h: 80 };
}

export function toolRect(tool) {
  const order = [TOOL_PLANT, TOOL_WATER, TOOL_HARVEST];
  const i = order.indexOf(tool);
  return { x: PANEL.x + 8, y: 500 + i * 48, w: PANEL.w - 16, h: 40 };
}

export function endDayRect() {
  return { x: VIEW.width - 216, y: BOTTOM.y + 4, w: 200, h: 40 };
}

export function sellRect() {
  return { x: RIGHT.x + 12, y: 490, w: RIGHT.w - 24, h: 36 };
}

export function muteRect() {
  return { x: VIEW.width - 56, y: 12, w: 40, h: 36 };
}

export function startRect() {
  return { x: VIEW.width / 2 - 150, y: 470, w: 300, h: 56 };
}

export function restartRect() {
  return startRect();
}

export function createRenderer(canvas) {
  const ctx = canvas.getContext('2d');
  let scale = 1;
  let offsetX = 0;
  let offsetY = 0;
  let droplets = [];
  let sparkles = [];
  let time = 0;

  function resize() {
    const w = window.innerWidth;
    const h = window.innerHeight;
    canvas.width = Math.floor(w * window.devicePixelRatio);
    canvas.height = Math.floor(h * window.devicePixelRatio);
    canvas.style.width = `${w}px`;
    canvas.style.height = `${h}px`;
    scale = Math.min(w / VIEW.width, h / VIEW.height);
    offsetX = (w - VIEW.width * scale) / 2;
    offsetY = (h - VIEW.height * scale) / 2;
  }

  function toLogical(clientX, clientY) {
    return { x: (clientX - offsetX) / scale, y: (clientY - offsetY) / scale };
  }

  function beginFrame() {
    ctx.setTransform(window.devicePixelRatio, 0, 0, window.devicePixelRatio, 0, 0);
    ctx.fillStyle = '#2c4a2e';
    ctx.fillRect(0, 0, window.innerWidth, window.innerHeight);
    ctx.setTransform(window.devicePixelRatio * scale, 0, 0, window.devicePixelRatio * scale, window.devicePixelRatio * offsetX, window.devicePixelRatio * offsetY);
  }

  function spawnDroplets(x, y) {
    for (let i = 0; i < 14; i += 1) {
      droplets.push({ x: x + (Math.random() - 0.5) * 60, y: y - 10, vy: 120 + Math.random() * 90, life: 0.5 });
    }
  }

  function spawnSparkle(x, y) {
    sparkles.push({ x, y, life: 0.7, max: 0.7 });
  }

  // ---- crop art: one recognisable plant per crop, per growth stage ----

  function drawCrop(crop, growth, ready, cx, cy, size) {
    const s = size / 100;
    const stage = ready ? 4 : growth < 0.12 ? 0 : growth < 0.38 ? 1 : growth < 0.75 ? 2 : 3;
    const bob = Math.sin(time * 2 + cx) * 1.5;
    if (stage === 0) {
      // Seeds: three dots tucked in the soil.
      circle(ctx, cx - 14 * s, cy + 8 * s, 3.5 * s, '#e8d8a8');
      circle(ctx, cx + 2 * s, cy + 12 * s, 3.5 * s, '#e8d8a8');
      circle(ctx, cx + 16 * s, cy + 6 * s, 3.5 * s, '#e8d8a8');
      return;
    }
    // Stem + leaves, bigger every stage.
    const h = (stage === 1 ? 18 : stage === 2 ? 30 : 42) * s;
    ctx.strokeStyle = crop.leaf;
    ctx.lineWidth = 4 * s;
    ctx.beginPath();
    ctx.moveTo(cx, cy + 14 * s);
    ctx.quadraticCurveTo(cx + bob, cy + 14 * s - h / 2, cx + bob, cy + 14 * s - h);
    ctx.stroke();
    const leafR = (stage === 1 ? 9 : stage === 2 ? 13 : 17) * s;
    ellipse(ctx, cx - leafR * 0.8 + bob, cy + 2 * s - h * 0.4, leafR, leafR * 0.55, crop.leaf);
    ellipse(ctx, cx + leafR * 0.8 + bob, cy - 2 * s - h * 0.55, leafR, leafR * 0.55, crop.leaf);
    if (stage >= 2) {
      ellipse(ctx, cx + bob, cy + 8 * s - h * 0.75, leafR * 0.9, leafR * 0.5, crop.leaf);
    }
    if (stage >= 2) drawFruit(crop, cx + bob, cy, s, stage, ready);
    if (ready) {
      // Ripe: a gold ring and a bobbing "!" so the eye finds it at once.
      ctx.strokeStyle = '#ffd94d';
      ctx.lineWidth = 3;
      ctx.beginPath();
      ctx.arc(cx, cy, 46 * s, 0, Math.PI * 2);
      ctx.stroke();
      circle(ctx, cx + 34 * s, cy - 34 * s + Math.sin(time * 4) * 3, 11 * s, '#ffd94d');
      text(ctx, '!', cx + 34 * s, cy - 35 * s + Math.sin(time * 4) * 3, 18, '#7a4d00', 'bold', 'center');
    }
  }

  function drawFruit(crop, cx, cy, s, stage, ready) {
    const n = stage >= 3 ? 3 : 1;
    const spots = [[-16, 6], [14, 10], [2, -8]];
    for (let i = 0; i < n; i += 1) {
      const [dx, dy] = spots[i];
      const fx = cx + dx * s;
      const fy = cy + dy * s;
      if (crop.id === 'carrot') {
        // Orange shoulders poking out of the soil.
        ellipse(ctx, fx, cy + 22 * s, 7 * s, 5 * s, crop.fruit);
      } else if (crop.id === 'pumpkin') {
        circle(ctx, fx, fy + 8 * s, (ready ? 15 : 11) * s, crop.fruit);
        ctx.strokeStyle = '#d96f00';
        ctx.lineWidth = 2 * s;
        ctx.beginPath();
        ctx.moveTo(fx, fy + 8 * s - 12 * s);
        ctx.quadraticCurveTo(fx + 4 * s, fy - 2 * s, fx, fy + 8 * s + 10 * s);
        ctx.stroke();
      } else {
        circle(ctx, fx, fy, (crop.id === 'berry' ? 6 : 8) * s, crop.fruit);
        circle(ctx, fx - 2 * s, fy - 2 * s, 2.5 * s, 'rgba(255,255,255,0.55)');
      }
    }
  }

  // ---- panels ----

  function drawTopBar(state, muted) {
    const season = seasonOfDay(state.day);
    ctx.fillStyle = '#3a2c1c';
    ctx.fillRect(TOPBAR.x, TOPBAR.y, TOPBAR.w, TOPBAR.h);
    text(ctx, '☀ SUNPATCH GARDEN', 20, 30, 26, '#ffe9a8');
    // Coins
    circle(ctx, 330, 30, 13, '#ffd94d');
    ctx.strokeStyle = '#b8860b';
    ctx.lineWidth = 2;
    ctx.beginPath(); ctx.arc(330, 30, 13, 0, Math.PI * 2); ctx.stroke();
    text(ctx, '$', 330, 31, 16, '#7a4d00', 'bold', 'center');
    text(ctx, `${state.coins} coins`, 350, 30, 20, '#ffffff');
    text(ctx, `Day ${state.day} / ${YEAR_DAYS}`, 520, 30, 20, '#ffffff');
    // Season badge
    roundRect(ctx, 660, 12, 150, 36, 18);
    ctx.fillStyle = season.color;
    ctx.fill();
    text(ctx, `${season.name}`, 735, 31, 19, '#ffffff', 'bold', 'center');
    // Weather
    const wIcon = state.weather === 'rain' ? '🌧' : state.weather === 'cloudy' ? '⛅' : '☀️';
    text(ctx, `${wIcon} ${state.weather === 'rain' ? 'Rain' : state.weather === 'cloudy' ? 'Cloudy' : 'Sunny'}`, 840, 30, 18, '#ffffff');
    // Mute
    const m = muteRect();
    roundRect(ctx, m.x, m.y, m.w, m.h, 8);
    ctx.fillStyle = '#5a4632';
    ctx.fill();
    text(ctx, muted ? '🔇' : '🔊', m.x + m.w / 2, m.y + m.h / 2 + 1, 18, '#fff', 'bold', 'center');
  }

  function drawSeedPanel(state) {
    roundRect(ctx, PANEL.x, PANEL.y, PANEL.w, PANEL.h, 14);
    ctx.fillStyle = 'rgba(255, 248, 230, 0.96)';
    ctx.fill();
    text(ctx, 'SEED SHELF', PANEL.x + 14, 92, 17, '#4a3220');
    text(ctx, 'Click a card to buy one seed', PANEL.x + 14, 110, 11, '#7a6a55');
    for (let i = 0; i < CROPS.length; i += 1) {
      const crop = CROPS[i];
      const r = seedCardRect(i);
      const selected = state.selectedSeed === crop.id && state.tool === TOOL_PLANT;
      roundRect(ctx, r.x, r.y, r.w, r.h, 10);
      ctx.fillStyle = selected ? '#ffe9a8' : '#ffffff';
      ctx.fill();
      ctx.strokeStyle = selected ? '#e2701d' : '#d8c8a8';
      ctx.lineWidth = selected ? 3 : 1.5;
      ctx.stroke();
      // Mini plant icon
      drawCrop(crop, 1, false, r.x + 22, r.y + 34, 44);
      text(ctx, `${crop.key}  ${crop.name}`, r.x + 46, r.y + 18, 16, '#3a2c1c');
      text(ctx, crop.blurb, r.x + 46, r.y + 38, 12, '#7a6a55');
      text(ctx, `🌱 x${state.seeds[crop.id] ?? 0} · $${crop.price} · ${crop.days}d · → $${crop.sell}`, r.x + 46, r.y + 60, 11, '#4a3220');
      if (seasonOfDay(state.day).id === crop.blocked) {
        text(ctx, '✖ no grow in ' + seasonOfDay(state.day).name, r.x + 46, r.y + 74, 11, '#c0392b');
      } else if (seasonOfDay(state.day).id === crop.best) {
        text(ctx, '★ grows faster now', r.x + 46, r.y + 74, 11, '#2e7d32');
      }
    }
    // Tools
    text(ctx, '🛠 TOOLS', PANEL.x + 14, 486, 17, '#4a3220');
    const tools = [
      [TOOL_PLANT, '🌱 Plant  (1-4)'],
      [TOOL_WATER, '💧 Water can  (W)'],
      [TOOL_HARVEST, '🧺 Harvest  (H)'],
    ];
    for (const [tool, label] of tools) {
      const r = toolRect(tool);
      const active = state.tool === tool;
      roundRect(ctx, r.x, r.y, r.w, r.h, 9);
      ctx.fillStyle = active ? '#7ec850' : '#efe6d0';
      ctx.fill();
      ctx.strokeStyle = active ? '#2e7d32' : '#cbb98f';
      ctx.lineWidth = active ? 2.5 : 1;
      ctx.stroke();
      text(ctx, label, r.x + r.w / 2, r.y + r.h / 2, 15, active ? '#ffffff' : '#4a3220', 'bold', 'center');
    }
  }

  function drawCalendar(state) {
    const x = RIGHT.x + 12;
    text(ctx, '📅 SEASON CALENDAR', x, RIGHT.y + 22, 16, '#4a3220');
    const seasons = ['Spring', 'Summer', 'Autumn', 'Winter'];
    const colors = ['#7ec850', '#f2b705', '#e2701d', '#6fa8dc'];
    for (let s = 0; s < 4; s += 1) {
      const y = RIGHT.y + 44 + s * 44;
      text(ctx, seasons[s], x, y + 8, 13, '#4a3220');
      for (let d = 0; d < DAYS_PER_SEASON; d += 1) {
        const dayNo = s * DAYS_PER_SEASON + d + 1;
        const cx = x + 62 + d * 26;
        const cy = y + 8;
        const past = dayNo < state.day;
        const current = dayNo === state.day;
        circle(ctx, cx, cy, 10, past ? colors[s] : '#e8e0cc');
        if (current) {
          ctx.strokeStyle = '#c0392b';
          ctx.lineWidth = 3;
          ctx.beginPath(); ctx.arc(cx, cy, 13, 0, Math.PI * 2); ctx.stroke();
        }
        if (past) text(ctx, '✓', cx, cy + 1, 11, '#fff', 'bold', 'center');
      }
    }
    text(ctx, 'Year ends after Day 28 —', x, RIGHT.y + 230, 11, '#7a6a55');
    text(ctx, 'then the harvest is scored.', x, RIGHT.y + 246, 11, '#7a6a55');
  }

  function drawBasket(state) {
    const x = RIGHT.x + 12;
    const y0 = RIGHT.y + 266;
    text(ctx, '🧺 HARVEST BASKET', x, y0, 16, '#4a3220');
    let total = 0;
    for (let i = 0; i < CROPS.length; i += 1) {
      const crop = CROPS[i];
      const n = state.basket[crop.id] ?? 0;
      total += n * crop.sell;
      const y = y0 + 26 + i * 26;
      circle(ctx, x + 8, y, 7, crop.fruit);
      text(ctx, `${crop.name}`, x + 24, y, 14, '#3a2c1c');
      text(ctx, `x${n}  =  $${n * crop.sell}`, x + 150, y, 14, '#4a3220', 'bold', 'right');
    }
    text(ctx, `Basket value: $${total}`, x, y0 + 140, 15, '#2e7d32');
    const r = sellRect();
    roundRect(ctx, r.x, r.y, r.w, r.h, 9);
    ctx.fillStyle = total > 0 ? '#2e9e4f' : '#b9b09a';
    ctx.fill();
    text(ctx, total > 0 ? `SELL ALL  (+$${total})` : 'SELL ALL', r.x + r.w / 2, r.y + r.h / 2, 15, '#fff', 'bold', 'center');
    // Goal
    const gy = y0 + 196;
    text(ctx, `🏆 GOAL: earn $${GOAL_COINS} by Day ${YEAR_DAYS}`, x, gy, 14, '#4a3220');
    roundRect(ctx, x, gy + 14, RIGHT.w - 24, 16, 8);
    ctx.fillStyle = '#e8e0cc';
    ctx.fill();
    const frac = Math.min(1, state.earned / GOAL_COINS);
    if (frac > 0) {
      roundRect(ctx, x, gy + 14, (RIGHT.w - 24) * frac, 16, 8);
      ctx.fillStyle = '#f2b705';
      ctx.fill();
    }
    text(ctx, `$${state.earned} / $${GOAL_COINS} earned`, x, gy + 44, 13, '#4a3220');
    text(ctx, `🌱 planted ${state.planted}   💧 watered ${state.watered}   🧺 picked ${state.harvested}`, x, gy + 66, 12, '#7a6a55');
  }

  function drawRightPanel(state) {
    roundRect(ctx, RIGHT.x, RIGHT.y, RIGHT.w, RIGHT.h, 14);
    ctx.fillStyle = 'rgba(255, 248, 230, 0.96)';
    ctx.fill();
    drawCalendar(state);
    drawBasket(state);
  }

  function drawGarden(state, hover) {
    const season = seasonOfDay(state.day);
    // Dark pill behind the header so it reads on any season's sky.
    roundRect(ctx, GARDEN.x - 8, GARDEN.y - 30, 620, 26, 13);
    ctx.fillStyle = 'rgba(30, 45, 25, 0.55)';
    ctx.fill();
    text(ctx, '🌻 YOUR GARDEN', GARDEN.x, GARDEN.y - 16, 18, '#ffffff');
    text(ctx, `${season.name} • ${state.weather === 'rain' ? 'Rain waters every bed' : state.weather === 'cloudy' ? 'Cloudy — soil dries slowly' : 'Sunny — soil dries fast'}`, GARDEN.x + 220, GARDEN.y - 16, 13, '#eaf7dc');
    for (let row = 0; row < GARDEN.rows; row += 1) {
      for (let col = 0; col < GARDEN.cols; col += 1) {
        const plot = state.plots[row * GARDEN.cols + col];
        const r = plotRect(col, row);
        const isHover = hover && hover.col === col && hover.row === row;
        // Bed frame
        roundRect(ctx, r.x - 3, r.y - 3, r.w + 6, r.h + 6, 12);
        ctx.fillStyle = '#5d3a1e';
        ctx.fill();
        // Soil: darker when watered.
        roundRect(ctx, r.x, r.y, r.w, r.h, 9);
        const wet = plot.water > 0;
        ctx.fillStyle = wet ? '#5a3a22' : season.soil;
        ctx.fill();
        // Soil furrows
        ctx.strokeStyle = 'rgba(0,0,0,0.15)';
        ctx.lineWidth = 2;
        for (let f = 1; f < 4; f += 1) {
          ctx.beginPath();
          ctx.moveTo(r.x + 10, r.y + (r.h / 4) * f);
          ctx.lineTo(r.x + r.w - 10, r.y + (r.h / 4) * f);
          ctx.stroke();
        }
        if (isHover) {
          ctx.strokeStyle = '#ffd94d';
          ctx.lineWidth = 3;
          roundRect(ctx, r.x, r.y, r.w, r.h, 9);
          ctx.stroke();
        }
        if (plot.crop) {
          const crop = cropById(plot.crop);
          drawCrop(crop, plot.growth, plot.ready, r.x + r.w / 2, r.y + r.h / 2 - 4, 96);
          // Water bar under the plant
          const barW = 72;
          const bx = r.x + (r.w - barW) / 2;
          const by = r.y + r.h - 16;
          roundRect(ctx, bx, by, barW, 7, 3);
          ctx.fillStyle = 'rgba(0,0,0,0.35)';
          ctx.fill();
          if (plot.water > 0) {
            roundRect(ctx, bx, by, barW * (plot.water / 100), 7, 3);
            ctx.fillStyle = '#4db2ff';
            ctx.fill();
          }
          if (plot.ready) spawnSparkle(r.x + r.w / 2 + 20, r.y + 16);
        } else {
          text(ctx, '+', r.x + r.w / 2, r.y + r.h / 2, 30, 'rgba(255,255,255,0.35)', 'bold', 'center');
        }
      }
    }
    // Droplets
    for (const d of droplets) {
      ctx.strokeStyle = 'rgba(120,190,255,0.9)';
      ctx.lineWidth = 2;
      ctx.beginPath();
      ctx.moveTo(d.x, d.y);
      ctx.lineTo(d.x - 3, d.y + 9);
      ctx.stroke();
    }
    // Sparkles
    for (const s of sparkles) {
      const a = s.life / s.max;
      ctx.strokeStyle = `rgba(255, 217, 77, ${a})`;
      ctx.lineWidth = 2;
      const r = 4 + (1 - a) * 5;
      ctx.beginPath();
      ctx.moveTo(s.x - r, s.y); ctx.lineTo(s.x + r, s.y);
      ctx.moveTo(s.x, s.y - r); ctx.lineTo(s.x, s.y + r);
      ctx.stroke();
    }
  }

  function drawBottomBar(state) {
    ctx.fillStyle = '#3a2c1c';
    ctx.fillRect(0, BOTTOM.y, VIEW.width, BOTTOM.h);
    const color = state.messageKind === 'warn' ? '#ffb84d' : state.messageKind === 'good' ? '#9be15d' : '#ffe9a8';
    text(ctx, state.message, 16, BOTTOM.y + BOTTOM.h / 2, 15, color);
    const r = endDayRect();
    roundRect(ctx, r.x, r.y, r.w, r.h, 10);
    ctx.fillStyle = state.over ? '#8a7a5a' : '#e2701d';
    ctx.fill();
    text(ctx, state.over ? 'YEAR OVER' : '🌙 END DAY  (Space)', r.x + r.w / 2, r.y + r.h / 2, 16, '#fff', 'bold', 'center');
  }

  function drawWateringCan(x, y) {
    // A watering can held at the cursor, tilted, spout pointing down-left.
    ctx.save();
    ctx.translate(x, y);
    ctx.rotate(-0.15);
    // Body
    ctx.fillStyle = '#3f8f4f';
    roundRect(ctx, -6, -14, 34, 26, 7);
    ctx.fill();
    ctx.strokeStyle = '#2e6b3a';
    ctx.lineWidth = 2;
    ctx.stroke();
    // Spout
    ctx.strokeStyle = '#3f8f4f';
    ctx.lineWidth = 7;
    ctx.beginPath();
    ctx.moveTo(-4, -2);
    ctx.quadraticCurveTo(-26, 2, -34, 14);
    ctx.stroke();
    circle(ctx, -35, 15, 6, '#6fb37e');
    // Handle
    ctx.strokeStyle = '#2e6b3a';
    ctx.lineWidth = 4;
    ctx.beginPath();
    ctx.arc(30, -2, 11, -Math.PI / 2, Math.PI / 2);
    ctx.stroke();
    ctx.restore();
    // Falling drops from the rose
    for (let i = 0; i < 3; i += 1) {
      const dy = ((time * 90 + i * 14) % 34);
      circle(ctx, x - 35 + Math.sin(time * 3 + i) * 3, y + 20 + dy, 2.5, 'rgba(120,190,255,0.95)');
    }
  }

  function drawCursor(state, mouse) {
    if (!mouse) return;
    if (state.tool === TOOL_WATER) {
      drawWateringCan(mouse.x, mouse.y);
    } else if (state.tool === TOOL_HARVEST) {
      ctx.fillStyle = '#8a5a33';
      roundRect(ctx, mouse.x - 16, mouse.y - 10, 32, 20, 5);
      ctx.fill();
      ctx.strokeStyle = '#5d3a1e';
      ctx.lineWidth = 2;
      ctx.beginPath();
      ctx.arc(mouse.x, mouse.y - 10, 10, Math.PI, 0);
      ctx.stroke();
      text(ctx, '🧺', mouse.x, mouse.y, 16, '#fff', 'bold', 'center');
    } else {
      // Seed packet in hand.
      ctx.save();
      ctx.translate(mouse.x, mouse.y);
      ctx.rotate(0.12);
      roundRect(ctx, -13, -16, 26, 32, 4);
      ctx.fillStyle = '#fff8e6';
      ctx.fill();
      ctx.strokeStyle = '#c0392b';
      ctx.lineWidth = 2;
      ctx.stroke();
      const crop = cropById(state.selectedSeed);
      drawCrop(crop, 1, false, 0, 4, 26);
      ctx.restore();
    }
  }

  function drawTitle(state) {
    ctx.fillStyle = 'rgba(20, 40, 20, 0.72)';
    ctx.fillRect(0, 0, VIEW.width, VIEW.height);
    text(ctx, '☀', VIEW.width / 2, 150, 70, '#ffd94d', 'bold', 'center');
    text(ctx, 'SUNPATCH GARDEN', VIEW.width / 2, 220, 56, '#ffe9a8', 'bold', 'center');
    text(ctx, 'Plant it. Water it. Pick it. Beat the seasons.', VIEW.width / 2, 272, 22, '#ffffff', 'bold', 'center');
    text(ctx, 'Four seasons, 28 days, one garden.', 595, 304, 16, '#d8e8c8');
    text(ctx, 'Earn $120 from your harvest before winter ends.', 595, 328, 16, '#d8e8c8');
    const r = startRect();
    roundRect(ctx, r.x, r.y, r.w, r.h, 14);
    ctx.fillStyle = '#e2701d';
    ctx.fill();
    text(ctx, '▶  START GARDENING', r.x + r.w / 2, r.y + r.h / 2, 22, '#fff', 'bold', 'center');
    text(ctx, '1-4 pick a seed  •  W watering can  •  H basket  •  Click a bed to plant, water or pick', VIEW.width / 2, 560, 15, '#ffffff', 'bold', 'center');
    text(ctx, 'Space ends the day  •  M mutes the sound  •  R restarts', VIEW.width / 2, 586, 15, '#ffffff', 'bold', 'center');
  }

  function rankTitle(earned) {
    if (earned >= 200) return 'Legendary Gardener';
    if (earned >= GOAL_COINS) return 'Master Gardener';
    if (earned >= 60) return 'Fine Gardener';
    if (earned >= 30) return 'Sprouting Gardener';
    return 'First-Season Gardener';
  }

  function drawOver(state) {
    ctx.fillStyle = 'rgba(20, 30, 20, 0.78)';
    ctx.fillRect(0, 0, VIEW.width, VIEW.height);
    text(ctx, '🌻 THE YEAR IS OVER', VIEW.width / 2, 170, 44, '#ffe9a8', 'bold', 'center');
    text(ctx, rankTitle(state.earned), VIEW.width / 2, 226, 30, '#9be15d', 'bold', 'center');
    text(ctx, `You earned $${state.earned} from your harvest  •  planted ${state.planted}  •  watered ${state.watered}  •  picked ${state.harvested}`, VIEW.width / 2, 282, 19, '#ffffff', 'bold', 'center');
    text(ctx, state.earned >= GOAL_COINS
      ? `Goal reached — $${GOAL_COINS} earned! The garden thanks you.`
      : `Goal was $${GOAL_COINS} — plant faster crops next year and sell often!`, VIEW.width / 2, 318, 17, '#ffe9a8');
    text(ctx, `Coins left in your pocket: ${state.coins}`, VIEW.width / 2, 352, 17, '#ffffff');
    const r = restartRect();
    roundRect(ctx, r.x, r.y, r.w, r.h, 14);
    ctx.fillStyle = '#2e9e4f';
    ctx.fill();
    text(ctx, '↻  PLANT A NEW YEAR  (R)', r.x + r.w / 2, r.y + r.h / 2, 20, '#fff', 'bold', 'center');
  }

  function drawBackground(state, dt) {
    time += dt;
    const season = seasonOfDay(state.day);
    // Sky and grass wash, tinted by the season.
    const grad = ctx.createLinearGradient(0, 0, 0, VIEW.height);
    grad.addColorStop(0, season.sky);
    grad.addColorStop(0.45, season.light);
    grad.addColorStop(0.451, '#6fae4e');
    grad.addColorStop(1, '#4e8a3a');
    ctx.fillStyle = grad;
    ctx.fillRect(0, 0, VIEW.width, VIEW.height);
    // Soft sun and drifting clouds.
    circle(ctx, 1180, 90, 34, 'rgba(255, 240, 170, 0.9)');
    const cloudX = (time * 6) % (VIEW.width + 300) - 150;
    ellipse(ctx, cloudX, 70, 60, 16, 'rgba(255,255,255,0.75)');
    ellipse(ctx, cloudX + 40, 78, 44, 13, 'rgba(255,255,255,0.75)');
    if (season.id === 'winter') {
      // Gentle snow over the garden.
      for (let i = 0; i < 40; i += 1) {
        const sx = (i * 173 + time * 12) % VIEW.width;
        const sy = (i * 97 + time * 30) % VIEW.height;
        circle(ctx, sx, sy, 2, 'rgba(255,255,255,0.85)');
      }
    }
    // Update particles.
    droplets = droplets.filter((d) => (d.life -= dt) > 0);
    for (const d of droplets) d.y += d.vy * dt;
    sparkles = sparkles.filter((s) => (s.life -= dt) > 0);
  }

  function draw(state, screen, mouse, hover, dt = 0.016) {
    resize();
    beginFrame();
    drawBackground(state, dt);
    drawTopBar(state, false);
    drawSeedPanel(state);
    drawRightPanel(state);
    drawGarden(state, hover);
    drawBottomBar(state);
    if (screen === SCREEN_TITLE) drawTitle(state);
    else if (screen === SCREEN_OVER) drawOver(state);
    if (screen !== SCREEN_OVER) drawCursor(state, mouse);
  }

  return { draw, resize, toLogical, spawnDroplets };
}
