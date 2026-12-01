[![make.fun](https://make.fun/badge/best-gardening-game-20261201-2200.svg)](https://make.fun/bounty/best-gardening-game-20261201-2200)
[![rank](https://make.fun/badge/best-gardening-game-20261201-2200/tranquilnaturevista-code/sunpatch-garden/rank.svg)](https://make.fun/bounty/best-gardening-game-20261201-2200)
[![reward](https://make.fun/badge/best-gardening-game-20261201-2200/tranquilnaturevista-code/sunpatch-garden/reward.svg)](https://make.fun/bounty/best-gardening-game-20261201-2200)

# Sunpatch Garden

A complete 2D gardening game: tend four beds through four seasons, plant seeds,
water them with your can, harvest when ripe, and sell the harvest to earn 500
coins before Day 28 ends and win the Harvest Festival.

**Entry for the [make.fun bounty "Make the best gardening game"](https://make.fun/bounty/best-gardening-game-20261201-2200)** ($100, 50 places, closes 2026-12-02 22:00 UTC).

## How to play

Open `game/index.html` in desktop Chrome (or run `node serve.ts` and open http://localhost:8080). No network, no install, no build step.

- **Plant:** click a seed packet (or press **1–4**), then click an empty bed. Seeds cost coins: Carrot 3, Tomato 5, Sunflower 6, Pumpkin 8.
- **Water:** press **W** (or click the watering can), then click a planted bed. The can holds 12 pours — refill free at the pond (**R** or click the pond). Rain waters every bed for free.
- **Harvest:** click a ripe crop (golden glow). Ripe crops land in the Harvest Basket.
- **Sell:** click **Sell (S)** to turn the basket into coins. Coins earned count toward the festival goal.
- **End the day:** click **End Day (N)**. Watered crops grow — a full day in their favourite season, half a day out of it. Dry beds do not grow. Seasons turn every 7 days: Carrot loves Spring, Tomato and Sunflower love Summer, Pumpkin loves Autumn.
- **Move the gardener:** arrow keys, or move the mouse — the gardener walks over. **Space** uses the selected tool on the bed under the cursor.
- **Win:** earn 500 coins by the end of Day 28. **Pause:** **P**. **Mute:** **M**.

## The loop

Plant what the season rewards → water every day → harvest at the peak → sell
and replant. A seed sown out of season grows half as fast; a bed left dry does
not grow at all. Every coin spent on seeds is a bet on the next three days.

## Files

- `game/index.html` — the game page (canvas, no network requests)
- `game/src/config.js` — all tuning numbers, crops, seasons, colours and layout
- `game/src/random.js` — the seeded RNG behind the weather
- `game/src/world.js` — the simulation: beds, crops, water, seasons, basket, goal
- `game/src/plants.js` — the plant art: every crop at every growth stage
- `game/src/render.js` — everything drawn: garden, gardener, HUD, season calendar
- `game/src/input.js` — keyboard + mouse
- `game/src/sound.js` — synthesized WebAudio sounds, no audio files
- `game/src/shots.js` — the autopilot that stages the four screenshots
- `game/src/main.js` — boot and the one game loop
- `main.ts` — the hand-in program: copies game/ + screenshots/ and writes dossier.json
- `vendor/makefun-game.ts` — the kit's dossier library, unchanged
- `screenshots/` — four real renders of the game's own code (cover, spring, harvest, festival)
