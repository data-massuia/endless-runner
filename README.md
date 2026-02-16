# Endless Runner

A 3-lane endless runner game with power-ups, obstacles, coins, and a real-time global leaderboard. Built with React, HTML Canvas, and Firebase as the capstone project of a 12-game dev course.

![Screenshot placeholder](screenshot.png)

## Live Demo

https://data-massuia.github.io/endless-runner/

## How to Play

1. Enter your name and click **Start Running**
2. **Left/Right arrows** (or A/D) — switch lanes
3. **Up arrow** (or W/Space) — jump over traps
4. **Down arrow** (or S) — slide
5. Collect **coins** for bonus points
6. Grab **power-ups**: 🛡 Shield, 🧲 Magnet, x2 Multiplier, ⚡ Speed Boost
7. Survive as long as you can — the game gets faster!
8. On mobile: **swipe** left/right/up/down

## Features

- 3-lane endless runner with smooth lane switching (lerp interpolation)
- 4 obstacle types: barriers, tall barriers, moving obstacles, spike traps
- 4 power-ups: shield (survive one hit), magnet (auto-collect coins), 2x score multiplier, speed boost
- Coin collection with particle effects
- Progressive difficulty — speed increases over time, harder obstacles unlock
- Jump and slide mechanics
- Scrolling starfield parallax background
- Real-time global leaderboard powered by Firebase Firestore
- Mobile touch/swipe controls
- Canvas rendering at 60fps with React UI overlay

## Tech Stack

- **UI:** React 19 + Tailwind CSS v4
- **Rendering:** HTML Canvas (60fps game loop)
- **Database:** Firebase Firestore (real-time leaderboard)
- **Build:** Vite
- **Deployment:** GitHub Pages

## What I Learned (Capstone — combining all 11 projects)

- **Canvas game loop** (from Project 3: Pong) — update → draw → requestAnimationFrame
- **Physics** (from Project 3) — velocity + gravity for jumping
- **useRef for game state** (from Project 5) — bypass React re-renders for 60fps
- **Firebase onSnapshot** (from Project 9) — real-time leaderboard updates
- **Procedural generation** (from Project 10) — random obstacles with difficulty scaling
- **AABB collision detection** (from Projects 3, 10, 11) — rectangle overlap checks
- **Lerp interpolation** (NEW) — smooth movement between lanes
- **Touch/swipe input** (NEW) — mobile support with touch event detection
- **Canvas + React hybrid** (NEW) — Canvas for rendering, React for UI overlays

## Project Structure

```
endless-runner/
├── src/
│   ├── App.jsx          # React UI (menu, HUD, game over, leaderboard)
│   ├── firebase.js      # Firebase config
│   ├── game/
│   │   └── engine.js    # Canvas game engine (update, draw, input, spawning)
│   ├── index.css        # Tailwind import
│   └── main.jsx         # React entry point
├── vite.config.js       # Vite + Tailwind + base path
└── package.json
```

---

Project 12 of 12 — Capstone of my game dev learning journey. 🏆
