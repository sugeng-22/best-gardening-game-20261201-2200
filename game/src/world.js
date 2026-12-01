// The garden's state and rules: plots, seeds, water, growth, seasons, weather,
// the harvest basket and the 28-day year. The renderer only paints this state;
// input only calls these verbs. Nothing here touches the canvas or the DOM.
//
// A plot: { crop: null | cropId, growth: 0..1, water: 0..100, ready: bool }.
// Growth only advances on a watered plot when a day ends; water dries a little
// each day and rain refills every plot for free.

import {
  CROPS, GARDEN, GOAL_COINS, START_COINS, START_SEEDS, TOOL_HARVEST, TOOL_PLANT,
  TOOL_WATER, WEATHER, YEAR_DAYS, cropById, seasonIndexOfDay, seasonOfDay,
} from './config.js';

export const EVENT_NONE = 0;
export const EVENT_OVER = 1;

const WEATHER_KEYS = ['sunny', 'sunny', 'sunny', 'rain', 'cloudy', 'cloudy'];

export function createWorld(random) {
  const state = freshState();

  function freshState() {
    return {
      day: 1,
      coins: START_COINS,
      earned: 0,
      spent: 0,
      seeds: { ...START_SEEDS },
      basket: { carrot: 0, tomato: 0, berry: 0, pumpkin: 0 },
      harvested: 0,
      planted: 0,
      watered: 0,
      tool: TOOL_PLANT,
      selectedSeed: 'carrot',
      weather: 'sunny',
      message: 'Welcome to Sunpatch Garden! Pick a seed, click a bed to plant.',
      messageKind: 'info',
      over: false,
      plots: Array.from({ length: GARDEN.cols * GARDEN.rows }, () => ({
        crop: null, growth: 0, water: 0, ready: false,
      })),
    };
  }

  function season() {
    return seasonOfDay(state.day);
  }

  function plotAt(col, row) {
    if (col < 0 || col >= GARDEN.cols || row < 0 || row >= GARDEN.rows) return null;
    return state.plots[row * GARDEN.cols + col];
  }

  function say(text, kind = 'info') {
    state.message = text;
    state.messageKind = kind;
  }

  function canPlantCrop(crop) {
    if (season().id === crop.blocked) return `${crop.name} will not grow in ${season().name}.`;
    return null;
  }

  /** Plant the selected seed on a plot. Returns true when something changed. */
  function plant(col, row) {
    const plot = plotAt(col, row);
    if (!plot || state.over) return false;
    if (plot.crop) { say('That bed is already planted.', 'warn'); return false; }
    const crop = cropById(state.selectedSeed);
    const blocked = canPlantCrop(crop);
    if (blocked) { say(blocked, 'warn'); return false; }
    if ((state.seeds[crop.id] ?? 0) <= 0) {
      say(`No ${crop.name} seeds left — buy more from the seed shelf.`, 'warn');
      return false;
    }
    state.seeds[crop.id] -= 1;
    plot.crop = crop.id;
    plot.growth = 0;
    plot.water = 0;
    plot.ready = false;
    state.planted += 1;
    say(`Planted a ${crop.name}. Water it so it can grow!`, 'good');
    return true;
  }

  /** Water a plot. Returns true when something changed. */
  function water(col, row) {
    const plot = plotAt(col, row);
    if (!plot || state.over) return false;
    if (!plot.crop) { say('Nothing planted here to water.', 'warn'); return false; }
    if (plot.water >= 100) { say('This bed is already soaked.', 'warn'); return false; }
    plot.water = 100;
    state.watered += 1;
    say('Splish! The bed is watered.', 'good');
    return true;
  }

  /** Harvest a ready crop into the basket. Returns true when something changed. */
  function harvest(col, row) {
    const plot = plotAt(col, row);
    if (!plot || state.over) return false;
    if (!plot.crop || !plot.ready) { say('Nothing ripe to pick here yet.', 'warn'); return false; }
    const crop = cropById(plot.crop);
    state.basket[crop.id] += 1;
    state.harvested += 1;
    plot.crop = null;
    plot.growth = 0;
    plot.water = 0;
    plot.ready = false;
    say(`Picked a ${crop.name}! Sell it from the basket.`, 'good');
    return true;
  }

  /** The click on a plot does what the active tool says (harvest always wins on a ripe crop). */
  function useTool(col, row) {
    const plot = plotAt(col, row);
    if (!plot) return 'none';
    if (plot.crop && plot.ready) return harvest(col, row) ? 'harvest' : 'none';
    if (state.tool === TOOL_WATER) return water(col, row) ? 'water' : 'none';
    if (state.tool === TOOL_HARVEST) return harvest(col, row) ? 'harvest' : 'none';
    return plant(col, row) ? 'plant' : 'none';
  }

  /** Buy one seed of a crop, if the coins cover it. */
  function buySeed(cropId) {
    const crop = cropById(cropId);
    if (!crop || state.over) return false;
    if (state.coins < crop.price) { say(`Not enough coins for ${crop.name} seeds.`, 'warn'); return false; }
    state.coins -= crop.price;
    state.spent += crop.price;
    state.seeds[cropId] = (state.seeds[cropId] ?? 0) + 1;
    say(`Bought a ${crop.name} seed for ${crop.price} coins.`, 'good');
    return true;
  }

  /** Sell everything in the basket at the crops' sell prices. */
  function sellBasket() {
    let total = 0;
    let count = 0;
    for (const crop of CROPS) {
      const n = state.basket[crop.id] ?? 0;
      total += n * crop.sell;
      count += n;
      state.basket[crop.id] = 0;
    }
    if (count === 0) { say('The basket is empty — harvest something first.', 'warn'); return 0; }
    state.coins += total;
    state.earned += total;
    say(`Sold ${count} harvest for ${total} coins!`, 'good');
    return total;
  }

  /** Pick tomorrow's weather from the deck. */
  function rollWeather() {
    state.weather = random.pick(WEATHER_KEYS);
    if (state.weather === 'rain') {
      for (const plot of state.plots) if (plot.crop) plot.water = 100;
    }
  }

  /** End the day: grow watered crops, dry the soil, roll weather, move the calendar. */
  function endDay() {
    if (state.over) return EVENT_NONE;
    const weather = WEATHER[state.weather];
    let grew = 0;
    let ripened = 0;
    for (const plot of state.plots) {
      if (!plot.crop || plot.ready) continue;
      const crop = cropById(plot.crop);
      if (plot.water > 0) {
        let step = 1 / crop.days;
        if (season().id === crop.best) step *= 1.5;
        step *= weather.growth;
        plot.growth = Math.min(1, plot.growth + step);
        grew += 1;
        if (plot.growth >= 1) {
          plot.ready = true;
          ripened += 1;
        }
      }
      plot.water = Math.max(0, plot.water - weather.dry);
    }
    const prevSeason = season().id;
    state.day += 1;
    if (state.day > YEAR_DAYS) {
      state.day = YEAR_DAYS;
      state.over = true;
      say(`The year is over! You earned ${state.earned} coins.`, 'good');
      return EVENT_OVER;
    }
    rollWeather();
    const bits = [];
    if (grew > 0) bits.push(`${grew} plant${grew > 1 ? 's' : ''} grew`);
    if (ripened > 0) bits.push(`${ripened} ripe to pick`);
    if (season().id !== prevSeason) bits.push(`welcome to ${season().name}`);
    if (state.weather === 'rain') bits.push('rain watered every bed');
    say(`Day ${state.day} — ${season().name}, ${WEATHER[state.weather].name}. ${bits.length ? bits.join('; ') + '.' : 'A quiet morning.'}`, 'info');
    return EVENT_NONE;
  }

  function reset() {
    const fresh = freshState();
    for (const key of Object.keys(state)) {
      if (key === 'plots') state.plots = fresh.plots;
      else state[key] = fresh[key];
    }
    rollWeather();
  }

  function goalReached() {
    return state.earned >= GOAL_COINS;
  }

  return {
    state, season, seasonIndex: () => seasonIndexOfDay(state.day),
    plotAt, plant, water, harvest, useTool, buySeed, sellBasket, endDay, reset, goalReached,
  };
}
