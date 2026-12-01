// Boot and the one loop for Sunpatch Garden: input is read every frame, the
// world changes only when the player acts or a day ends, and the renderer
// paints what is there. Three screens: title, play and game over.
//
// ?shot=cover|title|harvest|season (with &seed=N) stages that scene instead of
// running the loop, paints it twice and sets window.__shotReady for a screenshot.

import { CROPS, TOOL_HARVEST, TOOL_PLANT, TOOL_WATER, cropById } from './config.js';
import { createRandom } from './random.js';
import { createAudio } from './audio.js';
import { EVENT_OVER, createWorld } from './world.js';
import { ACTION_END_DAY, ACTION_MUTE, ACTION_RESTART, createInput } from './input.js';
import { SCREEN_OVER, SCREEN_PLAY, SCREEN_TITLE, createRenderer, plotRect } from './render.js';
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

function runShot(name) {
  const scene = stageShot(name, world);
  let painted = 0;
  function paint() {
    renderer.draw(world.state, scene.screen, scene.mouse, scene.hover, 0.016);
    painted += 1;
    if (painted < 2) requestAnimationFrame(paint);
    else window.__shotReady = true;
  }
  requestAnimationFrame(paint);
}

function runGame() {
  const input = createInput(canvas, (x, y) => renderer.toLogical(x, y));
  let screen = SCREEN_TITLE;
  let last = performance.now();

  function announce(message) {
    status.textContent = message;
  }

  function startGame() {
    audio.unlock();
    world.reset();
    screen = SCREEN_PLAY;
    announce('Playing. Plant a seed, water it, harvest it, sell it.');
  }

  function endGame() {
    screen = SCREEN_OVER;
    audio.win();
    announce(`The year is over. You earned ${world.state.earned} coins. Press R to plant a new year.`);
  }

  function endDay() {
    audio.day();
    if (world.endDay() & EVENT_OVER) endGame();
  }

  function applyClick(verb) {
    if (verb === 'none') return;
    if (verb === 'mute') {
      const muted = audio.toggleMute();
      world.state.message = muted ? 'Sound off. Press M to turn it back on.' : 'Sound on.';
      return;
    }
    if (verb === 'start') { startGame(); return; }
    if (verb === 'restart') { startGame(); return; }
    if (verb === 'end-day') { endDay(); return; }
    if (verb === 'sell') {
      if (world.sellBasket() > 0) audio.coin();
      else audio.error();
      return;
    }
    if (verb.startsWith('buy:')) {
      const cropId = verb.slice(4);
      const crop = cropById(cropId);
      if (world.buySeed(cropId)) {
        audio.coin();
        world.state.selectedSeed = cropId;
        world.state.tool = TOOL_PLANT;
      } else audio.error();
      return;
    }
    if (verb.startsWith('tool:')) {
      world.state.tool = verb.slice(5);
      audio.plant();
      return;
    }
    if (verb.startsWith('plot:')) {
      const [col, row] = verb.slice(5).split(',').map(Number);
      const plot = world.plotAt(col, row);
      const wasReady = plot && plot.crop && plot.ready;
      const result = world.useTool(col, row);
      if (result === 'plant') audio.plant();
      else if (result === 'water') {
        audio.water();
        const rect = plotRect(col, row);
        renderer.spawnDroplets(rect.x + rect.w / 2, rect.y + rect.h / 2);
      } else if (result === 'harvest') audio.harvest();
      else if (wasReady) audio.error();
      else if (result === 'none') audio.error();
    }
  }

  function applyKeys() {
    for (const key of input.takeKeys()) {
      if (screen !== SCREEN_PLAY) continue;
      const crop = CROPS.find((c) => c.key === key);
      if (crop) {
        world.state.selectedSeed = crop.id;
        world.state.tool = TOOL_PLANT;
        world.state.message = `${crop.name} selected — click a bed to plant it.`;
        continue;
      }
      if (key === 'w') { world.state.tool = TOOL_WATER; world.state.message = 'Watering can in hand — click a bed to water it.'; }
      else if (key === 'h') { world.state.tool = TOOL_HARVEST; world.state.message = 'Basket in hand — click a ripe crop to pick it.'; }
    }
  }

  function frame(now) {
    requestAnimationFrame(frame);
    const dt = Math.min((now - last) / 1000, 0.1);
    last = now;
    const actions = input.takeActions();
    if (actions & ACTION_MUTE) {
      const muted = audio.toggleMute();
      world.state.message = muted ? 'Sound off.' : 'Sound on.';
    }
    if (actions & ACTION_RESTART && screen === SCREEN_OVER) startGame();
    if (actions & ACTION_END_DAY) {
      if (screen === SCREEN_TITLE) startGame();
      else if (screen === SCREEN_PLAY) endDay();
    }
    applyKeys();
    applyClick(input.handleClick(world, screen, { title: SCREEN_TITLE, over: SCREEN_OVER }));
    renderer.draw(world.state, screen, input.mouse, input.hover, dt);
  }

  document.addEventListener('visibilitychange', () => {
    // A turn-based garden needs no pause; the day only ends when the player says so.
  });

  announce('Sunpatch Garden. Press Space or click Start to play.');
  requestAnimationFrame(frame);
}

if (shot) runShot(shot);
else runGame();
