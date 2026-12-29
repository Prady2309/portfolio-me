/* Scroll-driven cosmic evolution backdrop: Big Bang → galaxy → solar system → Earth → life.
   Pure 2D canvas, a few hundred particles; pauses when hidden; honours reduced motion. */
const TAU = Math.PI * 2, clamp = (v, a = 0, b = 1) => Math.max(a, Math.min(b, v)), sm = t => t * t * (3 - 2 * t);
const rng = (() => { let s = 7; return () => (s = (s * 16807) % 2147483647) / 2147483647; })();
const STAGES = [
  ['Big Bang', '13.8 billion years ago'], ['Galaxies', '13.6 billion years ago'], ['Solar system', '4.6 billion years ago'],
  ['Earth', '4.5 billion years ago'], ['Human evolution', '4 million years ago → today'],
];
const CENTERS = [0.06, 0.3, 0.52, 0.74, 0.95];

export function createCosmos(canvas) {
  const g = canvas.getContext('2d'), still = matchMedia('(prefers-reduced-motion: reduce)').matches;
  let W = 0, H = 0, dpr = 1, prog = 0, night = false, vis = true, t0 = performance.now();
  const cap = document.createElement('div'); cap.className = 'cosmos-cap'; document.body.append(cap);
  // particles
  const bang = Array.from({ length: 260 }, () => ({ a: rng() * TAU, v: 0.25 + rng() * 0.9, s: 0.6 + rng() * 1.8 }));
  const gal = Array.from({ length: 900 }, (_, i) => { const arm = i % 3, r = Math.pow(rng(), 0.7); return { arm, r, j: (rng() - 0.5) * 0.5 * (1 - r * 0.4), s: 0.5 + rng() * 1.3 }; });
  const disk = Array.from({ length: 420 }, () => ({ r: 0.18 + rng() * 0.82, a: rng() * TAU, s: 0.5 + rng() * 1.2 }));
  const planets = [[0.3, 3, '#b5a89a'], [0.45, 4, '#e0b27a'], [0.62, 4.6, '#4d86c9'], [0.78, 3.4, '#c9603c'], [0.95, 7, '#d9b27a']];
  const cont = [[-0.35, -0.15, 0.3], [0.25, 0.2, 0.26], [0.05, -0.45, 0.16], [-0.1, 0.5, 0.18], [0.55, -0.2, 0.12]];

  function size() { dpr = Math.min(devicePixelRatio || 1, 2); W = innerWidth; H = innerHeight; canvas.width = W * dpr; canvas.height = H * dpr; }
  size(); addEventListener('resize', size);
  document.addEventListener('visibilitychange', () => { vis = !document.hidden; if (vis) requestAnimationFrame(frame); });

  const ink = () => night ? '255,238,205' : '12,70,90', warm = () => night ? '255,176,84' : '222,118,32';
  const glow = (x, y, r, rgb, a) => { const gr = g.createRadialGradient(x, y, 0, x, y, r); gr.addColorStop(0, `rgba(${rgb},${a})`); gr.addColorStop(1, `rgba(${rgb},0)`); g.fillStyle = gr; g.beginPath(); g.arc(x, y, r, 0, TAU); g.fill(); };

  function drawBang(cx, cy, R, t, lp) {
    const tau = (t * 0.1) % 1, e = 1 - Math.pow(1 - tau, 2.2);
    glow(cx, cy, R * (0.9 - tau * 0.55), '255,250,235', 0.85 * (1 - tau) * (night ? 1 : 0.9));
    glow(cx, cy, R * (1.5 - tau * 0.4), warm(), 0.35 * (1 - tau));
    for (let i = 0; i < 3; i++) { const k = (tau + i / 3) % 1; g.strokeStyle = `rgba(${warm()},${0.6 * (1 - k)})`; g.lineWidth = 1.8; g.beginPath(); g.arc(cx, cy, R * 1.5 * k, 0, TAU); g.stroke(); }
    const col = `rgba(${ink()},`;
    bang.forEach(p => { const d = p.v * e * R * 1.7; g.fillStyle = col + (0.95 * (1 - tau)) + ')'; g.fillRect(cx + Math.cos(p.a) * d, cy + Math.sin(p.a) * d, p.s + 0.8, p.s + 0.8); });
  }
  function drawGalaxy(cx, cy, R, t) {
    g.save(); g.translate(cx, cy); g.rotate(-0.4); g.scale(1, 0.46);
    glow(0, 0, R * 0.42, warm(), 0.5);
    gal.forEach(p => {
      const rr = p.r * R * 1.25, ang = p.arm * (TAU / 3) + p.r * 4.2 + p.j + t * 0.06 / (0.25 + p.r);
      g.fillStyle = `rgba(${p.r < 0.25 ? warm() : ink()},${0.85 - p.r * 0.45})`; g.fillRect(Math.cos(ang) * rr, Math.sin(ang) * rr, p.s, p.s);
    });
    g.restore();
  }
  function drawSystem(cx, cy, R, t, lp) {
    g.save(); g.translate(cx, cy); g.scale(1, 0.5);
    glow(0, 0, R * 0.5, warm(), 0.7);
    disk.forEach(p => { const a = p.a + t * 0.25 / Math.pow(p.r + 0.1, 1.5), r = p.r * R * 1.25; g.fillStyle = `rgba(${ink()},${0.9 * (1 - lp * 0.8)})`; g.fillRect(Math.cos(a) * r, Math.sin(a) * r, p.s + 0.8, p.s + 0.8); });
    planets.forEach(([d, sz, c], i) => { const r = d * R * 1.25, a = i * 1.9 + t * 0.2 / Math.pow(d + 0.1, 1.5), k = sm(clamp((lp - i * 0.08) * 1.6));
      g.strokeStyle = `rgba(${ink()},${0.18 * k})`; g.lineWidth = 1; g.beginPath(); g.arc(0, 0, r, 0, TAU); g.stroke();
      g.fillStyle = c; g.globalAlpha = 0.25 + 0.75 * k; g.beginPath(); g.arc(Math.cos(a) * r, Math.sin(a) * r, sz * (0.4 + 0.6 * k) * 1.4, 0, TAU); g.fill(); g.globalAlpha = 1; });
    g.restore();
    glow(cx, cy, 34, warm(), 0.9); g.fillStyle = night ? '#fff1c8' : '#e8892b'; g.beginPath(); g.arc(cx, cy, 14, 0, TAU); g.fill();
  }
  function drawEarth(cx, cy, R, t, lp) {
    const r = R * 0.42, cool = sm(clamp(0.25 + lp * 1.5));
    glow(cx, cy, r * 1.7, night ? '120,170,255' : '70,140,230', 0.3 * cool);
    g.save(); g.beginPath(); g.arc(cx, cy, r, 0, TAU); g.clip();
    const oc = g.createRadialGradient(cx - r * 0.4, cy - r * 0.4, r * 0.1, cx, cy, r);
    const mix = (a, b) => Math.round(a + (b - a) * cool); // magma → ocean
    oc.addColorStop(0, `rgb(${mix(255, 90)},${mix(170, 170)},${mix(60, 235)})`); oc.addColorStop(1, `rgb(${mix(150, 18)},${mix(30, 70)},${mix(10, 140)})`);
    g.fillStyle = oc; g.fillRect(cx - r, cy - r, r * 2, r * 2);
    const spin = t * 0.05; g.fillStyle = `rgba(${mix(255, 70)},${mix(110, 160)},${mix(40, 80)},${0.55 + 0.35 * cool})`;
    cont.forEach(([x, y, s]) => { for (let k = -1; k <= 1; k++) { const px = ((x + spin + k * 2) % 2 + 3) % 2 - 1; g.beginPath(); g.ellipse(cx + px * r * 1.1, cy + y * r, s * r * 1.1, s * r * 0.8, 0.4, 0, TAU); g.fill(); } });
    g.fillStyle = `rgba(255,255,255,${0.45 * cool})`; for (let i = 0; i < 6; i++) { const px = ((i * 0.37 + spin * 1.6) % 2 + 2) % 2 - 1; g.beginPath(); g.ellipse(cx + px * r, cy + (i % 3 - 1) * r * 0.5, r * 0.3, r * 0.06, 0, 0, TAU); g.fill(); }
    const sh = g.createLinearGradient(cx - r, cy, cx + r, cy); sh.addColorStop(0, 'rgba(0,0,0,0)'); sh.addColorStop(1, 'rgba(5,10,30,.55)'); g.fillStyle = sh; g.fillRect(cx - r, cy - r, r * 2, r * 2);
    g.restore();
    const ma = t * 0.18; g.strokeStyle = `rgba(${ink()},.15)`; g.setLineDash([3, 6]); g.beginPath(); g.ellipse(cx, cy, r * 1.9, r * 0.6, -0.25, 0, TAU); g.stroke(); g.setLineDash([]);
    const mx = Math.cos(ma) * r * 1.9, my = Math.sin(ma) * r * 0.6, c = Math.cos(-0.25), s = Math.sin(-0.25);
    g.fillStyle = night ? '#e8e8ee' : '#8a8f9c'; g.beginPath(); g.arc(cx + mx * c - my * s, cy + mx * s + my * c, r * 0.16, 0, TAU); g.fill();
  }
  // Human evolution as an X-ray "march of progress": procedurally drawn skeletons, oldest → newest, walking
  const FIGS = [
    { n: 'Australopithecus afarensis', short: 'AUSTRALOPITH. AFARENSIS', yrs: '3.9 – 2.9 Mya', cc: 450, h: 0.8, st: 1.2, kb: 0.95, arm: 1.3, neck: -0.25, cr: 0.6, prog: 1.0, curve: 1.0, quad: true },
    { n: 'Homo habilis', short: 'H. HABILIS', yrs: '2.4 – 1.4 Mya', cc: 600, h: 0.74, st: 0.55, kb: 0.45, arm: 1.12, neck: 0.4, cr: 0.72, prog: 0.8, curve: 0.7 },
    { n: 'Homo erectus', short: 'H. ERECTUS', yrs: '1.9 Mya – 110 kya', cc: 950, h: 0.88, st: 0.3, kb: 0.3, arm: 1.05, neck: 0.3, cr: 0.85, prog: 0.55, curve: 0.5 },
    { n: 'Homo neanderthalensis', short: 'H. NEANDERTHALENSIS', yrs: '400 – 40 kya', cc: 1500, h: 0.93, st: 0.15, kb: 0.22, arm: 1.0, neck: 0.2, cr: 1.0, prog: 0.4, curve: 0.35, spear: true },
    { n: 'Homo sapiens', short: 'H. SAPIENS', yrs: '300 kya – today', cc: 1350, h: 1.0, st: 0.04, kb: 0.14, arm: 1.0, neck: 0.1, cr: 0.95, prog: 0.12, curve: 0.3 },
  ];
  function skeleton(x, y, f, H, ph, alpha) {
    const h = f.h * H, pt = (o, L, a) => [o[0] + Math.sin(a) * L, o[1] + Math.cos(a) * L];
    const fill = night ? 'rgba(255,238,200,.88)' : 'rgba(236,208,152,.8)', line = night ? 'rgba(255,196,110,.95)' : 'rgba(128,88,40,.9)', soft = night ? 'rgba(255,214,150,.3)' : 'rgba(150,104,48,.3)';
    const bone = (p1, p2, w, kn) => {
      const dx = p2[0] - p1[0], dy = p2[1] - p1[1], L = Math.hypot(dx, dy) || 1, nx = -dy / L * w * 0.5, ny = dx / L * w * 0.5;
      g.fillStyle = fill; g.strokeStyle = line; g.lineWidth = Math.max(0.6, h * 0.005);
      g.beginPath(); g.moveTo(p1[0] + nx, p1[1] + ny); g.quadraticCurveTo((p1[0] + p2[0]) / 2 + nx * 0.5, (p1[1] + p2[1]) / 2 + ny * 0.5, p2[0] + nx, p2[1] + ny); g.lineTo(p2[0] - nx, p2[1] - ny); g.quadraticCurveTo((p1[0] + p2[0]) / 2 - nx * 0.5, (p1[1] + p2[1]) / 2 - ny * 0.5, p1[0] - nx, p1[1] - ny); g.closePath(); g.fill(); g.stroke();
      [p1, p2].forEach(q => { g.beginPath(); g.arc(q[0], q[1], kn, 0, TAU); g.fill(); g.stroke(); });
    };
    const legPose = side => { const fi = ph + (side ? Math.PI : 0), th = Math.sin(fi) * 0.36 + f.kb * 0.3, flex = Math.max(0, Math.cos(fi)) * 0.6 + f.kb * 0.55; const knee = pt([0, 0], 0.25 * h, th), ank = pt(knee, 0.25 * h, th - flex); return { knee, ank }; };
    const L0 = legPose(0), L1 = legPose(1), hx = x, hy = y - (Math.max(L0.ank[1], L1.ank[1]) + 0.02 * h), T = q => [q[0] + hx, q[1] + hy];
    const hip = T([0, 0]), st = f.st, d = [Math.sin(st), -Math.cos(st)], nrm = [Math.cos(st), Math.sin(st)];
    const sh = [hip[0] + d[0] * 0.36 * h, hip[1] + d[1] * 0.36 * h], ctrl = [(hip[0] + sh[0]) / 2 - nrm[0] * 0.05 * h * f.curve, (hip[1] + sh[1]) / 2 - nrm[1] * 0.05 * h * f.curve];
    const spine = u => [(1 - u) * (1 - u) * hip[0] + 2 * u * (1 - u) * ctrl[0] + u * u * sh[0], (1 - u) * (1 - u) * hip[1] + 2 * u * (1 - u) * ctrl[1] + u * u * sh[1]];
    const foot = (an, col) => { const A = T(an), heel = [A[0] - 0.025 * h, A[1] + 0.015 * h], toe = [A[0] + 0.12 * h, A[1] + 0.035 * h]; bone(A, toe, 0.02 * h, 0.012 * h); bone(A, heel, 0.03 * h, 0.014 * h); g.strokeStyle = line; for (let i = 0; i < 3; i++) { g.beginPath(); g.moveTo(toe[0] - 0.02 * h, toe[1] - 0.004 * h * i); g.lineTo(toe[0] + 0.035 * h, toe[1] + 0.006 * h * i); g.stroke(); } };
    const leg = (Lg, a) => { g.globalAlpha = alpha * a; const k = T(Lg.knee), an = T(Lg.ank); bone(hip, k, 0.035 * h, 0.028 * h); bone(k, an, 0.026 * h, 0.022 * h); bone([k[0] - 0.012 * h, k[1] + 0.01 * h], [an[0] - 0.012 * h, an[1] - 0.005 * h], 0.012 * h, 0.01 * h); foot(Lg.ank); };
    const armPose = side => { const fi = ph + (side ? 0 : Math.PI), psi = Math.sin(fi);
      if (f.quad) { // knuckle-walking: hands planted on the ground, lifted while swinging forward
        const L = 0.2 * h * f.arm, tx = sh[0] + 0.04 * h + psi * 0.1 * h, ty = y - 0.012 * h - Math.max(0, Math.cos(fi)) * 0.05 * h, dx = tx - sh[0], dy = ty - sh[1], dist = Math.min(Math.hypot(dx, dy), 2 * L * 0.995), ux = dx / (Math.hypot(dx, dy) || 1), uy = dy / (Math.hypot(dx, dy) || 1), off = Math.sqrt(Math.max(0, L * L - dist * dist / 4));
        const el = [sh[0] + ux * dist / 2 + uy * off * -1, sh[1] + uy * dist / 2 + ux * off], hand = [sh[0] + ux * dist, sh[1] + uy * dist]; return { el, hand, up: 0, fl: Math.PI / 2 }; }
      const up = 0.12 + psi * 0.45 + st * 0.15, fl = 0.25 + Math.max(0, psi) * 0.7, len = 0.17 * h * f.arm; const el = pt(sh, len, up), hand = pt(el, len * 0.95, up + fl); return { el, hand, up, fl }; };
    const arm = (A, a) => { g.globalAlpha = alpha * a; bone(sh, A.el, 0.028 * h, 0.022 * h); bone(A.el, A.hand, 0.022 * h, 0.016 * h); bone([A.el[0] + 0.008 * h, A.el[1]], [A.hand[0] + 0.006 * h, A.hand[1]], 0.01 * h, 0.008 * h); g.strokeStyle = line; for (let i = -1; i <= 1; i++) { const e = pt(A.hand, 0.06 * h, A.up + A.fl + i * 0.35); g.beginPath(); g.moveTo(A.hand[0], A.hand[1]); g.lineTo(e[0], e[1]); g.stroke(); } };
    const A0 = armPose(0), A1 = armPose(1);
    g.save(); g.lineJoin = 'round'; g.lineCap = 'round'; if (night) { g.shadowColor = 'rgba(255,170,70,.55)'; g.shadowBlur = 8; }
    leg(L1, 0.55); arm(A0, 0.55);
    // pelvis
    g.globalAlpha = alpha; g.fillStyle = fill; g.strokeStyle = line; g.lineWidth = Math.max(0.6, h * 0.005);
    g.beginPath(); g.ellipse(hip[0] - 0.02 * h, hip[1] - 0.025 * h, 0.05 * h, 0.04 * h, st * 0.6, 0, TAU); g.fill(); g.stroke(); g.beginPath(); g.ellipse(hip[0] + 0.012 * h, hip[1] + 0.012 * h, 0.03 * h, 0.04 * h, -0.2, 0, TAU); g.fill(); g.stroke();
    // ribcage + sternum
    g.strokeStyle = line; g.lineWidth = Math.max(0.7, h * 0.006);
    for (let i = 0; i < 8; i++) { const u = 0.38 + i * 0.075, sp = spine(u), wd = 0.11 * h * (0.55 + 0.45 * Math.sin((i + 1) / 9 * Math.PI)) * (f.cr > 0.9 ? 1.05 : 0.95); const end = [sp[0] + nrm[0] * wd, sp[1] + nrm[1] * wd + 0.035 * h], c = [sp[0] + nrm[0] * wd * 0.9, sp[1] + nrm[1] * wd * 0.2 - 0.005 * h]; g.globalAlpha = alpha * 0.85; g.beginPath(); g.moveTo(sp[0], sp[1]); g.quadraticCurveTo(c[0], c[1], end[0], end[1]); g.stroke(); }
    { const a1 = spine(0.45), a2 = spine(0.98); g.globalAlpha = alpha; g.beginPath(); g.moveTo(a1[0] + nrm[0] * 0.085 * h, a1[1] + nrm[1] * 0.085 * h + 0.04 * h); g.lineTo(a2[0] + nrm[0] * 0.07 * h, a2[1] + nrm[1] * 0.07 * h); g.stroke(); }
    // spine
    g.fillStyle = fill; for (let i = 0; i <= 18; i++) { const sp = spine(i / 18); g.globalAlpha = alpha; g.beginPath(); g.ellipse(sp[0], sp[1], 0.017 * h, 0.011 * h, st, 0, TAU); g.fill(); g.stroke(); }
    // scapula + clavicle
    g.globalAlpha = alpha * 0.8; g.beginPath(); g.ellipse(sh[0] - nrm[0] * 0.03 * h, sh[1] - nrm[1] * 0.03 * h + 0.03 * h, 0.022 * h, 0.05 * h, st, 0, TAU); g.fill(); g.stroke(); bone(sh, [sh[0] + nrm[0] * 0.07 * h, sh[1] + nrm[1] * 0.07 * h + 0.005 * h], 0.012 * h, 0.01 * h);
    // neck + skull
    const nb = [sh[0] + Math.sin(st + f.neck) * 0.05 * h, sh[1] - Math.cos(st + f.neck) * 0.06 * h], hd = [nb[0] + (0.035 + f.neck * 0.05) * h, nb[1] - 0.045 * h];
    g.globalAlpha = alpha; bone(sh, nb, 0.02 * h, 0.014 * h);
    const cr = 0.055 * h * f.cr + 0.022 * h; g.fillStyle = fill; g.strokeStyle = line;
    g.beginPath(); g.ellipse(hd[0] + 0.058 * h + f.prog * 0.02 * h, hd[1] + 0.03 * h, 0.032 * h + f.prog * 0.03 * h, 0.032 * h, 0, 0, TAU); g.fill(); g.stroke();   // face / muzzle
    g.beginPath(); g.ellipse(hd[0] + 0.035 * h, hd[1] + 0.062 * h, 0.04 * h, 0.022 * h, 0.15, 0, TAU); g.fill(); g.stroke();                                           // jaw
    g.beginPath(); g.ellipse(hd[0], hd[1], cr * 1.08, cr * 0.95, 0, 0, TAU); g.fill(); g.stroke();                                                                     // cranium
    g.fillStyle = line; g.beginPath(); g.ellipse(hd[0] + cr * 0.62, hd[1] + 0.002 * h, 0.014 * h, 0.017 * h, 0, 0, TAU); g.fill();                                      // orbit
    g.lineWidth = Math.max(0.5, h * 0.004); g.beginPath(); g.moveTo(hd[0] + 0.03 * h, hd[1] + 0.052 * h); g.lineTo(hd[0] + 0.085 * h + f.prog * 0.04 * h, hd[1] + 0.052 * h); g.stroke(); // teeth line
    leg(L0, 1); arm(A1, 1);
    if (f.spear) { const hnd = A1.hand; g.globalAlpha = alpha; g.strokeStyle = night ? 'rgba(255,214,150,.95)' : 'rgba(110,74,34,.95)'; g.lineWidth = Math.max(1.2, h * 0.012); g.beginPath(); g.moveTo(hnd[0] - 0.2 * h, hnd[1] + 0.12 * h); g.lineTo(hnd[0] + 0.3 * h, hnd[1] - 0.3 * h); g.stroke(); g.beginPath(); g.arc(hnd[0] + 0.3 * h, hnd[1] - 0.3 * h, Math.max(1.5, h * 0.012), 0, TAU); g.fillStyle = g.strokeStyle; g.fill(); }
    g.restore();
  }
  function drawLife(cx, cy, R, t, lp) {
    g.globalCompositeOperation = 'source-over';
    const H = R * 0.85, n = FIGS.length, gap = Math.min(W * 0.115, R * 0.62), span = gap * (n - 1), x0 = W - span - gap * 0.9, base = cy + R * 0.62;
    FIGS.forEach((f, i) => {
      const k = sm(clamp(lp * 5.2 - i * 0.62)); if (k <= 0.01) return;
      const x = x0 + i * gap - (1 - k) * R * 0.2; skeleton(x, base, f, H, t * 3.2 + i * 1.3, k);
      g.save(); g.globalAlpha = k; const fs = Math.max(9, R * 0.03); g.textAlign = 'center'; g.fillStyle = `rgb(${ink()})`;
      g.font = `600 ${fs}px JetBrains Mono, monospace`; g.fillText(f.short, x, base + fs * 2.2); g.font = `500 ${fs * 0.95}px JetBrains Mono, monospace`; g.globalAlpha = k * 0.75; g.fillText(f.yrs, x, base + fs * 3.5);
      const bw = gap * 0.6, by = base + fs * 4.3; g.globalAlpha = k * 0.22; g.fillRect(x - bw / 2, by, bw, 4); g.globalAlpha = k * 0.95; g.fillStyle = `rgb(${warm()})`; g.fillRect(x - bw / 2, by, bw * f.cc / 1500, 4);
      g.fillStyle = `rgb(${ink()})`; g.globalAlpha = k * 0.75; g.fillText(`brain ≈ ${f.cc.toLocaleString('en-US')} cc`, x, by + fs * 1.6); g.restore();
    });
    g.textAlign = 'start';
  }

  function frame(now) {
    if (!vis) return;
    night = document.documentElement.dataset.theme === 'night'; const t = still ? 6 : Math.max(0, (now - t0) / 1000);
    g.setTransform(dpr, 0, 0, dpr, 0, 0); g.clearRect(0, 0, W, H);
    const wide = W > 900, cx = wide ? W * 0.7 : W * 0.5, cy = H * 0.5, R = Math.min(W, H) * (wide ? 0.4 : 0.36);
    g.globalCompositeOperation = night ? 'lighter' : 'source-over';
    const draws = [drawBang, drawGalaxy, drawSystem, drawEarth, drawLife];
    let best = 0, bw = 0;
    draws.forEach((fn, i) => { const w = sm(clamp(1 - Math.abs(prog - CENTERS[i]) / 0.15)); if (w > bw) { bw = w; best = i; } if (w > 0.01) { g.globalAlpha = w * (night ? 0.95 : 0.9); fn(cx, cy, R, t, clamp((prog - (CENTERS[i] - 0.15)) / 0.3)); } });
    g.globalAlpha = 1; g.globalCompositeOperation = 'source-over';
    cap.innerHTML = `<b>${STAGES[best][0]}</b> · ${STAGES[best][1]}`;
    if (!still) requestAnimationFrame(frame);
  }
  requestAnimationFrame(frame);
  return { setProgress(p) { prog = clamp(p); if (still) requestAnimationFrame(frame); }, setNight(n) { night = n; if (still) requestAnimationFrame(frame); } };
}
