# MASTER PROMPT: BUILD A 2-PLAYER ONLINE CO-OP OVERCOOKED GAME (25 HANDCRAFTED LEVELS)

> **Usage:** Paste this complete prompt into Cursor, Windsurf, Claude Code, Gemini Code Assist, or any agentic coding IDE. Optionally attach `specs/levels_25_blueprint.json`, `specs/recipes_database.json`, and `specs/multiplayer_protocol.md` for zero-ambiguity schema alignment.

---

## ROLE & OBJECTIVE
Act as a **Principal Game Architect & Full-Stack Real-Time Multiplayer Engineer**. Build a complete, production-quality 2D top-down cooperative cooking game inspired by **Overcooked! 2**, titled **"NEON BISTRO: CO-OP CHAOS"**, featuring:
- **25 handcrafted, progressively challenging levels** across **5 distinct themed worlds** (5 levels per world).
- **18 distinct multi-step recipes** using 10+ kitchen station types (chopping, boiling, pan-frying, deep-frying, rice cooking, steaming, brick-oven baking, stand mixing, plating, dishwashing).
- **Real-time 2-Player Online Co-op with Room Creation** (6-character room codes + copyable invite URLs), plus **Local 2-Player Shared-Keyboard Co-op** and **Solo Dual-Chef Mode (`Tab` to switch chefs)** so every level is immediately testable solo or with a partner.
- **Zero external asset failures**: Render rich 2D top-down visuals procedurally via **HTML5 Canvas 2D** (soft shadows, chef animations, circular progress gauges, sizzle/steam/fire/foam particles, floating score popups, dynamic lighting cones for blackout levels) and synthesize all SFX/BGM via **Web Audio API**.

---

## 1. TECH STACK & MONOREPO ARCHITECTURE
Create a clean TypeScript monorepo runnable via `npm install && npm run dev`:
- `shared/`: Pure TypeScript core game engine shared between client and server (`types.ts`, `recipes.ts`, `levels.ts`, `simulation.ts`, `collision.ts`, `hazards.ts`).
- `server/`: **Node.js + Express + Socket.io (TypeScript)** — authoritative 30Hz game loop, 20Hz state snapshots, 6-char room code generator (excluding `O,0,I,1`), lobby management, automatic 30s pause-on-disconnect with session-token rejoin.
- `client/`: **React 19 + TypeScript + Vite + Tailwind CSS + HTML5 Canvas 2D (60 FPS)** — smooth entity interpolation, responsive HUD, 25-level World Map with 1★/2★/3★ ratings, Room Lobby with chef customization, live Ping (ms) badge, and quick Emote wheel.

---

## 2. CORE GAMEPLAY MECHANICS (ALL REQUIRED)
1. **Smooth Movement & Targeting**: 8-directional circle-vs-grid collision with corner wall-sliding, `Shift/Space` Dash with 0.7s cooldown, and highlighted target tile indicator.
2. **Core Interactions**:
   - `Pick up / Drop / Combine` (`E` / `K`)
   - `Chop / Wash / Toggle Switch / Extinguish` (`F` / `L`)
   - `Throw / Toss` (`Q` / `J`): Toss raw or chopped ingredients across gaps/counters into partner's hands or directly into pots/pans.
   - `Quick Emotes` (`1–6`): Network-synced overhead pings (`CHOP!`, `COOK!`, `WASH!`, `FIRE!`, `TOSS!`, `NICE!`).
3. **Cooking & Fire State Machine**: `RAW` -> `CHOPPED` -> `COOKING` -> `COOKED` -> `OVERCOOKING (warning pulse + beep)` -> `BURNT (fire)`. Unextinguished fires spread to adjacent stations every 4s until extinguished with the Fire Extinguisher.
4. **Dirty Plate Economy**: Limited clean plates (3–5 per level). Delivered dishes return as dirty plates at `plate_return` after 4 seconds and must be scrubbed at the `sink`.
5. **Order Queue, Combos & VIP Orders**: Left-to-right FIFO order cards with Green/Yellow/Red countdown bars. Serving the leftmost order builds a Tip Multiplier (`x1` -> `x4`). VIP Golden Orders (Level 15+) grant 2x points with 30% tighter timers.

---

## 3. 18 RECIPES & 25-LEVEL PROGRESSION
Implement **all 18 recipes** from `specs/recipes_database.json` and **all 25 unique tile-mapped levels** from `specs/levels_25_blueprint.json` with zero skipped levels and zero `// TODO` stubs:
- **World 1 — Cozy Bistro (Levels 1–5)**: Morning Prep (Salads), Soup Kitchen (Pots & Fire), Burger Rush (Pans), Split Counter (Co-op Passing/Throwing), Bistro Boss Rush (Deep Fryer + Rush Wave).
- **World 2 — Street Food Alley (Levels 6–10)**: Taco Truck Crossing (Pedestrian traffic + Throw gap), Conveyor Sushi Bar (Rice Cooker + Conveyor Loop), Ramen Express (Narrow aisles + Steamer), Dual Kitchen Bridge (Retractable 18s bridge), Night Market Chaos (3-method rush).
- **World 3 — Artisan Trattoria (Levels 11–15)**: Brick Oven Basics (Pizza), Pasta Fresca (Dual boil/sauté), Rotating Dining Floor (5x5 rotating island every 20s), Slippery Oil & Flame (Low-friction drift + grease fire), Grand Trattoria Gala (Stand Mixer + VIP Golden Orders).
- **World 4 — Extreme Expeditions (Levels 16–20)**: Bullet Train Galley (Decoupling train cars every 25s), Pirate Ship Deck (Tilting deck with sliding rail counters), Portal Bakery (Blue/Orange teleporters for chefs & thrown items), Volcano Teppanyaki (Shifting lava rifts + 25% faster burn), Skyscraper Elevator (Pressure-switch operated shuttle platforms).
- **World 5 — Neon Cyber-Kitchen (Levels 21–25)**: Conveyor Matrix (Reversible switch conveyors), Blackout Bistro (Periodic power outage with dynamic headlamp light cones + breaker switch), Zero-G Space Station (Portals + timed airlock doors + low-friction floor), Clockwork Grand Kitchen (Dual rotating islands + portals + 4 dishes), **Level 25: The Final Service — Iron Chef Gauntlet** (4m30s 3-Act Morphing Arena transitioning through Appetizers -> Mains -> Grand Finale & Desserts).

---

## 4. ONLINE ROOM CO-OP & UI REQUIREMENTS
- **Home Screen**: Create Online Room, Join by 6-char Code, Local 2-Player Co-op, Solo Dual-Chef Mode.
- **Lobby**: 2 player slots, chef hat/apron color picker, Ready toggle, World Map selector (1–25) with dish/mechanic preview, **Unlock All 25 Levels** sandbox toggle, live ping readout.
- **Persistence**: Save best score and star count (0–3★) per level in `localStorage`.

---

## 5. MANDATORY VERIFICATION & QUALITY GATES
Before finishing:
1. Write and run `scripts/validate_levels.ts` to programmatically verify that **every single one of the 25 levels** contains every required ingredient crate, processing station, cooking appliance, plate, sink, and serving hatch needed to complete 100% of its assigned recipes, plus valid spawn points for both chefs.
2. Run full TypeScript typecheck and production build (`npm run build`) across `shared`, `server`, and `client` with zero errors.
3. Provide clear run instructions (`npm install && npm run dev`) and confirm both Online Room Co-op and Local Co-op work out of the box.

Begin scaffolding the monorepo and building the complete project now!
