// The staged scenes behind ?shot=cover|title|harvest|season. Each one plays
// the real rules forward from a fresh world with a fixed script of planting,
// watering and ending days, so the frame is what a real game looks like and the
// same seed always gives the same frame. The cover keeps the watering can in
// hand over a half-grown garden; harvest shows ripe crops; season shows winter.

import { TOOL_WATER, cropById } from './config.js';
import { SCREEN_OVER, SCREEN_PLAY, SCREEN_TITLE } from './render.js';

// [col, row, cropId] plantings that make a lively mixed garden.
const COVER_PLANTING = [
  [0, 0, 'carrot'], [1, 0, 'tomato'], [2, 0, 'berry'], [3, 0, 'pumpkin'],
  [4, 0, 'carrot'], [5, 0, 'tomato'],
  [0, 1, 'pumpkin'], [1, 1, 'carrot'], [2, 1, 'tomato'], [3, 1, 'berry'],
  [4, 1, 'pumpkin'], [5, 1, 'carrot'],
  [0, 2, 'berry'], [1, 2, 'tomato'], [2, 2, 'carrot'], [3, 2, 'pumpkin'],
  [0, 3, 'tomato'], [1, 3, 'carrot'], [5, 3, 'berry'],
];

function plantAll(world, list) {
  for (const [col, row, cropId] of list) {
    world.state.selectedSeed = cropId;
    world.plant(col, row);
  }
}

function waterAll(world) {
  for (let row = 0; row < 4; row += 1) {
    for (let col = 0; col < 6; col += 1) world.water(col, row);
  }
}

function runDays(world, days) {
  for (let i = 0; i < days; i += 1) {
    waterAll(world);
    world.endDay();
  }
}

/**
 * Set `world` to the named scene and return the screen to draw, the tool to
 * hold and the mouse spot to stage (the watering can hovers over a bed).
 */
export function stageShot(name, world) {
  world.reset();
  const state = world.state;
  // Staged scenes are a photo shoot, not a real run: plenty of seeds so every
  // scripted planting lands, and the basket starts empty.
  state.seeds = { carrot: 30, tomato: 30, berry: 30, pumpkin: 30 };
  state.coins = 47;
  if (name === 'title') {
    plantAll(world, COVER_PLANTING.slice(0, 12));
    waterAll(world);
    runDays(world, 1);
    state.tool = TOOL_WATER;
    return { screen: SCREEN_TITLE, mouse: { x: 880, y: 600 }, hover: { col: 4, row: 3 } };
  }
  if (name === 'harvest') {
    plantAll(world, COVER_PLANTING);
    runDays(world, 6);
    // A few beds were replanted late so stages still vary.
    world.state.selectedSeed = 'carrot';
    world.plant(4, 3);
    world.water(4, 3);
    world.state.selectedSeed = 'tomato';
    world.plant(5, 2);
    world.water(5, 2);
    state.tool = TOOL_WATER;
    state.message = 'Day 7 — Spring, Sunny. Everything is ripe — pick it!';
    state.messageKind = 'good';
    return { screen: SCREEN_PLAY, mouse: { x: 560, y: 330 }, hover: { col: 2, row: 1 } };
  }
  if (name === 'season') {
    // Winter, day 22: pumpkins and carrots keep going, the beds are pale.
    plantAll(world, [
      [0, 0, 'pumpkin'], [1, 0, 'carrot'], [2, 0, 'pumpkin'], [3, 0, 'carrot'],
      [4, 0, 'pumpkin'], [5, 0, 'carrot'],
      [0, 1, 'carrot'], [1, 1, 'pumpkin'], [2, 1, 'carrot'], [3, 1, 'pumpkin'],
      [0, 2, 'pumpkin'], [1, 2, 'carrot'], [2, 2, 'pumpkin'],
      [4, 3, 'carrot'], [5, 3, 'pumpkin'],
    ]);
    runDays(world, 21);
    // Replant two rows late so winter shows seeds, sprouts and ripe beds together.
    for (let col = 0; col < 6; col += 1) {
      world.harvest(col, 0);
      world.harvest(col, 2);
    }
    state.selectedSeed = 'carrot';
    for (const [col, row] of [[0, 0], [2, 0], [4, 0], [1, 2], [3, 2]]) {
      world.plant(col, row);
      world.water(col, row);
    }
    state.selectedSeed = 'pumpkin';
    for (const [col, row] of [[1, 0], [5, 0], [0, 2], [4, 2]]) {
      world.plant(col, row);
      world.water(col, row);
    }
    state.day = 22;
    state.message = 'Day 22 — Winter, Cloudy. Pumpkins love the cold harvest.';
    state.messageKind = 'info';
    state.tool = TOOL_WATER;
    return { screen: SCREEN_PLAY, mouse: { x: 700, y: 300 }, hover: { col: 3, row: 1 } };
  }
  // cover (default): summer day 10, crops at every stage, can in hand.
  plantAll(world, COVER_PLANTING);
  runDays(world, 4);
  // Late plantings for visible seeds and sprouts among the grown beds.
  state.selectedSeed = 'carrot';
  world.plant(3, 3);
  world.water(3, 3);
  state.selectedSeed = 'berry';
  world.plant(4, 2);
  world.water(4, 2);
  state.day = 10;
  state.coins = 47;
  state.weather = 'sunny';
  state.tool = TOOL_WATER;
  state.message = 'Day 10 — Summer, Sunny. Ripe crops are ringed in gold — pick them!';
  state.messageKind = 'good';
  return { screen: SCREEN_PLAY, mouse: { x: 560, y: 330 }, hover: { col: 2, row: 1 } };
}
