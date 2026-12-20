window.NB = window.NB || {};

function drawBar(ctx, x, y, w, h, pct, col) {
  ctx.fillStyle = '#090b12';
  ctx.fillRect(x, y, w, h);
  ctx.fillStyle = col;
  ctx.fillRect(x, y, w * Math.max(0, Math.min(1, pct)), h);
}

function drawItem(ctx, cx, cy, r, item) {
  const INGREDIENTS = window.NB.INGREDIENTS;
  if (item.kind === 'extinguisher') {
    ctx.fillStyle = '#dc2626';
    ctx.fillRect(cx - r * 0.45, cy - r * 0.7, r * 0.9, r * 1.4);
    ctx.fillStyle = '#e2e8f0';
    ctx.fillRect(cx - r * 0.25, cy - r * 0.95, r * 0.5, r * 0.3);
    return;
  }
  if (item.kind === 'plate') {
    ctx.fillStyle = item.clean ? '#f8fafc' : '#78716c';
    ctx.beginPath(); ctx.arc(cx, cy, r * 1.05, 0, Math.PI * 2); ctx.fill();
    ctx.strokeStyle = item.dishId ? '#10b981' : '#94a3b8';
    ctx.lineWidth = item.dishId ? 2.5 : 1.5; ctx.stroke();
    item.contents.forEach((c, idx) => {
      const ang = (idx / Math.max(1, item.contents.length)) * Math.PI * 2;
      const ox = item.contents.length > 1 ? Math.cos(ang) * r * 0.35 : 0;
      const oy = item.contents.length > 1 ? Math.sin(ang) * r * 0.35 : 0;
      ctx.fillStyle = INGREDIENTS[c.id]?.color || '#fbbf24';
      ctx.beginPath(); ctx.arc(cx + ox, cy + oy, r * 0.38, 0, Math.PI * 2); ctx.fill();
    });
    if (item.dishId) {
      ctx.fillStyle = '#10b981';
      ctx.beginPath(); ctx.arc(cx + r * 0.7, cy - r * 0.7, 4, 0, Math.PI * 2); ctx.fill();
    }
    return;
  }
  if (item.kind === 'ingredient') {
    const info = INGREDIENTS[item.id] || { color: '#fff', short: '?' };
    ctx.fillStyle = info.color;
    if (item.state === 'chopped') {
      ctx.fillRect(cx - r * 0.7, cy - r * 0.5, r * 0.6, r * 0.5);
      ctx.fillRect(cx + r * 0.05, cy - r * 0.1, r * 0.6, r * 0.5);
    } else {
      ctx.beginPath(); ctx.arc(cx, cy, r * 0.78, 0, Math.PI * 2); ctx.fill();
      if (item.state !== 'raw') { ctx.strokeStyle = '#fbbf24'; ctx.lineWidth = 2.5; ctx.stroke(); }
    }
  }
}

function drawStation(ctx, px, py, ts, st, eng) {
  const INGREDIENTS = window.NB.INGREDIENTS;
  ctx.fillStyle = st.type === 'serving' ? '#065f46' : st.type === 'trash' ? '#450a0a' : st.type === 'sink' ? '#1e3a8a' : '#334155';
  ctx.fillRect(px + 1, py + 1, ts - 2, ts - 2);
  ctx.fillStyle = st.type === 'serving' ? '#10b981' : '#475569';
  ctx.fillRect(px + 3, py + 3, ts - 6, ts - 8);

  const cx = px + ts / 2, cy = py + ts / 2;
  ctx.textAlign = 'center'; ctx.textBaseline = 'middle';

  if (st.type === 'crate') {
    const ing = INGREDIENTS[st.ingId];
    if (ing) {
      ctx.fillStyle = ing.color; ctx.beginPath(); ctx.arc(cx, cy - 3, ts * 0.26, 0, Math.PI * 2); ctx.fill();
      ctx.fillStyle = '#fff'; ctx.font = `bold ${Math.max(8, Math.floor(ts * 0.21))}px sans-serif`;
      ctx.fillText(ing.short, cx, py + ts - 7);
    }
  } else if (st.type === 'board') {
    ctx.fillStyle = '#d6b89c'; ctx.fillRect(px + 6, py + 7, ts - 12, ts - 14);
    if (st.item) drawItem(ctx, cx, cy, ts * 0.33, st.item);
    if (st.chop > 0) drawBar(ctx, px + 4, py + 2, ts - 8, 5, st.chop, '#4ade80');
  } else if (st.type === 'counter' || st.type === 'ext_stand') {
    if (st.item) drawItem(ctx, cx, cy, ts * 0.34, st.item);
  } else if (st.type === 'serving') {
    ctx.fillStyle = '#ecfdf5'; ctx.font = `bold ${Math.floor(ts * 0.24)}px sans-serif`; ctx.fillText('GIAO', cx, cy);
  } else if (st.type === 'trash') {
    ctx.fillStyle = '#fca5a5'; ctx.font = `bold ${Math.floor(ts * 0.24)}px sans-serif`; ctx.fillText('RÁC', cx, cy);
  } else if (st.type === 'plate_return') {
    ctx.fillStyle = '#cbd5e1'; ctx.font = `bold ${Math.floor(ts * 0.22)}px sans-serif`;
    ctx.fillText(st.dirtyPlates > 0 ? `ĐĨA:${st.dirtyPlates}` : 'TRẢ', cx, cy);
    if (st.dirtyPlates > 0) drawItem(ctx, cx, cy - 8, ts * 0.2, { kind: 'plate', clean: false, contents: [] });
  } else if (st.type === 'sink') {
    ctx.fillStyle = '#38bdf8'; ctx.fillRect(px + 6, py + 6, ts - 12, ts - 12);
    if (st.item) drawItem(ctx, cx, cy, ts * 0.32, st.item);
    else if (st.dirtyPlates > 0) {
      ctx.fillStyle = '#0f172a'; ctx.font = `bold ${Math.floor(ts * 0.24)}px sans-serif`; ctx.fillText(`RỬA:${st.dirtyPlates}`, cx, cy);
    } else {
      ctx.fillStyle = '#e0f2fe'; ctx.font = `bold ${Math.floor(ts * 0.22)}px sans-serif`; ctx.fillText('RỬA', cx, cy);
    }
    if (st.wash > 0) drawBar(ctx, px + 4, py + 2, ts - 8, 5, st.wash, '#38bdf8');
  } else {
    const labels = { pot: 'NỒI', pan: 'CHẢO', fryer: 'CHIÊN', rice_cooker: 'CƠM', steamer: 'HẤP', oven: 'LÒ', mixer: 'TRỘN' };
    const colors = { pot: '#3b82f6', pan: '#ef4444', fryer: '#f59e0b', rice_cooker: '#e2e8f0', steamer: '#a3e635', oven: '#ea580c', mixer: '#ec4899' };
    ctx.fillStyle = '#0f172a'; ctx.beginPath(); ctx.arc(cx, cy, ts * 0.35, 0, Math.PI * 2); ctx.fill();
    ctx.strokeStyle = colors[st.type] || '#fff'; ctx.lineWidth = 2.5; ctx.stroke();
    ctx.fillStyle = '#fff'; ctx.font = `bold ${Math.max(8, Math.floor(ts * 0.2))}px sans-serif`;
    ctx.fillText(labels[st.type] || '', cx, py + ts - 6);

    if (st.doneItem) {
      drawItem(ctx, cx, cy - 2, ts * 0.27, st.doneItem);
      if (st.burn > 0) drawBar(ctx, px + 4, py + 2, ts - 8, 5, st.burn / st.burnMax, st.burn / st.burnMax > 0.6 ? '#ef4444' : '#fbbf24');
    } else if (st.burnt) {
      ctx.fillStyle = '#1c1917'; ctx.beginPath(); ctx.arc(cx, cy - 2, ts * 0.25, 0, Math.PI * 2); ctx.fill();
      ctx.fillStyle = '#ef4444'; ctx.font = 'bold 9px sans-serif'; ctx.fillText('CHÁY', cx, cy - 2);
    } else if (st.contents && st.contents.length > 0) {
      st.contents.forEach((c, idx) => {
        ctx.fillStyle = INGREDIENTS[c.id]?.color || '#fff';
        ctx.beginPath(); ctx.arc(px + 9 + idx * 7, cy - 2, 4, 0, Math.PI * 2); ctx.fill();
      });
      if (st.cooking) drawBar(ctx, px + 4, py + 2, ts - 8, 5, st.cook / st.cookMax, '#22c55e');
      else if (st.type === 'oven' && st.contents.length === 3) {
        ctx.fillStyle = '#fef08a'; ctx.font = 'bold 8px sans-serif'; ctx.fillText('[F]NƯỚNG', cx, py + 7);
      }
    }
  }

  if (st.fire > 0) {
    ctx.fillStyle = Math.floor(eng.elapsed * 12) % 2 === 0 ? 'rgba(239,68,68,0.85)' : 'rgba(251,191,36,0.85)';
    ctx.beginPath(); ctx.arc(cx, cy, ts * 0.36, 0, Math.PI * 2); ctx.fill();
    ctx.fillStyle = '#fff'; ctx.font = 'bold 11px sans-serif'; ctx.fillText('🔥', cx, cy);
  }
}

window.NB.renderGame = function (ctx, eng, canvas) {
  const wrap = document.getElementById('canvasWrap');
  const maxW = wrap.clientWidth - 16, maxH = wrap.clientHeight - 16;
  const ts = Math.max(26, Math.floor(Math.min(maxW / eng.W, maxH / eng.H)));
  const cw = ts * eng.W, ch = ts * eng.H;
  if (canvas.width !== cw || canvas.height !== ch) { canvas.width = cw; canvas.height = ch; }

  ctx.clearRect(0, 0, cw, ch);
  const world = eng.world;

  for (let y = 0; y < eng.H; y++) {
    for (let x = 0; x < eng.W; x++) {
      const px = x * ts, py = y * ts, tile = eng.tiles[y][x];
      ctx.fillStyle = (x + y) % 2 === 0 ? world.flA : world.flB;
      ctx.fillRect(px, py, ts, ts);

      if (tile === '~' || (tile === '=' && eng.bridgeOpen)) {
        ctx.fillStyle = eng.level.id === 19 ? '#dc2626' : '#0c4a6e';
        ctx.fillRect(px, py, ts, ts);
        ctx.fillStyle = 'rgba(255,255,255,0.14)';
        const wave = Math.sin(eng.elapsed * 4 + x + y) * 3;
        ctx.fillRect(px + 4, py + ts / 2 + wave, ts - 8, 3);
        continue;
      }
      if (tile === '=') {
        ctx.fillStyle = eng.bridgeWarn && Math.floor(eng.elapsed * 8) % 2 === 0 ? '#f59e0b' : '#64748b';
        ctx.fillRect(px + 1, py + 1, ts - 2, ts - 2);
        ctx.strokeStyle = '#cbd5e1'; ctx.strokeRect(px + 3, py + 3, ts - 6, ts - 6);
      } else if (tile === 'o') {
        ctx.fillStyle = eng.level.world === 5 ? 'rgba(56,189,248,0.28)' : 'rgba(245,158,11,0.32)';
        ctx.fillRect(px + 2, py + 2, ts - 4, ts - 4);
      } else if (tile === ':') {
        ctx.fillStyle = '#334155'; ctx.fillRect(px, py, ts, ts);
        ctx.fillStyle = '#e2e8f0'; ctx.fillRect(px + 6, py + ts * 0.35, ts - 12, ts * 0.25);
      } else if (tile === 'D') {
        ctx.fillStyle = '#1e293b'; ctx.fillRect(px, py + ts * 0.35, ts, ts * 0.3);
      } else if (tile === '>' || tile === '<' || tile === '^' || tile === 'v') {
        ctx.fillStyle = '#1e293b'; ctx.fillRect(px + 1, py + 1, ts - 2, ts - 2);
        ctx.fillStyle = '#38bdf8'; ctx.font = `bold ${Math.floor(ts * 0.48)}px monospace`;
        ctx.textAlign = 'center'; ctx.textBaseline = 'middle';
        let arr = tile;
        if (eng.conveyorDir < 0) arr = tile === '>' ? '<' : tile === '<' ? '>' : tile === '^' ? 'v' : '^';
        ctx.fillText(arr, px + ts / 2, py + ts / 2);
      } else if (tile === '(' || tile === ')' || tile === '[' || tile === ']') {
        const isBlue = tile === '(' || tile === ')';
        ctx.beginPath(); ctx.arc(px + ts / 2, py + ts / 2, ts * 0.38, 0, Math.PI * 2);
        ctx.fillStyle = isBlue ? 'rgba(56,189,248,0.35)' : 'rgba(251,146,60,0.35)'; ctx.fill();
        ctx.lineWidth = 3; ctx.strokeStyle = isBlue ? '#38bdf8' : '#fb923c'; ctx.stroke();
      } else if (tile === '!') {
        ctx.fillStyle = eng.blackout ? '#ef4444' : '#10b981';
        ctx.beginPath(); ctx.arc(px + ts / 2, py + ts / 2, ts * 0.32, 0, Math.PI * 2); ctx.fill();
        ctx.fillStyle = '#fff'; ctx.font = `bold ${Math.floor(ts * 0.34)}px sans-serif`;
        ctx.textAlign = 'center'; ctx.textBaseline = 'middle';
        ctx.fillText('!', px + ts / 2, py + ts / 2);
      } else if (tile === '#') {
        ctx.fillStyle = '#1e2438'; ctx.fillRect(px, py, ts, ts);
        ctx.fillStyle = '#2a3350'; ctx.fillRect(px + 2, py + 2, ts - 4, ts - 6);
      }

      const st = eng.stations[x + ',' + y];
      if (st) drawStation(ctx, px, py, ts, st, eng);
    }
  }

  for (const rc of eng.railCarts) {
    const px = rc.x * ts, py = rc.y * ts;
    ctx.fillStyle = '#78350f'; ctx.fillRect(px + 2, py + 2, ts - 4, ts - 4);
    ctx.strokeStyle = '#fbbf24'; ctx.lineWidth = 2; ctx.strokeRect(px + 3, py + 3, ts - 6, ts - 6);
    if (rc.item) drawItem(ctx, px + ts / 2, py + ts / 2, ts * 0.36, rc.item);
  }

  eng.players.forEach((p, idx) => {
    if (p.respawn > 0) return;
    const tgt = eng.getTargetTile(p);
    if (tgt.tx >= 0 && tgt.ty >= 0 && tgt.tx < eng.W && tgt.ty < eng.H) {
      ctx.strokeStyle = idx === 0 ? 'rgba(34,211,238,0.85)' : 'rgba(244,114,182,0.85)';
      ctx.lineWidth = 2.5;
      ctx.strokeRect(tgt.tx * ts + 2, tgt.ty * ts + 2, ts - 4, ts - 4);
    }
  });

  for (const ped of eng.pedestrians) {
    ctx.fillStyle = '#94a3b8'; ctx.beginPath(); ctx.arc(ped.x * ts, ped.y * ts, ts * 0.3, 0, Math.PI * 2); ctx.fill();
    ctx.fillStyle = '#0f172a'; ctx.beginPath(); ctx.arc(ped.x * ts, ped.y * ts - 2, ts * 0.16, 0, Math.PI * 2); ctx.fill();
  }

  for (const th of eng.thrown) {
    drawItem(ctx, th.x * ts, th.y * ts - 6, ts * 0.32, th.item);
  }

  eng.players.forEach((p, idx) => {
    if (p.respawn > 0) return;
    const cx = p.x * ts, cy = p.y * ts, r = ts * 0.34;
    ctx.fillStyle = 'rgba(0,0,0,0.4)';
    ctx.beginPath(); ctx.ellipse(cx, cy + r * 0.65, r * 0.9, r * 0.45, 0, 0, Math.PI * 2); ctx.fill();
    if (eng.mode === 'solo' && idx === eng.activeSoloIdx) {
      ctx.strokeStyle = '#fbbf24'; ctx.lineWidth = 3;
      ctx.beginPath(); ctx.arc(cx, cy, r + 5, 0, Math.PI * 2); ctx.stroke();
    }
    ctx.fillStyle = p.color; ctx.beginPath(); ctx.arc(cx, cy, r, 0, Math.PI * 2); ctx.fill();
    ctx.strokeStyle = '#0f172a'; ctx.lineWidth = 2; ctx.stroke();
    ctx.fillStyle = p.hat; ctx.beginPath(); ctx.arc(cx - p.fx * 2, cy - r * 0.32, r * 0.64, 0, Math.PI * 2); ctx.fill();
    ctx.fillStyle = '#0f172a';
    ctx.beginPath(); ctx.arc(cx + p.fx * r * 0.45 - p.fy * 4, cy + p.fy * r * 0.45 + p.fx * 4, 2.2, 0, Math.PI * 2); ctx.fill();
    ctx.beginPath(); ctx.arc(cx + p.fx * r * 0.45 + p.fy * 4, cy + p.fy * r * 0.45 - p.fx * 4, 2.2, 0, Math.PI * 2); ctx.fill();
    if (p.held) drawItem(ctx, cx + p.fx * r * 1.05, cy + p.fy * r * 1.05, ts * 0.32, p.held);
    ctx.fillStyle = '#fff'; ctx.font = 'bold 10px sans-serif'; ctx.textAlign = 'center';
    ctx.fillText(idx === 0 ? 'P1' : 'P2', cx, cy - r - 5);
    if (p.emoteT > 0) {
      ctx.fillStyle = 'rgba(15,23,42,0.92)'; ctx.strokeStyle = '#fbbf24'; ctx.lineWidth = 1.5;
      const bw = 78, bh = 20;
      ctx.fillRect(cx - bw / 2, cy - r - 32, bw, bh); ctx.strokeRect(cx - bw / 2, cy - r - 32, bw, bh);
      ctx.fillStyle = '#fef08a'; ctx.font = 'bold 10px sans-serif'; ctx.fillText(p.emote, cx, cy - r - 21);
    }
  });

  for (const pt of eng.particles) {
    ctx.fillStyle = pt.color; ctx.globalAlpha = Math.max(0, pt.t * 1.4);
    ctx.beginPath(); ctx.arc(pt.x * ts, pt.y * ts, pt.r, 0, Math.PI * 2); ctx.fill();
  }
  ctx.globalAlpha = 1;
  for (const po of eng.popups) {
    ctx.fillStyle = po.color; ctx.font = 'bold 13px sans-serif'; ctx.textAlign = 'center';
    ctx.fillText(po.txt, po.x * ts, po.y * ts);
  }

  if (eng.blackout) {
    ctx.save();
    ctx.fillStyle = 'rgba(4, 6, 14, 0.94)';
    ctx.beginPath();
    ctx.rect(0, 0, cw, ch);
    eng.players.forEach(p => {
      ctx.moveTo(p.x * ts + ts * 2.7, p.y * ts);
      ctx.arc(p.x * ts, p.y * ts, ts * 2.7, 0, Math.PI * 2, true);
    });
    ctx.fill('evenodd');
    ctx.restore();
  }
};
