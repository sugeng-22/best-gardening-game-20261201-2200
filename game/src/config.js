// Sunpatch Garden — all the numbers that tune the game: the board, the four
// crops, the four seasons, the weather and the money. Nothing here draws or
// listens; it only names the rules so the other modules can share them.

export const VIEW = { width: 1280, height: 720 };

// The garden: 6 beds across, 4 down. Plots are laid out from GARDEN.x/y.
export const GARDEN = { x: 228, y: 84, cols: 6, rows: 4, plot: 114, gap: 10 };
export const YEAR_DAYS = 28;
export const DAYS_PER_SEASON = 7;
export const GOAL_COINS = 120;
export const START_COINS = 30;

export const TOOL_PLANT = 'plant';
export const TOOL_WATER = 'water';
export const TOOL_HARVEST = 'harvest';

export const SEASONS = [
  { id: 'spring', name: 'Spring', color: '#7ec850', light: '#eaf7dc', soil: '#8a5a33', sky: '#bfe8a8' },
  { id: 'summer', name: 'Summer', color: '#f2b705', light: '#fff3c4', soil: '#7d4f2a', sky: '#ffe9a8' },
  { id: 'autumn', name: 'Autumn', color: '#e2701d', light: '#ffe3c2', soil: '#6e4526', sky: '#f7c98f' },
  { id: 'winter', name: 'Winter', color: '#6fa8dc', light: '#dcebf7', soil: '#5d4632', sky: '#cfdff0' },
];

export const WEATHER = {
  sunny: { name: 'Sunny', growth: 1, dry: 25 },
  rain: { name: 'Rain', growth: 1, dry: 0 },
  cloudy: { name: 'Cloudy', growth: 1, dry: 12 },
};

// One crop: how long it takes, what it sells for, what it costs as seed, which
// season it loves (grows a day faster) and which season it refuses outright.
export const CROPS = [
  {
    id: 'carrot', name: 'Carrot', key: '1', price: 2, sell: 5, days: 2,
    best: 'spring', blocked: null,
    leaf: '#3f9e4d', fruit: '#ff7f2a', blurb: 'Fast & cheap',
  },
  {
    id: 'tomato', name: 'Tomato', key: '2', price: 4, sell: 10, days: 3,
    best: 'summer', blocked: 'winter',
    leaf: '#2f8f3a', fruit: '#e23b2e', blurb: 'Summer star',
  },
  {
    id: 'berry', name: 'Sunberry', key: '3', price: 6, sell: 14, days: 4,
    best: 'summer', blocked: 'winter',
    leaf: '#4a7c59', fruit: '#8e44ad', blurb: 'Sweet & slow',
  },
  {
    id: 'pumpkin', name: 'Pumpkin', key: '4', price: 8, sell: 22, days: 5,
    best: 'autumn', blocked: null,
    leaf: '#2e7d32', fruit: '#ff8c1a', blurb: 'Autumn prize',
  },
];

export const START_SEEDS = { carrot: 4, tomato: 3, berry: 1, pumpkin: 2 };

export function cropById(id) {
  return CROPS.find((c) => c.id === id);
}

export function seasonOfDay(day) {
  return SEASONS[Math.min(SEASONS.length - 1, Math.floor((day - 1) / DAYS_PER_SEASON))];
}

export function seasonIndexOfDay(day) {
  return Math.min(SEASONS.length - 1, Math.floor((day - 1) / DAYS_PER_SEASON));
}
