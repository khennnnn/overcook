(() => {
  "use strict";
  const { WORLDS, LEVELS, RECIPES, INGREDIENTS, GameEngine, renderGame, SFX, NET } = window.NB;

  const SAVE_KEY = 'neon_bistro_stars_v1';
  let savedStars = JSON.parse(localStorage.getItem(SAVE_KEY) || '{}');
  let unlockAll = false;
  let selectedWorld = 1;
  let selectedLevelId = 1;
  let currentMode = 'local';
  let engine = null;
  let rafId = null;
  let lastTs = 0;
  let hudAccum = 0;

  const keys = {};
  const edge = {};

  window.addEventListener('keydown', e => {
    if (e.target.tagName === 'INPUT') return;
    const k = e.code;
    if (!keys[k]) edge[k] = true;
    keys[k] = true;
    if (k === 'Tab' && engine && engine.mode === 'solo') {
      e.preventDefault();
      engine.activeSoloIdx = 1 - engine.activeSoloIdx;
      SFX.pick();
    }
    if (k === 'Escape' && engine && !engine.finished) togglePause();
    if (engine && ['Digit1', 'Digit2', 'Digit3', 'Digit4', 'Digit5', 'Digit6'].includes(k)) {
      const code = Number(k.replace('Digit', ''));
      const pid = engine.mode === 'online_guest' ? 1 : (engine.mode === 'solo' ? engine.activeSoloIdx : 0);
      engine.triggerEmote(pid, code);
      NET.send({ t: 'emote', pid, code });
    }
    if (['ArrowUp', 'ArrowDown', 'ArrowLeft', 'ArrowRight', 'Space'].includes(k) && engine) e.preventDefault();
  });

  window.addEventListener('keyup', e => { keys[e.code] = false; });

  function showScreen(id) {
    document.querySelectorAll('.screen').forEach(s => s.classList.remove('active'));
    document.getElementById(id).classList.add('active');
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
    onEmote: (pid, code) => { if (engine) engine.triggerEmote(pid, code); }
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
    renderWorldAndLevels();
  }

  function renderWorldAndLevels() {
    const tabs = document.getElementById('worldTabs');
    tabs.innerHTML = '';
    WORLDS.forEach(w => {
      const b = document.createElement('button');
      b.className = 'world-tab' + (w.id === selectedWorld ? ' active' : '');
      b.textContent = w.name;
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
        <div style="font-weight:800;font-size:13px;margin:4px 0">${l.name}</div>
        <div style="font-size:11px;color:#94a3b8">${l.dishes.length} món · ${l.dur}s</div>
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
    engine = new GameEngine(levelId, mode);
    document.getElementById('pauseModal').classList.remove('active');
    document.getElementById('resultModal').classList.remove('active');
    document.getElementById('inGamePing').style.display = (mode === 'online_host' || mode === 'online_guest') ? 'inline-flex' : 'none';
    document.getElementById('soloHint').textContent = mode === 'solo' ? '[SOLO: Nhấn TAB đổi giữa P1 & P2]' : '';
    document.getElementById('hudLvlLabel').textContent = `Màn ${levelId}`;
    document.getElementById('pauseRecipeGuide').innerHTML =
      `<b>Màn ${levelId}: ${engine.level.name}</b><br/>` +
      engine.level.dishes.map(d => `• <b>${RECIPES[d].name}:</b> ${RECIPES[d].hint}`).join('<br/>');
    showScreen('gameScreen');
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

  function gameLoop(ts) {
    const dt = Math.min(0.05, (ts - lastTs) / 1000);
    lastTs = ts;
    if (!engine) return;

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
      let inps;
      if (engine.mode === 'solo') {
        const p1 = readP1();
        inps = engine.activeSoloIdx === 0 ? [p1, { dx: 0, dy: 0 }] : [{ dx: 0, dy: 0 }, p1];
      } else if (engine.mode === 'local') {
        inps = [readP1(), readP2()];
      } else {
        const gi = { ...NET.guestInput };
        NET.guestInput.pick = false; NET.guestInput.actJust = false; NET.guestInput.dash = false; NET.guestInput.toss = false;
        inps = [readP1(), gi];
      }
      engine.step(dt, inps);
      if (engine.mode === 'online_host' && ts - NET.lastSync > 40) {
        NET.lastSync = ts;
        NET.send({ t: 'snap', s: engine.getSnapshot() });
      }
    }

    for (const k in edge) delete edge[k];

    const canvas = document.getElementById('gameCanvas');
    renderGame(canvas.getContext('2d'), engine, canvas);

    hudAccum += dt;
    if (hudAccum >= 0.1) { hudAccum = 0; updateHud(); }

    if (engine.finished) { showResults(); return; }
    rafId = requestAnimationFrame(gameLoop);
  }

  function updateHud() {
    if (!engine) return;
    document.getElementById('hudScore').textContent = engine.score;
    document.getElementById('hudCombo').textContent = 'x' + engine.combo;
    const sec = Math.ceil(engine.timeLeft);
    const timeEl = document.getElementById('hudTime');
    timeEl.textContent = `${String(Math.floor(sec / 60)).padStart(2, '0')}:${String(sec % 60).padStart(2, '0')}`;
    timeEl.style.color = sec <= 25 ? '#ef4444' : '#f8fafc';

    const st = engine.level.stars;
    const curStars = engine.score >= st[2] ? 3 : engine.score >= st[1] ? 2 : engine.score >= st[0] ? 1 : 0;
    document.getElementById('hudStarsPreview').textContent = '★'.repeat(curStars) + '☆'.repeat(3 - curStars);

    const bnr = document.getElementById('bannerMsg');
    if (engine.bannerT > 0 && engine.banner) { bnr.textContent = engine.banner; bnr.style.display = 'block'; }
    else bnr.style.display = 'none';

    const bar = document.getElementById('ordersBar');
    bar.innerHTML = engine.orders.map(o => {
      const rec = RECIPES[o.dishId];
      const pct = Math.max(0, Math.min(100, (o.time / o.maxTime) * 100));
      const col = pct > 50 ? '#10b981' : pct > 25 ? '#f59e0b' : '#ef4444';
      const ings = rec.crates.map(c => `<span class="ing-chip" style="background:${INGREDIENTS[c].color}">${INGREDIENTS[c].short}</span>`).join('');
      return `<div class="order-card ${o.vip ? 'vip' : ''}">
        <div class="order-title">${o.vip ? '⭐ ' : ''}${rec.name}</div>
        <div class="order-ings">${ings}</div>
        <div class="order-timer"><div class="order-timer-fill" style="width:${pct}%;background:${col}"></div></div>
      </div>`;
    }).join('');
  }

  function togglePause() {
    if (!engine) return;
    engine.paused = !engine.paused;
    document.getElementById('pauseModal').classList.toggle('active', engine.paused);
  }

  function showResults() {
    const st = engine.level.stars;
    const stars = engine.score >= st[2] ? 3 : engine.score >= st[1] ? 2 : engine.score >= st[0] ? 1 : 0;
    if (stars > (savedStars[engine.level.id] || 0)) {
      savedStars[engine.level.id] = stars;
      localStorage.setItem(SAVE_KEY, JSON.stringify(savedStars));
    }
    document.getElementById('resTitle').textContent =
      stars > 0 ? (engine.level.id === 25 && stars === 3 ? '🏆 IRON CHEF VÔ ĐỊCH!' : '🎉 HOÀN THÀNH MÀN!') : '⏰ HẾT GIỜ — THỬ LẠI NHÉ!';
    document.getElementById('resStars').textContent = '★'.repeat(stars) + '☆'.repeat(3 - stars);
    document.getElementById('resScore').textContent = engine.score + ' điểm';
    document.getElementById('resDetails').innerHTML =
      `Món giao thành công: <b>${engine.served}</b> · Tiền Tip: <b>+${engine.tips}</b> · Đơn quá hạn: <b>${engine.failed}</b><br/>` +
      `Mốc sao Màn ${engine.level.id}: ★ ${st[0]} · ★★ ${st[1]} · ★★★ ${st[2]}`;
    document.getElementById('btnResNext').style.display = (engine.level.id < 25 && currentMode !== 'online_guest') ? 'inline-flex' : 'none';
    document.getElementById('resultModal').classList.add('active');
  }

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
    engine = null;
    document.getElementById('resultModal').classList.remove('active');
    openLobby(currentMode);
  };
  document.getElementById('btnMute').onclick = () => {
    SFX.muted = !SFX.muted;
    document.getElementById('btnMute').textContent = SFX.muted ? '🔇 Tắt tiếng' : '🔊 Âm thanh';
  };
  document.querySelectorAll('.emote-btn').forEach(b => {
    b.onclick = () => {
      if (!engine) return;
      const code = Number(b.dataset.em);
      const pid = engine.mode === 'online_guest' ? 1 : (engine.mode === 'solo' ? engine.activeSoloIdx : 0);
      engine.triggerEmote(pid, code);
      NET.send({ t: 'emote', pid, code });
    };
  });

  const params = new URLSearchParams(location.search);
  if (params.get('room')) {
    document.getElementById('joinCodeInput').value = params.get('room').toUpperCase();
    document.getElementById('netStatusHome').textContent = '📎 Đã điền mã phòng từ link mời — nhấn "Vào Phòng" để chơi!';
  }
})();
