# 2-Player Online Co-op Room & Networking Specification

## 1. Architecture Overview
- **Transport**: Socket.io (WebSockets with automatic fallback) on Node.js + TypeScript (`server/`).
- **Authority Model**: **Server-Authoritative Simulation** (preferred for zero desync) OR **Host-Authoritative with Server Relay** (simpler if physics runs in shared TypeScript engine imported by both `client/` and `server/`).
  - Recommended: Share a pure deterministic `shared/engine/` TypeScript package between `server` and `client`. Server runs the simulation loop at **30Hz**, emits compressed delta/state snapshots at **20Hz**, while the client interpolates entity positions at **60Hz** with local input prediction for the local chef.

## 2. Room Lifecycle & Lobby Flow
1. **Create Room (`room:create`)**
   - Generates a unique 6-character uppercase code excluding ambiguous characters (`O, 0, I, 1`): e.g., `CHEF42`, `WOK89K`.
   - Creator becomes `hostId` (Chef 1). Room capacity locked to `2` active players.
   - Generates copyable invite URL: `https://<host>/?room=CHEF42`.
2. **Join Room (`room:join`)**
   - Validates room existence, status (`LOBBY`), and player count `< 2`.
   - Assigns joiner as Chef 2. Emits `room:state` to both clients.
3. **Lobby Customization (`lobby:update_profile`, `lobby:select_level`, `lobby:toggle_ready`)**
   - Each player chooses: Display Name, Chef Hat Color, Apron Accent, Skin Tone.
   - Host selects World (1–5) and Level (1–25). Level preview shows dishes, mechanics, and 1★/2★/3★ targets.
   - When both players are `ready === true`, Host triggers `game:start` (3-2-1-GO countdown synchronized by server timestamp).
4. **In-Game Communication**
   - `player:input` (sent at max 30Hz or on state change): `{ seq, dx, dy, interactPressed, actionHeld, dashPressed, throwPressed }`.
   - `player:emote`: Quick radial/hotkey co-op pings (`1: CHOP!`, `2: COOK!`, `3: WASH!`, `4: FIRE!`, `5: TOSS!`, `6: NICE!`) rendered as floating speech bubbles above the chef + audio chime.
   - `game:state` (20Hz): `{ tick, timeRemaining, score, combo, players[], items[], stations[], orders[], hazards[], activeEvents[] }`.
5. **Reconnection & Resilience**
   - Persist `sessionToken` in `sessionStorage`. If a player drops, pause the kitchen automatically for up to **30 seconds** (`game:paused_disconnect`) and allow seamless rejoin with the same room code + token.
   - Live **Ping (ms)** badge computed via `ping`/`pong` every 2 seconds.
6. **Offline & Fallback Modes (Zero-Friction Playability)**
   - **Local 2-Player Co-op**: Shared keyboard (P1: `WASD + E/F/Shift`, P2: `Arrows + K/L/RightShift`) + Gamepad API support.
   - **Solo Dual-Chef Mode**: Press `Tab` to switch active chef (classic Overcooked single-player experience) so solo developers can test all 25 levels immediately.
