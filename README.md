[![Make the best gardening game](https://make.fun/badge/best-gardening-game-20261201-2200.svg)](https://make.fun/bounty/best-gardening-game-20261201-2200?utm_source=github&utm_medium=readme&utm_campaign=best-gardening-game-20261201-2200)
[![Rank](https://make.fun/badge/best-gardening-game-20261201-2200/sugeng-22/best-gardening-game-20261201-2200/rank.svg)](https://make.fun/bounty/best-gardening-game-20261201-2200?utm_source=github&utm_medium=readme&utm_campaign=best-gardening-game-20261201-2200)
[![Reward](https://make.fun/badge/best-gardening-game-20261201-2200/sugeng-22/best-gardening-game-20261201-2200/reward.svg)](https://make.fun/bounty/best-gardening-game-20261201-2200?utm_source=github&utm_medium=readme&utm_campaign=best-gardening-game-20261201-2200)

# Sunpatch Garden

A complete 2D canvas gardening game that plays offline in a desktop browser.
Plant seeds, water them with the can, harvest ripe crops, sell them from the
basket — and beat the seasons across a 28-day year.

## How to play

- **Plant:** pick a seed from the seed shelf (keys `1`–`4` or click a card to
  buy more), then click an empty bed. Each crop takes a different number of
  days and pays a different price.
- **Water:** press `W` (or the Water can tool) and click a bed. Plants only
  grow on days their bed was watered; soil dries a little every day, faster
  when it is sunny. Rain waters every bed for free.
- **Harvest:** ripe crops get a gold ring and a `!`. Click one (or press `H`
  and click) to drop it in the basket.
- **Sell:** press **Sell All** in the basket panel to turn the harvest into
  coins.
- **End the day:** press `Space` or the End Day button. Crops grow, the
  calendar moves on, and the weather changes.
- **Goal:** earn **$120** from your harvest before Day 28 ends. Then the year
  is scored and you get a gardener rank. Press `R` to plant a new year.
- `M` mutes the sound.

## Crops

| Crop | Days | Seed | Sells for | Notes |
| --- | --- | --- | --- | --- |
| Carrot | 2 | $2 | $5 | Fast and cheap; grows anywhere |
| Tomato | 3 | $4 | $10 | Loves summer, refuses winter |
| Sunberry | 4 | $6 | $14 | Sweet and slow; loves summer, refuses winter |
| Pumpkin | 5 | $8 | $22 | The autumn prize |

## Seasons

The year runs Spring → Summer → Autumn → Winter, 7 days each. A crop grows
a day faster in its favourite season, and two crops refuse to grow in winter
at all — so what you plant now depends on what the calendar says. The season
calendar on the right shows every day of the year, with the current day ringed.

## Weather

Sunny days dry the soil fast, cloudy days dry it slowly, and rain soaks every
bed for free. Watch the weather badge in the top bar.

## Running it

```sh
node serve.ts
# open http://localhost:8080
```

No build step, no network requests: `game/index.html` plus its ES modules
under `game/src/`, all art drawn on canvas, all sound made with WebAudio.

## Files

- `game/src/config.js` — board, crops, seasons, weather and money
- `game/src/random.js` — seeded random for reproducible screenshots
- `game/src/world.js` — plots, planting, watering, growth, days, the basket
- `game/src/render.js` — everything painted, plus the click regions
- `game/src/input.js` — mouse and keyboard
- `game/src/audio.js` — WebAudio plant / water / harvest / coin sounds
- `game/src/shots.js` — the staged `?shot=` scenes for the screenshots
- `game/src/main.js` — boot, the frame loop, title / play / game-over screens
