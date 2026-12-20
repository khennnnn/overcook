(() => {
  "use strict";
  const { WORLDS, LEVELS, RECIPES, INGREDIENTS, GameEngine, renderGame, GFX, SFX, NET } = window.NB;

  const SAVE_KEY = 'neon_bistro_stars_v1';
  let savedStars = {};
  try { savedStars = JSON.parse(localStorage.getItem(SAVE_KEY) || '{}'); } catch (e) {}
  let unlockAll = false;
  let selectedWorld = 1;
  let selectedLevelId = 1;
  let currentMode = 'local';
  let engine = null;
  let rafId = null;
  let lastTs = 0;
  let hudAccum = 0;
  let perfVisible = false;
  let perfAccum = 0;
  let perfFrames = 0;
  let fpsSmooth = 60;
  let frameMsSmooth = 16.6;
  let lastOrderSig = '';

  let p1WorkRepeat = 0;
  let p2WorkRepeat = 0;

  const keys = {};
  const edge = {};
  const dom = {
    canvas: document.getElementById('gameCanvas'),
    wrap: document.getElementById('canvasWrap'),
    hudScore: document.getElementById('hudScore'),
    hudCombo: document.getElementById('hudCombo'),
    hudTime: document.getElementById('hudTime'),
    hudStars: document.getElementById('hudStarsPreview'),
    banner: document.getElementById('bannerMsg'),
    ordersBar: document.getElementById('ordersBar'),
    perfOverlay: document.getElementById('perfOverlay')
  };
  dom.ctx = dom.canvas ? dom.canvas.getContext('2d') : null;

  function syncQualityUI() {
    if (!GFX) return;
    const q = GFX.quality;
    document.querySelectorAll('.quality-sync').forEach(sel => { sel.value = q; });
    const cyc = document.getElementById('btnQualityCycle');
    if (cyc) cyc.textContent = '✨ ' + GFX.preset.label;
    document.querySelectorAll('.q-btn').forEach(b => {
      b.classList.toggle('active', b.dataset.q === q);
    });
  }

  function applyQuality(q) {
    if (!GFX) return;
    GFX.setQuality(q);
    GFX.markMetricsDirty();
    syncQualityUI();
  }

  function togglePerfOverlay() {
    perfVisible = !perfVisible;
    const el = document.getElementById('perfOverlay');
    if (el) el.style.display = perfVisible ? 'block' : 'none';
  }

  window.addEventListener('keydown', e => {
    if (e.target && (e.target.tagName === 'INPUT' || e.target.tagName === 'SELECT')) return;
    const k = e.code;
    if (k === 'F3') {
      e.preventDefault();
      togglePerfOverlay();
      return;
    }
    if (!keys[k]) edge[k] = true;
    keys[k] = true;

    if (k === 'Tab' && engine && engine.mode === 'solo') {
      e.preventDefault();
      engine.activeSolo = 1 - engine.activeSolo;
      SFX.pick();
    }
    if (k === 'Escape' && engine && !engine.finished) {
      togglePause();
    }
    if (engine && ['Digit1', 'Digit2', 'Digit3', 'Digit4', 'Digit5', 'Digit6'].includes(k)) {
      const code = Number(k.replace('Digit', ''));
      const pid = engine.mode === 'online_guest' ? 1 : (engine.mode === 'solo' ? engine.activeSolo : 0);
      engine.actionEmote(pid, code);
      NET.send({ t: 'emote', pid, code });
    }
    if (['ArrowUp', 'ArrowDown', 'ArrowLeft', 'ArrowRight', 'Space'].includes(k) && engine) {
      e.preventDefault();
    }
  });

  window.addEventListener('keyup', e => { keys[e.code] = false; });

  window.addEventListener('resize', () => {
    if (GFX && GFX.markMetricsDirty) GFX.markMetricsDirty();
  });
  if (typeof ResizeObserver !== 'undefined' && dom.wrap) {
    const ro = new ResizeObserver(() => {
      if (GFX && GFX.markMetricsDirty) GFX.markMetricsDirty();
    });
    ro.observe(dom.wrap);
  }

  function showScreen(id) {
    document.querySelectorAll('.screen').forEach(s => s.classList.remove('active'));
    const el = document.getElementById(id);
    if (el) el.classList.add('active');
  }

  function maxUnlockedLevel() {
    if (unlockAll) return 25;
    let max = 1;
    for (let i = 1; i <= 25; i++) if ((savedStars[i] || 0) >= 1) max = Math.min(25, i + 1);
    return max;
  }

  function updateLobbyOnlineUI(connected) {
    const el = document.getElementById('lobbyPlayersStatus');
    if (NET.role === 'online_host') {
      el.textContent = connected ? '✅ 2/2 Đầu bếp đã sẵn sàng!' : '⏳ Đang chờ Chef 2 vào phòng...';
      el.style.color = connected ? '#4ade80' : '#fbbf24';
    } else if (NET.role === 'online_guest') {
      el.textContent = connected ? '✅ Đã vào phòng — Chờ Host bắt đầu!' : '❌ Mất kết nối Host';
      document.getElementById('btnStartLevel').disabled = true;
      document.getElementById('btnStartLevel').textContent = '⏳ Chờ Host bắt đầu...';
    }
    if (!connected && engine) engine.showBanner('⚠ Đồng đội đã ngắt kết nối!', 4);
  }

  NET.handlers = {
    onConnect: updateLobbyOnlineUI,
    onPing: ms => {
      document.getElementById('lobbyPingBadge').textContent = `Ping: ${ms} ms`;
      document.getElementById('inGamePing').textContent = `Ping: ${ms} ms`;
    },
    onSelectLevel: lvl => {
      selectedLevelId = lvl;
      const found = LEVELS.find(l => l.id === lvl);
      if (found) selectedWorld = found.world;
      renderWorldAndLevels();
    },
    onStartGame: lvl => startGame(lvl, 'online_guest'),
    onSnapshot: snap => { if (engine) engine.applySnapshot(snap); },
    onEmote: (pid, code) => { if (engine) engine.actionEmote(pid, code); }
  };

  function openLobby(mode) {
    currentMode = mode;
    showScreen('lobbyScreen');
    const online = mode === 'online_host' || mode === 'online_guest';
    document.getElementById('onlineRoomPanel').style.display = online ? 'block' : 'none';
    document.getElementById('lobbyModeBadge').textContent =
      mode === 'online_host' ? '🌐 Online Co-op (Host - Chef 1)' :
      mode === 'online_guest' ? '🌐 Online Co-op (Guest - Chef 2)' :
      mode === 'solo' ? '🧑‍🍳 Solo 2 Đầu Bếp (Nhấn Tab đổi người)' : '👥 Local 2P Chung Bàn Phím';
    document.getElementById('roomCodeDisplay').textContent = NET.roomCode || '------';
    document.getElementById('btnStartLevel').disabled = mode === 'online_guest';
    document.getElementById('btnStartLevel').textContent = mode === 'online_guest' ? '⏳ Chờ Host bắt đầu...' : '▶ BẮT ĐẦU NẤU!';
    syncQualityUI();
    renderWorldAndLevels();
  }

  function renderWorldAndLevels() {
    const tabs = document.getElementById('worldTabs');
    tabs.innerHTML = '';
    WORLDS.forEach(w => {
      const b = document.createElement('button');
      b.className = 'world-tab' + (w.id === selectedWorld ? ' active' : '');
      b.textContent = w.name;
      b.style.setProperty('--w-accent', w.accent);
      b.onclick = () => { selectedWorld = w.id; renderWorldAndLevels(); };
      tabs.appendChild(b);
    });

    const grid = document.getElementById('levelGrid');
    grid.innerHTML = '';
    const maxU = maxUnlockedLevel();
    LEVELS.filter(l => l.world === selectedWorld).forEach(l => {
      const locked = l.id > maxU && currentMode !== 'online_guest';
      const st = savedStars[l.id] || 0;
      const div = document.createElement('div');
      div.className = 'lvl-card' + (l.id === selectedLevelId ? ' selected' : '') + (locked ? ' locked' : '');
      div.innerHTML = `
        <div class="row between">
          <b class="amber">Màn ${l.id}</b>
          <span class="stars">${'★'.repeat(st)}${'☆'.repeat(3 - st)}</span>
        </div>
        <div class="lvl-name">${l.name}</div>
        <div class="lvl-meta">${l.dishes.length} món · ${l.dur}s</div>
      `;
      div.onclick = () => {
        if (locked || currentMode === 'online_guest') return;
        selectedLevelId = l.id;
        if (NET.role === 'online_host') NET.send({ t: 'select_lvl', lvl: l.id });
        renderWorldAndLevels();
      };
      grid.appendChild(div);
    });

    const cur = LEVELS.find(l => l.id === selectedLevelId) || LEVELS[0];
    document.getElementById('selectedLvlTitle').textContent = `Màn ${cur.id} — ${cur.name} (★ ${cur.stars.join(' / ')})`;
    document.getElementById('selectedLvlDishes').innerHTML =
      '<b>Thực đơn:</b> ' + cur.dishes.map(d => `${RECIPES[d].name} <span class="muted">(${RECIPES[d].hint})</span>`).join(' · ');
    document.getElementById('selectedLvlTip').textContent = '💡 ' + cur.tip;
  }

  function startGame(levelId, mode) {
    selectedLevelId = levelId;
    const lvlObj = LEVELS.find(l => l.id === levelId) || LEVELS[0];
    const isHost = (mode !== 'online_guest');
    engine = new GameEngine(lvlObj, mode, isHost);
    lastOrderSig = '';
    p1WorkRepeat = 0;
    p2WorkRepeat = 0;

    document.getElementById('pauseModal').classList.remove('active');
    document.getElementById('resultModal').classList.remove('active');
    document.getElementById('inGamePing').style.display = (mode === 'online_host' || mode === 'online_guest') ? 'inline-flex' : 'none';
    document.getElementById('soloHint').textContent = mode === 'solo' ? '[SOLO: Nhấn TAB đổi P1 ↔ P2]' : '';
    document.getElementById('hudLvlLabel').textContent = `Màn ${lvlObj.id}`;
    document.getElementById('pauseRecipeGuide').innerHTML =
      `<b>Màn ${lvlObj.id}: ${lvlObj.name}</b><br/>` +
      lvlObj.dishes.map(d => `• <b>${RECIPES[d].name}:</b> ${RECIPES[d].hint}`).join('<br/>');

    SFX.clearTimers();
    showScreen('gameScreen');
    if (GFX && GFX.markMetricsDirty) GFX.markMetricsDirty();
    syncQualityUI();
    updateHud();

    lastTs = performance.now();
    if (rafId) cancelAnimationFrame(rafId);
    rafId = requestAnimationFrame(gameLoop);
  }

  function readP1() {
    return {
      dx: (keys.KeyD ? 1 : 0) - (keys.KeyA ? 1 : 0),
      dy: (keys.KeyS ? 1 : 0) - (keys.KeyW ? 1 : 0),
      pick: !!edge.KeyE, act: !!keys.KeyF, actJust: !!edge.KeyF,
      dash: !!edge.ShiftLeft, toss: !!edge.KeyQ
    };
  }

  function readP2() {
    return {
      dx: (keys.ArrowRight ? 1 : 0) - (keys.ArrowLeft ? 1 : 0),
      dy: (keys.ArrowDown ? 1 : 0) - (keys.ArrowUp ? 1 : 0),
      pick: !!edge.KeyK, act: !!keys.KeyL, actJust: !!edge.KeyL,
      dash: !!(edge.ShiftRight || edge.Space), toss: !!edge.KeyJ
    };
  }

  function dispatchPlayerActions(pid, inp, dt, isSlot0) {
    if (!inp) return;
    engine.inputs[pid].mx = inp.dx || 0;
    engine.inputs[pid].my = inp.dy || 0;
    if (inp.pick) engine.actionInteract(pid);
    if (inp.dash) engine.actionDash(pid);
    if (inp.toss) engine.actionThrow(pid);

    if (inp.actJust) {
      engine.actionWork(pid);
      if (isSlot0) p1WorkRepeat = 0.22; else p2WorkRepeat = 0.22;
    } else if (inp.act) {
      if (isSlot0) {
        p1WorkRepeat -= dt;
        if (p1WorkRepeat <= 0) { engine.actionWork(pid); p1WorkRepeat = 0.22; }
      } else {
        p2WorkRepeat -= dt;
        if (p2WorkRepeat <= 0) { engine.actionWork(pid); p2WorkRepeat = 0.22; }
      }
    } else {
      if (isSlot0) p1WorkRepeat = 0; else p2WorkRepeat = 0;
    }
  }

  function gameLoop(ts) {
    const rawDt = Math.max(0.001, (ts - lastTs) / 1000);
    const dt = Math.min(0.05, rawDt);
    lastTs = ts;
    if (!engine) return;

    const frameStart = performance.now();

    if (engine.mode === 'online_guest') {
      const a = readP1(), b = readP2();
      NET.send({
        t: 'input',
        d: {
          dx: a.dx || b.dx, dy: a.dy || b.dy,
          pick: a.pick || b.pick, act: a.act || b.act, actJust: a.actJust || b.actJust,
          dash: a.dash || b.dash, toss: a.toss || b.toss
        }
      });
    } else {
      if (engine.mode === 'solo') {
        const p1 = readP1();
        const active = engine.activeSolo;
        const idle = 1 - active;
        engine.inputs[idle].mx = 0;
        engine.inputs[idle].my = 0;
        dispatchPlayerActions(active, p1, dt, true);
      } else if (engine.mode === 'local') {
        dispatchPlayerActions(0, readP1(), dt, true);
        dispatchPlayerActions(1, readP2(), dt, false);
      } else {
        dispatchPlayerActions(0, readP1(), dt, true);
        const gi = { ...NET.guestInput };
        NET.guestInput.pick = false;
        NET.guestInput.actJust = false;
        NET.guestInput.dash = false;
        NET.guestInput.toss = false;
        dispatchPlayerActions(1, gi, dt, false);
      }
      engine.update(dt);
      if (engine.mode === 'online_host' && ts - NET.lastSync > 40) {
        NET.lastSync = ts;
        NET.send({ t: 'snap', s: engine.getSnapshot() });
      }
    }

    for (const k in edge) delete edge[k];

    if (dom.ctx && dom.canvas) {
      renderGame(dom.ctx, engine, dom.canvas);
    }

    const frameWorkMs = performance.now() - frameStart;
    perfFrames++;
    perfAccum += rawDt;
    frameMsSmooth = frameMsSmooth * 0.9 + frameWorkMs * 0.1;
    if (perfAccum >= 0.4) {
      fpsSmooth = Math.round(perfFrames / perfAccum);
      perfFrames = 0;
      perfAccum = 0;
      if (perfVisible) updatePerfOverlay();
    }

    hudAccum += dt;
    if (hudAccum >= 0.08) { hudAccum = 0; updateHud(); }

    if (engine.finished) { showResults(); return; }
    rafId = requestAnimationFrame(gameLoop);
  }

  function updatePerfOverlay() {
    const el = dom.perfOverlay;
    if (!el || !engine || !GFX) return;
    const st = renderGame.stats || { drawCalls: 0, activeLights: 0, cachedSprites: 0 };
    el.innerHTML =
      `<div style="color:#22d3ee;font-weight:800">⚡ ENGINE TELEMETRY v5 (F3)</div>` +
      `FPS: <b style="color:${fpsSmooth >= 55 ? '#4ade80' : '#fbbf24'}">${fpsSmooth}</b> · Frame: <b>${frameMsSmooth.toFixed(2)} ms</b><br/>` +
      `Quality: <b style="color:#fbbf24">${GFX.preset.label}</b> · DPR: <b>${GFX.dpr.toFixed(2)}x</b><br/>` +
      `Canvas: <b>${GFX.physW}×${GFX.physH}</b> (Tile ${GFX.ts}px)<br/>` +
      `Draw Calls: <b>${st.drawCalls}</b> · Lights: <b>${st.activeLights}</b> · FX: <b>${engine.activeParticleCount}</b><br/>` +
      `Cache: <b>${st.cachedSprites || 0}</b> sprites · BO: <b>${GFX.lightCanvas ? '0.5x' : 'idle'}</b>`;
  }

  function updateHud() {
    if (!engine) return;
    dom.hudScore.textContent = engine.score;
    dom.hudCombo.textContent = 'x' + Math.max(1, engine.combo);
    const sec = Math.ceil(engine.timeLeft);
    const timeEl = dom.hudTime;
    timeEl.textContent = `${String(Math.floor(sec / 60)).padStart(2, '0')}:${String(sec % 60).padStart(2, '0')}`;
    timeEl.style.color = sec <= 25 ? '#f87171' : '#f8fafc';

    const st = engine.lvl.stars;
    const curStars = engine.score >= st[2] ? 3 : engine.score >= st[1] ? 2 : engine.score >= st[0] ? 1 : 0;
    dom.hudStars.textContent = '★'.repeat(curStars) + '☆'.repeat(3 - curStars);

    const bnr = dom.banner;
    if (engine.bannerTimer > 0 && engine.banner) {
      bnr.textContent = engine.banner;
      bnr.style.display = 'block';
    } else {
      bnr.style.display = 'none';
    }

    const bar = dom.ordersBar;
    const sig = engine.orders.map(o => o.uid).join(',');
    if (sig !== lastOrderSig) {
      lastOrderSig = sig;
      bar.innerHTML = engine.orders.map(o => {
        const rec = RECIPES[o.dishId];
        const thumb = GFX ? GFX.getDishThumb(o.dishId) : '';
        const ings = rec.crates.map(c =>
          `<span class="ing-chip" style="background:${INGREDIENTS[c].color}">${INGREDIENTS[c].short}</span>`
        ).join('');
        return `<div class="order-card ${o.vip ? 'vip' : ''}" data-uid="${o.uid}">
          <div class="order-head">
            ${thumb ? `<img class="order-thumb" src="${thumb}" alt="${rec.name}" />` : ''}
            <div class="order-meta">
              <div class="order-title">${o.vip ? '👑 ' : ''}${rec.name}</div>
              <div class="order-ings">${ings}</div>
            </div>
          </div>
          <div class="order-timer"><div class="order-timer-fill" id="ot_${o.uid}"></div></div>
        </div>`;
      }).join('');
    }

    for (let i = 0; i < engine.orders.length; i++) {
      const o = engine.orders[i];
      const fill = document.getElementById('ot_' + o.uid);
      if (!fill) continue;
      const pct = Math.max(0, Math.min(1, o.time / Math.max(1, o.maxTime)));
      const col = pct > 0.5 ? '#10b981' : pct > 0.25 ? '#f59e0b' : '#ef4444';
      fill.style.transform = `scaleX(${pct})`;
      fill.style.background = col;
    }
  }

  function togglePause() {
    if (!engine) return;
    engine.paused = !engine.paused;
    document.getElementById('pauseModal').classList.toggle('active', engine.paused);
    syncQualityUI();
  }

  function showResults() {
    const st = engine.lvl.stars;
    const stars = engine.score >= st[2] ? 3 : engine.score >= st[1] ? 2 : engine.score >= st[0] ? 1 : 0;
    if (stars > (savedStars[engine.lvl.id] || 0)) {
      savedStars[engine.lvl.id] = stars;
      try { localStorage.setItem(SAVE_KEY, JSON.stringify(savedStars)); } catch (e) {}
    }
    document.getElementById('resTitle').textContent =
      stars > 0 ? (engine.lvl.id === 25 && stars === 3 ? '🏆 IRON CHEF VÔ ĐỊCH!' : '🎉 HOÀN THÀNH MÀN!') : '⏰ HẾT GIỜ — THỬ LẠI NHÉ!';
    document.getElementById('resStars').textContent = '★'.repeat(stars) + '☆'.repeat(3 - stars);
    document.getElementById('resScore').textContent = engine.score + ' điểm';
    document.getElementById('resDetails').innerHTML =
      `Món giao thành công: <b>${engine.servedCount}</b> · Đơn quá hạn: <b>${engine.failedCount}</b><br/>` +
      `Mốc sao Màn ${engine.lvl.id}: ★ ${st[0]} · ★★ ${st[1]} · ★★★ ${st[2]}`;
    document.getElementById('btnResNext').style.display = (engine.lvl.id < 25 && currentMode !== 'online_guest') ? 'inline-flex' : 'none';
    document.getElementById('resultModal').classList.add('active');
  }

  document.querySelectorAll('.quality-sync').forEach(sel => {
    sel.addEventListener('change', () => applyQuality(sel.value));
  });
  document.querySelectorAll('.q-btn').forEach(b => {
    b.addEventListener('click', () => applyQuality(b.dataset.q));
  });
  const btnQCycle = document.getElementById('btnQualityCycle');
  if (btnQCycle) btnQCycle.onclick = () => { GFX.cycleQuality(); GFX.markMetricsDirty(); syncQualityUI(); };
  const btnPerf = document.getElementById('btnPerfToggle');
  if (btnPerf) btnPerf.onclick = togglePerfOverlay;

  document.getElementById('btnCreateRoom').onclick = () => {
    const st = document.getElementById('netStatusHome');
    st.textContent = '⏳ Đang khởi tạo phòng WebRTC P2P...';
    NET.hostRoom(() => {
      st.textContent = '';
      openLobby('online_host');
      updateLobbyOnlineUI(false);
    }, err => { st.textContent = err; });
  };

  document.getElementById('btnJoinRoom').onclick = () => {
    const code = document.getElementById('joinCodeInput').value.trim();
    const st = document.getElementById('netStatusHome');
    if (!code) { st.textContent = 'Vui lòng nhập mã phòng 6 ký tự!'; return; }
    st.textContent = '⏳ Đang kết nối tới phòng ' + code.toUpperCase() + '...';
    NET.joinRoom(code, () => {
      st.textContent = '';
      openLobby('online_guest');
      updateLobbyOnlineUI(true);
    }, err => { st.textContent = err; });
  };

  document.getElementById('btnLocalCoop').onclick = () => { NET.cleanup(); openLobby('local'); };
  document.getElementById('btnSoloMode').onclick = () => { NET.cleanup(); openLobby('solo'); };
  document.getElementById('btnBackHome').onclick = () => { NET.cleanup(); showScreen('homeScreen'); };

  document.getElementById('btnUnlockAll').onclick = () => {
    unlockAll = !unlockAll;
    document.getElementById('btnUnlockAll').textContent = unlockAll ? '✅ Đã Mở 25/25 Màn' : '🔓 Mở Khóa Cả 25 Màn';
    renderWorldAndLevels();
  };

  document.getElementById('btnCopyLink').onclick = () => {
    const url = `${location.origin}${location.pathname}?room=${NET.roomCode}`;
    navigator.clipboard?.writeText(url);
    document.getElementById('btnCopyLink').textContent = '✅ Đã Copy Link!';
    setTimeout(() => { document.getElementById('btnCopyLink').textContent = '📋 Copy Link Mời'; }, 2000);
  };

  document.getElementById('btnStartLevel').onclick = () => {
    if (currentMode === 'online_host') NET.send({ t: 'start_game', lvl: selectedLevelId });
    startGame(selectedLevelId, currentMode);
  };

  document.getElementById('btnPause').onclick = togglePause;
  document.getElementById('btnResume').onclick = togglePause;
  document.getElementById('btnRestart').onclick = () => startGame(selectedLevelId, currentMode);
  document.getElementById('btnQuitLobby').onclick = () => {
    if (rafId) cancelAnimationFrame(rafId);
    SFX.clearTimers();
    engine = null;
    document.getElementById('pauseModal').classList.remove('active');
    openLobby(currentMode);
  };
  document.getElementById('btnResRetry').onclick = () => startGame(selectedLevelId, currentMode);
  document.getElementById('btnResNext').onclick = () => {
    const next = Math.min(25, selectedLevelId + 1);
    if (currentMode === 'online_host') NET.send({ t: 'start_game', lvl: next });
    startGame(next, currentMode);
  };
  document.getElementById('btnResLobby').onclick = () => {
    if (rafId) cancelAnimationFrame(rafId);
    SFX.clearTimers();
    engine = null;
    document.getElementById('resultModal').classList.remove('active');
    openLobby(currentMode);
  };
  document.getElementById('btnMute').onclick = () => {
    SFX.muted = !SFX.muted;
    document.getElementById('btnMute').textContent = SFX.muted ? '🔇' : '🔊';
  };
  document.querySelectorAll('.emote-btn').forEach(b => {
    b.onclick = () => {
      if (!engine) return;
      const code = Number(b.dataset.em);
      const pid = engine.mode === 'online_guest' ? 1 : (engine.mode === 'solo' ? engine.activeSolo : 0);
      engine.actionEmote(pid, code);
      NET.send({ t: 'emote', pid, code });
    };
  });

  syncQualityUI();

  const params = new URLSearchParams(location.search);
  if (params.get('room')) {
    document.getElementById('joinCodeInput').value = params.get('room').toUpperCase();
    document.getElementById('netStatusHome').textContent = '📎 Đã điền mã phòng từ link mời — nhấn "Vào Phòng" để chơi!';
  }
})();
