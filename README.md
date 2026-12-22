# G0517: Dynamo Alembic

A single-screen 2D HTML5 Canvas/JS **condense-driven puzzle game** set inside hydroelectric turbine pits.

## Overview
- **Genre:** Puzzle
- **Difficulty:** Medium
- **Core Mechanic:** Flywheel-coil alembic (condense rising vapor fractions into pure elixir tokens without overheating flasks)

## Levels
1. **Level 1 — Calm Turbine Pit (Guided Starter Stage):**
   Practice using the flywheel-coil alembic to isolate pure elixirs (Cyan & Emerald) without overheating flasks across a calm, guarded section of the turbine pit.
2. **Level 2 — Multi-Node Turbine Pit (Advanced Stage):**
   Isolate 3 pure elixirs (Cyan, Emerald, Violet) while avoiding volatile slag fumes, defending lightweight tokens against **wind gusts** on unguarded ledges, and reacting to **backspin torque spikes**.

## Controls
- **Move Carriage:** `A / D` or `← / →` or Mouse
- **Condense Vapor:** Hold `Space` / `W` / `↑` / Left-Click
- **Vent & Cool:** Hold `Shift` / `S` / `↓` / Right-Click
- **Instant Restart:** `R`
- **Pause / Resume:** `P`

## Run Locally
Open `index.html` directly in any modern browser, or serve it with a local static server.

## Deploy to GitHub Pages
This repository includes `.github/workflows/deploy.yml` for automatic GitHub Pages deployment on push to `main`.

1. Create a new empty repository on GitHub (e.g. `dynamo-alembic`).
2. Run:
   ```bash
   git remote add origin https://github.com/<your-username>/dynamo-alembic.git
   git push -u origin main
   ```
3. In your GitHub repo: **Settings → Pages → Build and deployment → Source: GitHub Actions**.
