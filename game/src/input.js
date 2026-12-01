// Mouse and keyboard for Sunpatch Garden. It turns clicks and keys into the
// verbs the world understands and tells the caller what happened, so the main
// loop can play the matching sound. Clicks are hit-tested against the same
// rectangles the renderer paints.

import { CROPS, GARDEN, TOOL_HARVEST, TOOL_PLANT, TOOL_WATER } from './config.js';
import {
  endDayRect, muteRect, plotRect, restartRect, seedCardRect, sellRect,
  startRect, toolRect,
} from './render.js';

export const ACTION_NONE = 0;
export const ACTION_END_DAY = 2;
export const ACTION_RESTART = 4;
export const ACTION_MUTE = 8;

function inside(rect, p) {
  return p.x >= rect.x && p.x < rect.x + rect.w && p.y >= rect.y && p.y < rect.y + rect.h;
}

export function createInput(canvas, toLogical) {
  let mouse = { x: 640, y: 360 };
  let hover = null;
  let pendingClick = null;
  let actions = ACTION_NONE;

  function updateMouse(clientX, clientY) {
    mouse = toLogical(clientX, clientY);
    const col = Math.floor((mouse.x - GARDEN.x) / (GARDEN.plot + GARDEN.gap));
    const row = Math.floor((mouse.y - GARDEN.y) / (GARDEN.plot + GARDEN.gap));
    if (col >= 0 && col < GARDEN.cols && row >= 0 && row < GARDEN.rows) {
      const r = plotRect(col, row);
      hover = inside(r, mouse) ? { col, row } : null;
    } else {
      hover = null;
    }
  }

  canvas.addEventListener('mousemove', (e) => updateMouse(e.clientX, e.clientY));
  canvas.addEventListener('mousedown', (e) => {
    updateMouse(e.clientX, e.clientY);
    pendingClick = { ...mouse };
  });
  window.addEventListener('keydown', (e) => {
    if (e.repeat) return;
    if (e.code === 'Space') { actions |= ACTION_END_DAY; e.preventDefault(); }
    else if (e.key === 'r' || e.key === 'R') actions |= ACTION_RESTART;
    else if (e.key === 'm' || e.key === 'M') actions |= ACTION_MUTE;
  });

  function takeActions() {
    const out = actions;
    actions = ACTION_NONE;
    return out;
  }

  /** Interpret one click against the current screen. Returns a verb string. */
  function handleClick(world, screen, screens) {
    if (!pendingClick) return 'none';
    const p = pendingClick;
    pendingClick = null;
    if (inside(muteRect(), p)) return 'mute';
    if (screen === screens.title) {
      if (inside(startRect(), p)) return 'start';
      return 'none';
    }
    if (screen === screens.over) {
      if (inside(restartRect(), p)) return 'restart';
      return 'none';
    }
    if (inside(endDayRect(), p)) return 'end-day';
    if (inside(sellRect(), p)) return 'sell';
    for (let i = 0; i < CROPS.length; i += 1) {
      if (inside(seedCardRect(i), p)) return `buy:${CROPS[i].id}`;
    }
    for (const tool of [TOOL_PLANT, TOOL_WATER, TOOL_HARVEST]) {
      if (inside(toolRect(tool), p)) return `tool:${tool}`;
    }
    if (hover) return `plot:${hover.col},${hover.row}`;
    return 'none';
  }

  const keyQueue = [];
  window.addEventListener('keydown', (e) => {
    if (e.repeat) return;
    keyQueue.push(e.key.toLowerCase());
  });

  function takeKeys() {
    return keyQueue.splice(0, keyQueue.length);
  }

  return {
    get mouse() { return mouse; },
    get hover() { return hover; },
    takeActions, handleClick, takeKeys,
  };
}
