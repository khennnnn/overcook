window.NB = window.NB || {};

(function () {
  const PRESETS = {
    low: {
      id: 'low', label: 'Low',
      dprCap: 1.5, spriteScale: 1.5,
      shadows: 'contact',
      dynamicLights: false,
      bloom: false,
      postVignette: false,
      ambientFx: false,
      animatedWater: false,
      heatShimmer: false,
      floorSpecular: false,
      maxParticles: 32
    },
    medium: {
      id: 'medium', label: 'Medium',
      dprCap: 2.0, spriteScale: 2.0,
      shadows: 'soft',
      dynamicLights: true,
      bloom: false,
      postVignette: true,
      ambientFx: true,
      animatedWater: true,
      heatShimmer: false,
      floorSpecular: true,
      maxParticles: 80
    },
    high: {
      id: 'high', label: 'High',
      dprCap: 2.0, spriteScale: 2.2,
      shadows: 'soft',
      dynamicLights: true,
      bloom: true,
      postVignette: true,
      ambientFx: true,
      animatedWater: true,
      heatShimmer: true,
      floorSpecular: true,
      maxParticles: 160
    },
    ultra: {
      id: 'ultra', label: 'Ultra',
      dprCap: 3.0, spriteScale: 2.6,
      shadows: 'soft',
      dynamicLights: true,
      bloom: true,
      postVignette: true,
      ambientFx: true,
      animatedWater: true,
      heatShimmer: true,
      floorSpecular: true,
      maxParticles: 240
    }
  };

  function makeCanvas(w, h) {
    const c = document.createElement('canvas');
    c.width = Math.max(1, Math.round(w));
    c.height = Math.max(1, Math.round(h));
    return c;
  }

  function freeCanvas(c) {
    if (!c) return;
    c.width = 1;
    c.height = 1;
  }

  function roundedRectPath(ctx, x, y, w, h, r) {
    const rad = Math.min(r, w * 0.5, h * 0.5);
    ctx.beginPath();
    ctx.moveTo(x + rad, y);
    ctx.lineTo(x + w - rad, y);
    ctx.quadraticCurveTo(x + w, y, x + w, y + rad);
    ctx.lineTo(x + w, y + h - rad);
    ctx.quadraticCurveTo(x + w, y + h, x + w - rad, y + h);
    ctx.lineTo(x + rad, y + h);
    ctx.quadraticCurveTo(x, y + h, x, y + h - rad);
    ctx.lineTo(x, y + rad);
    ctx.quadraticCurveTo(x, y, x + rad, y);
    ctx.closePath();
  }

  function bakeGlow(r, g, b, coreAlpha) {
    const sz = 160;
    const c = makeCanvas(sz, sz);
    const ctx = c.getContext('2d');
    const half = sz * 0.5;
    const grad = ctx.createRadialGradient(half, half, 2, half, half, half);
    grad.addColorStop(0, `rgba(${r},${g},${b},${coreAlpha})`);
    grad.addColorStop(0.28, `rgba(${r},${g},${b},${coreAlpha * 0.58})`);
    grad.addColorStop(0.62, `rgba(${r},${g},${b},${coreAlpha * 0.16})`);
    grad.addColorStop(1, `rgba(${r},${g},${b},0)`);
    ctx.fillStyle = grad;
    ctx.fillRect(0, 0, sz, sz);
    return c;
  }

  function bakeSoftPuff() {
    const sz = 64;
    const c = makeCanvas(sz, sz);
    const ctx = c.getContext('2d');
    const puffs = [
      [32, 32, 22, 0.55],
      [22, 34, 15, 0.42],
      [42, 33, 15, 0.42],
      [32, 23, 16, 0.44]
    ];
    for (let i = 0; i < puffs.length; i++) {
      const [px, py, pr, a] = puffs[i];
      const g = ctx.createRadialGradient(px, py, 1, px, py, pr);
      g.addColorStop(0, `rgba(255,255,255,${a})`);
      g.addColorStop(0.6, `rgba(255,255,255,${a * 0.45})`);
      g.addColorStop(1, 'rgba(255,255,255,0)');
      ctx.fillStyle = g;
      ctx.beginPath();
      ctx.arc(px, py, pr, 0, Math.PI * 2);
      ctx.fill();
    }
    return c;
  }

  function bakeSparkle() {
    const sz = 48;
    const c = makeCanvas(sz, sz);
    const ctx = c.getContext('2d');
    const cx = 24, cy = 24;
    const g = ctx.createRadialGradient(cx, cy, 1, cx, cy, 18);
    g.addColorStop(0, 'rgba(255,255,255,1)');
    g.addColorStop(0.35, 'rgba(254,240,138,0.75)');
    g.addColorStop(1, 'rgba(251,191,36,0)');
    ctx.fillStyle = g;
    ctx.fillRect(0, 0, sz, sz);
    ctx.fillStyle = '#ffffff';
    ctx.beginPath();
    ctx.moveTo(cx, 3);
    ctx.quadraticCurveTo(cx + 2, cy - 2, 45, cy);
    ctx.quadraticCurveTo(cx + 2, cy + 2, cx, 45);
    ctx.quadraticCurveTo(cx - 2, cy + 2, 3, cy);
    ctx.quadraticCurveTo(cx - 2, cy - 2, cx, 3);
    ctx.closePath();
    ctx.fill();
    return c;
  }

  function bakeBlackoutMask(sz, innerRatio, midStop, midAlpha, coreAlpha) {
    const c = makeCanvas(sz, sz);
    const ctx = c.getContext('2d');
    if (!ctx) return c;
    const h = sz * 0.5;
    const g = ctx.createRadialGradient(h, h, h * innerRatio, h, h, h);
    g.addColorStop(0, `rgba(0,0,0,${coreAlpha})`);
    if (midStop > 0) g.addColorStop(midStop, `rgba(0,0,0,${midAlpha})`);
    g.addColorStop(1, 'rgba(0,0,0,0)');
    ctx.fillStyle = g;
    ctx.fillRect(0, 0, sz, sz);
    return c;
  }

  function stationColorBucket(ch) {
    if (ch === 'S') return 'S';
    if (ch === 'T') return 'T';
    if (ch === 'K') return 'K';
    if (ch === 'V') return 'V';
    if ('OAYIMW'.indexOf(ch) >= 0) return 'M';
    return 'D';
  }

  function bakeStationBase(world, bucket, ts) {
    const c = makeCanvas(ts, ts);
    const ctx = c.getContext('2d');
    if (!ctx) return c;
    const frontH = ts * 0.28;
    const topH = ts - frontH;
    const cx = ts * 0.5;

    let topCol = world.counterTop;
    let edgeCol = world.counterEdge;
    let frontCol = world.counterFront;
    if (bucket === 'S') { topCol = '#065f46'; edgeCol = '#10b981'; frontCol = '#022c22'; }
    else if (bucket === 'T') { topCol = '#450a0a'; edgeCol = '#991b1b'; frontCol = '#2a0606'; }
    else if (bucket === 'K') { topCol = '#64748b'; edgeCol = '#94a3b8'; frontCol = '#1e293b'; }
    else if (bucket === 'V') { topCol = '#7c2d12'; edgeCol = '#b45309'; frontCol = '#431407'; }
    else if (bucket === 'M') { topCol = '#475569'; edgeCol = '#64748b'; frontCol = '#1e293b'; }

    ctx.fillStyle = frontCol;
    ctx.fillRect(1, topH - 1, ts - 2, frontH);
    ctx.fillStyle = 'rgba(0,0,0,0.28)';
    ctx.fillRect(4, topH + 3, ts - 8, frontH - 6);
    ctx.fillStyle = 'rgba(255,255,255,0.22)';
    ctx.fillRect(cx - ts * 0.14, topH + frontH * 0.42, ts * 0.28, Math.max(1.5, ts * 0.04));

    ctx.fillStyle = edgeCol;
    ctx.fillRect(1, topH - Math.max(3, ts * 0.08), ts - 2, Math.max(3, ts * 0.08));

    const tg = ctx.createLinearGradient(0, 0, 0, topH);
    tg.addColorStop(0, topCol);
    tg.addColorStop(1, edgeCol);
    ctx.fillStyle = tg;
    ctx.fillRect(1, 1, ts - 2, topH - Math.max(2, ts * 0.06));

    ctx.fillStyle = 'rgba(255,255,255,0.18)';
    ctx.fillRect(2, 1.5, ts - 4, Math.max(1.5, ts * 0.045));
    ctx.strokeStyle = 'rgba(6, 9, 18, 0.58)';
    ctx.lineWidth = 1;
    ctx.strokeRect(0.5, 0.5, ts - 1, ts - 1);
    return c;
  }

  function bakeTileBase(world, key, ts) {
    const c = makeCanvas(ts, ts);
    const ctx = c.getContext('2d');
    if (!ctx) return c;
    if (key === '~' || key === '~e') {
      const wg = ctx.createLinearGradient(0, 0, 0, ts);
      if (world.id === 5) {
        wg.addColorStop(0, '#0f0724');
        wg.addColorStop(1, '#1e1042');
      } else {
        wg.addColorStop(0, '#0c2d48');
        wg.addColorStop(1, '#081f33');
      }
      ctx.fillStyle = wg;
      ctx.fillRect(0, 0, ts, ts);
      if (key === '~e') {
        const es = ctx.createLinearGradient(0, 0, 0, ts * 0.28);
        es.addColorStop(0, 'rgba(0,0,0,0.65)');
        es.addColorStop(1, 'rgba(0,0,0,0)');
        ctx.fillStyle = es;
        ctx.fillRect(0, 0, ts, ts * 0.28);
      }
    } else if (key === '=') {
      const bg = ctx.createLinearGradient(0, 0, ts, 0);
      bg.addColorStop(0, '#475569');
      bg.addColorStop(0.5, '#64748b');
      bg.addColorStop(1, '#334155');
      ctx.fillStyle = bg;
      ctx.fillRect(1, 1, ts - 2, ts - 2);
      ctx.fillStyle = 'rgba(15,23,42,0.34)';
      for (let i = 1; i <= 3; i++) {
        ctx.fillRect(4, (ts * i) * 0.25, ts - 8, 2);
      }
    } else if (key === 'o') {
      const h = ts * 0.5;
      const og = ctx.createRadialGradient(h, h, 2, h, h, ts * 0.62);
      if (world.id === 5) {
        og.addColorStop(0, 'rgba(125,211,252,0.32)');
        og.addColorStop(0.7, 'rgba(56,189,248,0.16)');
        og.addColorStop(1, 'rgba(14,165,233,0.04)');
      } else {
        og.addColorStop(0, 'rgba(250,204,21,0.27)');
        og.addColorStop(0.65, 'rgba(161,98,7,0.22)');
        og.addColorStop(1, 'rgba(15,23,42,0.08)');
      }
      ctx.fillStyle = og;
      ctx.fillRect(0, 0, ts, ts);
    }
    return c;
  }

  function tileHash(x, y) {
    let n = (x * 374761393 + y * 668265263) ^ 0x5bf03635;
    n = (n ^ (n >>> 13)) * 1274126177;
    return ((n ^ (n >>> 16)) >>> 0) / 4294967295;
  }

  // ==================== PROCEDURAL CINEMATIC FLOOR TILE BAKER ====================
  function drawFloorTile(ctx, world, x, y, ts, parity, gx, gy) {
    const wid = world.id;
    const h = tileHash(gx || 0, gy || 0);
    ctx.fillStyle = parity ? world.flA : world.flB;
    ctx.fillRect(x, y, ts, ts);

    if (wid === 1) {
      const planks = 3;
      const ph = ts / planks;
      for (let i = 0; i < planks; i++) {
        const py = y + i * ph;
        const shade = ((i + parity) % 2 === 0) ? 0.065 : -0.055;
        ctx.fillStyle = shade > 0 ? `rgba(255,220,175,${shade})` : `rgba(18,8,2,${-shade})`;
        ctx.fillRect(x, py, ts, ph);
        ctx.fillStyle = 'rgba(255,238,210,0.05)';
        ctx.fillRect(x, py + 0.5, ts, Math.max(1, ph * 0.14));
        ctx.strokeStyle = 'rgba(18,9,4,0.34)';
        ctx.lineWidth = Math.max(1, ts * 0.018);
        ctx.beginPath();
        ctx.moveTo(x, py + ph);
        ctx.lineTo(x + ts, py + ph);
        ctx.stroke();
        ctx.strokeStyle = 'rgba(255,232,196,0.055)';
        ctx.beginPath();
        ctx.moveTo(x + ts * 0.04, py + ph * (0.4 + h * 0.2));
        ctx.bezierCurveTo(x + ts * 0.35, py + ph * 0.25, x + ts * 0.65, py + ph * 0.72, x + ts * 0.96, py + ph * 0.48);
        ctx.stroke();
      }
      const jx = x + ts * (0.2 + h * 0.6);
      ctx.strokeStyle = 'rgba(18,9,4,0.28)';
      ctx.beginPath();
      ctx.moveTo(jx, y); ctx.lineTo(jx, y + ph);
      ctx.moveTo(x + ts - (jx - x), y + ph); ctx.lineTo(x + ts - (jx - x), y + ph * 2);
      ctx.moveTo(x + ((jx - x + ts * 0.4) % ts), y + ph * 2); ctx.lineTo(x + ((jx - x + ts * 0.4) % ts), y + ts);
      ctx.stroke();
    } else if (wid === 2) {
      ctx.fillStyle = parity ? '#272c3f' : '#202536';
      ctx.fillRect(x, y, ts, ts);
      ctx.strokeStyle = 'rgba(8,10,18,0.52)';
      ctx.lineWidth = Math.max(1, ts * 0.028);
      ctx.strokeRect(x + 1, y + 1, ts - 2, ts - 2);
      ctx.strokeStyle = 'rgba(148,163,184,0.12)';
      ctx.beginPath();
      ctx.moveTo(x + 2, y + ts - 2);
      ctx.lineTo(x + 2, y + 2);
      ctx.lineTo(x + ts - 2, y + 2);
      ctx.stroke();
      if (h > 0.56) {
        const rg = ctx.createRadialGradient(x + ts * 0.52, y + ts * 0.5, 1, x + ts * 0.52, y + ts * 0.5, ts * 0.36);
        rg.addColorStop(0, h > 0.78 ? 'rgba(244,114,182,0.11)' : 'rgba(56,189,248,0.11)');
        rg.addColorStop(1, 'rgba(0,0,0,0)');
        ctx.fillStyle = rg;
        ctx.fillRect(x, y, ts, ts);
      }
    } else if (wid === 3) {
      ctx.fillStyle = parity ? '#4d5f56' : '#323f39';
      ctx.fillRect(x, y, ts, ts);
      ctx.strokeStyle = parity ? 'rgba(254,249,235,0.10)' : 'rgba(167,243,208,0.06)';
      ctx.lineWidth = Math.max(1, ts * 0.022);
      ctx.beginPath();
      ctx.moveTo(x + ts * 0.1, y + ts * (0.78 + h * 0.12));
      ctx.bezierCurveTo(x + ts * 0.36, y + ts * 0.52, x + ts * 0.64, y + ts * 0.45, x + ts * 0.9, y + ts * 0.14);
      ctx.stroke();
      ctx.fillStyle = 'rgba(255,255,255,0.045)';
      ctx.fillRect(x + 2, y + 2, ts - 4, ts * 0.22);
      ctx.strokeStyle = 'rgba(14,22,18,0.38)';
      ctx.lineWidth = Math.max(1, ts * 0.025);
      ctx.strokeRect(x + 0.5, y + 0.5, ts - 1, ts - 1);
    } else if (wid === 4) {
      const sg = ctx.createLinearGradient(x, y, x + ts, y + ts);
      sg.addColorStop(0, parity ? '#26374f' : '#1f2e43');
      sg.addColorStop(1, parity ? '#1b293d' : '#162233');
      ctx.fillStyle = sg;
      ctx.fillRect(x, y, ts, ts);
      ctx.strokeStyle = 'rgba(8,15,26,0.52)';
      ctx.lineWidth = Math.max(1, ts * 0.026);
      ctx.strokeRect(x + 0.5, y + 0.5, ts - 1, ts - 1);
      ctx.fillStyle = 'rgba(186,230,253,0.05)';
      ctx.fillRect(x + 2, y + 2, ts - 4, ts * 0.28);
      ctx.fillStyle = 'rgba(226,232,240,0.26)';
      const r = Math.max(1.2, ts * 0.032);
      const off = ts * 0.13;
      ctx.beginPath();
      ctx.arc(x + off, y + off, r, 0, Math.PI * 2);
      ctx.arc(x + ts - off, y + off, r, 0, Math.PI * 2);
      ctx.arc(x + off, y + ts - off, r, 0, Math.PI * 2);
      ctx.arc(x + ts - off, y + ts - off, r, 0, Math.PI * 2);
      ctx.fill();
      ctx.strokeStyle = 'rgba(148,163,184,0.11)';
      ctx.lineWidth = Math.max(1, ts * 0.022);
      ctx.beginPath();
      ctx.moveTo(x + ts * 0.34, y + ts * 0.44); ctx.lineTo(x + ts * 0.45, y + ts * 0.55);
      ctx.moveTo(x + ts * 0.66, y + ts * 0.44); ctx.lineTo(x + ts * 0.55, y + ts * 0.55);
      ctx.stroke();
    } else {
      ctx.fillStyle = parity ? '#1a1430' : '#130e24';
      ctx.fillRect(x, y, ts, ts);
      ctx.strokeStyle = 'rgba(139,92,246,0.20)';
      ctx.lineWidth = Math.max(1, ts * 0.02);
      ctx.strokeRect(x + 0.5, y + 0.5, ts - 1, ts - 1);
      ctx.strokeStyle = parity ? 'rgba(34,211,238,0.13)' : 'rgba(192,132,252,0.11)';
      ctx.beginPath();
      ctx.moveTo(x + ts * 0.26, y + ts * 0.24);
      ctx.lineTo(x + ts * 0.74, y + ts * 0.24);
      ctx.lineTo(x + ts * 0.88, y + ts * 0.5);
      ctx.lineTo(x + ts * 0.74, y + ts * 0.76);
      ctx.lineTo(x + ts * 0.26, y + ts * 0.76);
      ctx.lineTo(x + ts * 0.12, y + ts * 0.5);
      ctx.closePath();
      ctx.stroke();
      if (parity && h > 0.45) {
        ctx.fillStyle = 'rgba(34,211,238,0.18)';
        ctx.fillRect(x + ts * 0.46, y + ts * 0.46, ts * 0.08, ts * 0.08);
      }
    }
  }

  function drawWallTile(ctx, world, x, y, ts, hasFloorBelow, gx, gy) {
    const frontH = hasFloorBelow ? ts * 0.36 : ts * 0.18;
    const topH = ts - frontH;

    const fg = ctx.createLinearGradient(x, y + topH, x, y + ts);
    fg.addColorStop(0, world.wallFront);
    fg.addColorStop(1, '#090b12');
    ctx.fillStyle = fg;
    ctx.fillRect(x, y + topH, ts, frontH);

    const tg = ctx.createLinearGradient(x, y, x, y + topH);
    tg.addColorStop(0, world.wallTop);
    tg.addColorStop(1, world.wallFront);
    ctx.fillStyle = tg;
    ctx.fillRect(x, y, ts, topH);

    ctx.fillStyle = 'rgba(255,255,255,0.12)';
    ctx.fillRect(x + 1, y + 1, ts - 2, Math.max(1.5, ts * 0.05));

    if (hasFloorBelow) {
      ctx.fillStyle = 'rgba(0,0,0,0.28)';
      ctx.fillRect(x, y + topH, ts, Math.max(1.5, ts * 0.045));
      ctx.fillStyle = world.wallTrim;
      ctx.globalAlpha = world.id === 5 ? 0.72 : 0.44;
      ctx.fillRect(x + 1, y + topH - Math.max(2, ts * 0.055), ts - 2, Math.max(2, ts * 0.055));
      ctx.globalAlpha = 1;
      ctx.fillStyle = 'rgba(255,255,255,0.08)';
      ctx.fillRect(x + 2, y + ts - Math.max(2, ts * 0.06), ts - 4, Math.max(1.5, ts * 0.04));
      if (((gx + gy) % 3) === 0) {
        ctx.fillStyle = world.accent;
        ctx.globalAlpha = 0.55;
        ctx.fillRect(x + ts * 0.34, y + topH + frontH * 0.32, ts * 0.32, Math.max(2, ts * 0.06));
        ctx.globalAlpha = 1;
      }
    }

    ctx.strokeStyle = 'rgba(0,0,0,0.42)';
    ctx.lineWidth = Math.max(1, ts * 0.02);
    ctx.strokeRect(x + 0.5, y + 0.5, ts - 1, ts - 1);
  }

  // ==================== ILLUSTRATED CULINARY ARTWORK ====================
  function drawItemArt(ctx, id, state, s) {
    const cx = s * 0.5;
    const cy = s * 0.5;
    const r = s * 0.34;
    ctx.save();
    ctx.lineJoin = 'round';
    ctx.lineCap = 'round';

    const cooked = state === 'pan' || state === 'fryer' || state === 'pot' || state === 'oven' || state === 'steamer' || state === 'rice';
    const chopped = state === 'chopped';

    // Subtle drop shadow under ingredient
    ctx.fillStyle = 'rgba(0,0,0,0.26)';
    ctx.beginPath();
    ctx.ellipse(cx, cy + r * 0.68, r * 0.85, r * 0.34, 0, 0, Math.PI * 2);
    ctx.fill();

    if (id === 'lettuce' || id === 'cabbage') {
      const base = id === 'lettuce' ? '#22c55e' : '#84cc16';
      const hi = id === 'lettuce' ? '#86efac' : '#d9f99d';
      const dark = id === 'lettuce' ? '#15803d' : '#4d7c0f';
      if (chopped) {
        for (let i = 0; i < 6; i++) {
          const a = i * 1.05;
          ctx.fillStyle = i % 2 === 0 ? base : hi;
          ctx.strokeStyle = dark;
          ctx.lineWidth = s * 0.022;
          ctx.beginPath();
          ctx.ellipse(cx + Math.cos(a) * r * 0.34, cy + Math.sin(a) * r * 0.28, r * 0.36, r * 0.18, a, 0, Math.PI * 2);
          ctx.fill(); ctx.stroke();
        }
      } else {
        // Ruffled leafy head
        ctx.fillStyle = dark;
        for (let i = 0; i < 6; i++) {
          const a = (i / 6) * Math.PI * 2;
          ctx.beginPath();
          ctx.arc(cx + Math.cos(a) * r * 0.35, cy + Math.sin(a) * r * 0.35, r * 0.45, 0, Math.PI * 2);
          ctx.fill();
        }
        ctx.fillStyle = base;
        ctx.beginPath(); ctx.arc(cx, cy, r * 0.72, 0, Math.PI * 2); ctx.fill();
        ctx.strokeStyle = hi;
        ctx.lineWidth = s * 0.03;
        ctx.beginPath(); ctx.arc(cx - r * 0.05, cy - r * 0.05, r * 0.42, 0.4, 4.4); ctx.stroke();
        ctx.beginPath(); ctx.arc(cx + r * 0.08, cy + r * 0.04, r * 0.22, 1.2, 5.1); ctx.stroke();
      }
    } else if (id === 'tomato') {
      if (cooked) {
        ctx.fillStyle = '#dc2626';
        ctx.beginPath(); ctx.ellipse(cx, cy, r * 0.82, r * 0.68, 0, 0, Math.PI * 2); ctx.fill();
        ctx.fillStyle = '#f87171';
        ctx.beginPath(); ctx.ellipse(cx - r * 0.15, cy - r * 0.14, r * 0.32, r * 0.18, -0.3, 0, Math.PI * 2); ctx.fill();
      } else if (chopped) {
        // 3 glossy tomato slices with seeds
        const pts = [[-0.28, -0.1], [0.28, -0.14], [0, 0.24]];
        for (let i = 0; i < 3; i++) {
          const px = cx + pts[i][0] * r, py = cy + pts[i][1] * r;
          ctx.fillStyle = '#dc2626';
          ctx.beginPath(); ctx.arc(px, py, r * 0.44, 0, Math.PI * 2); ctx.fill();
          ctx.fillStyle = '#fca5a5';
          ctx.beginPath(); ctx.arc(px, py, r * 0.31, 0, Math.PI * 2); ctx.fill();
          ctx.fillStyle = '#dc2626';
          ctx.beginPath(); ctx.arc(px, py, r * 0.12, 0, Math.PI * 2); ctx.fill();
          ctx.fillStyle = '#fde047';
          for (let j = 0; j < 4; j++) {
            const a = j * 1.57 + 0.4;
            ctx.beginPath(); ctx.arc(px + Math.cos(a) * r * 0.21, py + Math.sin(a) * r * 0.21, r * 0.045, 0, Math.PI * 2); ctx.fill();
          }
        }
      } else {
        ctx.fillStyle = '#ef4444';
        ctx.strokeStyle = '#991b1b';
        ctx.lineWidth = s * 0.03;
        ctx.beginPath(); ctx.arc(cx, cy + r * 0.06, r * 0.78, 0, Math.PI * 2); ctx.fill(); ctx.stroke();
        // Gloss highlight
        ctx.fillStyle = 'rgba(255,255,255,0.42)';
        ctx.beginPath(); ctx.ellipse(cx - r * 0.28, cy - r * 0.18, r * 0.22, r * 0.12, -0.6, 0, Math.PI * 2); ctx.fill();
        // Green star calyx
        ctx.fillStyle = '#16a34a';
        ctx.beginPath();
        for (let i = 0; i < 5; i++) {
          const a = (i / 5) * Math.PI * 2 - 1.57;
          ctx.lineTo(cx + Math.cos(a) * r * 0.34, cy - r * 0.56 + Math.sin(a) * r * 0.22);
          const a2 = a + Math.PI / 5;
          ctx.lineTo(cx + Math.cos(a2) * r * 0.12, cy - r * 0.56 + Math.sin(a2) * r * 0.08);
        }
        ctx.closePath(); ctx.fill();
      }
    } else if (id === 'cucumber') {
      if (chopped) {
        const pts = [[-0.28, 0.1], [0.25, 0.14], [0.02, -0.22]];
        for (let i = 0; i < 3; i++) {
          const px = cx + pts[i][0] * r, py = cy + pts[i][1] * r;
          ctx.fillStyle = '#15803d'; ctx.beginPath(); ctx.arc(px, py, r * 0.4, 0, Math.PI * 2); ctx.fill();
          ctx.fillStyle = '#bbf7d0'; ctx.beginPath(); ctx.arc(px, py, r * 0.29, 0, Math.PI * 2); ctx.fill();
          ctx.fillStyle = '#dcfce7'; ctx.beginPath(); ctx.arc(px, py, r * 0.13, 0, Math.PI * 2); ctx.fill();
        }
      } else {
        ctx.save(); ctx.translate(cx, cy); ctx.rotate(-0.45);
        ctx.fillStyle = '#16a34a'; ctx.strokeStyle = '#14532d'; ctx.lineWidth = s * 0.03;
        roundedRectPath(ctx, -r * 0.9, -r * 0.34, r * 1.8, r * 0.68, r * 0.34);
        ctx.fill(); ctx.stroke();
        ctx.strokeStyle = '#86efac'; ctx.lineWidth = s * 0.025;
        ctx.beginPath(); ctx.moveTo(-r * 0.55, -r * 0.1); ctx.lineTo(r * 0.55, -r * 0.1); ctx.stroke();
        ctx.restore();
      }
    } else if (id === 'mushroom') {
      if (chopped || cooked) {
        const cap = cooked ? '#92400e' : '#d6b89c';
        const inner = cooked ? '#b45309' : '#f5ece1';
        for (let i = -1; i <= 1; i++) {
          const px = cx + i * r * 0.34, py = cy + (i === 0 ? -r * 0.15 : r * 0.16);
          ctx.fillStyle = cap;
          ctx.beginPath(); ctx.arc(px, py - r * 0.05, r * 0.34, Math.PI, 0); ctx.fill();
          ctx.fillStyle = inner;
          ctx.fillRect(px - r * 0.14, py - r * 0.06, r * 0.28, r * 0.32);
        }
      } else {
        ctx.fillStyle = '#e7dfd5'; ctx.strokeStyle = '#78716c'; ctx.lineWidth = s * 0.028;
        roundedRectPath(ctx, cx - r * 0.26, cy + r * 0.05, r * 0.52, r * 0.62, r * 0.18);
        ctx.fill(); ctx.stroke();
        ctx.fillStyle = '#c4a484';
        ctx.beginPath(); ctx.arc(cx, cy + r * 0.1, r * 0.78, Math.PI, 0); ctx.closePath(); ctx.fill(); ctx.stroke();
        ctx.fillStyle = 'rgba(255,255,255,0.3)';
        ctx.beginPath(); ctx.ellipse(cx - r * 0.25, cy - r * 0.28, r * 0.22, r * 0.11, -0.4, 0, Math.PI * 2); ctx.fill();
      }
    } else if (id === 'onion') {
      if (chopped) {
        ctx.strokeStyle = '#c084fc'; ctx.lineWidth = s * 0.045;
        ctx.beginPath(); ctx.arc(cx - r * 0.2, cy, r * 0.38, 0, Math.PI * 2); ctx.stroke();
        ctx.strokeStyle = '#f3e8ff'; ctx.lineWidth = s * 0.03;
        ctx.beginPath(); ctx.arc(cx + r * 0.22, cy + r * 0.08, r * 0.34, 0, Math.PI * 2); ctx.stroke();
      } else {
        ctx.fillStyle = '#d8b4fe'; ctx.strokeStyle = '#7e22ce'; ctx.lineWidth = s * 0.03;
        ctx.beginPath();
        ctx.moveTo(cx, cy - r * 0.88);
        ctx.bezierCurveTo(cx + r * 0.85, cy - r * 0.35, cx + r * 0.85, cy + r * 0.75, cx, cy + r * 0.78);
        ctx.bezierCurveTo(cx - r * 0.85, cy + r * 0.75, cx - r * 0.85, cy - r * 0.35, cx, cy - r * 0.88);
        ctx.fill(); ctx.stroke();
        ctx.strokeStyle = 'rgba(255,255,255,0.45)'; ctx.lineWidth = s * 0.025;
        ctx.beginPath(); ctx.moveTo(cx - r * 0.18, cy - r * 0.4); ctx.quadraticCurveTo(cx - r * 0.42, cy + r * 0.1, cx - r * 0.14, cy + r * 0.52); ctx.stroke();
      }
    } else if (id === 'beef' || id === 'steak' || id === 'wagyu' || id === 'pork') {
      const isPork = id === 'pork';
      const isWagyu = id === 'wagyu';
      if (cooked) {
        const seared = state === 'fryer' ? '#d97706' : (isPork ? '#b45309' : '#6b2c1a');
        ctx.fillStyle = seared; ctx.strokeStyle = '#3b150c'; ctx.lineWidth = s * 0.032;
        if (id === 'beef') {
          ctx.beginPath(); ctx.ellipse(cx, cy, r * 0.82, r * 0.68, 0, 0, Math.PI * 2); ctx.fill(); ctx.stroke();
        } else {
          roundedRectPath(ctx, cx - r * 0.82, cy - r * 0.56, r * 1.64, r * 1.12, r * 0.36);
          ctx.fill(); ctx.stroke();
        }
        // Sear grill marks
        ctx.strokeStyle = state === 'fryer' ? '#fde68a' : '#290d07';
        ctx.lineWidth = s * 0.042;
        for (let i = -1; i <= 1; i++) {
          ctx.beginPath();
          ctx.moveTo(cx - r * 0.45 + i * r * 0.32, cy - r * 0.35);
          ctx.lineTo(cx - r * 0.1 + i * r * 0.32, cy + r * 0.35);
          ctx.stroke();
        }
        if (id === 'steak' || isWagyu) {
          // Melting herb butter pat
          ctx.fillStyle = '#fde047';
          ctx.fillRect(cx - r * 0.16, cy - r * 0.14, r * 0.32, r * 0.24);
          ctx.fillStyle = '#22c55e';
          ctx.fillRect(cx - r * 0.05, cy - r * 0.05, r * 0.1, r * 0.08);
        }
      } else {
        const rawCol = isPork ? '#f472b6' : (isWagyu ? '#be123c' : '#dc2626');
        const edgeCol = isPork ? '#be185d' : '#7f1d1d';
        ctx.fillStyle = rawCol; ctx.strokeStyle = edgeCol; ctx.lineWidth = s * 0.03;
        if (chopped) {
          ctx.beginPath(); ctx.ellipse(cx, cy, r * 0.72, r * 0.62, 0, 0, Math.PI * 2); ctx.fill(); ctx.stroke();
          ctx.fillStyle = 'rgba(255,255,255,0.45)';
          for (let i = 0; i < 6; i++) {
            const a = i * 1.05;
            ctx.beginPath(); ctx.arc(cx + Math.cos(a) * r * 0.32, cy + Math.sin(a) * r * 0.26, r * 0.07, 0, Math.PI * 2); ctx.fill();
          }
        } else {
          roundedRectPath(ctx, cx - r * 0.82, cy - r * 0.56, r * 1.64, r * 1.12, r * 0.42);
          ctx.fill(); ctx.stroke();
          // Marbling veins
          ctx.strokeStyle = isWagyu ? 'rgba(255,245,245,0.78)' : 'rgba(255,228,230,0.52)';
          ctx.lineWidth = s * 0.032;
          ctx.beginPath();
          ctx.moveTo(cx - r * 0.45, cy - r * 0.22); ctx.quadraticCurveTo(cx, cy + r * 0.05, cx + r * 0.48, cy - r * 0.15);
          ctx.moveTo(cx - r * 0.32, cy + r * 0.25); ctx.quadraticCurveTo(cx + r * 0.1, cy + r * 0.05, cx + r * 0.42, cy + r * 0.28);
          ctx.stroke();
        }
      }
    } else if (id === 'cheese') {
      if (chopped) {
        ctx.fillStyle = '#facc15'; ctx.strokeStyle = '#ca8a04'; ctx.lineWidth = s * 0.028;
        ctx.save(); ctx.translate(cx, cy); ctx.rotate(0.14);
        ctx.fillRect(-r * 0.62, -r * 0.56, r * 1.24, r * 1.12);
        ctx.strokeRect(-r * 0.62, -r * 0.56, r * 1.24, r * 1.12);
        ctx.restore();
      } else {
        ctx.fillStyle = '#facc15'; ctx.strokeStyle = '#a16207'; ctx.lineWidth = s * 0.03;
        ctx.beginPath();
        ctx.moveTo(cx - r * 0.78, cy + r * 0.45);
        ctx.lineTo(cx + r * 0.78, cy + r * 0.45);
        ctx.lineTo(cx + r * 0.25, cy - r * 0.58);
        ctx.closePath(); ctx.fill(); ctx.stroke();
        ctx.fillStyle = '#ca8a04';
        ctx.beginPath(); ctx.arc(cx - r * 0.12, cy + r * 0.16, r * 0.14, 0, Math.PI * 2); ctx.fill();
        ctx.beginPath(); ctx.arc(cx + r * 0.24, cy + r * 0.08, r * 0.1, 0, Math.PI * 2); ctx.fill();
      }
    } else if (id === 'bun') {
      // Domed golden brioche bun with sesame seeds
      ctx.fillStyle = '#d97706'; ctx.strokeStyle = '#78350f'; ctx.lineWidth = s * 0.03;
      ctx.beginPath(); ctx.ellipse(cx, cy + r * 0.18, r * 0.84, r * 0.52, 0, 0, Math.PI * 2); ctx.fill(); ctx.stroke();
      ctx.fillStyle = '#f59e0b';
      ctx.beginPath(); ctx.ellipse(cx, cy - r * 0.04, r * 0.8, r * 0.58, 0, 0, Math.PI * 2); ctx.fill(); ctx.stroke();
      ctx.fillStyle = '#fef3c7';
      const seeds = [[-0.32, -0.18], [0, -0.28], [0.3, -0.16], [-0.14, 0.02], [0.18, 0.04]];
      for (let i = 0; i < seeds.length; i++) {
        ctx.beginPath();
        ctx.ellipse(cx + seeds[i][0] * r, cy + seeds[i][1] * r, r * 0.09, r * 0.045, 0.4 * i, 0, Math.PI * 2);
        ctx.fill();
      }
    } else if (id === 'potato') {
      if (cooked) {
        // Crispy golden french fries bundle
        for (let i = -2; i <= 2; i++) {
          ctx.save(); ctx.translate(cx + i * r * 0.22, cy); ctx.rotate(i * 0.12);
          ctx.fillStyle = i % 2 === 0 ? '#facc15' : '#eab308';
          ctx.strokeStyle = '#a16207'; ctx.lineWidth = s * 0.02;
          roundedRectPath(ctx, -r * 0.12, -r * 0.68, r * 0.24, r * 1.32, r * 0.06);
          ctx.fill(); ctx.stroke();
          ctx.restore();
        }
      } else if (chopped) {
        for (let i = -2; i <= 2; i++) {
          ctx.fillStyle = '#fef08a'; ctx.strokeStyle = '#ca8a04'; ctx.lineWidth = s * 0.02;
          ctx.fillRect(cx + i * r * 0.24 - r * 0.09, cy - r * 0.52, r * 0.18, r * 1.04);
          ctx.strokeRect(cx + i * r * 0.24 - r * 0.09, cy - r * 0.52, r * 0.18, r * 1.04);
        }
      } else {
        ctx.fillStyle = '#b45309'; ctx.strokeStyle = '#78350f'; ctx.lineWidth = s * 0.03;
        ctx.beginPath(); ctx.ellipse(cx, cy, r * 0.85, r * 0.56, -0.2, 0, Math.PI * 2); ctx.fill(); ctx.stroke();
        ctx.fillStyle = '#92400e';
        ctx.beginPath(); ctx.arc(cx - r * 0.26, cy - r * 0.1, r * 0.07, 0, Math.PI * 2); ctx.fill();
        ctx.beginPath(); ctx.arc(cx + r * 0.24, cy + r * 0.14, r * 0.06, 0, Math.PI * 2); ctx.fill();
      }
    } else if (id === 'tortilla') {
      ctx.fillStyle = '#fde68a'; ctx.strokeStyle = '#ca8a04'; ctx.lineWidth = s * 0.03;
      ctx.beginPath(); ctx.arc(cx, cy, r * 0.82, 0, Math.PI * 2); ctx.fill(); ctx.stroke();
      ctx.fillStyle = '#d97706';
      ctx.globalAlpha = 0.45;
      ctx.beginPath(); ctx.arc(cx - r * 0.25, cy - r * 0.18, r * 0.12, 0, Math.PI * 2); ctx.fill();
      ctx.beginPath(); ctx.arc(cx + r * 0.22, cy + r * 0.2, r * 0.14, 0, Math.PI * 2); ctx.fill();
      ctx.beginPath(); ctx.arc(cx + r * 0.18, cy - r * 0.28, r * 0.09, 0, Math.PI * 2); ctx.fill();
      ctx.globalAlpha = 1;
    } else if (id === 'rice') {
      ctx.fillStyle = cooked ? '#ffffff' : '#e2e8f0';
      ctx.strokeStyle = '#94a3b8'; ctx.lineWidth = s * 0.028;
      ctx.beginPath(); ctx.ellipse(cx, cy + r * 0.05, r * 0.78, r * 0.62, 0, 0, Math.PI * 2); ctx.fill(); ctx.stroke();
      // Rice grain dimples
      ctx.fillStyle = cooked ? '#cbd5e1' : '#94a3b8';
      for (let i = 0; i < 8; i++) {
        const a = i * 0.8;
        ctx.beginPath(); ctx.ellipse(cx + Math.cos(a) * r * 0.36, cy + Math.sin(a) * r * 0.26, r * 0.07, r * 0.035, a, 0, Math.PI * 2); ctx.fill();
      }
    } else if (id === 'salmon' || id === 'fish') {
      const col = id === 'salmon' ? '#fb7185' : (cooked ? '#f59e0b' : '#38bdf8');
      const edge = id === 'salmon' ? '#be123c' : (cooked ? '#92400e' : '#0369a1');
      ctx.fillStyle = col; ctx.strokeStyle = edge; ctx.lineWidth = s * 0.03;
      ctx.save(); ctx.translate(cx, cy); ctx.rotate(-0.25);
      roundedRectPath(ctx, -r * 0.85, -r * 0.42, r * 1.7, r * 0.84, r * 0.38);
      ctx.fill(); ctx.stroke();
      ctx.strokeStyle = id === 'salmon' ? 'rgba(255,255,255,0.75)' : 'rgba(255,255,255,0.45)';
      ctx.lineWidth = s * 0.032;
      for (let i = -2; i <= 2; i++) {
        ctx.beginPath(); ctx.moveTo(i * r * 0.28 - r * 0.1, -r * 0.34); ctx.lineTo(i * r * 0.28 + r * 0.1, r * 0.34); ctx.stroke();
      }
      ctx.restore();
    } else if (id === 'shrimp') {
      ctx.strokeStyle = cooked ? '#ea580c' : '#fb923c';
      ctx.lineWidth = r * 0.44;
      ctx.beginPath(); ctx.arc(cx, cy + r * 0.05, r * 0.44, -2.5, 1.3); ctx.stroke();
      ctx.strokeStyle = '#fed7aa'; ctx.lineWidth = s * 0.03;
      ctx.beginPath(); ctx.arc(cx, cy + r * 0.05, r * 0.44, -2.2, 0.9); ctx.stroke();
      // Tail fan
      ctx.fillStyle = '#ef4444';
      ctx.beginPath(); ctx.moveTo(cx + r * 0.12, cy + r * 0.44); ctx.lineTo(cx + r * 0.48, cy + r * 0.62); ctx.lineTo(cx + r * 0.38, cy + r * 0.28); ctx.closePath(); ctx.fill();
    } else if (id === 'nori') {
      ctx.fillStyle = '#1e293b'; ctx.strokeStyle = '#0f172a'; ctx.lineWidth = s * 0.03;
      ctx.save(); ctx.translate(cx, cy); ctx.rotate(-0.08);
      ctx.fillRect(-r * 0.72, -r * 0.62, r * 1.44, r * 1.24);
      ctx.strokeRect(-r * 0.72, -r * 0.62, r * 1.44, r * 1.24);
      ctx.strokeStyle = 'rgba(52,211,153,0.22)'; ctx.lineWidth = s * 0.02;
      for (let i = -2; i <= 2; i++) { ctx.beginPath(); ctx.moveTo(-r * 0.6, i * r * 0.22); ctx.lineTo(r * 0.6, i * r * 0.22); ctx.stroke(); }
      ctx.restore();
    } else if (id === 'ramen' || id === 'pasta') {
      const col = id === 'ramen' ? '#fde047' : '#fef08a';
      ctx.strokeStyle = '#ca8a04'; ctx.lineWidth = s * 0.085;
      for (let i = -2; i <= 2; i++) {
        ctx.beginPath();
        ctx.moveTo(cx - r * 0.65, cy + i * r * 0.22);
        ctx.bezierCurveTo(cx - r * 0.2, cy + i * r * 0.22 - r * 0.22, cx + r * 0.2, cy + i * r * 0.22 + r * 0.22, cx + r * 0.65, cy + i * r * 0.22);
        ctx.stroke();
      }
      ctx.strokeStyle = col; ctx.lineWidth = s * 0.055;
      for (let i = -2; i <= 2; i++) {
        ctx.beginPath();
        ctx.moveTo(cx - r * 0.65, cy + i * r * 0.22);
        ctx.bezierCurveTo(cx - r * 0.2, cy + i * r * 0.22 - r * 0.22, cx + r * 0.2, cy + i * r * 0.22 + r * 0.22, cx + r * 0.65, cy + i * r * 0.22);
        ctx.stroke();
      }
    } else if (id === 'scallion') {
      if (chopped) {
        const pts = [[-0.3, -0.15], [0.24, -0.2], [-0.08, 0.25], [0.3, 0.22]];
        for (let i = 0; i < pts.length; i++) {
          ctx.strokeStyle = '#16a34a'; ctx.lineWidth = s * 0.05;
          ctx.beginPath(); ctx.arc(cx + pts[i][0] * r, cy + pts[i][1] * r, r * 0.2, 0, Math.PI * 2); ctx.stroke();
        }
      } else {
        ctx.strokeStyle = '#84cc16'; ctx.lineWidth = s * 0.09;
        ctx.beginPath(); ctx.moveTo(cx - r * 0.65, cy + r * 0.45); ctx.lineTo(cx + r * 0.65, cy - r * 0.52); ctx.stroke();
        ctx.strokeStyle = '#f8fafc'; ctx.lineWidth = s * 0.1;
        ctx.beginPath(); ctx.moveTo(cx - r * 0.68, cy + r * 0.48); ctx.lineTo(cx - r * 0.28, cy + r * 0.18); ctx.stroke();
      }
    } else if (id === 'dough' || id === 'flour' || id === 'berry_batter') {
      ctx.fillStyle = id === 'berry_batter' ? '#fbcfe8' : '#fef3c7';
      ctx.strokeStyle = id === 'berry_batter' ? '#db2777' : '#d6b89c';
      ctx.lineWidth = s * 0.032;
      ctx.beginPath(); ctx.ellipse(cx, cy + r * 0.05, r * 0.8, r * 0.66, 0, 0, Math.PI * 2); ctx.fill(); ctx.stroke();
      if (id === 'flour') {
        ctx.fillStyle = '#e2e8f0';
        roundedRectPath(ctx, cx - r * 0.56, cy - r * 0.66, r * 1.12, r * 1.32, r * 0.22);
        ctx.fill(); ctx.stroke();
        ctx.fillStyle = '#f59e0b';
        ctx.beginPath(); ctx.arc(cx, cy + r * 0.08, r * 0.22, 0, Math.PI * 2); ctx.fill();
      }
    } else if (id === 'pepperoni') {
      const pts = [[-0.25, -0.18], [0.28, -0.1], [-0.02, 0.26]];
      for (let i = 0; i < 3; i++) {
        const px = cx + pts[i][0] * r, py = cy + pts[i][1] * r;
        ctx.fillStyle = '#b91c1c'; ctx.strokeStyle = '#7f1d1d'; ctx.lineWidth = s * 0.024;
        ctx.beginPath(); ctx.arc(px, py, r * 0.42, 0, Math.PI * 2); ctx.fill(); ctx.stroke();
        ctx.fillStyle = '#fecaca';
        ctx.beginPath(); ctx.arc(px - r * 0.12, py - r * 0.08, r * 0.07, 0, Math.PI * 2); ctx.fill();
        ctx.beginPath(); ctx.arc(px + r * 0.14, py + r * 0.1, r * 0.06, 0, Math.PI * 2); ctx.fill();
      }
    } else if (id === 'egg') {
      if (cooked) {
        // Sunny-side up fried egg!
        ctx.fillStyle = '#ffffff'; ctx.strokeStyle = '#cbd5e1'; ctx.lineWidth = s * 0.028;
        ctx.beginPath(); ctx.ellipse(cx, cy, r * 0.85, r * 0.7, 0.18, 0, Math.PI * 2); ctx.fill(); ctx.stroke();
        ctx.fillStyle = '#facc15'; ctx.strokeStyle = '#eab308';
        ctx.beginPath(); ctx.arc(cx + r * 0.04, cy - r * 0.02, r * 0.36, 0, Math.PI * 2); ctx.fill(); ctx.stroke();
        ctx.fillStyle = 'rgba(255,255,255,0.6)';
        ctx.beginPath(); ctx.arc(cx - r * 0.08, cy - r * 0.14, r * 0.1, 0, Math.PI * 2); ctx.fill();
      } else {
        ctx.fillStyle = '#fef9c3'; ctx.strokeStyle = '#ca8a04'; ctx.lineWidth = s * 0.03;
        ctx.beginPath(); ctx.ellipse(cx, cy, r * 0.56, r * 0.76, 0, 0, Math.PI * 2); ctx.fill(); ctx.stroke();
        ctx.fillStyle = 'rgba(255,255,255,0.55)';
        ctx.beginPath(); ctx.ellipse(cx - r * 0.16, cy - r * 0.22, r * 0.12, r * 0.22, -0.25, 0, Math.PI * 2); ctx.fill();
      }
    } else if (id === 'strawberry') {
      ctx.fillStyle = '#f43f5e'; ctx.strokeStyle = '#9f1239'; ctx.lineWidth = s * 0.03;
      ctx.beginPath();
      ctx.moveTo(cx, cy + r * 0.78);
      ctx.bezierCurveTo(cx + r * 0.88, cy + r * 0.12, cx + r * 0.72, cy - r * 0.65, cx, cy - r * 0.48);
      ctx.bezierCurveTo(cx - r * 0.72, cy - r * 0.65, cx - r * 0.88, cy + r * 0.12, cx, cy + r * 0.78);
      ctx.fill(); ctx.stroke();
      ctx.fillStyle = '#16a34a';
      ctx.beginPath(); ctx.ellipse(cx, cy - r * 0.52, r * 0.38, r * 0.16, 0, 0, Math.PI * 2); ctx.fill();
      ctx.fillStyle = '#fde68a';
      for (let i = -1; i <= 1; i++) {
        ctx.beginPath(); ctx.arc(cx + i * r * 0.24, cy + r * 0.05, r * 0.05, 0, Math.PI * 2); ctx.fill();
      }
    } else if (id === 'tomato_soup_pot' || id === 'mushroom_onion_soup_pot') {
      const col = id === 'tomato_soup_pot' ? '#ef4444' : '#a8a29e';
      ctx.fillStyle = col; ctx.strokeStyle = '#451a03'; ctx.lineWidth = s * 0.03;
      ctx.beginPath(); ctx.arc(cx, cy, r * 0.78, 0, Math.PI * 2); ctx.fill(); ctx.stroke();
      ctx.strokeStyle = '#fef3c7'; ctx.lineWidth = s * 0.04;
      ctx.beginPath(); ctx.arc(cx, cy, r * 0.42, 0.2, 4.2); ctx.stroke();
    } else if (id === 'steamed_gyoza_done') {
      for (let i = -1; i <= 1; i++) {
        ctx.save(); ctx.translate(cx + i * r * 0.32, cy + (i === 0 ? -r * 0.14 : r * 0.18)); ctx.rotate(i * 0.3);
        ctx.fillStyle = '#fef3c7'; ctx.strokeStyle = '#b45309'; ctx.lineWidth = s * 0.025;
        ctx.beginPath(); ctx.ellipse(0, 0, r * 0.42, r * 0.24, 0, 0, Math.PI * 2); ctx.fill(); ctx.stroke();
        ctx.restore();
      }
    } else if (id === 'margherita_done' || id === 'pepperoni_done') {
      ctx.fillStyle = '#d97706'; ctx.strokeStyle = '#78350f'; ctx.lineWidth = s * 0.03;
      ctx.beginPath(); ctx.arc(cx, cy, r * 0.88, 0, Math.PI * 2); ctx.fill(); ctx.stroke();
      ctx.fillStyle = '#dc2626';
      ctx.beginPath(); ctx.arc(cx, cy, r * 0.72, 0, Math.PI * 2); ctx.fill();
      ctx.fillStyle = '#fef08a';
      ctx.beginPath(); ctx.arc(cx, cy, r * 0.62, 0, Math.PI * 2); ctx.fill();
      if (id === 'pepperoni_done') {
        ctx.fillStyle = '#b91c1c';
        for (let i = 0; i < 5; i++) {
          const a = i * 1.25;
          ctx.beginPath(); ctx.arc(cx + Math.cos(a) * r * 0.34, cy + Math.sin(a) * r * 0.34, r * 0.14, 0, Math.PI * 2); ctx.fill();
        }
      } else {
        ctx.fillStyle = '#16a34a';
        for (let i = 0; i < 4; i++) {
          const a = i * 1.57;
          ctx.beginPath(); ctx.ellipse(cx + Math.cos(a) * r * 0.3, cy + Math.sin(a) * r * 0.3, r * 0.16, r * 0.09, a, 0, Math.PI * 2); ctx.fill();
        }
      }
    } else if (id === 'berry_cake_done') {
      ctx.fillStyle = '#fbcfe8'; ctx.strokeStyle = '#be185d'; ctx.lineWidth = s * 0.03;
      ctx.beginPath(); ctx.arc(cx, cy, r * 0.82, 0, Math.PI * 2); ctx.fill(); ctx.stroke();
      ctx.fillStyle = '#ffffff';
      ctx.beginPath(); ctx.arc(cx, cy, r * 0.62, 0, Math.PI * 2); ctx.fill();
      ctx.fillStyle = '#f43f5e';
      for (let i = 0; i < 4; i++) {
        const a = i * 1.57 + 0.4;
        ctx.beginPath(); ctx.arc(cx + Math.cos(a) * r * 0.32, cy + Math.sin(a) * r * 0.32, r * 0.15, 0, Math.PI * 2); ctx.fill();
      }
    } else if (id === 'herbs') {
      ctx.fillStyle = '#15803d'; ctx.strokeStyle = '#052e16'; ctx.lineWidth = s * 0.025;
      for (let i = 0; i < 4; i++) {
        ctx.save();
        ctx.translate(cx + (i - 1.5) * r * 0.24, cy + (i % 2 === 0 ? -r * 0.08 : r * 0.14));
        ctx.rotate((i - 1.5) * 0.55);
        ctx.beginPath(); ctx.ellipse(0, 0, r * 0.36, r * 0.18, 0, 0, Math.PI * 2); ctx.fill(); ctx.stroke();
        ctx.restore();
      }
      ctx.fillStyle = '#4ade80';
      ctx.beginPath(); ctx.arc(cx - r * 0.08, cy - r * 0.04, r * 0.14, 0, Math.PI * 2); ctx.fill();
    } else if (id === 'lobster' || id === 'butter_lobster_done') {
      ctx.fillStyle = id === 'butter_lobster_done' ? '#ef4444' : '#dc2626';
      ctx.strokeStyle = '#7f1d1d'; ctx.lineWidth = s * 0.028;
      ctx.beginPath(); ctx.ellipse(cx, cy + r * 0.06, r * 0.58, r * 0.36, -0.32, 0, Math.PI * 2); ctx.fill(); ctx.stroke();
      ctx.fillStyle = '#f87171';
      ctx.beginPath(); ctx.arc(cx - r * 0.38, cy - r * 0.22, r * 0.22, 0, Math.PI * 2); ctx.fill(); ctx.stroke();
      ctx.beginPath(); ctx.arc(cx + r * 0.34, cy - r * 0.24, r * 0.2, 0, Math.PI * 2); ctx.fill(); ctx.stroke();
      if (id === 'butter_lobster_done') {
        ctx.fillStyle = '#fef08a';
        ctx.beginPath(); ctx.ellipse(cx, cy + r * 0.04, r * 0.34, r * 0.16, -0.32, 0, Math.PI * 2); ctx.fill();
      }
    } else if (id === 'butter') {
      ctx.fillStyle = '#fde047'; ctx.strokeStyle = '#ca8a04'; ctx.lineWidth = s * 0.028;
      roundedRectPath(ctx, cx - r * 0.58, cy - r * 0.36, r * 1.16, r * 0.72, r * 0.14);
      ctx.fill(); ctx.stroke();
      ctx.fillStyle = '#fef9c3';
      roundedRectPath(ctx, cx - r * 0.46, cy - r * 0.26, r * 0.92, r * 0.24, r * 0.06);
      ctx.fill();
    } else if (id === 'chocolate' || id === 'choco_batter') {
      ctx.fillStyle = id === 'choco_batter' ? '#78350f' : '#451a03';
      ctx.strokeStyle = '#1c1917'; ctx.lineWidth = s * 0.026;
      if (id === 'choco_batter') {
        ctx.beginPath(); ctx.arc(cx, cy, r * 0.72, 0, Math.PI * 2); ctx.fill(); ctx.stroke();
        ctx.strokeStyle = '#b45309'; ctx.lineWidth = s * 0.03;
        ctx.beginPath(); ctx.arc(cx, cy, r * 0.38, 0.3, 4.4); ctx.stroke();
      } else {
        roundedRectPath(ctx, cx - r * 0.54, cy - r * 0.46, r * 1.08, r * 0.92, r * 0.1);
        ctx.fill(); ctx.stroke();
        ctx.fillStyle = '#78350f';
        for (let gx = 0; gx < 2; gx++) for (let gy = 0; gy < 2; gy++) {
          ctx.fillRect(cx - r * 0.44 + gx * r * 0.48, cy - r * 0.36 + gy * r * 0.4, r * 0.38, r * 0.3);
        }
      }
    } else if (id === 'truffle') {
      ctx.fillStyle = '#292524'; ctx.strokeStyle = '#0c0a09'; ctx.lineWidth = s * 0.028;
      ctx.beginPath(); ctx.arc(cx, cy, r * 0.56, 0, Math.PI * 2); ctx.fill(); ctx.stroke();
      ctx.fillStyle = '#57534e';
      for (let i = 0; i < 6; i++) {
        const a = i * 1.05;
        ctx.beginPath(); ctx.arc(cx + Math.cos(a) * r * 0.26, cy + Math.sin(a) * r * 0.26, r * 0.1, 0, Math.PI * 2); ctx.fill();
      }
    } else if (id === 'pho_bo_pot') {
      ctx.fillStyle = '#b45309'; ctx.strokeStyle = '#451a03'; ctx.lineWidth = s * 0.03;
      ctx.beginPath(); ctx.arc(cx, cy, r * 0.78, 0, Math.PI * 2); ctx.fill(); ctx.stroke();
      ctx.strokeStyle = '#f8fafc'; ctx.lineWidth = s * 0.035;
      ctx.beginPath(); ctx.arc(cx, cy, r * 0.44, 0.2, 4.6); ctx.stroke();
      ctx.fillStyle = '#7f1d1d';
      ctx.beginPath(); ctx.ellipse(cx - r * 0.16, cy - r * 0.1, r * 0.24, r * 0.14, 0.3, 0, Math.PI * 2); ctx.fill();
    } else if (id === 'shrimp_tempura_done') {
      ctx.fillStyle = '#f59e0b'; ctx.strokeStyle = '#b45309'; ctx.lineWidth = s * 0.026;
      for (let i = -1; i <= 1; i += 2) {
        ctx.save(); ctx.translate(cx + i * r * 0.22, cy); ctx.rotate(-0.35 + i * 0.18);
        roundedRectPath(ctx, -r * 0.18, -r * 0.56, r * 0.36, r * 1.02, r * 0.14);
        ctx.fill(); ctx.stroke();
        ctx.fillStyle = '#ef4444'; ctx.beginPath(); ctx.arc(0, r * 0.48, r * 0.13, 0, Math.PI * 2); ctx.fill();
        ctx.fillStyle = '#f59e0b'; ctx.restore();
      }
    } else if (id === 'truffle_risotto_done') {
      ctx.fillStyle = '#fef3c7'; ctx.strokeStyle = '#d97706'; ctx.lineWidth = s * 0.028;
      ctx.beginPath(); ctx.arc(cx, cy, r * 0.76, 0, Math.PI * 2); ctx.fill(); ctx.stroke();
      ctx.fillStyle = '#292524';
      for (let i = 0; i < 4; i++) {
        const a = i * 1.57;
        ctx.beginPath(); ctx.ellipse(cx + Math.cos(a) * r * 0.28, cy + Math.sin(a) * r * 0.26, r * 0.16, r * 0.1, a, 0, Math.PI * 2); ctx.fill();
      }
    } else if (id === 'choco_lava_done') {
      ctx.fillStyle = '#451a03'; ctx.strokeStyle = '#1c1917'; ctx.lineWidth = s * 0.03;
      ctx.beginPath(); ctx.arc(cx, cy, r * 0.74, 0, Math.PI * 2); ctx.fill(); ctx.stroke();
      ctx.fillStyle = '#92400e';
      ctx.beginPath(); ctx.arc(cx + r * 0.1, cy + r * 0.16, r * 0.32, 0, Math.PI * 2); ctx.fill();
      ctx.fillStyle = '#78350f';
      ctx.beginPath(); ctx.arc(cx, cy, r * 0.3, 0, Math.PI * 2); ctx.fill();
    } else {
      const ing = window.NB.INGREDIENTS[id];
      ctx.fillStyle = ing ? ing.color : '#cbd5e1';
      ctx.strokeStyle = '#0f172a'; ctx.lineWidth = s * 0.03;
      ctx.beginPath(); ctx.arc(cx, cy, r * 0.72, 0, Math.PI * 2); ctx.fill(); ctx.stroke();
    }

    ctx.restore();
  }

  // ==================== FINISHED PLATED DISH ARTWORK ====================
  function drawPlatedDishArt(ctx, dishId, s) {
    const cx = s * 0.5;
    const cy = s * 0.5;
    const pr = s * 0.42;

    // Porcelain rimmed plate with soft shadow
    ctx.fillStyle = 'rgba(0,0,0,0.32)';
    ctx.beginPath(); ctx.ellipse(cx, cy + s * 0.05, pr * 1.02, pr * 0.96, 0, 0, Math.PI * 2); ctx.fill();
    ctx.fillStyle = '#f8fafc';
    ctx.strokeStyle = '#94a3b8';
    ctx.lineWidth = s * 0.03;
    ctx.beginPath(); ctx.arc(cx, cy, pr, 0, Math.PI * 2); ctx.fill(); ctx.stroke();
    ctx.strokeStyle = '#e2e8f0';
    ctx.lineWidth = s * 0.02;
    ctx.beginPath(); ctx.arc(cx, cy, pr * 0.78, 0, Math.PI * 2); ctx.stroke();

    if (dishId === 'garden_salad' || dishId === 'deluxe_salad') {
      // Leafy greens bed
      for (let i = 0; i < 6; i++) {
        const a = i * 1.05;
        ctx.fillStyle = i % 2 === 0 ? '#22c55e' : '#4ade80';
        ctx.beginPath(); ctx.arc(cx + Math.cos(a) * pr * 0.32, cy + Math.sin(a) * pr * 0.32, pr * 0.3, 0, Math.PI * 2); ctx.fill();
      }
      // Tomato slices
      ctx.fillStyle = '#ef4444';
      ctx.beginPath(); ctx.arc(cx - pr * 0.22, cy - pr * 0.14, pr * 0.2, 0, Math.PI * 2); ctx.fill();
      ctx.beginPath(); ctx.arc(cx + pr * 0.24, cy + pr * 0.16, pr * 0.19, 0, Math.PI * 2); ctx.fill();
      if (dishId === 'deluxe_salad') {
        ctx.fillStyle = '#bbf7d0'; ctx.strokeStyle = '#15803d'; ctx.lineWidth = s * 0.025;
        ctx.beginPath(); ctx.arc(cx + pr * 0.18, cy - pr * 0.2, pr * 0.17, 0, Math.PI * 2); ctx.fill(); ctx.stroke();
        ctx.beginPath(); ctx.arc(cx - pr * 0.18, cy + pr * 0.22, pr * 0.17, 0, Math.PI * 2); ctx.fill(); ctx.stroke();
      }
    } else if (dishId === 'tomato_soup' || dishId === 'mushroom_onion_soup') {
      ctx.fillStyle = dishId === 'tomato_soup' ? '#ef4444' : '#a8a29e';
      ctx.beginPath(); ctx.arc(cx, cy, pr * 0.74, 0, Math.PI * 2); ctx.fill();
      // Cream swirl
      ctx.strokeStyle = '#fef3c7'; ctx.lineWidth = s * 0.036; ctx.lineCap = 'round';
      ctx.beginPath(); ctx.arc(cx, cy, pr * 0.36, 0.2, 4.4); ctx.stroke();
      // Garnish leaf
      ctx.fillStyle = '#16a34a';
      ctx.beginPath(); ctx.ellipse(cx, cy, pr * 0.15, pr * 0.08, -0.5, 0, Math.PI * 2); ctx.fill();
    } else if (dishId === 'classic_burger' || dishId === 'deluxe_burger_fries') {
      const bx = dishId === 'deluxe_burger_fries' ? cx - pr * 0.18 : cx;
      // Side fries for deluxe
      if (dishId === 'deluxe_burger_fries') {
        for (let i = 0; i < 4; i++) {
          ctx.fillStyle = i % 2 === 0 ? '#facc15' : '#eab308';
          ctx.fillRect(cx + pr * 0.18 + i * pr * 0.11, cy - pr * 0.35 + (i % 2) * pr * 0.1, pr * 0.09, pr * 0.65);
        }
      }
      // Lettuce & cheese peek
      ctx.fillStyle = '#22c55e';
      ctx.beginPath(); ctx.ellipse(bx, cy + pr * 0.16, pr * 0.56, pr * 0.36, 0, 0, Math.PI * 2); ctx.fill();
      ctx.fillStyle = '#6b2c1a';
      ctx.beginPath(); ctx.ellipse(bx, cy + pr * 0.08, pr * 0.52, pr * 0.34, 0, 0, Math.PI * 2); ctx.fill();
      ctx.fillStyle = '#facc15';
      ctx.fillRect(bx - pr * 0.42, cy - pr * 0.04, pr * 0.84, pr * 0.18);
      // Sesame brioche crown
      ctx.fillStyle = '#f59e0b'; ctx.strokeStyle = '#92400e'; ctx.lineWidth = s * 0.025;
      ctx.beginPath(); ctx.ellipse(bx, cy - pr * 0.1, pr * 0.5, pr * 0.38, 0, 0, Math.PI * 2); ctx.fill(); ctx.stroke();
      ctx.fillStyle = '#fef3c7';
      ctx.beginPath(); ctx.arc(bx - pr * 0.18, cy - pr * 0.16, pr * 0.045, 0, Math.PI * 2); ctx.fill();
      ctx.beginPath(); ctx.arc(bx + pr * 0.12, cy - pr * 0.2, pr * 0.045, 0, Math.PI * 2); ctx.fill();
      ctx.beginPath(); ctx.arc(bx, cy - pr * 0.05, pr * 0.045, 0, Math.PI * 2); ctx.fill();
    } else if (dishId === 'street_taco') {
      ctx.save(); ctx.translate(cx, cy); ctx.rotate(-0.2);
      ctx.fillStyle = '#6b2c1a';
      ctx.beginPath(); ctx.ellipse(0, -pr * 0.1, pr * 0.58, pr * 0.3, 0, 0, Math.PI * 2); ctx.fill();
      ctx.fillStyle = '#ef4444';
      ctx.beginPath(); ctx.arc(-pr * 0.2, -pr * 0.18, pr * 0.12, 0, Math.PI * 2); ctx.fill();
      ctx.fillStyle = '#facc15';
      ctx.beginPath(); ctx.arc(pr * 0.18, -pr * 0.16, pr * 0.12, 0, Math.PI * 2); ctx.fill();
      ctx.fillStyle = '#fde047'; ctx.strokeStyle = '#ca8a04'; ctx.lineWidth = s * 0.03;
      ctx.beginPath(); ctx.arc(0, pr * 0.25, pr * 0.65, Math.PI, 0); ctx.closePath(); ctx.fill(); ctx.stroke();
      ctx.restore();
    } else if (dishId === 'salmon_sushi_roll') {
      const pts = [[-0.28, -0.14], [0.28, -0.14], [0, 0.26]];
      for (let i = 0; i < 3; i++) {
        const px = cx + pts[i][0] * pr, py = cy + pts[i][1] * pr;
        ctx.fillStyle = '#1e293b'; ctx.beginPath(); ctx.arc(px, py, pr * 0.28, 0, Math.PI * 2); ctx.fill();
        ctx.fillStyle = '#ffffff'; ctx.beginPath(); ctx.arc(px, py, pr * 0.22, 0, Math.PI * 2); ctx.fill();
        ctx.fillStyle = '#fb7185'; ctx.beginPath(); ctx.arc(px - pr * 0.04, py, pr * 0.11, 0, Math.PI * 2); ctx.fill();
        ctx.fillStyle = '#22c55e'; ctx.beginPath(); ctx.arc(px + pr * 0.08, py + pr * 0.03, pr * 0.06, 0, Math.PI * 2); ctx.fill();
      }
    } else if (dishId === 'spicy_tonkotsu_ramen') {
      // Dark lacquered ramen bowl
      ctx.fillStyle = '#1e1b4b'; ctx.beginPath(); ctx.arc(cx, cy, pr * 0.92, 0, Math.PI * 2); ctx.fill();
      ctx.fillStyle = '#d97706'; ctx.beginPath(); ctx.arc(cx, cy, pr * 0.76, 0, Math.PI * 2); ctx.fill();
      // Noodles
      ctx.strokeStyle = '#fde68a'; ctx.lineWidth = s * 0.035;
      ctx.beginPath(); ctx.arc(cx, cy, pr * 0.42, 0.5, 4.2); ctx.stroke();
      ctx.beginPath(); ctx.arc(cx, cy, pr * 0.26, 1.1, 4.8); ctx.stroke();
      // Chashu pork slice
      ctx.fillStyle = '#9a3412'; ctx.beginPath(); ctx.ellipse(cx - pr * 0.24, cy - pr * 0.18, pr * 0.24, pr * 0.18, -0.3, 0, Math.PI * 2); ctx.fill();
      // Narutomaki pink swirl
      ctx.fillStyle = '#ffffff'; ctx.beginPath(); ctx.arc(cx + pr * 0.26, cy - pr * 0.16, pr * 0.18, 0, Math.PI * 2); ctx.fill();
      ctx.strokeStyle = '#f472b6'; ctx.lineWidth = s * 0.025;
      ctx.beginPath(); ctx.arc(cx + pr * 0.26, cy - pr * 0.16, pr * 0.09, 0, 4.6); ctx.stroke();
      // Scallions
      ctx.fillStyle = '#22c55e';
      ctx.beginPath(); ctx.arc(cx + pr * 0.05, cy + pr * 0.26, pr * 0.09, 0, Math.PI * 2); ctx.fill();
      ctx.beginPath(); ctx.arc(cx - pr * 0.14, cy + pr * 0.24, pr * 0.08, 0, Math.PI * 2); ctx.fill();
    } else if (dishId === 'steamed_gyoza') {
      for (let i = 0; i < 4; i++) {
        const a = i * 1.57 + 0.4;
        ctx.save(); ctx.translate(cx + Math.cos(a) * pr * 0.34, cy + Math.sin(a) * pr * 0.34); ctx.rotate(a + 1.57);
        ctx.fillStyle = '#fef3c7'; ctx.strokeStyle = '#b45309'; ctx.lineWidth = s * 0.024;
        ctx.beginPath(); ctx.ellipse(0, 0, pr * 0.32, pr * 0.17, 0, 0, Math.PI * 2); ctx.fill(); ctx.stroke();
        ctx.restore();
      }
      ctx.fillStyle = '#451a03'; ctx.beginPath(); ctx.arc(cx, cy, pr * 0.18, 0, Math.PI * 2); ctx.fill();
    } else if (dishId === 'margherita_pizza' || dishId === 'pepperoni_truffle_pizza') {
      ctx.fillStyle = '#d97706'; ctx.beginPath(); ctx.arc(cx, cy, pr * 0.86, 0, Math.PI * 2); ctx.fill();
      ctx.fillStyle = '#dc2626'; ctx.beginPath(); ctx.arc(cx, cy, pr * 0.72, 0, Math.PI * 2); ctx.fill();
      ctx.fillStyle = '#fef08a'; ctx.beginPath(); ctx.arc(cx, cy, pr * 0.62, 0, Math.PI * 2); ctx.fill();
      // Slice cut lines
      ctx.strokeStyle = 'rgba(120,53,15,0.45)'; ctx.lineWidth = s * 0.018;
      ctx.beginPath(); ctx.moveTo(cx - pr * 0.72, cy); ctx.lineTo(cx + pr * 0.72, cy);
      ctx.moveTo(cx, cy - pr * 0.72); ctx.lineTo(cx, cy + pr * 0.72); ctx.stroke();
      if (dishId === 'pepperoni_truffle_pizza') {
        ctx.fillStyle = '#b91c1c';
        for (let i = 0; i < 6; i++) {
          const a = i * 1.05;
          ctx.beginPath(); ctx.arc(cx + Math.cos(a) * pr * 0.34, cy + Math.sin(a) * pr * 0.34, pr * 0.12, 0, Math.PI * 2); ctx.fill();
        }
      } else {
        ctx.fillStyle = '#16a34a';
        for (let i = 0; i < 4; i++) {
          const a = i * 1.57 + 0.5;
          ctx.beginPath(); ctx.ellipse(cx + Math.cos(a) * pr * 0.3, cy + Math.sin(a) * pr * 0.3, pr * 0.15, pr * 0.08, a, 0, Math.PI * 2); ctx.fill();
        }
      }
    } else if (dishId === 'pasta_bolognese') {
      ctx.fillStyle = '#fef08a'; ctx.beginPath(); ctx.arc(cx, cy, pr * 0.68, 0, Math.PI * 2); ctx.fill();
      ctx.strokeStyle = '#eab308'; ctx.lineWidth = s * 0.03;
      ctx.beginPath(); ctx.arc(cx, cy, pr * 0.5, 0, 5.2); ctx.stroke();
      ctx.fillStyle = '#b91c1c'; ctx.beginPath(); ctx.arc(cx, cy, pr * 0.42, 0, Math.PI * 2); ctx.fill();
      ctx.fillStyle = '#fef9c3';
      ctx.beginPath(); ctx.arc(cx - pr * 0.12, cy - pr * 0.1, pr * 0.06, 0, Math.PI * 2); ctx.fill();
      ctx.beginPath(); ctx.arc(cx + pr * 0.14, cy + pr * 0.08, pr * 0.06, 0, Math.PI * 2); ctx.fill();
      ctx.fillStyle = '#16a34a'; ctx.beginPath(); ctx.ellipse(cx, cy - pr * 0.02, pr * 0.14, pr * 0.07, -0.4, 0, Math.PI * 2); ctx.fill();
    } else if (dishId === 'steak_frites') {
      // Fries side
      for (let i = 0; i < 4; i++) {
        ctx.fillStyle = i % 2 === 0 ? '#facc15' : '#eab308';
        ctx.fillRect(cx + pr * 0.12 + i * pr * 0.12, cy - pr * 0.38, pr * 0.1, pr * 0.68);
      }
      // Seared steak with grill marks
      ctx.fillStyle = '#6b2c1a'; ctx.strokeStyle = '#3b150c'; ctx.lineWidth = s * 0.025;
      roundedRectPath(ctx, cx - pr * 0.66, cy - pr * 0.34, pr * 0.78, pr * 0.72, pr * 0.22);
      ctx.fill(); ctx.stroke();
      ctx.strokeStyle = '#290d07'; ctx.lineWidth = s * 0.03;
      ctx.beginPath(); ctx.moveTo(cx - pr * 0.5, cy - pr * 0.18); ctx.lineTo(cx - pr * 0.05, cy + pr * 0.18);
      ctx.moveTo(cx - pr * 0.5, cy + pr * 0.14); ctx.lineTo(cx - pr * 0.12, cy - pr * 0.18); ctx.stroke();
    } else if (dishId === 'katsu_bento') {
      // Rice half
      ctx.fillStyle = '#ffffff'; ctx.strokeStyle = '#cbd5e1'; ctx.lineWidth = s * 0.02;
      ctx.beginPath(); ctx.arc(cx - pr * 0.22, cy - pr * 0.1, pr * 0.36, 0, Math.PI * 2); ctx.fill(); ctx.stroke();
      // Shredded cabbage
      ctx.fillStyle = '#84cc16'; ctx.beginPath(); ctx.arc(cx - pr * 0.18, cy + pr * 0.34, pr * 0.24, 0, Math.PI * 2); ctx.fill();
      // Golden sliced tonkatsu
      ctx.fillStyle = '#d97706'; ctx.strokeStyle = '#92400e';
      roundedRectPath(ctx, cx + pr * 0.02, cy - pr * 0.38, pr * 0.52, pr * 0.76, pr * 0.18);
      ctx.fill(); ctx.stroke();
      ctx.strokeStyle = '#78350f'; ctx.lineWidth = s * 0.025;
      for (let i = -1; i <= 1; i++) { ctx.beginPath(); ctx.moveTo(cx + pr * 0.06, cy + i * pr * 0.2); ctx.lineTo(cx + pr * 0.5, cy + i * pr * 0.2); ctx.stroke(); }
    } else if (dishId === 'seafood_platter') {
      // Seared fish fillet
      ctx.fillStyle = '#f59e0b'; ctx.strokeStyle = '#92400e'; ctx.lineWidth = s * 0.024;
      roundedRectPath(ctx, cx - pr * 0.58, cy - pr * 0.34, pr * 0.74, pr * 0.42, pr * 0.18); ctx.fill(); ctx.stroke();
      // Curled prawns
      ctx.strokeStyle = '#ea580c'; ctx.lineWidth = pr * 0.24;
      ctx.beginPath(); ctx.arc(cx + pr * 0.24, cy + pr * 0.14, pr * 0.24, -2.1, 1.4); ctx.stroke();
      // Fries & lemon
      ctx.fillStyle = '#facc15';
      ctx.beginPath(); ctx.arc(cx - pr * 0.24, cy + pr * 0.32, pr * 0.18, 0, Math.PI); ctx.fill();
    } else if (dishId === 'berry_layer_cake') {
      ctx.fillStyle = '#fbcfe8'; ctx.strokeStyle = '#be185d'; ctx.lineWidth = s * 0.03;
      ctx.beginPath(); ctx.arc(cx, cy, pr * 0.72, 0, Math.PI * 2); ctx.fill(); ctx.stroke();
      ctx.fillStyle = '#ffffff'; ctx.beginPath(); ctx.arc(cx, cy, pr * 0.52, 0, Math.PI * 2); ctx.fill();
      ctx.fillStyle = '#f43f5e';
      for (let i = 0; i < 4; i++) {
        const a = i * 1.57 + 0.4;
        ctx.beginPath(); ctx.arc(cx + Math.cos(a) * pr * 0.26, cy + Math.sin(a) * pr * 0.26, pr * 0.14, 0, Math.PI * 2); ctx.fill();
      }
    } else if (dishId === 'wagyu_fried_rice') {
      ctx.fillStyle = '#fde047'; ctx.strokeStyle = '#ca8a04'; ctx.lineWidth = s * 0.025;
      ctx.beginPath(); ctx.arc(cx, cy, pr * 0.72, 0, Math.PI * 2); ctx.fill(); ctx.stroke();
      // Seared Wagyu cubes
      ctx.fillStyle = '#7f1d1d';
      ctx.fillRect(cx - pr * 0.34, cy - pr * 0.26, pr * 0.32, pr * 0.24);
      ctx.fillRect(cx + pr * 0.05, cy - pr * 0.18, pr * 0.32, pr * 0.24);
      ctx.fillRect(cx - pr * 0.16, cy + pr * 0.08, pr * 0.34, pr * 0.24);
      // Scallions
      ctx.fillStyle = '#22c55e';
      ctx.beginPath(); ctx.arc(cx + pr * 0.24, cy + pr * 0.24, pr * 0.09, 0, Math.PI * 2); ctx.fill();
      ctx.beginPath(); ctx.arc(cx - pr * 0.28, cy + pr * 0.18, pr * 0.08, 0, Math.PI * 2); ctx.fill();
    } else if (dishId === 'egg_benedict') {
      ctx.fillStyle = '#d97706'; ctx.strokeStyle = '#92400e'; ctx.lineWidth = s * 0.026;
      ctx.beginPath(); ctx.arc(cx, cy + pr * 0.06, pr * 0.68, 0, Math.PI * 2); ctx.fill(); ctx.stroke();
      ctx.fillStyle = '#ffffff';
      ctx.beginPath(); ctx.arc(cx, cy, pr * 0.54, 0, Math.PI * 2); ctx.fill();
      ctx.fillStyle = '#facc15';
      ctx.beginPath(); ctx.arc(cx, cy - pr * 0.02, pr * 0.34, 0, Math.PI * 2); ctx.fill();
      ctx.fillStyle = '#f59e0b';
      ctx.beginPath(); ctx.arc(cx + pr * 0.03, cy - pr * 0.04, pr * 0.16, 0, Math.PI * 2); ctx.fill();
      ctx.fillStyle = '#22c55e';
      ctx.fillRect(cx - pr * 0.14, cy - pr * 0.1, pr * 0.28, pr * 0.06);
    } else if (dishId === 'shrimp_tempura') {
      ctx.fillStyle = '#a3e635';
      ctx.beginPath(); ctx.arc(cx - pr * 0.24, cy + pr * 0.18, pr * 0.36, 0, Math.PI * 2); ctx.fill();
      ctx.fillStyle = '#f59e0b'; ctx.strokeStyle = '#b45309'; ctx.lineWidth = s * 0.024;
      for (let i = -1; i <= 1; i++) {
        ctx.save(); ctx.translate(cx + i * pr * 0.2, cy - pr * 0.02); ctx.rotate(-0.42 + i * 0.18);
        roundedRectPath(ctx, -pr * 0.13, -pr * 0.5, pr * 0.26, pr * 0.9, pr * 0.11);
        ctx.fill(); ctx.stroke();
        ctx.fillStyle = '#ef4444'; ctx.beginPath(); ctx.arc(0, pr * 0.42, pr * 0.1, 0, Math.PI * 2); ctx.fill();
        ctx.fillStyle = '#f59e0b'; ctx.restore();
      }
    } else if (dishId === 'pho_bo') {
      ctx.fillStyle = '#1e293b'; ctx.strokeStyle = '#0f172a'; ctx.lineWidth = s * 0.03;
      ctx.beginPath(); ctx.arc(cx, cy, pr * 0.76, 0, Math.PI * 2); ctx.fill(); ctx.stroke();
      ctx.fillStyle = '#b45309';
      ctx.beginPath(); ctx.arc(cx, cy, pr * 0.64, 0, Math.PI * 2); ctx.fill();
      ctx.strokeStyle = '#f8fafc'; ctx.lineWidth = s * 0.028;
      for (let i = -2; i <= 2; i++) {
        ctx.beginPath(); ctx.moveTo(cx - pr * 0.4, cy + i * pr * 0.14);
        ctx.quadraticCurveTo(cx, cy + i * pr * 0.14 - pr * 0.1, cx + pr * 0.4, cy + i * pr * 0.14); ctx.stroke();
      }
      ctx.fillStyle = '#7f1d1d';
      ctx.beginPath(); ctx.ellipse(cx - pr * 0.2, cy - pr * 0.16, pr * 0.22, pr * 0.13, 0.3, 0, Math.PI * 2); ctx.fill();
      ctx.beginPath(); ctx.ellipse(cx + pr * 0.22, cy - pr * 0.06, pr * 0.22, pr * 0.13, -0.3, 0, Math.PI * 2); ctx.fill();
      ctx.fillStyle = '#22c55e';
      ctx.beginPath(); ctx.arc(cx, cy + pr * 0.22, pr * 0.12, 0, Math.PI * 2); ctx.fill();
      ctx.beginPath(); ctx.arc(cx + pr * 0.24, cy + pr * 0.22, pr * 0.09, 0, Math.PI * 2); ctx.fill();
    } else if (dishId === 'butter_steak') {
      ctx.fillStyle = '#facc15';
      for (let i = 0; i < 4; i++) ctx.fillRect(cx + pr * 0.12 + i * pr * 0.11, cy - pr * 0.36, pr * 0.07, pr * 0.68);
      ctx.fillStyle = '#7f1d1d'; ctx.strokeStyle = '#450a0a'; ctx.lineWidth = s * 0.028;
      ctx.beginPath(); ctx.ellipse(cx - pr * 0.18, cy + pr * 0.02, pr * 0.44, pr * 0.32, -0.25, 0, Math.PI * 2); ctx.fill(); ctx.stroke();
      ctx.fillStyle = '#fde047';
      roundedRectPath(ctx, cx - pr * 0.28, cy - pr * 0.08, pr * 0.22, pr * 0.18, pr * 0.05); ctx.fill();
      ctx.fillStyle = '#16a34a';
      ctx.beginPath(); ctx.arc(cx - pr * 0.16, cy - pr * 0.04, pr * 0.09, 0, Math.PI * 2); ctx.fill();
    } else if (dishId === 'butter_lobster') {
      ctx.fillStyle = '#fef08a';
      ctx.beginPath(); ctx.arc(cx, cy, pr * 0.66, 0, Math.PI * 2); ctx.fill();
      ctx.fillStyle = '#dc2626'; ctx.strokeStyle = '#7f1d1d'; ctx.lineWidth = s * 0.028;
      ctx.beginPath(); ctx.ellipse(cx, cy, pr * 0.58, pr * 0.34, -0.3, 0, Math.PI * 2); ctx.fill(); ctx.stroke();
      ctx.fillStyle = '#f8fafc';
      ctx.beginPath(); ctx.ellipse(cx, cy, pr * 0.38, pr * 0.16, -0.3, 0, Math.PI * 2); ctx.fill();
      ctx.fillStyle = '#22c55e';
      ctx.beginPath(); ctx.arc(cx - pr * 0.22, cy - pr * 0.16, pr * 0.1, 0, Math.PI * 2); ctx.fill();
      ctx.beginPath(); ctx.arc(cx + pr * 0.24, cy + pr * 0.18, pr * 0.1, 0, Math.PI * 2); ctx.fill();
    } else if (dishId === 'truffle_risotto') {
      ctx.fillStyle = '#fef3c7'; ctx.strokeStyle = '#d97706'; ctx.lineWidth = s * 0.026;
      ctx.beginPath(); ctx.arc(cx, cy, pr * 0.72, 0, Math.PI * 2); ctx.fill(); ctx.stroke();
      ctx.fillStyle = '#fde68a';
      ctx.beginPath(); ctx.arc(cx, cy, pr * 0.56, 0, Math.PI * 2); ctx.fill();
      ctx.fillStyle = '#292524';
      for (let i = 0; i < 5; i++) {
        const a = i * 1.25;
        ctx.beginPath(); ctx.ellipse(cx + Math.cos(a) * pr * 0.24, cy + Math.sin(a) * pr * 0.22, pr * 0.14, pr * 0.09, a, 0, Math.PI * 2); ctx.fill();
      }
      ctx.fillStyle = '#facc15';
      ctx.beginPath(); ctx.arc(cx, cy, pr * 0.12, 0, Math.PI * 2); ctx.fill();
    } else if (dishId === 'choco_lava_cake') {
      ctx.fillStyle = '#451a03'; ctx.strokeStyle = '#1c1917'; ctx.lineWidth = s * 0.028;
      ctx.beginPath(); ctx.arc(cx, cy, pr * 0.62, 0, Math.PI * 2); ctx.fill(); ctx.stroke();
      ctx.fillStyle = '#92400e';
      ctx.beginPath(); ctx.arc(cx + pr * 0.14, cy + pr * 0.24, pr * 0.32, 0, Math.PI * 2); ctx.fill();
      ctx.fillStyle = '#78350f';
      ctx.beginPath(); ctx.arc(cx, cy, pr * 0.32, 0, Math.PI * 2); ctx.fill();
      ctx.fillStyle = '#f43f5e';
      ctx.beginPath(); ctx.arc(cx - pr * 0.06, cy - pr * 0.08, pr * 0.15, 0, Math.PI * 2); ctx.fill();
      ctx.fillStyle = '#ffffff';
      ctx.beginPath(); ctx.arc(cx - pr * 0.26, cy - pr * 0.22, pr * 0.06, 0, Math.PI * 2); ctx.fill();
      ctx.beginPath(); ctx.arc(cx + pr * 0.24, cy - pr * 0.2, pr * 0.06, 0, Math.PI * 2); ctx.fill();
    } else {
      ctx.fillStyle = '#fbbf24'; ctx.beginPath(); ctx.arc(cx, cy, pr * 0.55, 0, Math.PI * 2); ctx.fill();
    }
  }

  // ==================== GFX SINGLETON ====================
  const savedQ = (function () {
    try {
      const q = localStorage.getItem('nb_quality_v1');
      if (q && PRESETS[q]) return q;
    } catch (e) {}
    const cores = (typeof navigator !== 'undefined' && navigator.hardwareConcurrency) ? navigator.hardwareConcurrency : 4;
    const isSmall = (typeof window !== 'undefined' && (window.innerWidth < 900 || window.innerHeight < 600));
    if (isSmall || cores <= 4) return 'medium';
    return 'high';
  })();

  const GFX = {
    PRESETS,
    quality: savedQ,
    preset: PRESETS[savedQ],
    dpr: 1,
    ts: 48,
    cssW: 0,
    cssH: 0,
    physW: 0,
    physH: 0,

    version: 'v5',
    staticCanvas: null,
    staticCtx: null,
    lightCanvas: null,
    lightCtx: null,
    lightScale: 0.5,
    blackoutPlayerMask: null,
    blackoutFireMask: null,
    vignetteCanvas: null,
    glows: null,
    puffSprite: null,
    sparkleSprite: null,
    itemSprites: Object.create(null),
    dishSprites: Object.create(null),
    dishThumbs: Object.create(null),
    stationBases: Object.create(null),
    tileBases: Object.create(null),
    bakedSpriteSize: 0,
    bakedStaticSig: '',
    bakedVigWorld: 0,
    metricsDirty: true,
    lastLvlId: -1,
    lastQuality: '',

    fonts: {
      xs: '800 9px system-ui,sans-serif',
      sm: '800 10px system-ui,sans-serif',
      md: '800 12px system-ui,sans-serif',
      lg: '900 14px system-ui,sans-serif',
      popup: '900 13px system-ui,sans-serif'
    },

    markMetricsDirty() {
      this.metricsDirty = true;
    },

    setQuality(q) {
      if (!PRESETS[q]) return;
      this.quality = q;
      this.preset = PRESETS[q];
      try { localStorage.setItem('nb_quality_v1', q); } catch (e) {}
      this.bakedStaticSig = '';
      this.metricsDirty = true;
      this.invalidateSprites();
    },

    cycleQuality() {
      const order = ['low', 'medium', 'high', 'ultra'];
      const next = order[(order.indexOf(this.quality) + 1) % order.length];
      this.setQuality(next);
      return next;
    },

    ensureGlows() {
      if (this.glows) return;
      this.glows = {
        warm: bakeGlow(255, 190, 92, 0.56),
        fire: bakeGlow(255, 88, 22, 0.78),
        cyan: bakeGlow(34, 211, 238, 0.65),
        orange: bakeGlow(251, 146, 60, 0.65),
        pink: bakeGlow(244, 114, 182, 0.60),
        green: bakeGlow(16, 185, 129, 0.62),
        gold: bakeGlow(251, 191, 36, 0.68),
        purple: bakeGlow(168, 85, 247, 0.62),
        white: bakeGlow(255, 250, 240, 0.52)
      };
      this.puffSprite = bakeSoftPuff();
      this.sparkleSprite = bakeSparkle();
    },

    invalidateSprites() {
      for (const k in this.itemSprites) { freeCanvas(this.itemSprites[k]); delete this.itemSprites[k]; }
      for (const k in this.dishSprites) { freeCanvas(this.dishSprites[k]); delete this.dishSprites[k]; }
      for (const k in this.stationBases) { freeCanvas(this.stationBases[k]); delete this.stationBases[k]; }
      for (const k in this.tileBases) { freeCanvas(this.tileBases[k]); delete this.tileBases[k]; }
      this.bakedSpriteSize = 0;
    },

    getCacheCount() {
      let n = 0;
      for (const k in this.itemSprites) n++;
      for (const k in this.dishSprites) n++;
      for (const k in this.stationBases) n++;
      for (const k in this.tileBases) n++;
      return n;
    },

    dispose() {
      freeCanvas(this.staticCanvas); this.staticCanvas = null; this.staticCtx = null;
      freeCanvas(this.lightCanvas); this.lightCanvas = null; this.lightCtx = null;
      freeCanvas(this.vignetteCanvas); this.vignetteCanvas = null;
      freeCanvas(this.blackoutPlayerMask); this.blackoutPlayerMask = null;
      freeCanvas(this.blackoutFireMask); this.blackoutFireMask = null;
      this.invalidateSprites();
      this.bakedStaticSig = '';
      this.bakedVigWorld = 0;
      this.metricsDirty = true;
      this.lastLvlId = -1;
    },

    ensureBlackoutCanvas() {
      const lw = Math.max(1, Math.round(this.cssW * this.lightScale));
      const lh = Math.max(1, Math.round(this.cssH * this.lightScale));
      if (!this.lightCanvas || this.lightCanvas.width !== lw || this.lightCanvas.height !== lh) {
        freeCanvas(this.lightCanvas);
        this.lightCanvas = makeCanvas(lw, lh);
        this.lightCtx = this.lightCanvas.getContext('2d');
      }
      if (!this.blackoutPlayerMask) {
        this.blackoutPlayerMask = bakeBlackoutMask(256, 0.12, 0.65, 0.82, 1.0);
      }
      if (!this.blackoutFireMask) {
        this.blackoutFireMask = bakeBlackoutMask(128, 0.18, 0, 0, 0.95);
      }
      return this.lightCtx;
    },

    getStationBase(world, ch) {
      const bucket = stationColorBucket(ch);
      const key = `${world.id}_${bucket}_${this.ts}`;
      if (this.stationBases[key]) return this.stationBases[key];
      const c = bakeStationBase(world, bucket, this.ts);
      this.stationBases[key] = c;
      return c;
    },

    getTileBase(world, key) {
      const ck = `${world.id}_${key}_${this.ts}`;
      if (this.tileBases[ck]) return this.tileBases[ck];
      const c = bakeTileBase(world, key, this.ts);
      this.tileBases[ck] = c;
      return c;
    },

    ensureVignette(worldId) {
      if (this.vignetteCanvas && this.bakedVigWorld === worldId) return;
      freeCanvas(this.vignetteCanvas);
      this.vignetteCanvas = makeCanvas(this.cssW, this.cssH);
      const vctx = this.vignetteCanvas.getContext('2d');
      if (!vctx) return;
      const cx = this.cssW * 0.5, cy = this.cssH * 0.48;
      const vg = vctx.createRadialGradient(cx, cy, Math.min(this.cssW, this.cssH) * 0.34, cx, cy, Math.max(this.cssW, this.cssH) * 0.72);
      vg.addColorStop(0, 'rgba(0,0,0,0)');
      vg.addColorStop(0.75, 'rgba(5,7,16,0.16)');
      vg.addColorStop(1, worldId === 5 ? 'rgba(10,4,24,0.52)' : 'rgba(4,6,14,0.48)');
      vctx.fillStyle = vg;
      vctx.fillRect(0, 0, this.cssW, this.cssH);
      this.bakedVigWorld = worldId;
    },

    updateMetrics(canvas, wrap, eng, force) {
      if (!canvas || !wrap || !eng) return;
      if (!force && !this.metricsDirty && this.lastLvlId === eng.lvl.id && this.lastQuality === this.quality && this.cssW > 0 && this.vignetteCanvas && this.glows) {
        return;
      }
      const rawW = wrap.clientWidth || window.innerWidth || 800;
      const rawH = wrap.clientHeight || (window.innerHeight - 130) || 480;
      const availW = Math.max(300, rawW - 20);
      const availH = Math.max(220, rawH - 16);
      const ts = Math.max(28, Math.floor(Math.min(availW / eng.W, availH / eng.H)));
      const cssW = ts * eng.W;
      const cssH = ts * eng.H;
      // Cap backing store <= 2600px on any axis to avoid Safari / mobile GPU memory crash
      let dpr = Math.min(window.devicePixelRatio || 1, this.preset.dprCap);
      if (cssW * dpr > 2600) dpr = Math.max(1, 2600 / cssW);
      if (cssH * dpr > 2600) dpr = Math.max(1, 2600 / cssH);
      const physW = Math.max(1, Math.round(cssW * dpr));
      const physH = Math.max(1, Math.round(cssH * dpr));

      const tsChanged = (ts !== this.ts);
      const changed = (tsChanged || cssW !== this.cssW || cssH !== this.cssH || physW !== this.physW || physH !== this.physH || dpr !== this.dpr);
      this.ts = ts;
      this.dpr = dpr;
      this.cssW = cssW;
      this.cssH = cssH;
      this.physW = physW;
      this.physH = physH;

      const wStr = cssW + 'px';
      const hStr = cssH + 'px';
      if (canvas.style.width !== wStr) canvas.style.width = wStr;
      if (canvas.style.height !== hStr) canvas.style.height = hStr;
      if (canvas.width !== physW || canvas.height !== physH) {
        canvas.width = physW;
        canvas.height = physH;
      }

      if (changed || !this.vignetteCanvas) {
        this.fonts.xs = `800 ${Math.max(8, Math.round(ts * 0.16))}px system-ui,-apple-system,sans-serif`;
        this.fonts.sm = `800 ${Math.max(9, Math.round(ts * 0.19))}px system-ui,-apple-system,sans-serif`;
        this.fonts.md = `800 ${Math.max(11, Math.round(ts * 0.23))}px system-ui,-apple-system,sans-serif`;
        this.fonts.lg = `900 ${Math.max(13, Math.round(ts * 0.27))}px system-ui,-apple-system,sans-serif`;
        this.fonts.popup = `900 ${Math.max(12, Math.round(ts * 0.26))}px system-ui,-apple-system,sans-serif`;

        this.bakedVigWorld = 0;
        this.ensureVignette(eng.lvl.world);

        // Release blackout buffer; lazily reallocated at 0.5x only when a blackout occurs
        freeCanvas(this.lightCanvas);
        this.lightCanvas = null;
        this.lightCtx = null;

        this.bakedStaticSig = '';
      }

      if (tsChanged) {
        for (const k in this.stationBases) { freeCanvas(this.stationBases[k]); delete this.stationBases[k]; }
        for (const k in this.tileBases) { freeCanvas(this.tileBases[k]); delete this.tileBases[k]; }
      }

      // Lazy sprite baking on demand (prevents allocating ~250 offscreen canvases synchronously at start!)
      const targetSpriteSz = Math.min(144, Math.max(44, Math.round(ts * this.preset.spriteScale)));
      if (Math.abs(targetSpriteSz - this.bakedSpriteSize) >= 6) {
        this.invalidateSprites();
        this.bakedSpriteSize = targetSpriteSz;
      }
      this.ensureGlows();
      this.metricsDirty = false;
      this.lastLvlId = eng.lvl.id;
      this.lastQuality = this.quality;
    },

    bakeSprites(sz) {
      this.invalidateSprites();
      this.bakedSpriteSize = Math.min(144, Math.max(44, sz || 64));
    },

    getDishThumb(did) {
      if (this.dishThumbs[did]) return this.dishThumbs[did];
      try {
        const c = makeCanvas(64, 64);
        const ctx = c.getContext('2d');
        if (!ctx) return '';
        ctx.fillStyle = 'rgba(0,0,0,0.28)';
        ctx.beginPath(); ctx.arc(32, 35, 25, 0, Math.PI * 2); ctx.fill();
        ctx.fillStyle = '#f8fafc';
        ctx.beginPath(); ctx.arc(32, 32, 25, 0, Math.PI * 2); ctx.fill();
        ctx.strokeStyle = '#cbd5e1'; ctx.lineWidth = 2; ctx.stroke();
        drawPlatedDishArt(ctx, did, 64);
        const url = c.toDataURL();
        freeCanvas(c);
        this.dishThumbs[did] = url;
        return url;
      } catch (e) {
        return '';
      }
    },

    getDishSprite(did) {
      if (!did) return null;
      if (this.dishSprites[did]) return this.dishSprites[did];
      const sz = this.bakedSpriteSize || 64;
      const c = makeCanvas(sz, sz);
      const ctx = c.getContext('2d');
      if (!ctx) return null;
      drawPlatedDishArt(ctx, did, sz);
      this.dishSprites[did] = c;
      return c;
    },

    getItemSprite(id, state) {
      if (!id) return null;
      let st = state || 'raw';
      if (st === 'pot' || st === 'oven' || st === 'steamer' || st === 'mixed') st = 'raw';
      const key = id + ':' + st;
      if (this.itemSprites[key]) return this.itemSprites[key];
      const sz = this.bakedSpriteSize || 64;
      const c = makeCanvas(sz, sz);
      const ctx = c.getContext('2d');
      if (!ctx) return null;
      drawItemArt(ctx, id, st, sz);
      this.itemSprites[key] = c;
      return c;
    },

    ensureStaticLayer(eng) {
      const sig = `${eng.lvl.id}_${this.physW}_${this.physH}_${this.quality}_${eng.staticVersion || 0}`;
      if (this.bakedStaticSig === sig && this.staticCanvas) return;

      freeCanvas(this.staticCanvas);
      this.staticCanvas = makeCanvas(this.physW, this.physH);
      const sctx = this.staticCanvas.getContext('2d');
      this.staticCtx = sctx;
      if (!sctx) return;
      sctx.setTransform(this.dpr, 0, 0, this.dpr, 0, 0);

      const ts = this.ts;
      const world = window.NB.WORLDS[eng.lvl.world - 1] || window.NB.WORLDS[0];

      for (let y = 0; y < eng.H; y++) {
        for (let x = 0; x < eng.W; x++) {
          drawFloorTile(sctx, world, x * ts, y * ts, ts, (x + y) & 1, x, y);
        }
      }

      const soft = this.preset.shadows === 'soft';
      for (let y = 0; y < eng.H; y++) {
        for (let x = 0; x < eng.W; x++) {
          const isBlock = (eng.tiles[y][x] === '#' || !!eng.stations[x + ',' + y]);
          if (!isBlock) continue;

          if (y + 1 < eng.H && eng.tiles[y + 1][x] !== '#' && !eng.stations[x + ',' + (y + 1)]) {
            const shH = ts * (soft ? 0.42 : 0.18);
            const g = sctx.createLinearGradient(0, (y + 1) * ts, 0, (y + 1) * ts + shH);
            g.addColorStop(0, soft ? 'rgba(0,0,0,0.52)' : 'rgba(0,0,0,0.32)');
            g.addColorStop(0.45, soft ? 'rgba(0,0,0,0.18)' : 'rgba(0,0,0,0.08)');
            g.addColorStop(1, 'rgba(0,0,0,0)');
            sctx.fillStyle = g;
            sctx.fillRect(x * ts, (y + 1) * ts, ts, shH);
          }
          if (soft && x + 1 < eng.W && eng.tiles[y][x + 1] !== '#' && !eng.stations[(x + 1) + ',' + y]) {
            const shW = ts * 0.28;
            const g2 = sctx.createLinearGradient((x + 1) * ts, 0, (x + 1) * ts + shW, 0);
            g2.addColorStop(0, 'rgba(0,0,0,0.32)');
            g2.addColorStop(1, 'rgba(0,0,0,0)');
            sctx.fillStyle = g2;
            sctx.fillRect((x + 1) * ts, y * ts, shW, ts);
          }
          if (soft && x - 1 >= 0 && eng.tiles[y][x - 1] !== '#' && !eng.stations[(x - 1) + ',' + y]) {
            const g3 = sctx.createLinearGradient(x * ts, 0, x * ts - ts * 0.12, 0);
            g3.addColorStop(0, 'rgba(0,0,0,0.22)');
            g3.addColorStop(1, 'rgba(0,0,0,0)');
            sctx.fillStyle = g3;
            sctx.fillRect(x * ts - ts * 0.12, y * ts, ts * 0.12, ts);
          }
        }
      }

      for (let y = 0; y < eng.H; y++) {
        for (let x = 0; x < eng.W; x++) {
          if (eng.tiles[y][x] === '#') {
            const hasFloorBelow = (y + 1 < eng.H && eng.tiles[y + 1][x] !== '#');
            drawWallTile(sctx, world, x * ts, y * ts, ts, hasFloorBelow, x, y);
          }
        }
      }

      if (this.preset.floorSpecular) {
        sctx.save();
        const pools = [
          [this.cssW * 0.28, this.cssH * 0.42, Math.min(this.cssW, this.cssH) * 0.44],
          [this.cssW * 0.72, this.cssH * 0.48, Math.min(this.cssW, this.cssH) * 0.44]
        ];
        const colA = world.id === 1 ? 'rgba(255,222,155,0.11)'
          : world.id === 2 ? 'rgba(244,114,182,0.085)'
          : world.id === 3 ? 'rgba(255,244,205,0.10)'
          : world.id === 4 ? 'rgba(125,211,252,0.095)'
          : 'rgba(168,85,247,0.12)';
        const colB = world.id === 2 ? 'rgba(34,211,238,0.09)'
          : world.id === 5 ? 'rgba(34,211,238,0.11)'
          : colA;

        sctx.globalCompositeOperation = 'lighter';
        for (let i = 0; i < pools.length; i++) {
          const [px, py, pr] = pools[i];
          const pg = sctx.createRadialGradient(px, py, ts * 0.4, px, py, pr);
          pg.addColorStop(0, i === 0 ? colA : colB);
          pg.addColorStop(1, 'rgba(0,0,0,0)');
          sctx.fillStyle = pg;
          sctx.fillRect(0, 0, this.cssW, this.cssH);
        }
        sctx.restore();

        const fg = sctx.createRadialGradient(this.cssW * 0.5, this.cssH * 0.46, ts * 2, this.cssW * 0.5, this.cssH * 0.5, Math.max(this.cssW, this.cssH) * 0.74);
        fg.addColorStop(0, 'rgba(0,0,0,0)');
        fg.addColorStop(1, 'rgba(0,0,0,0.22)');
        sctx.fillStyle = fg;
        sctx.fillRect(0, 0, this.cssW, this.cssH);
      }

      this.ensureVignette(world.id);
      this.bakedStaticSig = sig;
    }
  };

  window.NB.GFX = GFX;
  window.NB.roundedRectPath = roundedRectPath;
})();
