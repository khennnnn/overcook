window.NB = window.NB || {};

const EMOTES = { 1: "🔪 Thái đi!", 2: "🔥 Nấu đi!", 3: "🧼 Rửa đĩa!", 4: "🚨 CHÁY!", 5: "🏀 Ném qua!", 6: "⭐ Tuyệt!" };
const SOLID_TILES = new Set(['#', 'C', 'P', 'B', 'O', 'A', 'Y', 'I', 'M', 'V', 'W', 'K', 'R', 'S', 'T', 'X', '?', '~']);
const APPLIANCE_MAP = { O: 'pot', A: 'pan', Y: 'fryer', I: 'rice_cooker', M: 'steamer', V: 'oven', W: 'mixer' };

window.NB.EMOTES = EMOTES;

window.NB.GameEngine = class GameEngine {
  constructor(levelId, mode) {
    const { LEVELS, WORLDS, buildLevelGrid } = window.NB;
    this.level = LEVELS.find(l => l.id === levelId) || LEVELS[0];
    this.world = WORLDS.find(w => w.id === this.level.world);
    this.mode = mode;
    const built = buildLevelGrid(this.level);
    this.W = built.W; this.H = built.H;
    this.tiles = [];
    this.stations = {};
    this.portals = { '(': null, ')': null, '[': null, ']': null };

    for (let y = 0; y < this.H; y++) {
      const row = [];
      for (let x = 0; x < this.W; x++) {
        const ch = built.grid[y][x];
        row.push(ch);
        const k = x + ',' + y;
        if (ch === '(' || ch === ')' || ch === '[' || ch === ']') this.portals[ch] = { x, y };
        if (ch === 'P') this.stations[k] = { type: 'counter', item: { kind: 'plate', clean: true, contents: [], dishId: null }, fire: 0 };
        else if (ch === 'C') this.stations[k] = { type: 'counter', item: null, fire: 0 };
        else if (ch === 'B') this.stations[k] = { type: 'board', item: null, chop: 0, fire: 0 };
        else if (ch === '?') this.stations[k] = { type: 'crate', ingId: built.cratePositions[k], item: null, fire: 0 };
        else if (ch === 'X') this.stations[k] = { type: 'ext_stand', item: { kind: 'extinguisher' }, fire: 0 };
        else if (ch === 'K') this.stations[k] = { type: 'sink', dirtyPlates: 0, wash: 0, item: null, fire: 0 };
        else if (ch === 'R') this.stations[k] = { type: 'plate_return', dirtyPlates: 0, fire: 0 };
        else if (ch === 'S') this.stations[k] = { type: 'serving', fire: 0 };
        else if (ch === 'T') this.stations[k] = { type: 'trash', fire: 0 };
        else if (APPLIANCE_MAP[ch]) this.stations[k] = { type: APPLIANCE_MAP[ch], contents: [], cook: 0, cookMax: 6, burn: 0, burnMax: 13, doneItem: null, burnt: false, cooking: false, fire: 0 };
      }
      this.tiles.push(row);
    }

    this.players = [
      { id: 0, name: "Chef 1", color: "#22d3ee", hat: "#ffffff", x: built.p1.x, y: built.p1.y, vx: 0, vy: 0, fx: 1, fy: 0, held: null, dashCd: 0, dashT: 0, respawn: 0, emote: "", emoteT: 0, portalCd: 0 },
      { id: 1, name: "Chef 2", color: "#f472b6", hat: "#fef08a", x: built.p2.x, y: built.p2.y, vx: 0, vy: 0, fx: -1, fy: 0, held: null, dashCd: 0, dashT: 0, respawn: 0, emote: "", emoteT: 0, portalCd: 0 }
    ];
    this.activeSoloIdx = 0;
    this.timeLeft = this.level.dur;
    this.score = 0; this.combo = 1; this.served = 0; this.failed = 0; this.tips = 0;
    this.orders = []; this.nextOrderId = 1; this.orderTimer = 1.5;
    this.dirtyQueue = [];
    this.thrown = [];
    this.particles = [];
    this.popups = [];
    this.paused = false; this.finished = false;
    this.elapsed = 0;
    this.bridgeOpen = false; this.bridgeWarn = false; this.switchBridgeClosed = true;
    this.conveyorDir = 1;
    this.blackout = false; this.blackoutT = this.level.blackoutInterval || 9999;
    this.rotateT = this.level.rotateInterval || 9999;
    this.pedestrians = []; this.pedTimer = 2;
    this.railCarts = []; this.tiltDir = 1; this.tiltT = this.level.shipTilt || 9999;
    if (this.level.layout === 'rails') {
      this.railCarts = [{ x: 5, y: 3, item: null }, { x: this.W - 6, y: this.H - 4, item: null }];
    }
    this.bossAct = 0; this.banner = ""; this.bannerT = 0;
    this.spawnOrder(); this.spawnOrder();
    if (this.level.bossActs) this.showBanner(this.level.bossActs[0].title, 4);
  }

  showBanner(txt, sec = 2.8) { this.banner = txt; this.bannerT = sec; }
  addPopup(x, y, txt, color = "#fbbf24") { this.popups.push({ x, y, txt, color, t: 1.1 }); }
  addParticles(x, y, color, n = 6, spd = 1.8) {
    for (let i = 0; i < n; i++) {
      const a = Math.random() * Math.PI * 2, s = spd * (0.4 + Math.random() * 0.8);
      this.particles.push({ x, y, vx: Math.cos(a) * s, vy: Math.sin(a) * s - 0.5, color, t: 0.35 + Math.random() * 0.35, r: 2 + Math.random() * 3 });
    }
  }

  currentAllowedDishes() {
    if (this.level.bossActs) {
      for (let i = 0; i < this.level.bossActs.length; i++) {
        const a = this.level.bossActs[i];
        if (this.timeLeft <= a.from && this.timeLeft > a.to) {
          if (this.bossAct !== i) { this.bossAct = i; this.showBanner(a.title, 4); window.NB.SFX.serve(); }
          return a.dishes;
        }
      }
      return this.level.bossActs[this.level.bossActs.length - 1].dishes;
    }
    return this.level.dishes;
  }

  spawnOrder() {
    if (this.orders.length >= this.level.maxOrd) return;
    const pool = this.currentAllowedDishes();
    const dishId = pool[Math.floor(Math.random() * pool.length)];
    const rec = window.NB.RECIPES[dishId];
    const vip = this.level.vipChance ? Math.random() < this.level.vipChance : false;
    const maxT = vip ? rec.time * 0.72 : rec.time;
    this.orders.push({ uid: this.nextOrderId++, dishId, time: maxT, maxTime: maxT, vip });
  }

  isSolid(tx, ty) {
    if (tx < 0 || ty < 0 || tx >= this.W || ty >= this.H) return true;
    const ch = this.tiles[ty][tx];
    if (SOLID_TILES.has(ch)) return true;
    if (ch === '=' && this.bridgeOpen) return true;
    for (const rc of this.railCarts) if (Math.round(rc.x) === tx && rc.y === ty) return true;
    return false;
  }

  getTargetTile(p) {
    const tx = Math.floor(p.x + p.fx * 0.72);
    const ty = Math.floor(p.y + p.fy * 0.72);
    return { tx, ty, key: tx + ',' + ty };
  }

  triggerEmote(pid, code) {
    const p = this.players[pid];
    if (!p || !EMOTES[code]) return;
    p.emote = EMOTES[code]; p.emoteT = 2.6;
    window.NB.SFX.pick();
  }

  step(dt, inputs) {
    const SFX = window.NB.SFX;
    if (this.paused || this.finished) return;
    this.elapsed += dt;
    this.timeLeft -= dt;
    if (this.bannerT > 0) this.bannerT -= dt;
    if (this.timeLeft <= 0) { this.timeLeft = 0; this.finished = true; return; }

    if (this.level.bridgeCycle) {
      const [closedD, openD] = this.level.bridgeCycle;
      const cycle = this.elapsed % (closedD + openD);
      this.bridgeOpen = cycle >= closedD;
      this.bridgeWarn = !this.bridgeOpen && cycle >= closedD - 3;
    } else if (this.level.switchMode === 'bridge') {
      this.bridgeOpen = !this.switchBridgeClosed;
    }

    if (this.level.blackoutInterval && !this.blackout) {
      this.blackoutT -= dt;
      if (this.blackoutT <= 0) {
        this.blackout = true; this.blackoutT = this.level.blackoutInterval;
        this.showBanner("⚡ MẤT ĐIỆN! Chạy tới Cầu dao (!) nhấn F!", 3.5); SFX.fail();
      }
    }

    if (this.level.rotateInterval) {
      this.rotateT -= dt;
      if (this.rotateT <= 3 && this.rotateT > 2.9) this.showBanner("🔄 Đảo bếp chuẩn bị xoay!", 2);
      if (this.rotateT <= 0) { this.rotateT = this.level.rotateInterval; this.rotateCenterIsland(); }
    }

    if (this.level.pedestrians) {
      this.pedTimer -= dt;
      if (this.pedTimer <= 0) {
        this.pedTimer = 3.2;
        const midX = Math.floor(this.W / 2);
        const goDown = Math.random() < 0.5;
        this.pedestrians.push({ x: midX - (goDown ? 0.5 : -0.5), y: goDown ? 0.8 : this.H - 0.8, vy: goDown ? 2.6 : -2.6 });
      }
      for (let i = this.pedestrians.length - 1; i >= 0; i--) {
        const ped = this.pedestrians[i];
        ped.y += ped.vy * dt;
        if (ped.y < 0.5 || ped.y > this.H - 0.5) { this.pedestrians.splice(i, 1); continue; }
        for (const p of this.players) {
          const dx = p.x - ped.x, dy = p.y - ped.y;
          if (Math.hypot(dx, dy) < 0.72) {
            p.vx += (dx >= 0 ? 1 : -1) * 5; p.vy += (dy >= 0 ? 1 : -1) * 2;
            SFX.drop();
          }
        }
      }
    }

    if (this.level.shipTilt) {
      this.tiltT -= dt;
      if (this.tiltT <= 0) {
        this.tiltT = this.level.shipTilt;
        this.tiltDir *= -1;
        this.showBanner(this.tiltDir > 0 ? "⚓ Tàu nghiêng PHẢI!" : "⚓ Tàu nghiêng TRÁI!", 1.8);
      }
      for (const rc of this.railCarts) {
        const targetX = this.tiltDir > 0 ? this.W - 5 : 4;
        rc.x += Math.sign(targetX - rc.x) * Math.min(Math.abs(targetX - rc.x), 3.0 * dt);
      }
    }

    const rush = this.level.rushAt && this.timeLeft <= this.level.rushAt;
    if (rush && Math.abs(this.timeLeft - this.level.rushAt) < dt * 1.5) this.showBanner("🔥 RUSH WAVE! Đơn hàng đổ về dồn dập!", 3);
    this.orderTimer -= dt * (rush ? 1.45 : 1);
    if (this.orderTimer <= 0) { this.spawnOrder(); this.orderTimer = this.level.ordInt; }

    for (let i = this.orders.length - 1; i >= 0; i--) {
      this.orders[i].time -= dt;
      if (this.orders[i].time <= 0) {
        this.orders.splice(i, 1);
        this.score = Math.max(0, this.score - 20);
        this.combo = 1; this.failed++;
        SFX.fail();
      }
    }

    for (let i = this.dirtyQueue.length - 1; i >= 0; i--) {
      this.dirtyQueue[i] -= dt;
      if (this.dirtyQueue[i] <= 0) {
        this.dirtyQueue.splice(i, 1);
        for (const k in this.stations) {
          if (this.stations[k].type === 'plate_return') { this.stations[k].dirtyPlates++; break; }
        }
      }
    }

    this.updateStations(dt);

    for (let i = this.thrown.length - 1; i >= 0; i--) {
      const th = this.thrown[i];
      th.x += th.vx * dt; th.y += th.vy * dt; th.t -= dt;
      const gx = Math.floor(th.x), gy = Math.floor(th.y);
      if (gx >= 0 && gy >= 0 && gx < this.W && gy < this.H && th.portalCd <= 0) {
        const ch = this.tiles[gy][gx];
        const dest = ch === '(' ? this.portals[')'] : ch === ')' ? this.portals['('] : ch === '[' ? this.portals[']'] : ch === ']' ? this.portals['['] : null;
        if (dest) { th.x = dest.x + 0.5; th.y = dest.y + 0.5; th.portalCd = 0.35; SFX.portal(); }
      }
      if (th.portalCd > 0) th.portalCd -= dt;

      let caught = false;
      for (const p of this.players) {
        if (p.id !== th.owner && !p.held && Math.hypot(p.x - th.x, p.y - th.y) < 0.72) {
          p.held = th.item; caught = true; SFX.pick();
          this.addPopup(p.x, p.y - 0.5, "BẮT DÍNH!", "#22d3ee");
          break;
        }
      }
      if (caught) { this.thrown.splice(i, 1); continue; }

      if (th.t <= 0 || gx <= 0 || gy <= 0 || gx >= this.W - 1 || gy >= this.H - 1) {
        const st = this.stations[gx + ',' + gy];
        if (st) this.tryDropItemOnStation(st, th.item);
        this.thrown.splice(i, 1);
      }
    }

    for (let i = 0; i < 2; i++) {
      const p = this.players[i];
      const inp = inputs[i] || { dx: 0, dy: 0, pick: false, act: false, actJust: false, dash: false, toss: false };
      if (p.emoteT > 0) p.emoteT -= dt;
      if (p.dashCd > 0) p.dashCd -= dt;
      if (p.dashT > 0) p.dashT -= dt;
      if (p.portalCd > 0) p.portalCd -= dt;
      if (p.respawn > 0) { p.respawn -= dt; continue; }

      const curCh = this.tiles[Math.floor(p.y)]?.[Math.floor(p.x)] || '.';
      const slippery = curCh === 'o';
      let dx = inp.dx, dy = inp.dy;
      const len = Math.hypot(dx, dy);
      if (len > 0.01) { dx /= len; dy /= len; p.fx = dx; p.fy = dy; }

      if (inp.dash && p.dashCd <= 0) {
        p.dashCd = 0.7; p.dashT = 0.16;
        p.vx = p.fx * 11; p.vy = p.fy * 11;
        this.addParticles(p.x, p.y, "#cbd5e1", 5, 1.5); SFX.dash();
      }

      const spd = p.dashT > 0 ? 10.5 : 4.8;
      if (slippery) {
        p.vx += (dx * spd - p.vx) * Math.min(1, dt * 3.0);
        p.vy += (dy * spd - p.vy) * Math.min(1, dt * 3.0);
      } else {
        p.vx = p.dashT > 0 ? p.vx : dx * spd;
        p.vy = p.dashT > 0 ? p.vy : dy * spd;
      }

      const cSpd = 1.6 * this.conveyorDir;
      if (curCh === '>') p.vx += cSpd;
      else if (curCh === '<') p.vx -= cSpd;
      else if (curCh === 'v') p.vy += cSpd;
      else if (curCh === '^') p.vy -= cSpd;

      this.movePlayer(p, p.vx * dt, p.vy * dt);

      const pxTile = this.tiles[Math.floor(p.y)]?.[Math.floor(p.x)];
      if (p.portalCd <= 0 && (pxTile === '(' || pxTile === ')' || pxTile === '[' || pxTile === ']')) {
        const dest = pxTile === '(' ? this.portals[')'] : pxTile === ')' ? this.portals['('] : pxTile === '[' ? this.portals[']'] : this.portals['['];
        if (dest) { p.x = dest.x + 0.5; p.y = dest.y + 0.5; p.portalCd = 0.8; SFX.portal(); this.addParticles(p.x, p.y, "#38bdf8", 10, 2.5); }
      }
      if (pxTile === '=' && this.bridgeOpen) {
        p.respawn = 2.5; p.held = null;
        p.x = p.id === 0 ? 2.5 : this.W - 2.5; p.y = Math.floor(this.H / 2) + 0.5;
        this.addPopup(p.x, p.y, "RƠI XUỐNG NƯỚC!", "#ef4444"); SFX.fail();
      }

      if (inp.pick) this.handlePickDrop(p);
      if (inp.toss) this.handleThrow(p);
      if (inp.act) this.handleInteract(p, dt, inp.actJust);
    }

    for (let i = this.particles.length - 1; i >= 0; i--) {
      const pt = this.particles[i]; pt.x += pt.vx * dt; pt.y += pt.vy * dt; pt.t -= dt;
      if (pt.t <= 0) this.particles.splice(i, 1);
    }
    for (let i = this.popups.length - 1; i >= 0; i--) {
      const po = this.popups[i]; po.y -= 0.9 * dt; po.t -= dt;
      if (po.t <= 0) this.popups.splice(i, 1);
    }
  }

  movePlayer(p, mx, my) {
    const r = 0.31;
    const collide = (nx, ny) => {
      const pts = [[nx - r, ny - r], [nx + r, ny - r], [nx - r, ny + r], [nx + r, ny + r]];
      for (const [cx, cy] of pts) if (this.isSolid(Math.floor(cx), Math.floor(cy))) return true;
      return false;
    };
    if (!collide(p.x + mx, p.y)) p.x += mx;
    if (!collide(p.x, p.y + my)) p.y += my;
  }

  rotateCenterIsland() {
    const cx = Math.floor(this.W / 2), cy = Math.floor(this.H / 2);
    const snap = [];
    for (let dy = -1; dy <= 1; dy++) for (let dx = -1; dx <= 1; dx++) {
      const x = cx + dx, y = cy + dy, k = x + ',' + y;
      snap.push({ dx, dy, tile: this.tiles[y][x], st: this.stations[k] });
    }
    snap.forEach(s => {
      const nx = cx - s.dy, ny = cy + s.dx, nk = nx + ',' + ny;
      this.tiles[ny][nx] = s.tile;
      if (s.st) this.stations[nk] = s.st; else delete this.stations[nk];
    });
    window.NB.SFX.portal();
  }

  updateStations(dt) {
    const SFX = window.NB.SFX;
    const burnMult = this.level.burnMult || 1.0;
    const spreadRate = this.level.fastFire ? 0.42 : 0.22;
    for (const k in this.stations) {
      const st = this.stations[k];
      const [sx, sy] = k.split(',').map(Number);

      if (st.fire > 0) {
        if (Math.random() < dt * 7) this.addParticles(sx + 0.5, sy + 0.4, Math.random() < 0.5 ? "#ef4444" : "#fbbf24", 1, 1.3);
        st.fireSpread = (st.fireSpread || 0) + dt * spreadRate;
        if (st.fireSpread >= 1) {
          st.fireSpread = 0;
          const dirs = [[1, 0], [-1, 0], [0, 1], [0, -1]];
          const [dx, dy] = dirs[Math.floor(Math.random() * 4)];
          const nb = this.stations[(sx + dx) + ',' + (sy + dy)];
          if (nb && nb.fire === 0) nb.fire = 1;
        }
        continue;
      }

      if (st.cooking && !st.burnt) {
        if (!st.doneItem) {
          st.cook += dt;
          if (Math.random() < dt * 4) this.addParticles(sx + 0.5, sy + 0.3, "#e2e8f0", 1, 0.8);
          if (st.cook >= st.cookMax) {
            const [oid, ostate] = st.targetOut.split(':');
            st.doneItem = { kind: 'ingredient', id: oid, state: ostate };
            st.contents = [];
            SFX.ready();
            this.addParticles(sx + 0.5, sy + 0.4, "#fbbf24", 6, 1.8);
          }
        } else if (st.burnMax < 900) {
          st.burn += dt * burnMult;
          if (st.burn >= st.burnMax * 0.6 && Math.random() < dt * 3) SFX.fire();
          if (st.burn >= st.burnMax) {
            st.burnt = true; st.doneItem = null; st.cooking = false; st.fire = 1;
            this.addPopup(sx + 0.5, sy, "🔥 CHÁY RỒI!", "#ef4444");
            SFX.fail();
          }
        }
      }
    }
  }

  tryDropItemOnStation(st, item) {
    const { SFX, APPLIANCE_RECIPES, isSubSet } = window.NB;
    if (st.fire > 0) return false;
    if (st.type === 'trash') { SFX.drop(); return true; }
    if (st.type === 'counter' || st.type === 'board') {
      if (!st.item) { st.item = item; st.chop = 0; SFX.drop(); return true; }
      if (st.item.kind === 'plate' && st.item.clean && item.kind === 'ingredient') {
        if (this.addIngredientToPlate(st.item, item)) { SFX.pick(); return true; }
      }
    }
    if (Object.values(APPLIANCE_MAP).includes(st.type)) {
      if (item.kind === 'ingredient' && !st.cooking && !st.doneItem && !st.burnt) {
        const curKeys = st.contents.map(c => c.id + ':' + c.state);
        const newKey = item.id + ':' + item.state;
        const allowPep = this.level.dishes.includes('pepperoni_truffle_pizza');
        const ok = APPLIANCE_RECIPES.some(ar => ar.app === st.type && (ar.out !== 'pepperoni_done:oven' || allowPep) && isSubSet(curKeys.concat([newKey]), ar.in));
        if (ok) {
          st.contents.push(item);
          SFX.drop();
          this.checkApplianceStart(st, false);
          return true;
        }
      }
    }
    return false;
  }

  checkApplianceStart(st, manualTrigger) {
    const { APPLIANCE_RECIPES, sameSet, isSubSet, SFX } = window.NB;
    const keys = st.contents.map(c => c.id + ':' + c.state);
    const match = APPLIANCE_RECIPES.find(ar => ar.app === st.type && sameSet(keys, ar.in));
    if (!match) return false;
    const allowPep = this.level.dishes.includes('pepperoni_truffle_pizza');
    const hasSuper = APPLIANCE_RECIPES.some(ar => ar.app === st.type && (ar.out !== 'pepperoni_done:oven' || allowPep) && ar.in.length > keys.length && isSubSet(keys, ar.in));
    if (hasSuper && !manualTrigger) return false;
    st.cooking = true; st.cook = 0; st.cookMax = match.cook; st.burn = 0; st.burnMax = match.burn; st.targetOut = match.out;
    SFX.pick();
    return true;
  }

  addIngredientToPlate(plate, ing) {
    const { RECIPES, isSubSet, sameSet } = window.NB;
    const next = plate.contents.map(c => c.id + ':' + c.state).concat([ing.id + ':' + ing.state]);
    const valid = this.level.dishes.some(did => isSubSet(next, RECIPES[did].needs));
    if (!valid) return false;
    plate.contents.push(ing);
    const full = this.level.dishes.find(did => sameSet(next, RECIPES[did].needs));
    if (full) plate.dishId = full;
    return true;
  }

  handlePickDrop(p) {
    const { SFX, RECIPES } = window.NB;
    const { tx, ty, key } = this.getTargetTile(p);

    const cart = this.railCarts.find(rc => Math.round(rc.x) === tx && rc.y === ty);
    if (cart) {
      if (!p.held && cart.item) { p.held = cart.item; cart.item = null; SFX.pick(); }
      else if (p.held && !cart.item) { cart.item = p.held; p.held = null; SFX.drop(); }
      else if (p.held && cart.item && cart.item.kind === 'plate' && cart.item.clean && p.held.kind === 'ingredient') {
        if (this.addIngredientToPlate(cart.item, p.held)) { p.held = null; SFX.pick(); }
      }
      return;
    }

    const st = this.stations[key];
    if (!st) return;

    if (st.type === 'serving' && p.held && p.held.kind === 'plate' && p.held.dishId) {
      const idx = this.orders.findIndex(o => o.dishId === p.held.dishId);
      if (idx >= 0) {
        const ord = this.orders[idx];
        const rec = RECIPES[ord.dishId];
        if (idx === 0) this.combo = Math.min(4, this.combo + 1); else this.combo = 1;
        const tip = Math.round(10 * this.combo * (ord.time / ord.maxTime));
        const earned = (rec.pts * (ord.vip ? 2 : 1)) + tip;
        this.score += earned; this.tips += tip; this.served++;
        this.orders.splice(idx, 1);
        this.addPopup(tx + 0.5, ty, `+${earned}${ord.vip ? ' VIP!' : ''}`, ord.vip ? "#fbbf24" : "#10b981");
        this.addParticles(tx + 0.5, ty + 0.5, "#10b981", 12, 2.5);
        SFX.serve();
      } else {
        this.score = Math.max(0, this.score - 10); this.combo = 1;
        this.addPopup(tx + 0.5, ty, "SAI MÓN! -10", "#ef4444");
        SFX.fail();
      }
      p.held = null;
      this.dirtyQueue.push(4.0);
      return;
    }

    if (st.type === 'trash' && p.held) {
      if (p.held.kind === 'plate') { p.held.contents = []; p.held.dishId = null; SFX.drop(); }
      else if (p.held.kind !== 'extinguisher') { p.held = null; SFX.drop(); }
      return;
    }

    if (st.type === 'crate') {
      if (!p.held) { p.held = { kind: 'ingredient', id: st.ingId, state: 'raw' }; SFX.pick(); }
      return;
    }

    if (st.type === 'plate_return') {
      if (!p.held && st.dirtyPlates > 0) {
        st.dirtyPlates--;
        p.held = { kind: 'plate', clean: false, contents: [], dishId: null };
        SFX.pick();
      }
      return;
    }

    if (st.type === 'sink') {
      if (p.held && p.held.kind === 'plate' && !p.held.clean) { st.dirtyPlates++; p.held = null; SFX.drop(); }
      else if (!p.held && st.item) { p.held = st.item; st.item = null; SFX.pick(); }
      return;
    }

    if (st.type === 'ext_stand') {
      if (!p.held && st.item) { p.held = st.item; st.item = null; SFX.pick(); }
      else if (p.held && p.held.kind === 'extinguisher' && !st.item) { st.item = p.held; p.held = null; SFX.drop(); }
      return;
    }

    if (st.type === 'counter' || st.type === 'board') {
      if (!p.held && st.item) { p.held = st.item; st.item = null; st.chop = 0; SFX.pick(); return; }
      if (p.held && !st.item) { st.item = p.held; p.held = null; st.chop = 0; SFX.drop(); return; }
      if (p.held && st.item) {
        if (st.item.kind === 'plate' && st.item.clean && p.held.kind === 'ingredient') {
          if (this.addIngredientToPlate(st.item, p.held)) { p.held = null; SFX.pick(); return; }
        }
        if (p.held.kind === 'plate' && p.held.clean && st.item.kind === 'ingredient') {
          if (this.addIngredientToPlate(p.held, st.item)) { st.item = null; SFX.pick(); return; }
        }
      }
      return;
    }

    if (Object.values(APPLIANCE_MAP).includes(st.type)) {
      if (st.burnt && !p.held) {
        if (st.fire <= 0) { st.burnt = false; st.contents = []; st.doneItem = null; SFX.drop(); this.addPopup(tx + 0.5, ty, "ĐÃ DỌN!", "#94a3b8"); }
        return;
      }
      if (st.doneItem) {
        if (p.held && p.held.kind === 'plate' && p.held.clean) {
          if (this.addIngredientToPlate(p.held, st.doneItem)) {
            st.doneItem = null; st.cooking = false; st.cook = 0; st.burn = 0; SFX.pick();
          }
          return;
        }
        if (!p.held) {
          p.held = st.doneItem; st.doneItem = null; st.cooking = false; st.cook = 0; st.burn = 0; SFX.pick();
          return;
        }
      }
      if (p.held && p.held.kind === 'ingredient') {
        if (this.tryDropItemOnStation(st, p.held)) p.held = null;
        return;
      }
      if (!p.held && st.contents.length > 0 && !st.cooking) {
        p.held = st.contents.pop(); SFX.pick();
      }
    }
  }

  handleThrow(p) {
    if (!p.held || p.held.kind !== 'ingredient') return;
    this.thrown.push({
      owner: p.id, item: p.held,
      x: p.x + p.fx * 0.5, y: p.y + p.fy * 0.5,
      vx: p.fx * 9.5, vy: p.fy * 9.5, t: 0.44, portalCd: 0
    });
    p.held = null;
    window.NB.SFX.throwItem();
  }

  handleInteract(p, dt, justPressed) {
    const { SFX, INGREDIENTS } = window.NB;
    if (p.held && p.held.kind === 'extinguisher') {
      const ax = p.x + p.fx * 0.95, ay = p.y + p.fy * 0.95;
      if (Math.random() < dt * 18) this.addParticles(ax, ay, "#f8fafc", 1, 1.5);
      for (const k in this.stations) {
        const [sx, sy] = k.split(',').map(Number);
        if (this.stations[k].fire > 0 && Math.hypot(sx + 0.5 - ax, sy + 0.5 - ay) < 1.35) {
          this.stations[k].fire -= dt * 0.9;
          if (this.stations[k].fire <= 0) {
            this.stations[k].fire = 0;
            this.addPopup(sx + 0.5, sy, "ĐÃ DẬP LỬA!", "#38bdf8");
          }
        }
      }
      return;
    }

    const curCh = this.tiles[Math.floor(p.y)]?.[Math.floor(p.x)];
    const tgt = this.getTargetTile(p);
    const tgtCh = this.tiles[tgt.ty]?.[tgt.tx];
    if (justPressed && (curCh === '!' || tgtCh === '!')) {
      if (this.level.switchMode === 'conveyor') {
        this.conveyorDir *= -1;
        this.showBanner("🔁 Đảo chiều băng chuyền!", 1.5); SFX.portal();
      } else if (this.level.switchMode === 'bridge') {
        this.switchBridgeClosed = !this.switchBridgeClosed;
        this.showBanner(this.switchBridgeClosed ? "🌉 Cầu thang máy: ĐÃ ĐÓNG (Đi được)" : "🚧 Cầu thang máy: ĐÃ MỞ", 1.8); SFX.portal();
      } else if (this.level.switchMode === 'breaker' && this.blackout) {
        this.blackout = false; this.blackoutT = this.level.blackoutInterval;
        this.showBanner("💡 ĐÃ BẬT LẠI ĐIỆN!", 2); SFX.serve();
      }
      return;
    }

    const st = this.stations[tgt.key];
    if (!st) return;

    if (st.type === 'board' && st.item && st.item.kind === 'ingredient' && st.item.state === 'raw' && INGREDIENTS[st.item.id]?.choppable) {
      st.chop += dt / 1.8;
      if (Math.random() < dt * 7) { SFX.chop(); this.addParticles(tgt.tx + 0.5, tgt.ty + 0.4, INGREDIENTS[st.item.id].color, 2, 1.2); }
      if (st.chop >= 1) { st.item.state = 'chopped'; st.chop = 0; SFX.ready(); }
      return;
    }

    if (st.type === 'sink' && st.dirtyPlates > 0 && !st.item) {
      st.wash += dt / 2.2;
      if (Math.random() < dt * 6) { SFX.wash(); this.addParticles(tgt.tx + 0.5, tgt.ty + 0.4, "#38bdf8", 2, 1.2); }
      if (st.wash >= 1) {
        st.dirtyPlates--; st.wash = 0;
        st.item = { kind: 'plate', clean: true, contents: [], dishId: null };
        SFX.ready();
      }
      return;
    }

    if (justPressed && st.type === 'oven' && !st.cooking && !st.doneItem && st.contents.length > 0) {
      this.checkApplianceStart(st, true);
    }
  }

  getSnapshot() {
    return {
      t: this.timeLeft, sc: this.score, cb: this.combo, sv: this.served, fl: this.failed, tp: this.tips,
      fin: this.finished, pau: this.paused, bo: this.bridgeOpen, bw: this.bridgeWarn, cd: this.conveyorDir,
      blk: this.blackout, bnr: this.banner, bnrT: this.bannerT,
      pl: this.players, ord: this.orders, st: this.stations, th: this.thrown,
      ped: this.pedestrians, rc: this.railCarts, tl: this.level.rotateInterval ? this.tiles : null
    };
  }

  applySnapshot(s) {
    this.timeLeft = s.t; this.score = s.sc; this.combo = s.cb; this.served = s.sv; this.failed = s.fl; this.tips = s.tp;
    this.finished = s.fin; this.paused = s.pau; this.bridgeOpen = s.bo; this.bridgeWarn = s.bw; this.conveyorDir = s.cd;
    this.blackout = s.blk; this.banner = s.bnr; this.bannerT = s.bnrT;
    this.players = s.pl; this.orders = s.ord; this.stations = s.st; this.thrown = s.th;
    this.pedestrians = s.ped; this.railCarts = s.rc;
    if (s.tl) this.tiles = s.tl;
  }
};
