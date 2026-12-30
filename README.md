# Pip & Bounce

An easy, offline-ready Snake × Pinball dodge arcade game built with plain HTML, CSS, and JavaScript. Guide the snake to eat coral dots, build combo multipliers, grab mint shield berries to deflect hits, and dodge bouncing steel pinballs.

**Play online:** https://adersonchen0415-spec.github.io/pip-and-bounce/

## Play Modes

- **Easy**: Wrap-around edges, gentle starting speed, and 1 starter pinball (adds up to 3 gradually).
- **Normal**: Wrap-around edges, 2 symmetric bumpers, and 2 starter pinballs (adds up to 5).
- **Hard**: Solid walls, 2 symmetric bumpers, and 3 starter pinballs (adds up to 6).

## Controls

| Action | Input |
| --- | --- |
| Move | Arrow keys, `WASD`, swipe, or on-screen D-pad (mobile) |
| Start / Restart | `Space` or `Enter` |
| Pause / Resume | `P` or `Esc` |
| Mute / Unmute | `M` |

## Features

- Smooth interpolated snake movement with 2-turn input buffering
- Continuous pinball physics with wall/bumper ricochets and telegraph warning rings before new balls drop
- Mint shield berries (every 6 dots) that deflect one pinball or bumper hit with a brief grace period
- Synthesized Web Audio sound effects (zero external audio files)
- Light and dark themes with local high-score persistence (`localStorage`)

## Run Locally

Requires Node.js 18+ (no external dependencies):

```bash
npm start
```

Then open `http://localhost:8080`. Or open `index.html` directly in any browser.

## Deploy with GitHub Pages

Since the game is pure static HTML/CSS/JS, you can publish it directly from **Settings → Pages** by selecting the `main` branch and root (`/`) folder.
