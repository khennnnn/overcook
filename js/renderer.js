window.NB = window.NB || {};

(function () {
  "use strict";

  const APP_MAP = { O: 'pot', A: 'pan', Y: 'fryer', I: 'rice_cooker', M: 'steamer', V: 'oven', W: 'mixer' };

  const fxState = {
    lastScore: 0,
    lastFailed: 0,
    lastFireCount: 0,
    lastLvlId: -1,
    shakeMag: 0,
    serveFlash: 0,
    failFlash: 0,
    drawCalls: 0,
    renderQueue: [],
    queueLen: 0,
    lights: []
  };
  for (let i = 0; i < 220; i++) {
    fxState.renderQueue.push({ y: 0, kind: 0, ref: null, x: 0 });
  }
  for (let i = 0; i < 64; i++) {
    fxState.lights.push({ x: 0, y: 0, r: 0, glow: null, alpha: 0 });
  }

  function pushEntity(y, kind, ref, x) {
    if (fxState.queueLen >= fxState.renderQueue.length) {
      fxState.renderQueue.push({ y, kind, ref, x });
    } else {
      const slot = fxState.renderQueue[fxState.queueLen];
      slot.y = y; slot.kind = kind; slot.ref = ref; slot.x = x || 0;
    }
    fxState.queueLen++;
  }

  function sortQueue(n) {
    const arr = fxState.renderQueue;
    for (let i = 1; i < n; i++) {
      const cur = arr[i];
      let j = i - 1;
      while (j >= 0 && arr[j].y > cur.y) {
        arr[j + 1] = arr[j];
        j--;
      }
      arr[j + 1] = cur;
    }
  }

  function drawPillBar(ctx, x, y, w, h, pct, colA, colB) {
    const rr = window.NB.roundedRectPath;
    const p = Math.max(0, Math.min(1, pct));
    ctx.save();
    rr(ctx, x - 1, y - 1, w + 2, h + 2, (h + 2) * 0.5);
    ctx.fillStyle = 'rgba(6, 9, 18, 0.88)';
    ctx.fill();
    ctx.strokeStyle = 'rgba(255,255,255,0.22)';
    ctx.lineWidth = 1;
    ctx.stroke();

    if (p > 0.01) {
      const fw = Math.max(h * 0.8, w * p);
      rr(ctx, x, y, Math.min(w, fw), h, h * 0.5);
      const g = ctx.createLinearGradient(x, y, x, y + h);
      g.addColorStop(0, colA);
      g.addColorStop(1, colB || colA);
      ctx.fillStyle = g;
      ctx.fill();
      ctx.fillStyle = 'rgba(255,255,255,0.34)';
      ctx.fillRect(x + 2, y + 1, Math.max(0, Math.min(w, fw) - 4), Math.max(1, h * 0.3));
    }
    ctx.restore();
    fxState.drawCalls += 3;
  }

  function drawDynamicFloorTile(ctx, eng, tile, ts, t, world, preset, addLight) {
    const px = tile.x * ts;
    const py = tile.y * ts;
    const cx = px + ts * 0.5;
    const cy = py + ts * 0.5;
    const ch = tile.t;

    if (ch === '~') {
      const wg = ctx.createLinearGradient(px, py, px, py + ts);
      if (world.id === 5) {
        wg.addColorStop(0, '#0f0724');
        wg.addColorStop(1, '#1e1042');
      } else {
        wg.addColorStop(0, '#0c2d48');
        wg.addColorStop(1, '#081f33');
      }
      ctx.fillStyle = wg;
      ctx.fillRect(px, py, ts, ts);

      if (tile.y > 0 && eng.tiles[tile.y - 1][tile.x] !== '~') {
        const es = ctx.createLinearGradient(0, py, 0, py + ts * 0.28);
        es.addColorStop(0, 'rgba(0,0,0,0.65)');
        es.addColorStop(1, 'rgba(0,0,0,0)');
        ctx.fillStyle = es;
        ctx.fillRect(px, py, ts, ts * 0.28);
      }

      if (preset.animatedWater) {
        const wave = Math.sin(t * 2.4 + tile.x * 0.9 + tile.y * 0.6);
        const wave2 = Math.cos(t * 1.8 - tile.x * 0.7 + tile.y * 1.1);
        ctx.strokeStyle = world.id === 5 ? 'rgba(192,132,252,0.32)' : 'rgba(125,211,252,0.28)';
        ctx.lineWidth = Math.max(1.2, ts * 0.032);
        ctx.beginPath();
        ctx.moveTo(px + ts * 0.12, cy - ts * 0.16 + wave * 2.5);
        ctx.quadraticCurveTo(cx, cy - ts * 0.24 - wave * 2.5, px + ts * 0.88, cy - ts * 0.16 + wave * 2.5);
        ctx.moveTo(px + ts * 0.18, cy + ts * 0.2 + wave2 * 2.2);
        ctx.quadraticCurveTo(cx, cy + ts * 0.12 - wave2 * 2.2, px + ts * 0.82, cy + ts * 0.2 + wave2 * 2.2);
        ctx.stroke();
        ctx.fillStyle = world.id === 5 ? 'rgba(34,211,238,0.22)' : 'rgba(186,230,253,0.18)';
        ctx.beginPath();
        ctx.ellipse(cx + wave * ts * 0.12, cy + wave2 * ts * 0.1, ts * 0.16, ts * 0.06, 0.2, 0, Math.PI * 2);
        ctx.fill();
      }
      fxState.drawCalls += 3;
      return;
    }

    if (ch === '=') {
      if (eng.bridgeOpen) {
        const bg = ctx.createLinearGradient(px, py, px + ts, py);
        bg.addColorStop(0, '#475569');
        bg.addColorStop(0.5, '#64748b');
        bg.addColorStop(1, '#334155');
        ctx.fillStyle = bg;
        ctx.fillRect(px + 1, py + 1, ts - 2, ts - 2);
        ctx.fillStyle = 'rgba(15,23,42,0.34)';
        for (let i = 1; i <= 3; i++) {
          ctx.fillRect(px + 4, py + (ts * i) * 0.25, ts - 8, 2);
        }
        ctx.fillStyle = eng.bridgeWarn ? ((Math.floor(t * 10) & 1) ? '#ef4444' : '#facc15') : '#f59e0b';
        ctx.fillRect(px + 1, py + 1, 4, ts - 2);
        ctx.fillRect(px + ts - 5, py + 1, 4, ts - 2);
        if (eng.bridgeWarn) {
          ctx.fillStyle = 'rgba(239,68,68,0.28)';
          ctx.fillRect(px, py, ts, ts);
          addLight(cx, cy, ts * 1.15, 'fire', 0.45);
        }
      } else {
        ctx.fillStyle = '#060c18';
        ctx.fillRect(px, py, ts, ts);
        ctx.strokeStyle = 'rgba(239,68,68,0.45)';
        ctx.lineWidth = 1.5;
        ctx.setLineDash([4, 4]);
        ctx.strokeRect(px + 3, py + 3, ts - 6, ts - 6);
        ctx.setLineDash([]);
      }
      fxState.drawCalls += 4;
      return;
    }

    if (ch === '>' || ch === '<') {
      const dir = (ch === '>' ? 1 : -1) * eng.conveyorDir;
      ctx.fillStyle = '#334155';
      ctx.fillRect(px, py + 2, ts, ts - 4);
      ctx.fillStyle = '#111827';
      ctx.fillRect(px, py + 6, ts, ts - 12);
      ctx.fillStyle = '#94a3b8';
      ctx.fillRect(px, py + 2, ts, 3);
      ctx.fillRect(px, py + ts - 5, ts, 3);
      const phase = ((t * 2.2 * dir) % 1 + 1) % 1;
      ctx.save();
      ctx.beginPath();
      ctx.rect(px, py + 6, ts, ts - 12);
      ctx.clip();
      ctx.strokeStyle = 'rgba(56,189,248,0.75)';
      ctx.lineWidth = Math.max(2, ts * 0.055);
      ctx.lineCap = 'round';
      ctx.lineJoin = 'round';
      for (let k = -1; k <= 2; k++) {
        const ox = px + (k * 0.5 + phase * 0.5) * ts;
        const tip = dir > 0 ? ts * 0.14 : -ts * 0.14;
        ctx.beginPath();
        ctx.moveTo(ox - tip, cy - ts * 0.18);
        ctx.lineTo(ox + tip, cy);
        ctx.lineTo(ox - tip, cy + ts * 0.18);
        ctx.stroke();
      }
      ctx.restore();
      fxState.drawCalls += 5;
      return;
    }

    if (ch === 'o') {
      const shimmer = 0.5 + 0.5 * Math.sin(t * 2.8 + tile.x * 1.1 + tile.y * 0.8);
      const og = ctx.createRadialGradient(cx, cy, 2, cx, cy, ts * 0.62);
      if (world.id === 5) {
        og.addColorStop(0, `rgba(125,211,252,${0.26 + shimmer * 0.12})`);
        og.addColorStop(0.7, 'rgba(56,189,248,0.16)');
        og.addColorStop(1, 'rgba(14,165,233,0.04)');
      } else {
        og.addColorStop(0, `rgba(250,204,21,${0.22 + shimmer * 0.10})`);
        og.addColorStop(0.65, 'rgba(161,98,7,0.22)');
        og.addColorStop(1, 'rgba(15,23,42,0.08)');
      }
      ctx.fillStyle = og;
      ctx.fillRect(px, py, ts, ts);
      ctx.strokeStyle = 'rgba(255,255,255,0.24)';
      ctx.lineWidth = 1.5;
      ctx.beginPath();
      ctx.arc(cx - ts * 0.1, cy - ts * 0.1, ts * 0.22, -2.4, -0.9);
      ctx.stroke();
      fxState.drawCalls += 2;
      return;
    }

    if (ch === ':') {
      ctx.fillStyle = '#181d29';
      ctx.fillRect(px, py, ts, ts);
      ctx.fillStyle = 'rgba(241,245,249,0.78)';
      ctx.fillRect(px + ts * 0.16, py + ts * 0.24, ts * 0.68, ts * 0.18);
      ctx.fillRect(px + ts * 0.16, py + ts * 0.58, ts * 0.68, ts * 0.18);
      fxState.drawCalls += 2;
      return;
    }

    if (ch === 'D') {
      ctx.fillStyle = 'rgba(15,23,42,0.45)';
      ctx.fillRect(px, py + ts * 0.16, ts, ts * 0.68);
      ctx.fillStyle = '#475569';
      for (let i = 0; i < 3; i++) {
        ctx.fillRect(px + ts * (0.14 + i * 0.33), py + ts * 0.2, ts * 0.12, ts * 0.6);
      }
      ctx.fillStyle = '#cbd5e1';
      ctx.fillRect(px, py + ts * 0.24, ts, 3);
      ctx.fillRect(px, py + ts * 0.72, ts, 3);
      fxState.drawCalls += 4;
      return;
    }

    if (ch === '!') {
      const urgent = eng.blackout;
      const pulse = 0.5 + 0.5 * Math.sin(t * (urgent ? 10 : 4.2));
      ctx.fillStyle = '#1e293b';
      window.NB.roundedRectPath(ctx, px + ts * 0.14, py + ts * 0.14, ts * 0.72, ts * 0.72, ts * 0.16);
      ctx.fill();
      ctx.strokeStyle = urgent ? '#ef4444' : '#38bdf8';
      ctx.lineWidth = 2;
      ctx.stroke();

      ctx.fillStyle = urgent ? `rgba(239,68,68,${0.55 + pulse * 0.45})` : `rgba(56,189,248,${0.45 + pulse * 0.35})`;
      ctx.beginPath();
      ctx.arc(cx, cy, ts * 0.22, 0, Math.PI * 2);
      ctx.fill();
      ctx.fillStyle = '#fff';
      ctx.font = window.NB.GFX.fonts.sm;
      ctx.textAlign = 'center';
      ctx.textBaseline = 'middle';
      ctx.fillText('F', cx, cy + 0.5);
      addLight(cx, cy, ts * (urgent ? 1.8 : 1.15), urgent ? 'fire' : 'cyan', urgent ? (0.55 + pulse * 0.35) : 0.4);
      fxState.drawCalls += 4;
      return;
    }

    if ('()[]'.includes(ch)) {
      const isPairA = (ch === '(' || ch === ')');
      const col1 = isPairA ? '#22d3ee' : '#e879f9';
      const col2 = isPairA ? '#3b82f6' : '#a855f7';
      const g = ctx.createRadialGradient(cx, cy, 2, cx, cy, ts * 0.46);
      g.addColorStop(0, '#ffffff');
      g.addColorStop(0.32, col1);
      g.addColorStop(0.7, col2);
      g.addColorStop(1, 'rgba(0,0,0,0)');
      ctx.fillStyle = g;
      ctx.beginPath();
      ctx.arc(cx, cy, ts * 0.46, 0, Math.PI * 2);
      ctx.fill();

      ctx.save();
      ctx.translate(cx, cy);
      ctx.rotate(t * (isPairA ? 3.2 : -3.2));
      ctx.strokeStyle = 'rgba(255,255,255,0.82)';
      ctx.lineWidth = Math.max(1.8, ts * 0.045);
      for (let a = 0; a < 3; a++) {
        const ang = (a * Math.PI * 2) / 3;
        ctx.beginPath();
        ctx.arc(0, 0, ts * 0.32, ang, ang + 1.1);
        ctx.stroke();
      }
      ctx.restore();
      addLight(cx, cy, ts * 1.45, isPairA ? 'cyan' : 'purple', 0.52);
      fxState.drawCalls += 4;
    }
  }

  function drawItem25D(ctx, cx, cy, sz, item, t, GFX) {
    if (!item) return;

    ctx.fillStyle = 'rgba(0,0,0,0.34)';
    ctx.beginPath();
    ctx.ellipse(cx, cy + sz * 0.34, sz * 0.36, sz * 0.14, 0, 0, Math.PI * 2);
    ctx.fill();

    if (item.kind === 'extinguisher') {
      const w = sz * 0.36, h = sz * 0.62;
      const cg = ctx.createLinearGradient(cx - w * 0.5, cy, cx + w * 0.5, cy);
      cg.addColorStop(0, '#991b1b');
      cg.addColorStop(0.35, '#ef4444');
      cg.addColorStop(0.6, '#fca5a5');
      cg.addColorStop(1, '#7f1d1d');
      window.NB.roundedRectPath(ctx, cx - w * 0.5, cy - h * 0.42, w, h, w * 0.36);
      ctx.fillStyle = cg;
      ctx.fill();
      ctx.strokeStyle = '#450a0a';
      ctx.lineWidth = 1.2;
      ctx.stroke();
      ctx.fillStyle = 'rgba(255,255,255,0.85)';
      ctx.fillRect(cx - w * 0.46, cy - h * 0.06, w * 0.92, h * 0.2);
      ctx.fillStyle = '#e2e8f0';
      ctx.fillRect(cx - w * 0.2, cy - h * 0.62, w * 0.4, h * 0.22);
      ctx.strokeStyle = '#0f172a';
      ctx.lineWidth = Math.max(2, sz * 0.06);
      ctx.beginPath();
      ctx.moveTo(cx + w * 0.1, cy - h * 0.55);
      ctx.quadraticCurveTo(cx + w * 0.72, cy - h * 0.5, cx + w * 0.58, cy - h * 0.1);
      ctx.stroke();
      fxState.drawCalls += 5;
      return;
    }

    if (item.kind === 'plate') {
      const r = sz * 0.44;
      const pg = ctx.createLinearGradient(cx - r, cy - r, cx + r, cy + r);
      if (item.dirty) {
        pg.addColorStop(0, '#a8a29e');
        pg.addColorStop(1, '#57534e');
      } else {
        pg.addColorStop(0, '#ffffff');
        pg.addColorStop(1, '#cbd5e1');
      }
      ctx.fillStyle = pg;
      ctx.beginPath();
      ctx.arc(cx, cy, r, 0, Math.PI * 2);
      ctx.fill();
      ctx.strokeStyle = item.dishId ? '#10b981' : (item.dirty ? '#44403c' : '#94a3b8');
      ctx.lineWidth = item.dishId ? 2.4 : 1.4;
      ctx.stroke();

      ctx.strokeStyle = item.dirty ? 'rgba(68,64,60,0.4)' : 'rgba(148,163,184,0.45)';
      ctx.lineWidth = 1;
      ctx.beginPath();
      ctx.arc(cx, cy, r * 0.72, 0, Math.PI * 2);
      ctx.stroke();

      if (item.dirty) {
        ctx.fillStyle = 'rgba(120,53,15,0.48)';
        ctx.beginPath(); ctx.ellipse(cx - r * 0.2, cy + r * 0.1, r * 0.28, r * 0.18, 0.4, 0, Math.PI * 2); ctx.fill();
        ctx.fillStyle = 'rgba(153,27,27,0.42)';
        ctx.beginPath(); ctx.arc(cx + r * 0.24, cy - r * 0.16, r * 0.18, 0, Math.PI * 2); ctx.fill();
        fxState.drawCalls += 4;
        return;
      }

      if (item.dishId && GFX.dishSprites[item.dishId]) {
        const ds = sz * 0.96;
        ctx.drawImage(GFX.dishSprites[item.dishId], cx - ds * 0.5, cy - ds * 0.52, ds, ds);
        if (GFX.sparkleSprite) {
          const sp = 0.55 + 0.45 * Math.sin(t * 5.2 + cx);
          const ssz = sz * (0.28 + sp * 0.12);
          ctx.globalAlpha = 0.65 + sp * 0.35;
          ctx.drawImage(GFX.sparkleSprite, cx + r * 0.45 - ssz * 0.5, cy - r * 0.55 - ssz * 0.5, ssz, ssz);
          ctx.globalAlpha = 1;
        }
        fxState.drawCalls += 4;
        return;
      }

      const list = item.items || [];
      for (let i = 0; i < list.length; i++) {
        const parts = list[i].split(':');
        const spr = GFX.getItemSprite(parts[0], parts[1] || 'raw');
        const ang = (i / Math.max(1, list.length)) * Math.PI * 2 - 0.6;
        const dist = list.length > 1 ? r * 0.34 : 0;
        const ox = Math.cos(ang) * dist;
        const oy = Math.sin(ang) * dist;
        const isz = sz * (list.length > 2 ? 0.52 : 0.64);
        if (spr) {
          ctx.drawImage(spr, cx + ox - isz * 0.5, cy + oy - isz * 0.5, isz, isz);
        }
      }
      fxState.drawCalls += 3 + list.length;
      return;
    }

    if (item.kind === 'ing') {
      const spr = GFX.getItemSprite(item.id, item.state);
      if (spr) {
        const isz = sz * 0.94;
        ctx.drawImage(spr, cx - isz * 0.5, cy - isz * 0.52, isz, isz);
      } else {
        const info = window.NB.INGREDIENTS[item.id] || { color: '#fbbf24' };
        ctx.fillStyle = info.color;
        ctx.beginPath(); ctx.arc(cx, cy, sz * 0.32, 0, Math.PI * 2); ctx.fill();
      }
      fxState.drawCalls += 2;
    }
  }

  function drawFire25D(ctx, cx, cy, ts, t, intensity, addLight) {
    const scale = 0.72 + Math.min(0.45, intensity * 0.35);
    const flicker = Math.sin(t * 17 + cx) * 0.12 + Math.cos(t * 23 + cy) * 0.08;
    const h = ts * 0.68 * scale * (1 + flicker);
    const w = ts * 0.34 * scale;

    ctx.save();
    ctx.translate(cx, cy + ts * 0.14);
    ctx.fillStyle = 'rgba(220, 38, 38, 0.88)';
    ctx.beginPath();
    ctx.moveTo(-w, 0);
    ctx.quadraticCurveTo(-w * 1.15, -h * 0.55, Math.sin(t * 14) * 4, -h);
    ctx.quadraticCurveTo(w * 1.15, -h * 0.55, w, 0);
    ctx.closePath();
    ctx.fill();

    ctx.fillStyle = 'rgba(251, 146, 60, 0.94)';
    ctx.beginPath();
    ctx.moveTo(-w * 0.68, 0);
    ctx.quadraticCurveTo(-w * 0.75, -h * 0.45, Math.cos(t * 18) * 3, -h * 0.76);
    ctx.quadraticCurveTo(w * 0.75, -h * 0.45, w * 0.68, 0);
    ctx.closePath();
    ctx.fill();

    ctx.fillStyle = 'rgba(254, 249, 195, 0.96)';
    ctx.beginPath();
    ctx.moveTo(-w * 0.34, 0);
    ctx.quadraticCurveTo(-w * 0.36, -h * 0.3, 0, -h * 0.45);
    ctx.quadraticCurveTo(w * 0.36, -h * 0.3, w * 0.34, 0);
    ctx.closePath();
    ctx.fill();
    ctx.restore();

    addLight(cx, cy - ts * 0.1, ts * (1.85 + flicker * 0.6), 'fire', 0.78);
    fxState.drawCalls += 3;
  }

  function drawStation25D(ctx, entry, ts, eng, world, t, GFX, addLight) {
    const st = entry.st;
    const px = entry.x * ts;
    const py = entry.y * ts;
    const cx = px + ts * 0.5;
    const frontH = ts * 0.28;
    const topH = ts - frontH;
    const topCy = py + topH * 0.52;
    const rr = window.NB.roundedRectPath;

    let topCol = world.counterTop;
    let edgeCol = world.counterEdge;
    let frontCol = world.counterFront;
    if (st.type === 'S') { topCol = '#065f46'; edgeCol = '#10b981'; frontCol = '#022c22'; }
    else if (st.type === 'T') { topCol = '#450a0a'; edgeCol = '#991b1b'; frontCol = '#2a0606'; }
    else if (st.type === 'K') { topCol = '#64748b'; edgeCol = '#94a3b8'; frontCol = '#1e293b'; }
    else if (st.type === 'V') { topCol = '#7c2d12'; edgeCol = '#b45309'; frontCol = '#431407'; }
    else if ('OAYIMW'.includes(st.type)) { topCol = '#475569'; edgeCol = '#64748b'; frontCol = '#1e293b'; }

    ctx.fillStyle = frontCol;
    ctx.fillRect(px + 1, py + topH - 1, ts - 2, frontH);
    ctx.fillStyle = 'rgba(0,0,0,0.28)';
    ctx.fillRect(px + 4, py + topH + 3, ts - 8, frontH - 6);
    ctx.fillStyle = 'rgba(255,255,255,0.22)';
    ctx.fillRect(cx - ts * 0.14, py + topH + frontH * 0.42, ts * 0.28, Math.max(1.5, ts * 0.04));

    ctx.fillStyle = edgeCol;
    ctx.fillRect(px + 1, py + topH - Math.max(3, ts * 0.08), ts - 2, Math.max(3, ts * 0.08));

    const tg = ctx.createLinearGradient(px, py, px, py + topH);
    tg.addColorStop(0, topCol);
    tg.addColorStop(1, edgeCol);
    ctx.fillStyle = tg;
    ctx.fillRect(px + 1, py + 1, ts - 2, topH - Math.max(2, ts * 0.06));

    ctx.fillStyle = 'rgba(255,255,255,0.18)';
    ctx.fillRect(px + 2, py + 1.5, ts - 4, Math.max(1.5, ts * 0.045));
    ctx.strokeStyle = 'rgba(6, 9, 18, 0.58)';
    ctx.lineWidth = 1;
    ctx.strokeRect(px + 0.5, py + 0.5, ts - 1, ts - 1);
    fxState.drawCalls += 6;

    const ch = st.type;

    if (ch === '?') {
      const pad = ts * 0.11;
      rr(ctx, px + pad, py + pad * 0.75, ts - pad * 2, topH - pad * 1.4, ts * 0.1);
      ctx.fillStyle = '#78350f';
      ctx.fill();
      ctx.strokeStyle = '#d97706';
      ctx.lineWidth = 1.4;
      ctx.stroke();

      ctx.fillStyle = 'rgba(0,0,0,0.22)';
      ctx.fillRect(px + pad + 2, py + topH * 0.48, ts - pad * 2 - 4, 1.5);

      const spr = GFX.getItemSprite(st.crate, 'raw');
      if (spr) {
        const isz = ts * 0.66;
        ctx.drawImage(spr, cx - isz * 0.5, topCy - isz * 0.54, isz, isz);
      }
      const info = window.NB.INGREDIENTS[st.crate];
      if (info) {
        ctx.fillStyle = 'rgba(9,12,22,0.86)';
        rr(ctx, px + ts * 0.14, py + topH + 1, ts * 0.72, frontH - 3, 4);
        ctx.fill();
        ctx.fillStyle = '#f8fafc';
        ctx.font = GFX.fonts.xs;
        ctx.textAlign = 'center';
        ctx.textBaseline = 'middle';
        ctx.fillText(info.short, cx, py + topH + frontH * 0.5);
      }
      fxState.drawCalls += 5;
    } else if (ch === 'B') {
      const bw = ts * 0.76, bh = topH * 0.74;
      rr(ctx, cx - bw * 0.5, topCy - bh * 0.5, bw, bh, ts * 0.08);
      const bg = ctx.createLinearGradient(cx, topCy - bh * 0.5, cx, topCy + bh * 0.5);
      bg.addColorStop(0, '#f3d5b5');
      bg.addColorStop(1, '#d4a373');
      ctx.fillStyle = bg;
      ctx.fill();
      ctx.strokeStyle = '#9c6644';
      ctx.lineWidth = 1.2;
      ctx.stroke();
      ctx.fillStyle = '#7f5539';
      ctx.beginPath(); ctx.arc(cx - bw * 0.36, topCy - bh * 0.28, ts * 0.04, 0, Math.PI * 2); ctx.fill();

      if (st.item) {
        drawItem25D(ctx, cx, topCy, ts * 0.62, st.item, t, GFX);
      }
      ctx.save();
      const chopSwing = st.progress > 0 ? Math.sin(t * 28) * 0.28 : 0;
      ctx.translate(cx + bw * 0.3, topCy - bh * 0.12);
      ctx.rotate(-0.45 + chopSwing);
      ctx.fillStyle = '#e2e8f0';
      ctx.beginPath();
      ctx.moveTo(-ts * 0.22, -ts * 0.06);
      ctx.lineTo(ts * 0.05, -ts * 0.05);
      ctx.lineTo(ts * 0.05, ts * 0.05);
      ctx.quadraticCurveTo(-ts * 0.14, ts * 0.07, -ts * 0.22, -ts * 0.06);
      ctx.fill();
      ctx.fillStyle = '#1e293b';
      ctx.fillRect(ts * 0.04, -ts * 0.035, ts * 0.13, ts * 0.07);
      ctx.restore();

      if (st.progress > 0) {
        drawPillBar(ctx, px + ts * 0.12, py - ts * 0.12, ts * 0.76, Math.max(5, ts * 0.12), st.progress, '#4ade80', '#16a34a');
      }
      fxState.drawCalls += 6;
    } else if (ch === 'S') {
      const phase = ((t * 1.4) % 1);
      ctx.save();
      ctx.beginPath();
      ctx.rect(px + 3, py + 4, ts - 6, topH - 8);
      ctx.clip();
      ctx.strokeStyle = 'rgba(52,211,153,0.75)';
      ctx.lineWidth = Math.max(2, ts * 0.05);
      for (let i = -1; i <= 1; i++) {
        const oy = py + ((i + phase) * topH * 0.55);
        ctx.beginPath();
        ctx.moveTo(cx - ts * 0.22, oy + ts * 0.1);
        ctx.lineTo(cx, oy - ts * 0.08);
        ctx.lineTo(cx + ts * 0.22, oy + ts * 0.1);
        ctx.stroke();
      }
      ctx.restore();
      ctx.fillStyle = '#fbbf24';
      ctx.beginPath(); ctx.arc(px + ts * 0.8, py + topH * 0.22, ts * 0.09, 0, Math.PI * 2); ctx.fill();
      ctx.fillStyle = '#ecfdf5';
      ctx.font = GFX.fonts.xs;
      ctx.textAlign = 'center';
      ctx.textBaseline = 'middle';
      ctx.fillText('GIAO', cx, py + topH + frontH * 0.52);
      addLight(cx, topCy, ts * 1.35, 'green', 0.42);
      fxState.drawCalls += 5;
    } else if (ch === 'T') {
      rr(ctx, px + ts * 0.16, py + ts * 0.12, ts * 0.68, topH - ts * 0.24, ts * 0.1);
      ctx.fillStyle = '#0f070a';
      ctx.fill();
      ctx.strokeStyle = '#ef4444';
      ctx.lineWidth = 1.6;
      ctx.stroke();
      ctx.fillStyle = '#fca5a5';
      ctx.font = GFX.fonts.xs;
      ctx.textAlign = 'center';
      ctx.textBaseline = 'middle';
      ctx.fillText('RÁC', cx, py + topH + frontH * 0.52);
      fxState.drawCalls += 3;
    } else if (ch === 'K') {
      rr(ctx, px + ts * 0.1, py + ts * 0.1, ts * 0.8, topH - ts * 0.2, ts * 0.12);
      const wg = ctx.createLinearGradient(px, py, px, py + topH);
      wg.addColorStop(0, '#0284c7');
      wg.addColorStop(1, '#38bdf8');
      ctx.fillStyle = wg;
      ctx.fill();
      ctx.strokeStyle = '#cbd5e1';
      ctx.lineWidth = 1.6;
      ctx.stroke();

      const rOff = Math.sin(t * 4.5 + px) * 2;
      ctx.strokeStyle = 'rgba(224,242,254,0.65)';
      ctx.lineWidth = 1.2;
      ctx.beginPath();
      ctx.arc(cx - ts * 0.12, topCy + rOff * 0.4, ts * 0.12, 0.2, 2.5);
      ctx.stroke();
      if (st.progress > 0) {
        ctx.fillStyle = 'rgba(255,255,255,0.78)';
        for (let b = 0; b < 4; b++) {
          const bx = cx + Math.cos(t * 7 + b * 1.6) * ts * 0.22;
          const by = topCy + Math.sin(t * 6 + b * 2.1) * ts * 0.12;
          ctx.beginPath(); ctx.arc(bx, by, ts * 0.06, 0, Math.PI * 2); ctx.fill();
        }
      }
      ctx.strokeStyle = '#f1f5f9';
      ctx.lineWidth = Math.max(2.4, ts * 0.06);
      ctx.lineCap = 'round';
      ctx.beginPath();
      ctx.moveTo(cx, py + ts * 0.08);
      ctx.quadraticCurveTo(cx + ts * 0.08, py + ts * 0.22, cx, py + ts * 0.28);
      ctx.stroke();

      if (st.dirtyCount > 0) {
        drawItem25D(ctx, px + ts * 0.3, topCy + 2, ts * 0.38, { kind: 'plate', dirty: true, items: [] }, t, GFX);
      }
      if (st.cleanCount > 0) {
        drawItem25D(ctx, px + ts * 0.72, topCy + 2, ts * 0.38, { kind: 'plate', dirty: false, items: [] }, t, GFX);
      }
      ctx.fillStyle = '#e0f2fe';
      ctx.font = GFX.fonts.xs;
      ctx.textAlign = 'center';
      ctx.textBaseline = 'middle';
      ctx.fillText(`B:${st.dirtyCount} S:${st.cleanCount}`, cx, py + topH + frontH * 0.52);
      if (st.progress > 0) {
        drawPillBar(ctx, px + ts * 0.12, py - ts * 0.12, ts * 0.76, Math.max(5, ts * 0.12), st.progress, '#38bdf8', '#0284c7');
      }
      fxState.drawCalls += 8;
    } else if (ch === 'R') {
      rr(ctx, px + ts * 0.16, py + ts * 0.12, ts * 0.68, topH - ts * 0.24, ts * 0.1);
      ctx.fillStyle = '#1e293b';
      ctx.fill();
      ctx.strokeStyle = '#64748b';
      ctx.lineWidth = 1.4;
      ctx.stroke();
      if (st.dirtyCount > 0) {
        for (let k = 0; k < Math.min(3, st.dirtyCount); k++) {
          drawItem25D(ctx, cx, topCy + 3 - k * 3.5, ts * 0.5, { kind: 'plate', dirty: true, items: [] }, t, GFX);
        }
      }
      ctx.fillStyle = st.dirtyCount > 0 ? '#fbbf24' : '#94a3b8';
      ctx.font = GFX.fonts.xs;
      ctx.textAlign = 'center';
      ctx.textBaseline = 'middle';
      ctx.fillText(st.dirtyCount > 0 ? `ĐĨA:${st.dirtyCount}` : 'TRẢ ĐĨA', cx, py + topH + frontH * 0.52);
      fxState.drawCalls += 4;
    } else if (ch === 'C' || ch === 'P' || ch === 'X') {
      if (st.item) {
        drawItem25D(ctx, cx, topCy, ts * 0.66, st.item, t, GFX);
      }
    } else if (APP_MAP[ch]) {
      drawAppliance25D(ctx, st, px, py, cx, topCy, topH, frontH, ts, t, GFX, addLight);
    }

    if (st.fire > 0) {
      drawFire25D(ctx, cx, topCy, ts, t, st.fire, addLight);
    }
  }

  function drawAppliance25D(ctx, st, px, py, cx, topCy, topH, frontH, ts, t, GFX, addLight) {
    const ch = st.type;
    const appName = APP_MAP[ch];
    const isActive = st.contents.length > 0 && (ch !== 'V' || st.ovenStarted || !!st.outDish);
    const rr = window.NB.roundedRectPath;

    let cookReq = 6, burnLim = 12;
    if (st.contents.length > 0 || st.outDish) {
      const list = window.NB.APPLIANCE_RECIPES;
      for (let i = 0; i < list.length; i++) {
        const ar = list[i];
        if (ar.app === appName) {
          if (st.outDish && ar.out === st.outDish) { cookReq = ar.cook; burnLim = ar.burn; break; }
          if (!st.outDish && window.NB.sameSet(ar.in, st.contents)) { cookReq = ar.cook; burnLim = ar.burn; break; }
        }
      }
    }

    if (ch === 'O' || ch === 'A' || ch === 'M') {
      ctx.fillStyle = '#0f172a';
      ctx.beginPath(); ctx.arc(cx, topCy, ts * 0.34, 0, Math.PI * 2); ctx.fill();
      if (isActive && st.fire <= 0) {
        const pulse = 0.65 + 0.35 * Math.sin(t * 14 + px);
        ctx.strokeStyle = ch === 'O' ? `rgba(56,189,248,${pulse})` : `rgba(251,146,60,${pulse})`;
        ctx.lineWidth = Math.max(2.2, ts * 0.06);
        ctx.beginPath(); ctx.arc(cx, topCy, ts * 0.31, 0, Math.PI * 2); ctx.stroke();
        addLight(cx, topCy, ts * 1.25, ch === 'O' ? 'orange' : 'warm', 0.45);
      }
    }

    if (ch === 'O') {
      const r = ts * 0.27;
      ctx.fillStyle = '#334155';
      ctx.fillRect(cx - r - 4, topCy - 3, r * 2 + 8, 6);
      const pg = ctx.createRadialGradient(cx - r * 0.3, topCy - r * 0.3, 2, cx, topCy, r);
      pg.addColorStop(0, '#e2e8f0');
      pg.addColorStop(1, '#64748b');
      ctx.fillStyle = pg;
      ctx.beginPath(); ctx.arc(cx, topCy, r, 0, Math.PI * 2); ctx.fill();
      ctx.strokeStyle = '#1e293b'; ctx.lineWidth = 1.4; ctx.stroke();

      const firstId = st.contents[0] ? st.contents[0].split(':')[0] : '';
      let brothCol = '#1e293b';
      if (firstId === 'tomato') brothCol = '#dc2626';
      else if (firstId === 'mushroom' || firstId === 'onion') brothCol = '#b45309';
      else if (firstId === 'ramen' || firstId === 'pasta') brothCol = '#fde68a';
      else if (st.contents.length > 0) brothCol = '#f59e0b';
      ctx.fillStyle = brothCol;
      ctx.beginPath(); ctx.arc(cx, topCy, r * 0.78, 0, Math.PI * 2); ctx.fill();

      if (isActive) {
        ctx.strokeStyle = 'rgba(255,255,255,0.68)';
        ctx.lineWidth = 1.1;
        for (let b = 0; b < 3; b++) {
          const phase = ((t * 2.2 + b * 0.33) % 1);
          const bx = cx + Math.cos(b * 2.1 + px) * r * 0.36;
          const by = topCy + Math.sin(b * 2.5 + py) * r * 0.32;
          ctx.beginPath(); ctx.arc(bx, by, r * (0.1 + phase * 0.16), 0, Math.PI * 2); ctx.stroke();
        }
      }
      fxState.drawCalls += 6;
    } else if (ch === 'A') {
      const r = ts * 0.27;
      ctx.strokeStyle = '#0f172a';
      ctx.lineWidth = Math.max(4, ts * 0.095);
      ctx.lineCap = 'round';
      ctx.beginPath(); ctx.moveTo(cx + r * 0.7, topCy + r * 0.4); ctx.lineTo(cx + r * 1.45, topCy + r * 0.9); ctx.stroke();
      ctx.fillStyle = '#1e293b';
      ctx.beginPath(); ctx.arc(cx, topCy, r, 0, Math.PI * 2); ctx.fill();
      ctx.strokeStyle = '#64748b'; ctx.lineWidth = 1.6; ctx.stroke();
      if (st.contents.length > 0) {
        const [id, stt] = (st.outDish || st.contents[0]).split(':');
        const spr = GFX.getItemSprite(id, st.outDish ? 'pan' : stt);
        if (spr) {
          const isz = ts * 0.48;
          ctx.drawImage(spr, cx - isz * 0.5, topCy - isz * 0.5, isz, isz);
        }
      }
      fxState.drawCalls += 5;
    } else if (ch === 'Y') {
      rr(ctx, px + ts * 0.14, py + ts * 0.1, ts * 0.72, topH - ts * 0.18, ts * 0.1);
      ctx.fillStyle = '#cbd5e1';
      ctx.fill();
      rr(ctx, px + ts * 0.2, py + ts * 0.15, ts * 0.6, topH - ts * 0.28, ts * 0.07);
      const og = ctx.createLinearGradient(px, py, px, py + topH);
      og.addColorStop(0, '#facc15');
      og.addColorStop(1, '#d97706');
      ctx.fillStyle = og;
      ctx.fill();
      if (isActive) {
        ctx.fillStyle = 'rgba(255,251,235,0.72)';
        for (let b = 0; b < 4; b++) {
          const bx = cx + Math.sin(t * 9 + b * 1.7) * ts * 0.16;
          const by = topCy + Math.cos(t * 7 + b * 2.1) * ts * 0.1;
          ctx.beginPath(); ctx.arc(bx, by, ts * 0.045, 0, Math.PI * 2); ctx.fill();
        }
        addLight(cx, topCy, ts * 1.15, 'gold', 0.42);
      }
      fxState.drawCalls += 5;
    } else if (ch === 'I') {
      const r = ts * 0.28;
      const rg = ctx.createRadialGradient(cx - r * 0.25, topCy - r * 0.3, 2, cx, topCy, r);
      rg.addColorStop(0, '#ffffff');
      rg.addColorStop(1, '#cbd5e1');
      ctx.fillStyle = rg;
      ctx.beginPath(); ctx.arc(cx, topCy, r, 0, Math.PI * 2); ctx.fill();
      ctx.strokeStyle = '#475569'; ctx.lineWidth = 1.5; ctx.stroke();
      ctx.fillStyle = st.outDish ? '#10b981' : (isActive ? '#f97316' : '#64748b');
      ctx.beginPath(); ctx.arc(cx, topCy + r * 0.55, ts * 0.055, 0, Math.PI * 2); ctx.fill();
      if (isActive) addLight(cx, topCy, ts * 0.9, st.outDish ? 'green' : 'orange', 0.35);
      fxState.drawCalls += 4;
    } else if (ch === 'M') {
      const wobble = isActive ? Math.sin(t * 18) * 1.2 : 0;
      const r = ts * 0.27;
      ctx.fillStyle = '#d97706';
      ctx.beginPath(); ctx.arc(cx + wobble, topCy, r, 0, Math.PI * 2); ctx.fill();
      ctx.fillStyle = '#f59e0b';
      ctx.beginPath(); ctx.arc(cx + wobble, topCy, r * 0.82, 0, Math.PI * 2); ctx.fill();
      ctx.strokeStyle = '#92400e';
      ctx.lineWidth = 1.2;
      for (let s = -1; s <= 1; s++) {
        ctx.beginPath();
        ctx.moveTo(cx + wobble - r * 0.65, topCy + s * r * 0.35);
        ctx.lineTo(cx + wobble + r * 0.65, topCy + s * r * 0.35);
        ctx.stroke();
      }
      ctx.fillStyle = '#78350f';
      ctx.fillRect(cx + wobble - r * 0.28, topCy - 2, r * 0.56, 4);
      fxState.drawCalls += 5;
    } else if (ch === 'W') {
      const r = ts * 0.25;
      ctx.fillStyle = '#cbd5e1';
      ctx.beginPath(); ctx.arc(cx, topCy + 2, r, 0, Math.PI * 2); ctx.fill();
      ctx.fillStyle = st.contents.length > 0 ? '#fef3c7' : '#64748b';
      ctx.beginPath(); ctx.arc(cx, topCy + 2, r * 0.74, 0, Math.PI * 2); ctx.fill();
      if (isActive) {
        ctx.save();
        ctx.translate(cx, topCy + 2);
        ctx.rotate(t * 18);
        ctx.strokeStyle = '#94a3b8';
        ctx.lineWidth = 2;
        ctx.beginPath(); ctx.moveTo(-r * 0.5, 0); ctx.lineTo(r * 0.5, 0); ctx.moveTo(0, -r * 0.5); ctx.lineTo(0, r * 0.5); ctx.stroke();
        ctx.restore();
      }
      rr(ctx, cx - ts * 0.1, py + ts * 0.08, ts * 0.2, ts * 0.26, 4);
      ctx.fillStyle = '#ec4899';
      ctx.fill();
      fxState.drawCalls += 5;
    } else if (ch === 'V') {
      rr(ctx, px + ts * 0.1, py + ts * 0.08, ts * 0.8, topH - ts * 0.14, ts * 0.18);
      const vg = ctx.createLinearGradient(px, py, px, py + topH);
      vg.addColorStop(0, '#b45309');
      vg.addColorStop(1, '#7c2d12');
      ctx.fillStyle = vg;
      ctx.fill();
      const glowPulse = isActive ? (0.75 + 0.25 * Math.sin(t * 11)) : 0.3;
      ctx.fillStyle = isActive ? `rgba(251,146,60,${glowPulse})` : '#1c1917';
      ctx.beginPath();
      ctx.arc(cx, topCy + ts * 0.08, ts * 0.22, Math.PI, 0);
      ctx.lineTo(cx + ts * 0.22, topCy + ts * 0.18);
      ctx.lineTo(cx - ts * 0.22, topCy + ts * 0.18);
      ctx.closePath();
      ctx.fill();
      if (isActive) addLight(cx, topCy + ts * 0.1, ts * 1.5, 'fire', 0.55);
      if (st.contents.length === 3 && !st.ovenStarted && !st.outDish) {
        ctx.fillStyle = '#fef08a';
        ctx.font = GFX.fonts.xs;
        ctx.textAlign = 'center';
        ctx.textBaseline = 'middle';
        ctx.fillText('[F] NƯỚNG', cx, py - ts * 0.08);
      }
      fxState.drawCalls += 5;
    }

    if (st.contents.length > 0) {
      const count = st.contents.length;
      const spacing = Math.min(ts * 0.18, (ts * 0.72) / Math.max(1, count));
      const startX = cx - ((count - 1) * spacing) * 0.5;
      for (let i = 0; i < count; i++) {
        const id = st.contents[i].split(':')[0];
        const col = (window.NB.INGREDIENTS[id] && window.NB.INGREDIENTS[id].color) || '#fbbf24';
        ctx.fillStyle = col;
        ctx.beginPath();
        ctx.arc(startX + i * spacing, py + topH + frontH * 0.52, Math.max(2.6, ts * 0.065), 0, Math.PI * 2);
        ctx.fill();
        ctx.strokeStyle = '#090b12';
        ctx.lineWidth = 1;
        ctx.stroke();
      }
    }

    if (st.fire <= 0) {
      if (st.outDish) {
        const burnPct = burnLim < 9000 ? (st.burnTime / burnLim) : 0;
        if (burnPct > 0.38) {
          const blink = (Math.floor(t * (burnPct > 0.72 ? 14 : 7)) & 1) === 0;
          drawPillBar(ctx, px + ts * 0.1, py - ts * 0.14, ts * 0.8, Math.max(5.5, ts * 0.13), burnPct, blink ? '#ef4444' : '#f97316', '#991b1b');
          if (blink) {
            ctx.fillStyle = '#fef08a';
            ctx.font = GFX.fonts.sm;
            ctx.textAlign = 'center';
            ctx.fillText('⚠', cx, py - ts * 0.24);
          }
        } else {
          const bounce = Math.sin(t * 7) * 2;
          ctx.fillStyle = '#10b981';
          ctx.beginPath(); ctx.arc(cx, py - ts * 0.08 + bounce, ts * 0.15, 0, Math.PI * 2); ctx.fill();
          ctx.strokeStyle = '#ecfdf5'; ctx.lineWidth = 2;
          ctx.beginPath();
          ctx.moveTo(cx - ts * 0.06, py - ts * 0.08 + bounce);
          ctx.lineTo(cx - ts * 0.01, py - ts * 0.03 + bounce);
          ctx.lineTo(cx + ts * 0.07, py - ts * 0.13 + bounce);
          ctx.stroke();
          addLight(cx, topCy, ts * 0.95, 'green', 0.35);
        }
      } else if (st.cookTime > 0 && isActive) {
        drawPillBar(ctx, px + ts * 0.1, py - ts * 0.14, ts * 0.8, Math.max(5.5, ts * 0.13), st.cookTime / cookReq, '#4ade80', '#10b981');
      }
    }
  }

  function drawChef25D(ctx, p, ts, eng, t, GFX, addLight) {
    const cx = p.x * ts;
    const cy = p.y * ts;
    const r = ts * 0.34;
    const isP1 = p.id === 0;
    const isSoloActive = (eng.mode === 'solo' && eng.activeSolo === p.id);
    const bob = Math.abs(Math.sin(p.walkPhase)) * ts * 0.075 * p.speedNorm;
    const tilt = Math.sin(p.walkPhase) * 0.09 * p.speedNorm;

    const trails = [
      [p.trailX2, p.trailY2, p.trailA2],
      [p.trailX1, p.trailY1, p.trailA1],
      [p.trailX0, p.trailY0, p.trailA0]
    ];
    for (let i = 0; i < 3; i++) {
      const a = trails[i][2];
      if (a > 0.02) {
        ctx.save();
        ctx.globalAlpha = a * 0.45;
        ctx.fillStyle = p.color;
        ctx.beginPath();
        ctx.arc(trails[i][0] * ts, trails[i][1] * ts - ts * 0.12, r * (0.76 + i * 0.07), 0, Math.PI * 2);
        ctx.fill();
        ctx.restore();
      }
    }

    ctx.fillStyle = 'rgba(0,0,0,0.44)';
    ctx.beginPath();
    ctx.ellipse(cx, cy + r * 0.56, r * 0.96, r * 0.44, 0, 0, Math.PI * 2);
    ctx.fill();

    ctx.strokeStyle = isSoloActive ? '#fbbf24' : p.color;
    ctx.lineWidth = isSoloActive ? 2.6 : 1.8;
    ctx.globalAlpha = isSoloActive ? (0.7 + 0.3 * Math.sin(t * 7)) : 0.6;
    ctx.beginPath();
    ctx.ellipse(cx, cy + r * 0.52, r * 1.12, r * 0.52, 0, 0, Math.PI * 2);
    ctx.stroke();
    ctx.globalAlpha = 1;

    ctx.save();
    ctx.translate(cx, cy - bob);
    ctx.rotate(tilt);

    const bodyG = ctx.createLinearGradient(-r, -r * 0.2, r, r * 0.6);
    bodyG.addColorStop(0, '#ffffff');
    bodyG.addColorStop(1, '#cbd5e1');
    ctx.fillStyle = bodyG;
    ctx.beginPath();
    ctx.ellipse(0, r * 0.14, r * 0.86, r * 0.72, 0, 0, Math.PI * 2);
    ctx.fill();
    ctx.strokeStyle = '#0f172a';
    ctx.lineWidth = 1.8;
    ctx.stroke();

    ctx.fillStyle = p.color;
    ctx.beginPath();
    ctx.ellipse(0, -r * 0.08, r * 0.74, r * 0.32, 0, 0, Math.PI);
    ctx.fill();

    ctx.fillStyle = '#334155';
    ctx.beginPath();
    ctx.arc(-r * 0.18, r * 0.28, Math.max(1.4, r * 0.09), 0, Math.PI * 2);
    ctx.arc(r * 0.18, r * 0.28, Math.max(1.4, r * 0.09), 0, Math.PI * 2);
    ctx.fill();

    const reach = p.held ? r * 0.86 : r * 0.62;
    const armSwing = p.held ? 0 : Math.sin(p.walkPhase) * r * 0.24 * p.speedNorm;
    const lx = p.fx * reach - p.fy * r * 0.52 + p.fx * armSwing;
    const ly = p.fy * reach + p.fx * r * 0.52 + r * 0.05;
    const rx = p.fx * reach + p.fy * r * 0.52 - p.fx * armSwing;
    const ry = p.fy * reach - p.fx * r * 0.52 + r * 0.05;
    ctx.fillStyle = '#fde2c4';
    ctx.strokeStyle = '#0f172a';
    ctx.lineWidth = 1.4;
    ctx.beginPath(); ctx.arc(lx, ly, r * 0.26, 0, Math.PI * 2); ctx.fill(); ctx.stroke();
    ctx.beginPath(); ctx.arc(rx, ry, r * 0.26, 0, Math.PI * 2); ctx.fill(); ctx.stroke();

    const headY = -r * 0.42;
    const headR = r * 0.66;
    const headG = ctx.createRadialGradient(-headR * 0.28, headY - headR * 0.28, 1, 0, headY, headR);
    headG.addColorStop(0, '#ffedd5');
    headG.addColorStop(1, '#f5c294');
    ctx.fillStyle = headG;
    ctx.beginPath();
    ctx.arc(0, headY, headR, 0, Math.PI * 2);
    ctx.fill();
    ctx.strokeStyle = '#0f172a';
    ctx.lineWidth = 1.7;
    ctx.stroke();

    const blink = ((t + p.id * 1.7) % 3.8) > 3.68;
    const ex = p.fx * headR * 0.36;
    const ey = headY + p.fy * headR * 0.28;
    const pxOff = -p.fy * headR * 0.34;
    const pyOff = p.fx * headR * 0.14;
    ctx.fillStyle = 'rgba(244,114,182,0.34)';
    ctx.beginPath();
    ctx.arc(ex + pxOff * 1.25, ey + pyOff + headR * 0.16, headR * 0.17, 0, Math.PI * 2);
    ctx.arc(ex - pxOff * 1.25, ey - pyOff + headR * 0.16, headR * 0.17, 0, Math.PI * 2);
    ctx.fill();

    if (blink) {
      ctx.strokeStyle = '#0f172a';
      ctx.lineWidth = 1.6;
      ctx.beginPath();
      ctx.moveTo(ex + pxOff - 2, ey + pyOff); ctx.lineTo(ex + pxOff + 2, ey + pyOff);
      ctx.moveTo(ex - pxOff - 2, ey - pyOff); ctx.lineTo(ex - pxOff + 2, ey - pyOff);
      ctx.stroke();
    } else {
      ctx.fillStyle = '#0f172a';
      ctx.beginPath();
      ctx.arc(ex + pxOff, ey + pyOff, Math.max(1.8, headR * 0.15), 0, Math.PI * 2);
      ctx.arc(ex - pxOff, ey - pyOff, Math.max(1.8, headR * 0.15), 0, Math.PI * 2);
      ctx.fill();
      ctx.fillStyle = '#ffffff';
      ctx.beginPath();
      ctx.arc(ex + pxOff - 0.8, ey + pyOff - 0.9, Math.max(0.8, headR * 0.055), 0, Math.PI * 2);
      ctx.arc(ex - pxOff - 0.8, ey - pyOff - 0.9, Math.max(0.8, headR * 0.055), 0, Math.PI * 2);
      ctx.fill();
    }

    const hatY = headY - headR * 0.72 - bob * 0.25;
    ctx.fillStyle = p.color;
    window.NB.roundedRectPath(ctx, -headR * 0.72, hatY + headR * 0.18, headR * 1.44, headR * 0.34, 3);
    ctx.fill();
    ctx.strokeStyle = '#0f172a'; ctx.lineWidth = 1.4; ctx.stroke();

    ctx.fillStyle = '#ffffff';
    ctx.beginPath();
    ctx.arc(-headR * 0.42, hatY, headR * 0.42, 0, Math.PI * 2);
    ctx.arc(headR * 0.42, hatY, headR * 0.42, 0, Math.PI * 2);
    ctx.arc(0, hatY - headR * 0.16, headR * 0.5, 0, Math.PI * 2);
    ctx.fill();
    ctx.strokeStyle = '#cbd5e1'; ctx.lineWidth = 1.1; ctx.stroke();

    ctx.restore();

    if (p.held) {
      const hx = cx + p.fx * r * 1.15;
      const hy = cy - bob + p.fy * r * 1.05 - r * 0.12;
      drawItem25D(ctx, hx, hy, ts * 0.62, p.held, t, GFX);
    }

    const tagY = cy - r * 2.35 - bob;
    ctx.fillStyle = 'rgba(9, 13, 25, 0.82)';
    window.NB.roundedRectPath(ctx, cx - 15, tagY - 7, 30, 14, 6);
    ctx.fill();
    ctx.strokeStyle = isSoloActive ? '#fbbf24' : p.color;
    ctx.lineWidth = 1.2;
    ctx.stroke();
    ctx.fillStyle = '#f8fafc';
    ctx.font = GFX.fonts.xs;
    ctx.textAlign = 'center';
    ctx.textBaseline = 'middle';
    ctx.fillText(isP1 ? 'P1' : 'P2', cx, tagY + 0.5);

    if (p.emoteTimer > 0 && p.emote) {
      const bw = Math.max(76, p.emote.length * 6.5 + 18);
      const bh = 22;
      const bx = cx - bw * 0.5;
      const by = tagY - 32;
      ctx.fillStyle = 'rgba(12, 18, 34, 0.94)';
      window.NB.roundedRectPath(ctx, bx, by, bw, bh, 9);
      ctx.fill();
      ctx.strokeStyle = '#fbbf24';
      ctx.lineWidth = 1.6;
      ctx.stroke();
      ctx.fillStyle = '#fef08a';
      ctx.font = GFX.fonts.sm;
      ctx.fillText(p.emote, cx, by + bh * 0.5 + 0.5);
    }

    addLight(cx, cy - r * 0.2, ts * 1.1, isP1 ? 'cyan' : 'pink', 0.22);
    fxState.drawCalls += 16;
  }

  function drawRailCart25D(ctx, cart, ts, t, GFX) {
    const cx = cart.x * ts;
    const cy = cart.y * ts;
    const w = ts * 0.82, h = ts * 0.66;
    ctx.fillStyle = 'rgba(0,0,0,0.42)';
    ctx.beginPath(); ctx.ellipse(cx, cy + h * 0.4, w * 0.48, h * 0.22, 0, 0, Math.PI * 2); ctx.fill();

    window.NB.roundedRectPath(ctx, cx - w * 0.5, cy - h * 0.45, w, h, 8);
    const cg = ctx.createLinearGradient(cx, cy - h * 0.45, cx, cy + h * 0.45);
    cg.addColorStop(0, '#f59e0b');
    cg.addColorStop(1, '#b45309');
    ctx.fillStyle = cg;
    ctx.fill();
    ctx.strokeStyle = '#fef3c7';
    ctx.lineWidth = 1.5;
    ctx.stroke();

    ctx.fillStyle = '#1e293b';
    window.NB.roundedRectPath(ctx, cx - w * 0.38, cy - h * 0.32, w * 0.76, h * 0.56, 5);
    ctx.fill();

    if (cart.item) {
      drawItem25D(ctx, cx, cy - 3, ts * 0.58, cart.item, t, GFX);
    }
    fxState.drawCalls += 4;
  }

  function drawPedestrian25D(ctx, ped, ts, t) {
    const cx = ped.x * ts;
    const cy = ped.y * ts;
    const r = ts * 0.3;
    const bob = Math.abs(Math.sin(t * 9 + cx)) * 3;
    ctx.fillStyle = 'rgba(0,0,0,0.38)';
    ctx.beginPath(); ctx.ellipse(cx, cy + r * 0.55, r * 0.9, r * 0.4, 0, 0, Math.PI * 2); ctx.fill();
    ctx.fillStyle = ped.col || '#a855f7';
    ctx.beginPath(); ctx.ellipse(cx, cy - bob + r * 0.1, r * 0.82, r * 0.64, 0, 0, Math.PI * 2); ctx.fill();
    ctx.strokeStyle = '#0f172a'; ctx.lineWidth = 1.5; ctx.stroke();
    ctx.fillStyle = '#fed7aa';
    ctx.beginPath(); ctx.arc(cx, cy - bob - r * 0.42, r * 0.56, 0, Math.PI * 2); ctx.fill(); ctx.stroke();
    ctx.fillStyle = '#1e293b';
    ctx.beginPath(); ctx.arc(cx, cy - bob - r * 0.62, r * 0.54, Math.PI, 0); ctx.fill();
    fxState.drawCalls += 4;
  }

  function drawTargetReticle(ctx, p, eng, ts, t) {
    const { tx, ty } = eng.getTargetPos(p);
    if (tx < 0 || ty < 0 || tx >= eng.W || ty >= eng.H) return;
    const hasInteractive = !!eng.stations[tx + ',' + ty] || eng.tiles[ty][tx] === '!';
    if (!hasInteractive) return;

    const px = tx * ts;
    const py = ty * ts;
    const pad = 2 + Math.sin(t * 8 + p.id) * 1.2;
    const len = ts * 0.24;

    ctx.save();
    ctx.strokeStyle = p.color;
    ctx.lineWidth = 2.4;
    ctx.lineCap = 'round';
    ctx.globalAlpha = 0.88;
    ctx.beginPath();
    ctx.moveTo(px + pad, py + pad + len); ctx.lineTo(px + pad, py + pad); ctx.lineTo(px + pad + len, py + pad);
    ctx.moveTo(px + ts - pad - len, py + pad); ctx.lineTo(px + ts - pad, py + pad); ctx.lineTo(px + ts - pad, py + pad + len);
    ctx.moveTo(px + pad, py + ts - pad - len); ctx.lineTo(px + pad, py + ts - pad); ctx.lineTo(px + pad + len, py + ts - pad);
    ctx.moveTo(px + ts - pad - len, py + ts - pad); ctx.lineTo(px + ts - pad, py + ts - pad); ctx.lineTo(px + ts - pad, py + ts - pad - len);
    ctx.stroke();

    ctx.fillStyle = p.color;
    ctx.globalAlpha = 0.10;
    ctx.fillRect(px + 2, py + 2, ts - 4, ts - 4);
    ctx.restore();
    fxState.drawCalls += 2;
  }

  function renderGame(ctx, eng, canvas) {
    const GFX = window.NB.GFX;
    if (!ctx || !eng || !GFX) return;

    const wrap = document.getElementById('canvasWrap');
    GFX.updateMetrics(canvas, wrap, eng);
    GFX.ensureStaticLayer(eng);

    const ts = GFX.ts;
    const preset = GFX.preset;
    const t = eng.elapsed || 0;
    const world = window.NB.WORLDS[eng.lvl.world - 1] || window.NB.WORLDS[0];

    fxState.drawCalls = 0;
    let lightCount = 0;
    function addLight(x, y, r, glowKey, alpha) {
      if (!preset.dynamicLights || lightCount >= fxState.lights.length) return;
      const g = GFX.glows && GFX.glows[glowKey];
      if (!g) return;
      const l = fxState.lights[lightCount++];
      l.x = x; l.y = y; l.r = r; l.glow = g; l.alpha = alpha;
    }

    if (fxState.lastLvlId !== eng.lvl.id) {
      fxState.lastLvlId = eng.lvl.id;
      fxState.lastScore = eng.score;
      fxState.lastFailed = eng.failedCount;
      fxState.lastFireCount = 0;
      fxState.shakeMag = 0;
      fxState.serveFlash = 0;
      fxState.failFlash = 0;
    } else {
      if (eng.score > fxState.lastScore) {
        fxState.serveFlash = 0.45;
        fxState.shakeMag = Math.max(fxState.shakeMag, 3.2);
      } else if (eng.score < fxState.lastScore || eng.failedCount > fxState.lastFailed) {
        fxState.failFlash = 0.48;
        fxState.shakeMag = Math.max(fxState.shakeMag, 5.5);
      }
      fxState.lastScore = eng.score;
      fxState.lastFailed = eng.failedCount;
    }

    let fireCount = 0;
    for (let i = 0; i < eng.stationList.length; i++) {
      if (eng.stationList[i].st.fire > 0) fireCount++;
    }
    if (fireCount > fxState.lastFireCount) {
      fxState.shakeMag = Math.max(fxState.shakeMag, 7.0);
    }
    fxState.lastFireCount = fireCount;

    fxState.shakeMag *= 0.86;
    if (fxState.shakeMag < 0.15) fxState.shakeMag = 0;
    fxState.serveFlash = Math.max(0, fxState.serveFlash - 0.025);
    fxState.failFlash = Math.max(0, fxState.failFlash - 0.025);

    const shakeX = fxState.shakeMag > 0 ? (Math.sin(t * 72) * fxState.shakeMag) : 0;
    const shakeY = fxState.shakeMag > 0 ? (Math.cos(t * 64) * fxState.shakeMag) : 0;

    ctx.setTransform(GFX.dpr, 0, 0, GFX.dpr, 0, 0);
    ctx.clearRect(0, 0, GFX.cssW, GFX.cssH);

    ctx.save();
    if (shakeX || shakeY) ctx.translate(shakeX, shakeY);

    if (GFX.staticCanvas) {
      ctx.drawImage(GFX.staticCanvas, 0, 0, GFX.cssW, GFX.cssH);
      fxState.drawCalls++;
    }

    const dyn = eng.dynamicTiles;
    for (let i = 0; i < dyn.length; i++) {
      drawDynamicFloorTile(ctx, eng, dyn[i], ts, t, world, preset, addLight);
    }

    for (let i = 0; i < eng.players.length; i++) {
      drawTargetReticle(ctx, eng.players[i], eng, ts, t);
    }

    fxState.queueLen = 0;
    for (let i = 0; i < eng.stationList.length; i++) {
      const s = eng.stationList[i];
      pushEntity(s.y + 0.62, 1, s, s.x);
    }
    for (let i = 0; i < eng.railCarts.length; i++) {
      const c = eng.railCarts[i];
      pushEntity(c.y + 0.1, 2, c, c.x);
    }
    for (let i = 0; i < eng.pedestrians.length; i++) {
      const ped = eng.pedestrians[i];
      pushEntity(ped.y + 0.18, 3, ped, ped.x);
    }
    for (let i = 0; i < eng.players.length; i++) {
      const p = eng.players[i];
      pushEntity(p.y + 0.2, 4, p, p.x);
    }

    sortQueue(fxState.queueLen);

    for (let i = 0; i < fxState.queueLen; i++) {
      const node = fxState.renderQueue[i];
      if (node.kind === 1) drawStation25D(ctx, node.ref, ts, eng, world, t, GFX, addLight);
      else if (node.kind === 2) drawRailCart25D(ctx, node.ref, ts, t, GFX);
      else if (node.kind === 3) drawPedestrian25D(ctx, node.ref, ts, t);
      else if (node.kind === 4) drawChef25D(ctx, node.ref, ts, eng, t, GFX, addLight);
    }

    for (let i = 0; i < eng.thrown.length; i++) {
      const th = eng.thrown[i];
      const prog = Math.max(0, Math.min(1, 1 - th.life / 0.48));
      const arcH = Math.sin(prog * Math.PI) * ts * 0.72;
      const gx = th.x * ts;
      const gy = th.y * ts;
      ctx.fillStyle = 'rgba(0,0,0,0.34)';
      ctx.beginPath();
      ctx.ellipse(gx, gy + ts * 0.12, ts * 0.24 * (1 - prog * 0.25), ts * 0.1, 0, 0, Math.PI * 2);
      ctx.fill();
      ctx.save();
      ctx.translate(gx, gy - arcH);
      ctx.rotate(prog * Math.PI * 2.5);
      drawItem25D(ctx, 0, 0, ts * 0.56, th.item, t, GFX);
      ctx.restore();
    }

    const parts = eng.particles;
    const puff = GFX.puffSprite;
    const spark = GFX.sparkleSprite;
    for (let i = 0; i < parts.length; i++) {
      const pt = parts[i];
      if (!pt.active) continue;
      const alpha = Math.max(0, Math.min(1, pt.life / Math.max(0.01, pt.maxLife)));
      const px = pt.x * ts;
      const py = pt.y * ts;
      if (pt.kind === 1 && puff) {
        const s = (pt.sz * (ts / 48)) * (2.6 + (1 - alpha) * 3.4);
        ctx.globalAlpha = alpha * 0.55;
        ctx.drawImage(puff, px - s * 0.5, py - s * 0.5, s, s);
      } else {
        const s = pt.sz * (ts / 48);
        ctx.globalAlpha = alpha;
        if (pt.col === '#fbbf24' && spark) {
          const sp = s * 3.8;
          ctx.drawImage(spark, px - sp * 0.5, py - sp * 0.5, sp, sp);
        } else {
          ctx.fillStyle = pt.col;
          ctx.beginPath();
          ctx.arc(px, py, Math.max(1.4, s), 0, Math.PI * 2);
          ctx.fill();
        }
      }
      fxState.drawCalls++;
    }
    ctx.globalAlpha = 1;

    if (preset.dynamicLights && lightCount > 0) {
      ctx.save();
      ctx.globalCompositeOperation = 'lighter';
      const mult = preset.bloom ? 1.15 : 0.85;
      for (let i = 0; i < lightCount; i++) {
        const l = fxState.lights[i];
        ctx.globalAlpha = Math.min(1, l.alpha * mult);
        ctx.drawImage(l.glow, l.x - l.r, l.y - l.r, l.r * 2, l.r * 2);
      }
      if (preset.bloom && preset.dprCap >= 2.5) {
        ctx.globalAlpha = world.id === 5 ? 0.065 : 0.045;
        const lg = ctx.createLinearGradient(0, 0, GFX.cssW * 0.55, GFX.cssH * 0.85);
        lg.addColorStop(0, world.accent);
        lg.addColorStop(1, 'rgba(0,0,0,0)');
        ctx.fillStyle = lg;
        ctx.beginPath();
        ctx.moveTo(GFX.cssW * 0.12, 0);
        ctx.lineTo(GFX.cssW * 0.36, 0);
        ctx.lineTo(GFX.cssW * 0.62, GFX.cssH);
        ctx.lineTo(GFX.cssW * 0.32, GFX.cssH);
        ctx.closePath();
        ctx.fill();
      }
      ctx.restore();
      fxState.drawCalls += lightCount + 1;
    }

    if (eng.blackout && GFX.lightCanvas) {
      const lctx = GFX.lightCanvas.getContext('2d');
      lctx.globalCompositeOperation = 'source-over';
      lctx.clearRect(0, 0, GFX.cssW, GFX.cssH);
      lctx.fillStyle = 'rgba(3, 5, 13, 0.94)';
      lctx.fillRect(0, 0, GFX.cssW, GFX.cssH);
      lctx.globalCompositeOperation = 'destination-out';

      for (let i = 0; i < eng.players.length; i++) {
        const p = eng.players[i];
        const px = p.x * ts, py = p.y * ts;
        const rad = ts * 2.95;
        const g = lctx.createRadialGradient(px, py, ts * 0.35, px, py, rad);
        g.addColorStop(0, 'rgba(0,0,0,1)');
        g.addColorStop(0.65, 'rgba(0,0,0,0.82)');
        g.addColorStop(1, 'rgba(0,0,0,0)');
        lctx.fillStyle = g;
        lctx.beginPath(); lctx.arc(px, py, rad, 0, Math.PI * 2); lctx.fill();
      }
      for (let i = 0; i < lightCount; i++) {
        const l = fxState.lights[i];
        if (l.glow === GFX.glows.fire) {
          const g = lctx.createRadialGradient(l.x, l.y, ts * 0.2, l.x, l.y, l.r * 1.1);
          g.addColorStop(0, 'rgba(0,0,0,0.95)');
          g.addColorStop(1, 'rgba(0,0,0,0)');
          lctx.fillStyle = g;
          lctx.beginPath(); lctx.arc(l.x, l.y, l.r * 1.1, 0, Math.PI * 2); lctx.fill();
        }
      }
      ctx.drawImage(GFX.lightCanvas, 0, 0, GFX.cssW, GFX.cssH);
      fxState.drawCalls += 2;
    }

    ctx.font = GFX.fonts.popup;
    ctx.textAlign = 'center';
    ctx.textBaseline = 'middle';
    const pops = eng.popups;
    for (let i = 0; i < pops.length; i++) {
      const po = pops[i];
      if (!po.active) continue;
      const alpha = Math.max(0, Math.min(1, po.life * 1.3));
      ctx.globalAlpha = alpha;
      const px = po.x * ts;
      const py = po.y * ts;
      ctx.strokeStyle = 'rgba(6, 9, 18, 0.92)';
      ctx.lineWidth = 3.5;
      ctx.strokeText(po.text, px, py);
      ctx.fillStyle = po.col;
      ctx.fillText(po.text, px, py);
      fxState.drawCalls += 2;
    }
    ctx.globalAlpha = 1;

    ctx.restore();

    if (preset.postVignette && GFX.vignetteCanvas) {
      ctx.drawImage(GFX.vignetteCanvas, 0, 0, GFX.cssW, GFX.cssH);
      fxState.drawCalls++;
    }
    if (fxState.serveFlash > 0) {
      ctx.save();
      ctx.strokeStyle = `rgba(52, 211, 153, ${fxState.serveFlash})`;
      ctx.lineWidth = 10;
      ctx.strokeRect(0, 0, GFX.cssW, GFX.cssH);
      ctx.restore();
    } else if (fxState.failFlash > 0 || (fireCount > 0 && (Math.sin(t * 9) > 0))) {
      const a = Math.max(fxState.failFlash, fireCount > 0 ? 0.18 : 0);
      ctx.save();
      ctx.strokeStyle = `rgba(239, 68, 68, ${a})`;
      ctx.lineWidth = 10;
      ctx.strokeRect(0, 0, GFX.cssW, GFX.cssH);
      ctx.restore();
    }

    renderGame.stats.drawCalls = fxState.drawCalls;
    renderGame.stats.activeLights = lightCount;
  }

  renderGame.stats = { drawCalls: 0, activeLights: 0 };
  window.NB.renderGame = renderGame;
})();
