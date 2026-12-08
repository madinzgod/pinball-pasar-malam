# Pinball Pasar Malam

[![make.fun](https://make.fun/badge/best-pinball-game-20261208-1600.svg)](https://make.fun/bounty/best-pinball-game-20261208-1600)
[![rank](https://make.fun/badge/best-pinball-game-20261208-1600/madinzgod/pinball-pasar-malam/rank.svg)](https://make.fun/bounty/best-pinball-game-20261208-1600/leaderboard)
[![reward](https://make.fun/badge/best-pinball-game-20261208-1600/madinzgod/pinball-pasar-malam/reward.svg)](https://make.fun/bounty/best-pinball-game-20261208-1600)

**Pinball Pasar Malam** is an original Indonesian night-market pinball table,
built for make.fun's **"Make the best pinball game"** bounty ($175 in USDC).
Hand-rolled Canvas 2D with its own circle/segment physics — no engine, no
vendored physics library, no network, no build step.

## The table

A portrait table in a 1280×800 frame, flanked by illustrated night-market
side panels: food stalls with striped awnings (Sate Ayam, Es Teh, Bakso,
Gorengan, Kembang Gula), string lights, hanging lanterns and a ferris wheel
turning slowly above the crowd.

- **Plunger lane** with a skill shot: launch with the right power to land on
  the lit rollover for +15,000.
- **2 flippers** (snappy, strong — a held flipper traps the ball), **2
  slingshots**, **3 pop bumpers**, **2 ramps** that score and return the ball
  to the inlanes, with ramp combos.
- **Top rollover lanes spelling P-A-S-A-R**: light all five to raise the
  score multiplier (up to ×5).
- **A spinner**, **drop targets** (clear all three to light the lock),
  **standup targets**, and a **drain with a kickback ball-save** in the left
  outlane, plus a ball-save grace period on every serve.
- **2-ball multiball**: light the lock on the drop targets, then hit the left
  ramp. Ramps pay a jackpot during multiball.
- **3 balls per game**, with score, multiplier, ball number and best score
  always on the backglass display. Game over screen with restart.

## Controls

- **Z** — left flipper · **/** — right flipper (mouse: press left / right half of the table)
- **Hold ↓ or Space** — charge the plunger, release to launch (mouse: hold the plunger lane)
- **Arrow keys** — nudge the table (small, rate-limited)
- **R** — restart · **P** — pause · **Space / click** — start

## Play it

```sh
node serve.ts
# open http://localhost:8080
```

## Screenshots

Rendered headless from the game's own code (`?shot=cover|bumpers|ramp|gameover`):

- `01-cover.jpg` — whole table, ball at the plunger
- `02-bumpers.jpg` — ball in the bumper cluster, mid-game
- `03-ramp.jpg` — ball riding the left ramp, combo lit
- `04-gameover.jpg` — game over / final score over the table

## License

MIT — see [LICENSE](LICENSE).
