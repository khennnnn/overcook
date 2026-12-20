window.NB = window.NB || {};

(function () {
  const MAX_PARTICLES = 240;
  const MAX_POPUPS = 48;

  class GameEngine {
    constructor(lvl, mode, isHost) {
      this.lvl = lvl;
      this.mode = mode;
      this.isHost = isHost;
      const built = window.NB.buildLevelGrid(lvl);
      this.W = built.W;
      this.H = built.H;
      this.tiles = built.grid;
      this.stations = {};
      this.stationList = [];
      this.dynamicTiles = [];
      this.staticVersion = 1;

      this.portals = { '(': null, ')': null, '[': null, ']': null };
      this.railCarts = [];
      this.pedestrians = [];
      this.thrown = [];
      this.orders = [];
      this.orderUid = 1;
      this.nextOrderTimer = 1.2;
      this.timeLeft = lvl.dur;
      this.score = 0;
      this.combo = 0;
      this.servedCount = 0;
      this.failedCount = 0;
      this.elapsed = 0;
      this.bridgeOpen = true;
      this.bridgeWarn = false;
      this.bridgeTimer = 0;
      this.conveyorDir = 1;
      this.blackout = false;
      this.blackoutTimer = lvl.blackoutInterval || 9999;
      this.rotateTimer = lvl.rotateInterval || 9999;
      this.tiltTimer = lvl.shipTilt || 9999;
      this.tiltDir = 1;
      this.bossAct = 0;
      this.banner = '';
      this.bannerTimer = 0;
      this.paused = false;
      this.finished = false;
      this.activeSolo = 0;
      this.washReturnTimers = [];
      this.ambientFxTimer = 0;

      // Pre-allocated fixed object pools (zero GC churn during gameplay)
      this.particles = new Array(MAX_PARTICLES);
      for (let i = 0; i < MAX_PARTICLES; i++) {
        this.particles[i] = { active: false, x: 0, y: 0, vx: 0, vy: 0, life: 0, maxLife: 1, col: '#fff', sz: 3, kind: 0 };
      }
      this.particleCursor = 0;
      this.activeParticleCount = 0;

      this.popups = new Array(MAX_POPUPS);
      for (let i = 0; i < MAX_POPUPS; i++) {
        this.popups[i] = { active: false, x: 0, y: 0, text: '', col: '#fff', life: 0 };
      }
      this.popupCursor = 0;

      for (let y = 0; y < this.H; y++) {
        for (let x = 0; x < this.W; x++) {
          const ch = this.tiles[y][x];
          const k = x + ',' + y;
          if ('()[]'.includes(ch)) this.portals[ch] = { x, y };
          if (ch === 'D' && this.railCarts.length < 2) {
            if (!this.railCarts.some(c => c.y === y)) this.railCarts.push({ x: x + 0.5, y: y + 0.5, item: null });
          }
          if ('CB?OAYIMWVSKPRTX'.includes(ch)) {
            this.stations[k] = this.makeStation(ch, built.cratePositions[k]);
            this.tiles[y][x] = '.';
          }
        }
      }
      this.rebuildStationList();
      this.rebuildDynamicTiles();

      this.players = [
        this.makePlayer(0, 'P1', '#22d3ee', built.p1.x, built.p1.y),
        this.makePlayer(1, 'P2', '#f472b6', built.p2.x, built.p2.y)
      ];
      this.inputs = [{ mx: 0, my: 0 }, { mx: 0, my: 0 }];
      this.spawnOrder();
      this.spawnOrder();
      this.showBanner(`Màn ${lvl.id}: ${lvl.name}`, 3);
    }

    makePlayer(id, name, color, x, y) {
      return {
        id, name, color, x, y, vx: 0, vy: 0, fx: 0, fy: 1,
        held: null, dashCd: 0, dashTime: 0, portalCd: 0,
        emote: '', emoteTimer: 0,
        walkPhase: 0, speedNorm: 0,
        // Fixed 4-slot primitive dash trail ring buffer (zero allocations)
        trailX0: x, trailY0: y, trailA0: 0,
        trailX1: x, trailY1: y, trailA1: 0,
        trailX2: x, trailY2: y, trailA2: 0,
        trailStep: 0
      };
    }

    rebuildStationList() {
      this.stationList.length = 0;
      for (const k in this.stations) {
        const comma = k.indexOf(',');
        const x = parseInt(k.slice(0, comma), 10);
        const y = parseInt(k.slice(comma + 1), 10);
        this.stationList.push({ x, y, key: k, st: this.stations[k] });
      }
    }

    rebuildDynamicTiles() {
      this.dynamicTiles.length = 0;
      for (let y = 0; y < this.H; y++) {
        for (let x = 0; x < this.W; x++) {
          const t = this.tiles[y][x];
          if (t !== '.' && t !== '#') {
            this.dynamicTiles.push({ x, y, t });
          }
        }
      }
    }

    makeStation(ch, crateId) {
      const base = { type: ch, item: null, progress: 0, cookTime: 0, burnTime: 0, fire: 0, contents: [], outDish: null, dirtyCount: 0, cleanCount: 0 };
      if (ch === '?') base.crate = crateId;
      if (ch === 'P') base.item = { kind: 'plate', dirty: false, items: [], dishId: null };
      if (ch === 'X') base.item = { kind: 'extinguisher' };
      return base;
    }

    showBanner(txt, sec = 2.6) { this.banner = txt; this.bannerTimer = sec; }

    addPopup(x, y, text, col = '#fef08a') {
      const p = this.popups[this.popupCursor];
      this.popupCursor = (this.popupCursor + 1) % MAX_POPUPS;
      p.active = true;
      p.x = x; p.y = y; p.text = text; p.col = col; p.life = 1.25;
    }

    addParticles(x, y, col, n = 8, kind = 0) {
      const maxAllowed = window.NB.GFX ? window.NB.GFX.preset.maxParticles : 120;
      if (maxAllowed <= 0) return;
      const count = Math.min(n, Math.max(1, Math.ceil(n * (maxAllowed / 140))));
      for (let i = 0; i < count; i++) {
        const p = this.particles[this.particleCursor];
        this.particleCursor = (this.particleCursor + 1) % maxAllowed;
        const a = Math.random() * 6.28318;
        const s = kind === 1 ? (0.25 + Math.random() * 0.55) : (0.9 + Math.random() * 2.2);
        p.active = true;
        p.x = x; p.y = y;
        p.vx = kind === 1 ? (Math.cos(a) * 0.25) : Math.cos(a) * s;
        p.vy = kind === 1 ? (-0.7 - Math.random() * 0.85) : Math.sin(a) * s;
        p.life = kind === 1 ? (0.48 + Math.random() * 0.42) : (0.32 + Math.random() * 0.35);
        p.maxLife = p.life;
        p.col = col;
        p.sz = kind === 1 ? (4 + Math.random() * 4) : (2.2 + Math.random() * 3.2);
        p.kind = kind; // 0 = spark/chop, 1 = soft steam/smoke puff
      }
    }

    getDishPool() {
      if (this.lvl.bossActs) {
        for (let i = 0; i < this.lvl.bossActs.length; i++) {
          const a = this.lvl.bossActs[i];
          if (this.timeLeft <= a.from && this.timeLeft > a.to) {
            if (this.bossAct !== i + 1) {
              this.bossAct = i + 1;
              this.showBanner(a.title, 4);
              window.NB.SFX.ready();
            }
            return a.dishes;
          }
        }
      }
      return this.lvl.dishes;
    }

    spawnOrder() {
      if (this.orders.length >= this.lvl.maxOrd) return;
      const pool = this.getDishPool();
      const did = pool[Math.floor(Math.random() * pool.length)];
      const rec = window.NB.RECIPES[did];
      const vip = Math.random() < (this.lvl.vipChance || 0);
      this.orders.push({
        uid: this.orderUid++,
        dishId: did,
        time: rec.time * (vip ? 0.85 : 1),
        maxTime: rec.time * (vip ? 0.85 : 1),
        vip
      });
    }

    isSolid(tx, ty) {
      if (tx < 0 || ty < 0 || tx >= this.W || ty >= this.H) return true;
      const t = this.tiles[ty][tx];
      if (t === '#' || t === '~') return true;
      if (t === '=' && !this.bridgeOpen) return true;
      if (this.stations[tx + ',' + ty]) return true;
      return false;
    }

    update(dt) {
      if (this.paused || this.finished) return;
      this.elapsed += dt;
      if (this.bannerTimer > 0) this.bannerTimer = Math.max(0, this.bannerTimer - dt);

      this.timeLeft -= dt;
      if (this.timeLeft <= 0) {
        this.timeLeft = 0;
        this.finished = true;
        return;
      }

      const rushMult = (this.lvl.rushAt && this.timeLeft <= this.lvl.rushAt) ? 0.65 : 1;
      if (this.lvl.rushAt && Math.abs(this.timeLeft - this.lvl.rushAt) < dt * 1.2) {
        this.showBanner('🔥 GIỜ CAO ĐIỂM! ĐƠN HÀNG TĂNG TỐC!', 3.2);
      }
      this.nextOrderTimer -= dt;
      if (this.nextOrderTimer <= 0) {
        this.spawnOrder();
        this.nextOrderTimer = this.lvl.ordInt * rushMult;
      }

      for (let i = this.orders.length - 1; i >= 0; i--) {
        const o = this.orders[i];
        o.time -= dt;
        if (o.time <= 0) {
          this.orders.splice(i, 1);
          this.combo = 0;
          this.failedCount++;
          this.score = Math.max(0, this.score - 20);
          window.NB.SFX.fail();
          this.addPopup(this.W * 0.5, 1.5, '-20 Quá hạn!', '#f87171');
        }
      }

      if (this.lvl.bridgeCycle) {
        this.bridgeTimer += dt;
        const [onD, offD] = this.lvl.bridgeCycle;
        const cyc = this.bridgeTimer % (onD + offD);
        const wasOpen = this.bridgeOpen;
        this.bridgeOpen = cyc < onD;
        this.bridgeWarn = this.bridgeOpen && (onD - cyc <= 3);
        if (wasOpen && !this.bridgeOpen) {
          for (let i = 0; i < this.players.length; i++) {
            const p = this.players[i];
            if (this.tiles[Math.floor(p.y)][Math.floor(p.x)] === '=') {
              p.x = p.id === 0 ? 3.5 : this.W - 3.5;
              p.y = this.H * 0.5;
              p.held = null;
              window.NB.SFX.fail();
              this.addPopup(p.x, p.y, 'Rơi cầu!', '#f87171');
            }
          }
        }
      }

      if (this.lvl.rotateInterval) {
        this.rotateTimer -= dt;
        if (this.rotateTimer <= 0) {
          this.rotateTimer = this.lvl.rotateInterval;
          this.rotateCenterIsland();
          this.showBanner('🔄 ĐẢO BẾP XOAY 90°!', 2);
          window.NB.SFX.portal();
        }
      }

      if (this.lvl.blackoutInterval && !this.blackout) {
        this.blackoutTimer -= dt;
        if (this.blackoutTimer <= 0) {
          this.blackout = true;
          this.showBanner('⚡ MẤT ĐIỆN! Bấm F tại Cầu dao (!) ở giữa bếp!', 4);
          window.NB.SFX.fail();
        }
      }

      if (this.lvl.shipTilt) {
        this.tiltTimer -= dt;
        if (this.tiltTimer <= 0) {
          this.tiltTimer = this.lvl.shipTilt;
          this.tiltDir *= -1;
          this.showBanner(this.tiltDir > 0 ? '⛵ TÀU NGHIÊNG PHẢI!' : '⛵ TÀU NGHIÊNG TRÁI!', 2);
        }
        for (let i = 0; i < this.railCarts.length; i++) {
          const c = this.railCarts[i];
          const nx = c.x + this.tiltDir * 1.4 * dt;
          if (this.tiles[Math.floor(c.y)][Math.floor(nx)] === 'D') c.x = nx;
        }
      }

      if (this.lvl.pedestrians) {
        if (Math.random() < dt * 0.75 && this.pedestrians.length < 4) {
          const lane = Math.floor(this.W / 2) - (Math.random() < 0.5 ? 1 : 0);
          const dir = Math.random() < 0.5 ? 1 : -1;
          this.pedestrians.push({ x: lane + 0.5, y: dir > 0 ? 1.1 : this.H - 1.1, vy: dir * 2.2, col: Math.random() < 0.5 ? '#a855f7' : '#f59e0b' });
        }
        for (let i = this.pedestrians.length - 1; i >= 0; i--) {
          const ped = this.pedestrians[i];
          ped.y += ped.vy * dt;
          if (ped.y < 0.8 || ped.y > this.H - 0.8) { this.pedestrians.splice(i, 1); continue; }
          for (let j = 0; j < this.players.length; j++) {
            const p = this.players[j];
            if (Math.hypot(p.x - ped.x, p.y - ped.y) < 0.72) {
              const push = p.x < ped.x ? -1.4 : 1.4;
              if (!this.isSolid(Math.floor(p.x + push * 0.25), Math.floor(p.y))) p.x += push * 0.25;
            }
          }
        }
      }

      for (let i = this.washReturnTimers.length - 1; i >= 0; i--) {
        this.washReturnTimers[i] -= dt;
        if (this.washReturnTimers[i] <= 0) {
          this.washReturnTimers.splice(i, 1);
          const list = this.stationList;
          for (let j = 0; j < list.length; j++) {
            if (list[j].st.type === 'R') { list[j].st.dirtyCount++; break; }
          }
        }
      }

      for (let i = 0; i < this.players.length; i++) this.updatePlayer(this.players[i], this.inputs[i], dt);
      this.updateStations(dt);
      this.updateThrown(dt);

      // Update pooled particles
      let activeP = 0;
      const maxP = this.particles.length;
      for (let i = 0; i < maxP; i++) {
        const pt = this.particles[i];
        if (!pt.active) continue;
        pt.x += pt.vx * dt;
        pt.y += pt.vy * dt;
        pt.life -= dt;
        if (pt.life <= 0) pt.active = false;
        else activeP++;
      }
      this.activeParticleCount = activeP;

      // Update pooled popups
      for (let i = 0; i < MAX_POPUPS; i++) {
        const pp = this.popups[i];
        if (!pp.active) continue;
        pp.y -= 0.75 * dt;
        pp.life -= dt;
        if (pp.life <= 0) pp.active = false;
      }
    }

    rotateCenterIsland() {
      const mx = Math.floor(this.W / 2), my = Math.floor(this.H / 2);
      const ring = [[mx - 1, my - 1], [mx, my - 1], [mx + 1, my - 1], [mx + 1, my], [mx + 1, my + 1], [mx, my + 1], [mx - 1, my + 1], [mx - 1, my]];
      const vals = ring.map(([x, y]) => this.stations[x + ',' + y] || null);
      for (let i = 0; i < ring.length; i++) {
        const [x, y] = ring[(i + 2) % ring.length];
        if (vals[i]) this.stations[x + ',' + y] = vals[i];
        else delete this.stations[x + ',' + y];
      }
      this.rebuildStationList();
      this.staticVersion++;
    }

    updatePlayer(p, inp, dt) {
      if (p.dashCd > 0) p.dashCd = Math.max(0, p.dashCd - dt);
      if (p.dashTime > 0) p.dashTime = Math.max(0, p.dashTime - dt);
      if (p.portalCd > 0) p.portalCd = Math.max(0, p.portalCd - dt);
      if (p.emoteTimer > 0) p.emoteTimer = Math.max(0, p.emoteTimer - dt);

      const tile = this.tiles[Math.floor(p.y)][Math.floor(p.x)];
      const slippery = (tile === 'o');
      let mx = inp.mx || 0, my = inp.my || 0;
      const len = Math.hypot(mx, my);
      if (len > 0.01) {
        mx /= len; my /= len;
        p.fx = mx; p.fy = my;
      }

      const spd = p.dashTime > 0 ? 11.2 : 4.9;
      if (slippery) {
        p.vx += (mx * spd - p.vx) * Math.min(1, dt * 3.0);
        p.vy += (my * spd - p.vy) * Math.min(1, dt * 3.0);
      } else {
        p.vx = mx * spd;
        p.vy = my * spd;
      }

      if (tile === '>') p.vx += 2.6 * this.conveyorDir;
      if (tile === '<') p.vx -= 2.6 * this.conveyorDir;

      const rad = 0.28;
      const nx = p.x + p.vx * dt;
      if (!this.isSolid(Math.floor(nx - rad), Math.floor(p.y - rad)) &&
          !this.isSolid(Math.floor(nx + rad), Math.floor(p.y - rad)) &&
          !this.isSolid(Math.floor(nx - rad), Math.floor(p.y + rad)) &&
          !this.isSolid(Math.floor(nx + rad), Math.floor(p.y + rad))) {
        p.x = nx;
      } else { p.vx = 0; }

      const ny = p.y + p.vy * dt;
      if (!this.isSolid(Math.floor(p.x - rad), Math.floor(ny - rad)) &&
          !this.isSolid(Math.floor(p.x + rad), Math.floor(ny - rad)) &&
          !this.isSolid(Math.floor(p.x - rad), Math.floor(ny + rad)) &&
          !this.isSolid(Math.floor(p.x + rad), Math.floor(ny + rad))) {
        p.y = ny;
      } else { p.vy = 0; }

      // Smooth walk cycle & dash trail animation state
      const actualSpd = Math.hypot(p.vx, p.vy);
      p.speedNorm = Math.min(1, actualSpd / 5.0);
      if (actualSpd > 0.3) p.walkPhase += dt * (p.dashTime > 0 ? 18 : 11);
      if (p.dashTime > 0) {
        p.trailStep += dt;
        if (p.trailStep > 0.03) {
          p.trailStep = 0;
          p.trailX2 = p.trailX1; p.trailY2 = p.trailY1; p.trailA2 = p.trailA1 * 0.65;
          p.trailX1 = p.trailX0; p.trailY1 = p.trailY0; p.trailA1 = p.trailA0 * 0.72;
          p.trailX0 = p.x; p.trailY0 = p.y; p.trailA0 = 0.55;
        }
      } else {
        if (p.trailA0 > 0) p.trailA0 = Math.max(0, p.trailA0 - dt * 3.5);
        if (p.trailA1 > 0) p.trailA1 = Math.max(0, p.trailA1 - dt * 3.5);
        if (p.trailA2 > 0) p.trailA2 = Math.max(0, p.trailA2 - dt * 3.5);
      }

      const curTile = this.tiles[Math.floor(p.y)][Math.floor(p.x)];
      if (p.portalCd <= 0 && '()[]'.includes(curTile)) {
        const pair = curTile === '(' ? ')' : curTile === ')' ? '(' : curTile === '[' ? ']' : '[';
        const dst = this.portals[pair];
        if (dst) {
          p.x = dst.x + 0.5; p.y = dst.y + 0.5; p.portalCd = 1.1;
          window.NB.SFX.portal();
          this.addParticles(p.x, p.y, '#38bdf8', 12, 0);
        }
      }
    }

    updateStations(dt) {
      const burnMult = this.lvl.burnMult || 1;
      const appMap = { O: 'pot', A: 'pan', Y: 'fryer', I: 'rice_cooker', M: 'steamer', V: 'oven', W: 'mixer' };
      const list = this.stationList;
      const ambientEnabled = window.NB.GFX && window.NB.GFX.preset.ambientFx;

      this.ambientFxTimer -= dt;
      const doAmbient = ambientEnabled && this.ambientFxTimer <= 0;
      if (doAmbient) this.ambientFxTimer = 0.22;

      for (let idx = 0; idx < list.length; idx++) {
        const entry = list[idx];
        const st = entry.st;
        const x = entry.x;
        const y = entry.y;

        if (st.fire > 0) {
          if (Math.random() < dt * (this.lvl.fastFire ? 0.25 : 0.10)) {
            const dirs = [[1, 0], [-1, 0], [0, 1], [0, -1]];
            const d = dirs[Math.floor(Math.random() * 4)];
            const nb = this.stations[(x + d[0]) + ',' + (y + d[1])];
            if (nb && nb.fire === 0) nb.fire = 1;
          }
          if (doAmbient) this.addParticles(x + 0.5, y + 0.35, Math.random() < 0.5 ? '#fb923c' : '#fef08a', 2, 1);
          continue;
        }

        const appName = appMap[st.type];
        if (!appName) continue;

        if (st.contents.length > 0) {
          let match = null;
          for (let r = 0; r < window.NB.APPLIANCE_RECIPES.length; r++) {
            const ar = window.NB.APPLIANCE_RECIPES[r];
            if (ar.app === appName && window.NB.sameSet(ar.in, st.contents)) { match = ar; break; }
          }
          if (match && !st.outDish) {
            if (appName === 'oven' && !st.ovenStarted) {
              const hasLonger = window.NB.APPLIANCE_RECIPES.some(r => r.app === 'oven' && r.in.length > st.contents.length && window.NB.isSubSet(st.contents, r.in));
              if (hasLonger) continue;
            }
            st.cookTime += dt;
            if (doAmbient && Math.random() < 0.65) {
              this.addParticles(x + 0.5, y + 0.3, appName === 'fryer' ? '#fde047' : 'rgba(241,245,249,0.85)', 1, 1);
            }
            if (st.cookTime >= match.cook) {
              st.outDish = match.out;
              st.cookTime = match.cook;
              window.NB.SFX.ready();
              this.addParticles(x + 0.5, y + 0.4, '#4ade80', 10, 0);
            }
          } else if (st.outDish) {
            let burnLim = 12;
            for (let r = 0; r < window.NB.APPLIANCE_RECIPES.length; r++) {
              const ar = window.NB.APPLIANCE_RECIPES[r];
              if (ar.app === appName && ar.out === st.outDish) { burnLim = ar.burn; break; }
            }
            if (burnLim < 9000) {
              st.burnTime += dt * burnMult;
              if (doAmbient && st.burnTime > burnLim * 0.45) {
                this.addParticles(x + 0.5, y + 0.25, '#475569', 1, 1);
              }
              if (st.burnTime >= burnLim) {
                st.fire = 1;
                st.contents = [];
                st.outDish = null;
                st.cookTime = 0;
                st.burnTime = 0;
                st.ovenStarted = false;
                window.NB.SFX.fire();
                this.showBanner('🔥 CHÁY BẾP! Lấy Bình cứu hỏa (X) nhấn F dập ngay!', 3);
                this.addParticles(x + 0.5, y + 0.5, '#ef4444', 18, 0);
              }
            }
          }
        }
      }
    }

    updateThrown(dt) {
      for (let i = this.thrown.length - 1; i >= 0; i--) {
        const th = this.thrown[i];
        th.x += th.vx * dt;
        th.y += th.vy * dt;
        th.life -= dt;
        const tx = Math.floor(th.x), ty = Math.floor(th.y);

        if (tx >= 0 && ty >= 0 && tx < this.W && ty < this.H) {
          const tile = this.tiles[ty][tx];
          if ('()[]'.includes(tile) && !th.portaled) {
            const pair = tile === '(' ? ')' : tile === ')' ? '(' : tile === '[' ? ']' : '[';
            const dst = this.portals[pair];
            if (dst) { th.x = dst.x + 0.5; th.y = dst.y + 0.5; th.portaled = true; window.NB.SFX.portal(); }
          }
        }

        let caught = false;
        for (let j = 0; j < this.players.length; j++) {
          const p = this.players[j];
          if (p.id !== th.owner && !p.held && Math.hypot(p.x - th.x, p.y - th.y) < 0.65) {
            p.held = th.item;
            window.NB.SFX.pick();
            this.addPopup(p.x, p.y - 0.3, 'Bắt gọn!', '#38bdf8');
            caught = true; break;
          }
        }
        if (caught) { this.thrown.splice(i, 1); continue; }

        const st = this.stations[tx + ',' + ty];
        if (st && th.life < 0.42) {
          if (this.tryPutItemIntoStation(st, th.item)) {
            this.addParticles(tx + 0.5, ty + 0.5, '#fbbf24', 6, 0);
            this.thrown.splice(i, 1); continue;
          }
        }

        if (th.life <= 0 || tx <= 0 || ty <= 0 || tx >= this.W - 1 || ty >= this.H - 1) {
          const st2 = this.stations[tx + ',' + ty];
          if (st2 && !st2.item && 'CB'.includes(st2.type)) st2.item = th.item;
          this.thrown.splice(i, 1);
        }
      }
    }

    getTargetPos(p) {
      const tx = Math.floor(p.x + p.fx * 0.78);
      const ty = Math.floor(p.y + p.fy * 0.78);
      return { tx, ty, key: tx + ',' + ty };
    }

    actionDash(pid) {
      const p = this.players[pid];
      if (!p || p.dashCd > 0) return;
      p.dashTime = 0.16; p.dashCd = 0.75;
      window.NB.SFX.dash();
      this.addParticles(p.x, p.y, p.color, 8, 0);
    }

    actionThrow(pid) {
      const p = this.players[pid];
      if (!p || !p.held || p.held.kind !== 'ing' || p.held.state !== 'raw') return;
      const len = Math.hypot(p.fx, p.fy) || 1;
      this.thrown.push({
        x: p.x + (p.fx / len) * 0.4, y: p.y + (p.fy / len) * 0.4,
        vx: (p.fx / len) * 9.5, vy: (p.fy / len) * 9.5,
        item: p.held, owner: pid, life: 0.48, portaled: false
      });
      p.held = null;
      window.NB.SFX.throwItem();
    }

    actionEmote(pid, idx) {
      const msgs = ['Thái giúp!', 'Nấu giúp!', 'Rửa đĩa!', 'CHÁY RỒI!', 'Ném qua!', 'Tuyệt vời!'];
      const p = this.players[pid];
      if (!p) return;
      p.emote = msgs[idx - 1] || 'OK!';
      p.emoteTimer = 2.6;
    }

    actionWork(pid) {
      const p = this.players[pid];
      if (!p) return;
      const { tx, ty, key } = this.getTargetPos(p);
      const st = this.stations[key];
      const tile = (tx >= 0 && ty >= 0 && tx < this.W && ty < this.H) ? this.tiles[ty][tx] : '#';

      if (tile === '!') {
        if (this.lvl.switchMode === 'conveyor') {
          this.conveyorDir *= -1;
          this.showBanner('⚡ ĐẢO CHIỀU BĂNG CHUYỀN!', 1.8);
          window.NB.SFX.portal();
        } else if (this.lvl.switchMode === 'bridge') {
          this.bridgeOpen = !this.bridgeOpen;
          this.showBanner(this.bridgeOpen ? '🛗 ĐÃ MỞ CẦU THANG MÁY!' : '🛗 ĐÃ ĐÓNG CẦU THANG MÁY!', 1.8);
          window.NB.SFX.portal();
        } else if (this.lvl.switchMode === 'breaker' && this.blackout) {
          this.blackout = false;
          this.blackoutTimer = this.lvl.blackoutInterval;
          this.showBanner('💡 ĐÃ KHÔI PHỤC NGUỒN ĐIỆN!', 2);
          window.NB.SFX.ready();
        }
        return;
      }

      if (p.held && p.held.kind === 'extinguisher') {
        this.addParticles(p.x + p.fx * 0.8, p.y + p.fy * 0.8, '#e2e8f0', 14, 1);
        window.NB.SFX.wash();
        if (st && st.fire > 0) {
          st.fire = Math.max(0, st.fire - 0.55);
          if (st.fire <= 0) this.addPopup(tx + 0.5, ty, 'Đã dập lửa!', '#38bdf8');
        }
        return;
      }
      if (!st) return;

      if (st.type === 'V' && st.contents.length === 3 && !st.ovenStarted) {
        st.ovenStarted = true;
        window.NB.SFX.pick();
        this.addPopup(tx + 0.5, ty, 'Nướng Margherita!', '#fb923c');
        return;
      }

      if (st.type === 'B' && st.item && st.item.kind === 'ing' && st.item.state === 'raw') {
        const info = window.NB.INGREDIENTS[st.item.id];
        if (info && info.choppable) {
          st.progress += 0.34;
          window.NB.SFX.chop();
          this.addParticles(tx + 0.5, ty + 0.5, info.color, 6, 0);
          if (st.progress >= 1) {
            st.item.state = 'chopped';
            st.progress = 0;
            this.addPopup(tx + 0.5, ty, 'Đã thái!', '#4ade80');
          }
        }
      }

      if (st.type === 'K' && st.dirtyCount > 0) {
        st.progress += 0.35;
        window.NB.SFX.wash();
        this.addParticles(tx + 0.5, ty + 0.5, '#38bdf8', 7, 1);
        if (st.progress >= 1) {
          st.dirtyCount--;
          st.cleanCount++;
          st.progress = 0;
          this.addPopup(tx + 0.5, ty, 'Đĩa sạch!', '#38bdf8');
        }
      }
    }

    actionInteract(pid) {
      const p = this.players[pid];
      if (!p) return;

      for (let i = 0; i < this.railCarts.length; i++) {
        const c = this.railCarts[i];
        if (Math.hypot(p.x + p.fx * 0.7 - c.x, p.y + p.fy * 0.7 - c.y) < 0.85) {
          if (p.held && !c.item) { c.item = p.held; p.held = null; window.NB.SFX.drop(); return; }
          if (!p.held && c.item) { p.held = c.item; c.item = null; window.NB.SFX.pick(); return; }
        }
      }

      const { tx, ty, key } = this.getTargetPos(p);
      const st = this.stations[key];
      if (!st) return;

      if (st.type === 'T' && p.held) {
        if (p.held.kind === 'plate') { p.held.items = []; p.held.dishId = null; }
        else if (p.held.kind === 'ing') { p.held = null; }
        window.NB.SFX.drop();
        return;
      }

      if (st.type === 'S' && p.held && p.held.kind === 'plate' && !p.held.dirty) {
        this.servePlate(p, tx, ty);
        return;
      }

      if (st.type === '?' && !p.held) {
        p.held = { kind: 'ing', id: st.crate, state: 'raw' };
        window.NB.SFX.pick();
        return;
      }

      if (st.type === 'R' && !p.held && st.dirtyCount > 0) {
        st.dirtyCount--;
        p.held = { kind: 'plate', dirty: true, items: [], dishId: null };
        window.NB.SFX.pick();
        return;
      }

      if (st.type === 'K') {
        if (p.held && p.held.kind === 'plate' && p.held.dirty) {
          st.dirtyCount++; p.held = null; window.NB.SFX.drop(); return;
        }
        if (!p.held && st.cleanCount > 0) {
          st.cleanCount--; p.held = { kind: 'plate', dirty: false, items: [], dishId: null }; window.NB.SFX.pick(); return;
        }
        return;
      }

      if ('OAYIMWV'.includes(st.type)) {
        if (st.fire > 0) return;
        if (st.outDish) {
          const [oid, ostate] = st.outDish.split(':');
          if (p.held && p.held.kind === 'plate' && !p.held.dirty) {
            if (this.addToPlate(p.held, oid + ':' + ostate)) {
              st.contents = []; st.outDish = null; st.cookTime = 0; st.burnTime = 0; st.ovenStarted = false;
              window.NB.SFX.pick(); return;
            }
          } else if (!p.held) {
            p.held = { kind: 'ing', id: oid, state: ostate };
            st.contents = []; st.outDish = null; st.cookTime = 0; st.burnTime = 0; st.ovenStarted = false;
            window.NB.SFX.pick(); return;
          }
        }
        if (p.held && p.held.kind === 'ing') {
          if (this.tryPutItemIntoStation(st, p.held)) { p.held = null; window.NB.SFX.drop(); return; }
        }
        return;
      }

      if (p.held && st.item) {
        if (st.item.kind === 'plate' && !st.item.dirty && p.held.kind === 'ing') {
          if (this.addToPlate(st.item, p.held.id + ':' + p.held.state)) { p.held = null; window.NB.SFX.drop(); return; }
        }
        if (p.held.kind === 'plate' && !p.held.dirty && st.item.kind === 'ing') {
          if (this.addToPlate(p.held, st.item.id + ':' + st.item.state)) { st.item = null; window.NB.SFX.pick(); return; }
        }
        return;
      }

      if (p.held && !st.item) { st.item = p.held; p.held = null; st.progress = 0; window.NB.SFX.drop(); return; }
      if (!p.held && st.item) { p.held = st.item; st.item = null; st.progress = 0; window.NB.SFX.pick(); return; }
    }

    tryPutItemIntoStation(st, item) {
      if (item.kind !== 'ing') return false;
      const appMap = { O: 'pot', A: 'pan', Y: 'fryer', I: 'rice_cooker', M: 'steamer', V: 'oven', W: 'mixer' };
      const appName = appMap[st.type];
      if (!appName || st.outDish || st.fire > 0) return false;
      const candidate = st.contents.concat([item.id + ':' + item.state]);
      const valid = window.NB.APPLIANCE_RECIPES.some(r => r.app === appName && window.NB.isSubSet(candidate, r.in));
      if (valid) {
        st.contents.push(item.id + ':' + item.state);
        if (appName === 'oven' && st.contents.length >= 5) st.ovenStarted = true;
        return true;
      }
      return false;
    }

    addToPlate(plate, token) {
      const cand = plate.items.concat([token]);
      const matching = this.lvl.dishes.filter(did => window.NB.isSubSet(cand, window.NB.RECIPES[did].needs));
      if (matching.length === 0) return false;
      plate.items.push(token);
      const exact = matching.find(did => window.NB.sameSet(plate.items, window.NB.RECIPES[did].needs));
      plate.dishId = exact || null;
      return true;
    }

    servePlate(p, tx, ty) {
      const did = p.held.dishId;
      const idx = did ? this.orders.findIndex(o => o.dishId === did) : -1;
      p.held = null;
      this.washReturnTimers.push(4.5);

      if (idx >= 0) {
        const ord = this.orders.splice(idx, 1)[0];
        const rec = window.NB.RECIPES[did];
        this.combo = Math.min(4, this.combo + 1);
        const speedBonus = Math.round((ord.time / ord.maxTime) * 18);
        const tip = this.combo * 8;
        const pts = Math.round((rec.pts + speedBonus + tip) * (ord.vip ? 2 : 1));
        this.score += pts;
        this.servedCount++;
        window.NB.SFX.serve();
        this.addParticles(tx + 0.5, ty + 0.5, '#fbbf24', 20, 0);
        this.addPopup(tx + 0.2, ty, `+${pts}${ord.vip ? ' VIP!' : ''}`, '#4ade80');
        if (this.orders.length === 0) this.nextOrderTimer = Math.min(this.nextOrderTimer, 1.5);
      } else {
        this.combo = 0;
        this.score = Math.max(0, this.score - 15);
        window.NB.SFX.fail();
        this.addPopup(tx + 0.2, ty, 'Sai món! -15', '#f87171');
      }
    }

    getSnapshot() {
      return {
        lvlId: this.lvl.id,
        timeLeft: this.timeLeft, score: this.score, combo: this.combo,
        servedCount: this.servedCount, failedCount: this.failedCount,
        bridgeOpen: this.bridgeOpen, bridgeWarn: this.bridgeWarn,
        conveyorDir: this.conveyorDir, blackout: this.blackout,
        banner: this.banner, bannerTimer: this.bannerTimer,
        paused: this.paused, finished: this.finished,
        players: this.players, orders: this.orders,
        stations: this.stations, thrown: this.thrown,
        railCarts: this.railCarts, pedestrians: this.pedestrians,
        staticVersion: this.staticVersion
      };
    }

    applySnapshot(s) {
      this.timeLeft = s.timeLeft; this.score = s.score; this.combo = s.combo;
      this.servedCount = s.servedCount; this.failedCount = s.failedCount;
      this.bridgeOpen = s.bridgeOpen; this.bridgeWarn = s.bridgeWarn;
      this.conveyorDir = s.conveyorDir; this.blackout = s.blackout;
      this.banner = s.banner; this.bannerTimer = s.bannerTimer;
      this.paused = s.paused; this.finished = s.finished;
      this.players = s.players; this.orders = s.orders;
      this.stations = s.stations; this.thrown = s.thrown;
      this.railCarts = s.railCarts; this.pedestrians = s.pedestrians;
      if (s.staticVersion && s.staticVersion !== this.staticVersion) {
        this.staticVersion = s.staticVersion;
      }
      this.rebuildStationList();
    }
  }

  window.NB.GameEngine = GameEngine;
})();
