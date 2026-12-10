/* Garden homepage: hover effects.
   - pollen dust: soft specks that puff off an object and trail the cursor
   - ink bloom:   a watercolor wash that spreads under an object
   Set which one runs with <main class="garden" data-fx="pollen | ink | both">. */
(() => {
  const garden = document.querySelector('.garden');
  const under = document.querySelector('.fx--under');
  const over = document.querySelector('.fx--over');
  const uctx = under.getContext('2d');
  const octx = over.getContext('2d');
  const objects = [...document.querySelectorAll('.obj')];
  const reduceMotion = matchMedia('(prefers-reduced-motion: reduce)').matches;

  const usesPollen = () => garden.dataset.fx !== 'ink';
  const usesInk = () => garden.dataset.fx !== 'pollen';

  /* ---------- canvas sizing ---------- */
  let W = 0, H = 0;
  function resize() {
    const dpr = Math.min(window.devicePixelRatio || 1, 2);
    W = garden.clientWidth; H = garden.clientHeight;
    for (const c of [under, over]) {
      c.width = Math.round(W * dpr); c.height = Math.round(H * dpr);
      c.getContext('2d').setTransform(dpr, 0, 0, dpr, 0, 0);
    }
  }
  addEventListener('resize', resize);
  resize();

  const rand = (a, b) => a + Math.random() * (b - a);
  const rectOf = (el) => {
    const r = el.querySelector('img').getBoundingClientRect();
    const g = garden.getBoundingClientRect();
    return { x: r.left - g.left, y: r.top - g.top, w: r.width, h: r.height };
  };

  /* ---------- pollen dust ---------- */
  const POLLEN_COLORS = ['#e58fa6', '#f0b3c0', '#e0b04a', '#edc968', '#fbe3a6'];
  // one soft pre-rendered speck per colour (much cheaper than a gradient per particle)
  const sprites = POLLEN_COLORS.map((color) => {
    const s = document.createElement('canvas'); s.width = s.height = 64;
    const c = s.getContext('2d');
    const g = c.createRadialGradient(32, 32, 0, 32, 32, 32);
    g.addColorStop(0, color); g.addColorStop(0.25, color + 'cc'); g.addColorStop(1, color + '00');
    c.fillStyle = g; c.fillRect(0, 0, 64, 64);
    return s;
  });
  const pollen = [];
  const MAX_POLLEN = 700;

  function puff(x, y, { spread = 1, lift = 1, size = 1, fade = 1 } = {}) {
    if (pollen.length >= MAX_POLLEN) return;
    const big = Math.random() < 0.16;           // a few large, very faint motes make it feel powdery
    pollen.push({
      x, y,
      vx: rand(-0.5, 0.5) * spread,
      vy: rand(-0.75, 0.1) * lift,
      r: (big ? rand(9, 20) : rand(1.8, 5.2)) * size,
      a: (big ? rand(0.16, 0.3) : rand(0.6, 1)) * fade,
      life: 0, max: rand(1.6, 3.6),
      phase: rand(0, 6.28), sway: rand(0.4, 1.3),
      sprite: sprites[(Math.random() * sprites.length) | 0],
    });
  }

  function burstFrom(el, count) {
    const r = rectOf(el);
    for (let i = 0; i < count; i++) {
      // scatter over an ellipse inside the object
      const t = rand(0, 6.28), d = Math.sqrt(Math.random());
      puff(r.x + r.w / 2 + Math.cos(t) * d * r.w * 0.45,
           r.y + r.h / 2 + Math.sin(t) * d * r.h * 0.45,
           { spread: 1.8, lift: 1.4 });
    }
  }

  function drawPollen(dt, time) {
    octx.clearRect(0, 0, W, H);
    for (let i = pollen.length - 1; i >= 0; i--) {
      const p = pollen[i];
      p.life += dt;
      if (p.life >= p.max) { pollen.splice(i, 1); continue; }
      p.vy -= 0.012 * dt * 60 * 0.12;                              // gentle lift
      p.vx += Math.sin(time * p.sway + p.phase) * 0.012;           // drift side to side
      p.vx *= 0.985; p.vy *= 0.985;
      p.x += p.vx * dt * 60; p.y += p.vy * dt * 60;
      const k = p.life / p.max;
      const alpha = p.a * Math.min(1, k * 8) * (1 - k) ** 1.4;     // quick fade in, long fade out
      octx.globalAlpha = alpha;
      const d = p.r * 2 * (1 + k * 0.6);
      octx.drawImage(p.sprite, p.x - d / 2, p.y - d / 2, d, d);
    }
    octx.globalAlpha = 1;
  }

  /* ---------- drifting petals (kept minimal) ---------- */
  const petals = [];
  const branchEl = document.querySelector('.branch');
  const PETAL_COUNT = reduceMotion ? 0 : (W < 640 ? 5 : 9);
  function newPetal(anywhere) {
    // new petals let go from somewhere among the blossoms on the branch
    const br = branchEl ? branchEl.getBoundingClientRect() : null;
    const gr = garden.getBoundingClientRect();
    const fromBranch = !anywhere && br && br.width > 0;
    return {
      x: fromBranch ? br.left - gr.left + rand(0.08, 0.92) * br.width : rand(W * 0.25, W * 1.1),
      y: fromBranch ? br.top - gr.top + rand(0.25, 0.8) * br.height : rand(-20, H),
      age: anywhere ? 2 : 0,
      size: rand(5, 9),
      vx: rand(-0.22, -0.06), vy: rand(0.14, 0.3),
      rot: rand(0, 6.28), spin: rand(-0.006, 0.006),
      phase: rand(0, 6.28), sway: rand(0.25, 0.6),
      alpha: rand(0.5, 0.8),
    };
  }
  for (let i = 0; i < PETAL_COUNT; i++) petals.push(newPetal(true));

  function drawPetals(dt, time) {
    const night = document.documentElement.dataset.theme === 'dark';
    for (let i = 0; i < petals.length; i++) {
      const p = petals[i];
      const f = dt * 60;
      p.x += (p.vx + Math.sin(time * p.sway + p.phase) * 0.18) * f;
      p.y += p.vy * f;
      p.rot += p.spin * f;
      p.age += dt;
      if (p.y > H + 20 || p.x < -20) { petals[i] = newPetal(false); continue; }
      const s = p.size;
      octx.save();
      octx.translate(p.x, p.y);
      octx.rotate(p.rot);
      octx.scale(1, 0.55 + 0.45 * Math.cos(time * p.sway * 1.6 + p.phase));   // slow tumble
      octx.globalAlpha = p.alpha * (night ? 0.6 : 1) * Math.min(1, p.age / 1.2);   // fade in as it lets go
      octx.fillStyle = '#f5b5c1';
      octx.beginPath();
      octx.moveTo(0, -s);
      octx.bezierCurveTo(s * 0.9, -s * 0.5, s * 0.7, s * 0.7, 0, s);
      octx.bezierCurveTo(-s * 0.7, s * 0.7, -s * 0.9, -s * 0.5, 0, -s);
      octx.fill();
      octx.restore();
    }
    octx.globalAlpha = 1;
  }

  /* ---------- water glints: faint lines of light that drift across the pond ---------- */
  const glints = [];
  const GLINT_COUNT = reduceMotion ? 0 : (W < 640 ? 8 : 14);
  for (let i = 0; i < GLINT_COUNT; i++) {
    glints.push({ u: Math.random(), v: 0.12 + 0.8 * Math.random(), len: rand(60, 170), speed: rand(6, 14) * (Math.random() < 0.5 ? -1 : 1), phase: rand(0, 6.28), period: rand(5, 8) });
  }
  function drawGlints(dt, time) {
    const night = document.documentElement.dataset.theme === 'dark';
    const horizon = H / 2 + 0.166 * Math.max(H, W * 0.5625);
    const depth = H - horizon;
    if (depth < 40) return;
    uctx.lineCap = 'round';
    for (const g of glints) {
      g.u += (g.speed * dt) / W;
      if (g.u > 1.1) g.u = -0.1; else if (g.u < -0.1) g.u = 1.1;
      const pulse = Math.max(0, Math.sin((time / g.period) * 6.2832 + g.phase));
      const a = pulse * (night ? 0.4 : 0.85);
      if (a < 0.01) continue;
      const x = g.u * W, y = horizon + g.v * depth;
      const len = g.len * (0.5 + g.v);                       // longer when nearer the viewer
      uctx.strokeStyle = night ? `rgba(190,215,255,${a})` : `rgba(255,255,255,${a})`;
      uctx.lineWidth = 3 + g.v * 4;
      uctx.beginPath(); uctx.moveTo(x - len / 2, y); uctx.lineTo(x + len / 2, y); uctx.stroke();
    }
  }

  /* ---------- pond ripples: now and then a soft ring opens on the water ---------- */
  const ripples = [];
  let nextRipple = 1.5;
  function drawRipples(dt, time) {
    if (reduceMotion) return;
    const night = document.documentElement.dataset.theme === 'dark';
    const horizon = H / 2 + 0.166 * Math.max(H, W * 0.5625);
    const depth = H - horizon;
    if (depth < 60) return;
    nextRipple -= dt;
    if (nextRipple <= 0 && ripples.length < 3) {
      const v = rand(0.25, 0.9);
      ripples.push({ x: rand(0.08, 0.92) * W, y: horizon + v * depth, max: rand(45, 80) * (0.6 + v), t: 0, life: rand(4.5, 6.5) });
      nextRipple = rand(2.2, 4.5);
    }
    for (let i = ripples.length - 1; i >= 0; i--) {
      const r = ripples[i];
      r.t += dt;
      const k = r.t / r.life;
      if (k >= 1) { ripples.splice(i, 1); continue; }
      for (let ring = 0; ring < 2; ring++) {
        const kk = k - ring * 0.18;
        if (kk <= 0) continue;
        const rx = r.max * (1 - (1 - kk) ** 2);
        const a = Math.sin(Math.min(1, kk) * Math.PI) * (night ? 0.32 : 0.7) * (ring ? 0.6 : 1);
        uctx.strokeStyle = night ? `rgba(190,215,255,${a})` : `rgba(255,255,255,${a})`;
        uctx.lineWidth = 3;
        uctx.beginPath(); uctx.ellipse(r.x, r.y, rx, rx * 0.26, 0, 0, 6.2832); uctx.stroke();
      }
    }
  }

  /* ---------- ink bloom ---------- */
  const blooms = new Map();   // element -> bloom

  function startBloom(el) {
    let b = blooms.get(el);
    if (!b) {
      b = { el, grow: 0, alpha: 0, held: false, tint: el.dataset.tint || '120,170,140', strength: parseFloat(el.dataset.strength) || 1, blobs: [] };
      for (let i = 0; i < 16; i++) {
        b.blobs.push({ ang: rand(0, 6.28), dist: i === 0 ? 0 : rand(0.15, 0.62), size: i === 0 ? 0.8 : rand(0.3, 0.62), delay: rand(0, 0.35), wob: rand(0, 6.28) });
      }
      blooms.set(el, b);
    }
    b.held = true;
  }
  const endBloom = (el) => { const b = blooms.get(el); if (b) b.held = false; };

  function drawBlooms(dt, time) {
    uctx.clearRect(0, 0, W, H);
    for (const [el, b] of blooms) {
      if (b.held) { b.grow = Math.min(1, b.grow + dt / 1.5); b.alpha = Math.min(1, b.alpha + dt / 0.5); }
      else { b.grow = Math.min(1, b.grow + dt / 4); b.alpha -= dt / 1.5; }
      if (b.alpha <= 0) { blooms.delete(el); continue; }
      const night = document.documentElement.dataset.theme === 'dark';
      const tint = (night && el.dataset.tintNight) || b.tint;
      const strength = (night && parseFloat(el.dataset.strengthNight)) || b.strength;
      const r = rectOf(el);
      const cx = r.x + r.w / 2, cy = r.y + r.h * 0.55;
      const R = Math.max(r.w, r.h) * 0.85;
      for (const s of b.blobs) {
        const g0 = Math.max(0, (b.grow - s.delay) / (1 - s.delay));
        const g = 1 - (1 - g0) ** 3;                               // ease out, like pigment slowing in paper
        if (g <= 0) continue;
        const wob = 1 + Math.sin(time * 0.6 + s.wob) * 0.04;
        const x = cx + Math.cos(s.ang) * s.dist * R * g;
        const y = cy + Math.sin(s.ang) * s.dist * R * g * 0.8;
        const rad = Math.max(1, s.size * R * g * wob);
        const a = Math.min(1, 0.2 * strength) * b.alpha;
        const grad = uctx.createRadialGradient(x, y, 0, x, y, rad);
        grad.addColorStop(0, `rgba(${tint},${a * 0.55})`);
        grad.addColorStop(0.7, `rgba(${tint},${a * 0.8})`);
        grad.addColorStop(0.9, `rgba(${tint},${a})`);            // pigment pools at the edge
        grad.addColorStop(1, `rgba(${tint},0)`);
        uctx.fillStyle = grad;
        uctx.beginPath(); uctx.arc(x, y, rad, 0, 6.2832); uctx.fill();
      }
    }
  }

  /* ---------- pointer wiring ---------- */
  let hovered = null;
  const pointer = { x: -999, y: -999, lastX: -999, lastY: -999, active: false };

  function enter(el) {
    hovered = el;
    if (reduceMotion) return;
    if (usesPollen()) burstFrom(el, 70);
    if (usesInk()) startBloom(el);
  }
  function leave(el) { if (hovered === el) hovered = null; endBloom(el); }

  for (const el of objects) {
    el.addEventListener('pointerenter', () => enter(el));
    el.addEventListener('pointerleave', () => leave(el));
    el.addEventListener('focus', () => enter(el));
    el.addEventListener('blur', () => leave(el));
  }

  garden.addEventListener('pointermove', (e) => {
    const g = garden.getBoundingClientRect();
    pointer.x = e.clientX - g.left; pointer.y = e.clientY - g.top;
    if (!pointer.active) { pointer.lastX = pointer.x; pointer.lastY = pointer.y; pointer.active = true; }
  });
  garden.addEventListener('pointerleave', () => { pointer.active = false; });

  /* ---------- main loop ---------- */
  let last = performance.now();
  function frame(now) {
    const dt = Math.min(0.05, (now - last) / 1000); last = now;
    const time = now / 1000;

    if (!reduceMotion && usesPollen()) {
      // faint trail behind the cursor: one speck for every ~14px travelled
      if (pointer.active) {
        const dx = pointer.x - pointer.lastX, dy = pointer.y - pointer.lastY;
        const dist = Math.hypot(dx, dy);
        if (dist > 14) {
          const n = Math.min(6, Math.floor(dist / 14));
          for (let i = 0; i < n; i++) {
            const t = (i + 1) / n;
            puff(pointer.lastX + dx * t + rand(-5, 5), pointer.lastY + dy * t + rand(-5, 5), { spread: 0.6, lift: 0.7, size: 0.8, fade: 0.6 });
          }
          pointer.lastX = pointer.x; pointer.lastY = pointer.y;
        }
      }
      // keep a soft cloud going while an object is hovered
      if (hovered) burstFrom(hovered, 2);
    }

    drawPollen(dt, time);
    drawPetals(dt, time);
    drawBlooms(dt, time);
    drawGlints(dt, time);
    drawRipples(dt, time);
    requestAnimationFrame(frame);
  }
  requestAnimationFrame(frame);

  /* ---------- cat opens the socials ---------- */
  const cat = document.querySelector('.obj--cat');
  const socials = document.getElementById('socials');
  function setSocials(open) { socials.hidden = !open; cat.setAttribute('aria-expanded', String(open)); }
  cat.addEventListener('click', (e) => { e.stopPropagation(); setSocials(socials.hidden); });
  document.addEventListener('click', (e) => { if (!socials.contains(e.target)) setSocials(false); });
  document.addEventListener('keydown', (e) => { if (e.key === 'Escape') setSocials(false); });

  /* ---------- day / night ---------- */
  const modeBtn = document.querySelector('.mode');
  const themeMeta = document.querySelector('meta[name="theme-color"]');
  function setTheme(theme) {
    document.documentElement.dataset.theme = theme;
    try { localStorage.setItem('theme', theme); } catch (e) {}
    const night = theme === 'dark';
    modeBtn.setAttribute('aria-pressed', String(night));
    modeBtn.setAttribute('aria-label', night ? 'make it day' : 'make it night');
    if (themeMeta) themeMeta.content = night ? '#18213b' : '#fbf0e0';
  }
  modeBtn.addEventListener('click', () => setTheme(document.documentElement.dataset.theme === 'dark' ? 'light' : 'dark'));
  setTheme(document.documentElement.dataset.theme === 'dark' ? 'dark' : 'light');
})();
