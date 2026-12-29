import * as THREE from '../vendor/three.module.js';

/* A miniature "connected energy" diorama: solar trackers, wind turbines, a hydrogen plant, an EV charging
   station, a battery yard and a control hub, all on one small island. Lighting follows the sun/moon toggle.
   API: createWorld(canvas,{onFrame}) → start, setNight, setActive, setRoute, focusAircraft */

const { MathUtils } = THREE;
const lerp = MathUtils.lerp, clamp = MathUtils.clamp;
const ss = (a, b, x) => { const t = clamp((x - a) / (b - a), 0, 1); return t * t * (3 - 2 * t); };
const V = (x = 0, y = 0, z = 0) => new THREE.Vector3(x, y, z);

function tex(w, h, draw, repeat) {
  const c = document.createElement('canvas'); c.width = w; c.height = h; draw(c.getContext('2d'), w, h);
  const t = new THREE.CanvasTexture(c); t.colorSpace = THREE.SRGBColorSpace; t.anisotropy = 8;
  if (repeat) t.wrapS = t.wrapT = THREE.RepeatWrapping; return t;
}
const rnd = (() => { let s = 12345; return () => { s = (s * 16807) % 2147483647; return s / 2147483647; }; })();

export function createWorld(canvas, { onFrame } = {}) {
  const mobile = Math.min(innerWidth, innerHeight) < 700;
  const renderer = new THREE.WebGLRenderer({ canvas, antialias: true, alpha: true, powerPreference: 'high-performance' });
  renderer.setPixelRatio(Math.min(devicePixelRatio, 2));
  renderer.setClearColor(0x000000, 0);
  renderer.shadowMap.enabled = true; renderer.shadowMap.type = THREE.PCFSoftShadowMap;
  renderer.toneMapping = THREE.ACESFilmicToneMapping;
  const scene = new THREE.Scene();
  const camera = new THREE.PerspectiveCamera(26, 2, 1, 600);

  // ── lights ─────────────────────────────────────────────
  const hemi = new THREE.HemisphereLight(0xcfe4ff, 0x8a7d62, 0.9); scene.add(hemi);
  const key = new THREE.DirectionalLight(0xfff1d6, 3); key.castShadow = true;
  const SM = mobile ? 1024 : 2048; key.shadow.mapSize.set(SM, SM);
  Object.assign(key.shadow.camera, { left: -55, right: 55, top: 55, bottom: -55, near: 1, far: 300 });
  key.shadow.bias = -0.0004; key.shadow.normalBias = 0.12; scene.add(key, key.target);

  // ── materials ──────────────────────────────────────────
  const M = (color, o = {}) => new THREE.MeshStandardMaterial({ color, roughness: 0.6, metalness: 0.05, ...o });
  const white = M(0xf2f4f7, { roughness: 0.45 }), grey = M(0x9aa3af), dark = M(0x23282f, { roughness: 0.8 }), steel = M(0xb7bfca, { roughness: 0.35, metalness: 0.5 });
  const blueM = M(0x2d73c4), greenM = M(0x2fa36b);
  const glowMats = [];
  const glow = (color, day, night) => { const m = new THREE.MeshStandardMaterial({ color: 0x222222, emissive: color, emissiveIntensity: day, roughness: 0.4 }); glowMats.push({ m, day, night }); return m; };
  const winMat = new THREE.MeshStandardMaterial({ color: 0x5b7c99, roughness: 0.15, metalness: 0.5, emissive: 0xffd9a0, emissiveIntensity: 0 }); glowMats.push({ m: winMat, day: 0, night: 1.1 });

  const root = new THREE.Group(); scene.add(root);
  const add = (geo, mat, x, y, z, parent = root, cast = true, recv = true) => { const m = new THREE.Mesh(geo, mat); m.position.set(x, y, z); m.castShadow = cast; m.receiveShadow = recv; parent.add(m); return m; };
  const box = (w, h, d, mat, x, y, z, p, c, r) => add(new THREE.BoxGeometry(w, h, d), mat, x, y, z, p, c, r);
  const cyl = (rt, rb, h, mat, x, y, z, p, seg = 16) => add(new THREE.CylinderGeometry(rt, rb, h, seg), mat, x, y, z, p);

  // ── island ─────────────────────────────────────────────
  const IX = 70, IZ = 62, CZ = -3;
  const grassTex = tex(256, 256, (g, w) => { g.fillStyle = '#fff'; g.fillRect(0, 0, w, w); for (let i = 0; i < 5000; i++) { const v = 215 + rnd() * 40 | 0; g.fillStyle = `rgba(${v},${v},${v},.55)`; g.fillRect(rnd() * w, rnd() * w, 2, 2); } }, true); grassTex.repeat.set(14, 12);
  const grassMat = M(0x8fb86a, { map: grassTex, roughness: 1 });
  box(IX, 1.2, IZ, grassMat, 0, -0.6, CZ, root, false, true);
  box(IX - 0.6, 3, IZ - 0.6, M(0x8a6a4a, { roughness: 1 }), 0, -2.7, CZ, root, false, false);
  box(IX - 0.6, 0.35, IZ - 0.6, M(0x6f5238), 0, -1.7, CZ, root, false, false);
  box(IX + 3, 1.4, IZ + 3, M(0x2a3140, { roughness: 0.7 }), 0, -4.9, CZ, root, false, false);
  const shadowBlob = new THREE.Mesh(new THREE.PlaneGeometry(130, 120), new THREE.MeshBasicMaterial({ map: tex(128, 128, (g, w) => { const r = g.createRadialGradient(64, 64, 10, 64, 64, 64); r.addColorStop(0, 'rgba(0,0,0,.38)'); r.addColorStop(1, 'rgba(0,0,0,0)'); g.fillStyle = r; g.fillRect(0, 0, w, w); }), transparent: true, depthWrite: false }));
  shadowBlob.rotation.x = -Math.PI / 2; shadowBlob.position.set(0, -5.8, CZ); root.add(shadowBlob);

  const pad = (w, d, x, z, color, y = 0.04) => { const m = new THREE.Mesh(new THREE.BoxGeometry(w, 0.12, d), M(color, { roughness: 0.95 })); m.position.set(x, y, z); m.receiveShadow = true; root.add(m); return m; };
  pad(32, 30, -18, -19, 0xcdbd93);       // solar gravel
  pad(24, 20, 21, 1, 0xb8bcc2);          // hydrogen concrete
  pad(16, 11, 4, -2, 0xaab0b8);          // battery yard
  pad(18, 15, 14, -23, 0x86b160);        // wind meadow patch
  // road: stadium loop in front
  const RZ = 15.5, RS = 22, RR = 4.6, RW = 2.8;
  const roadMat = M(0x3b3f47, { roughness: 0.9 });
  for (const s of [-1, 1]) { const m = new THREE.Mesh(new THREE.BoxGeometry(RS * 2, 0.1, RW), roadMat); m.position.set(0, 0.07, RZ + s * RR); m.receiveShadow = true; root.add(m); }
  for (const s of [-1, 1]) { const m = new THREE.Mesh(new THREE.RingGeometry(RR - RW / 2, RR + RW / 2, 28, 1, s > 0 ? -Math.PI / 2 : Math.PI / 2, Math.PI), roadMat); m.rotation.x = -Math.PI / 2; m.position.set(s * RS, 0.07, RZ); m.receiveShadow = true; root.add(m); }
  { const m = new THREE.Mesh(new THREE.BoxGeometry(RW, 0.1, 18), roadMat); m.position.set(8, 0.07, 2); m.receiveShadow = true; root.add(m); }
  { const g = new THREE.BoxGeometry(1.4, 0.02, 0.18), im = new THREE.InstancedMesh(g, new THREE.MeshBasicMaterial({ color: 0xe8e6da }), 60); const o = new THREE.Object3D(); let k = 0;
    for (const s of [-1, 1]) for (let x = -RS + 1; x < RS; x += 3) { o.position.set(x, 0.14, RZ + s * RR); o.updateMatrix(); im.setMatrixAt(k++, o.matrix); }
    im.count = k; root.add(im); }

  // ── solar field ────────────────────────────────────────
  const cell = tex(128, 256, (g, w, h) => {
    g.fillStyle = '#d7dce3'; g.fillRect(0, 0, w, h); g.fillStyle = '#0c1a33'; g.fillRect(4, 4, w - 8, h - 8);
    const cols = 4, rows = 9, cw = (w - 8) / cols, ch = (h - 8) / rows;
    for (let r = 0; r < rows; r++) for (let c = 0; c < cols; c++) { const v = 0.9 + rnd() * 0.2, x = 4 + c * cw + 1, y = 4 + r * ch + 1; g.fillStyle = `rgb(${14 * v | 0},${40 * v | 0},${92 * v | 0})`; g.fillRect(x, y, cw - 2, ch - 2); g.fillStyle = 'rgba(200,214,236,.35)'; for (let b = 1; b < 4; b++) g.fillRect(x + (cw - 2) * b / 4, y, 0.6, ch - 2); }
  });
  const panelMat = new THREE.MeshStandardMaterial({ map: cell, roughness: 0.25, metalness: 0.35, emissive: 0xffffff, emissiveMap: cell, emissiveIntensity: 0.3 });
  const PW = 3.2, PL = 1.5, MODS = 4, trackers = [];
  for (let c = 0; c < 5; c++) for (let r = 0; r < 3; r++) trackers.push({ x: -30 + c * 5.4, z: -29 + r * 8.5 });
  const T = trackers.length;
  const modGeo = new THREE.BoxGeometry(PW, 0.07, PL * 0.97); modGeo.translate(0, 0.04, 0);
  const faceGeo = new THREE.PlaneGeometry(PW * 0.97, PL * 0.93); faceGeo.rotateX(-Math.PI / 2); faceGeo.translate(0, 0.09, 0);
  const frames = new THREE.InstancedMesh(modGeo, M(0xc4cad4, { roughness: 0.5 }), T * MODS), faces = new THREE.InstancedMesh(faceGeo, panelMat, T * MODS);
  const tubeGeo = new THREE.CylinderGeometry(0.1, 0.1, PL * MODS + 0.2, 8); tubeGeo.rotateX(Math.PI / 2); tubeGeo.translate(0, -0.1, 0);
  const tubes = new THREE.InstancedMesh(tubeGeo, steel, T), posts = new THREE.InstancedMesh(new THREE.CylinderGeometry(0.08, 0.1, 1.5, 6), steel, T * 2);
  frames.castShadow = tubes.castShadow = posts.castShadow = true; frames.receiveShadow = faces.receiveShadow = true;
  const m4 = new THREE.Matrix4(), rotM = new THREE.Matrix4(), trM = new THREE.Matrix4();
  trackers.forEach((t, i) => { for (let k = 0; k < 2; k++) { m4.makeTranslation(t.x, 0.8, t.z + (k ? 1.9 : -1.9)); posts.setMatrixAt(i * 2 + k, m4); } });
  root.add(frames, faces, tubes, posts);
  let tilt = 0, tiltGoal = 0;
  function updateTrackers() {
    rotM.makeRotationZ(tilt);
    trackers.forEach((t, i) => {
      trM.makeTranslation(t.x, 1.55, t.z).multiply(rotM); tubes.setMatrixAt(i, trM);
      for (let k = 0; k < MODS; k++) { m4.makeTranslation(0, 0, (k - (MODS - 1) / 2) * PL); m4.premultiply(trM); frames.setMatrixAt(i * MODS + k, m4); faces.setMatrixAt(i * MODS + k, m4); }
    });
    frames.instanceMatrix.needsUpdate = faces.instanceMatrix.needsUpdate = tubes.instanceMatrix.needsUpdate = true;
  }
  [[-20.5, -12.5], [-12, -12.5]].forEach(([x, z]) => { box(3.6, 1.8, 1.8, white, x, 0.9, z); box(3.8, 0.12, 2, steel, x, 1.85, z); box(2.2, 0.8, 0.04, dark, x, 0.9, z + 0.92, root, false); });

  // ── wind ───────────────────────────────────────────────
  const turbines = [];
  {
    const bs = new THREE.Shape(); bs.moveTo(0, 0); bs.lineTo(0.55, 1.4); bs.lineTo(0.3, 8.2); bs.lineTo(0.08, 8.4); bs.lineTo(-0.22, 1.4); bs.closePath();
    const bladeGeo = new THREE.ExtrudeGeometry(bs, { depth: 0.08, bevelEnabled: false }); bladeGeo.translate(0, 0, -0.04);
    [[12, -27, 0.2], [21, -21, 0.5], [29, -28, 0.1], [27, -16, 0.35]].forEach(([x, z, ph]) => {
      const H = 15, g = new THREE.Group();
      cyl(0.32, 0.65, H, white, 0, H / 2, 0, g, 14);
      box(1.1, 1.1, 2.6, white, 0, H + 0.2, 0.3, g);
      const rotor = new THREE.Group(); rotor.position.set(0, H + 0.2, 1.7); g.add(rotor);
      add(new THREE.SphereGeometry(0.55, 14, 10), white, 0, 0, 0, rotor);
      for (let b = 0; b < 3; b++) { const bl = new THREE.Mesh(bladeGeo, white); bl.castShadow = true; bl.rotation.z = (b * Math.PI * 2) / 3; rotor.add(bl); }
      const bc = new THREE.Mesh(new THREE.SphereGeometry(0.18, 8, 6), glow(0xff3a3a, 1.4, 2.5)); bc.position.set(0, H + 1, -0.6); g.add(bc);
      g.position.set(x, 0, z); g.rotation.y = -0.45; root.add(g); turbines.push({ rotor, ph, bc });
    });
  }

  // ── hydrogen plant ─────────────────────────────────────
  const h2Label = tex(256, 128, (g, w, h) => { g.fillStyle = '#2d73c4'; g.fillRect(0, 0, w, h); g.fillStyle = '#fff'; g.font = '700 78px Space Grotesk, Inter, sans-serif'; g.textAlign = 'center'; g.textBaseline = 'middle'; g.fillText('H₂', w / 2, h / 2 + 4); });
  {
    const g = new THREE.Group();
    box(9, 3.6, 3.4, white, 0, 1.8, 0, g); box(9.1, 0.5, 3.5, blueM, 0, 3.2, 0, g);
    const sign = new THREE.Mesh(new THREE.PlaneGeometry(3, 1.5), new THREE.MeshBasicMaterial({ map: h2Label })); sign.position.set(0, 1.9, 1.72); g.add(sign);
    for (let i = 0; i < 3; i++) cyl(0.22, 0.22, 2.2, steel, -3 + i * 1.2, 4.7, -0.8, g, 10);
    box(2.2, 2.4, 2.4, M(0xdfe3e8), 6.4, 1.2, -0.2, g);
    g.position.set(15, 0, 0); root.add(g);
    [[24, -4.2], [24, -0.6]].forEach(([x, z]) => { const t = cyl(1.15, 1.15, 7, steel, x, 1.6, z, root, 20); t.rotation.z = Math.PI / 2; box(0.3, 1, 1.6, grey, x - 2.4, 0.5, z); box(0.3, 1, 1.6, grey, x + 2.4, 0.5, z); const band = cyl(1.18, 1.18, 0.5, blueM, x, 1.6, z, root, 20); band.rotation.z = Math.PI / 2; });
    [[26, 5], [21.5, 6]].forEach(([x, z]) => { add(new THREE.SphereGeometry(2, 24, 16), steel, x, 3.1, z); for (let a = 0; a < 4; a++) cyl(0.1, 0.1, 1.5, grey, x + Math.cos(a * 1.571 + 0.8) * 1.3, 0.75, z + Math.sin(a * 1.571 + 0.8) * 1.3, root, 6); });
    const pipe = (x1, z1, x2, z2, y = 0.5) => { const L = Math.hypot(x2 - x1, z2 - z1), p = cyl(0.14, 0.14, L, blueM, (x1 + x2) / 2, y, (z1 + z2) / 2, root, 8); p.rotation.order = 'YXZ'; p.rotation.y = Math.atan2(x2 - x1, z2 - z1); p.rotation.x = Math.PI / 2; };
    pipe(19.5, -0.5, 24, -0.5); pipe(24, -4.2, 24, 5.2); pipe(24, 5.2, 21.5, 6); pipe(24, 5, 26, 5);
  }

  // ── battery yard + substation ──────────────────────────
  {
    for (let i = 0; i < 3; i++) { box(5.6, 2.7, 2.3, white, 4, 1.35, -5.8 + i * 3.1); box(5.7, 0.35, 2.4, greenM, 4, 0.45, -5.8 + i * 3.1); const led = new THREE.Mesh(new THREE.SphereGeometry(0.12, 8, 6), glow(0x4dff9a, 1.5, 3)); led.position.set(6.9, 2.1, -5.8 + i * 3.1); root.add(led); }
    box(2.6, 2.2, 2, M(0x7c8794), -0.6, 1.2, 2.6); for (let b = 0; b < 3; b++) cyl(0.1, 0.16, 1.1, M(0xd9c9a8), -1.4 + b * 0.8, 3.2, 2.6, root, 8);
    const py = new THREE.Group(); const legs = cyl(0.25, 1.4, 12, M(0x9aa3b0, { wireframe: true }), 0, 6, 0, py, 4); legs.rotation.y = Math.PI / 4; box(5, 0.18, 0.18, steel, 0, 10.5, 0, py); box(4, 0.18, 0.18, steel, 0, 8.6, 0, py); py.position.set(-2, 0, 6.5); root.add(py);
  }

  // ── control hub ────────────────────────────────────────
  const pulses = [];
  {
    const g = new THREE.Group(); box(6.2, 4, 5, white, 0, 2, 0, g); box(6.4, 0.3, 5.2, steel, 0, 4.1, 0, g);
    for (let i = 0; i < 3; i++) box(1.3, 1.1, 0.05, winMat, -2 + i * 2, 2.4, 2.53, g, false);
    cyl(0.08, 0.12, 5, steel, 1.6, 6.6, -1, g, 6);
    const dish = add(new THREE.SphereGeometry(1, 16, 8, 0, Math.PI * 2, 0, Math.PI / 2.4), white, -1.6, 4.9, -1, g); dish.scale.set(1.2, 1, 1.2); dish.rotation.x = -0.7;
    const bc = new THREE.Mesh(new THREE.SphereGeometry(0.2, 8, 6), glow(0x5ff0d2, 1.5, 3.2)); bc.position.set(1.6, 9.2, -1); g.add(bc);
    g.position.set(-8, 0, 5.5); root.add(g);
    const rg = new THREE.RingGeometry(0.92, 1, 40); rg.rotateX(-Math.PI / 2);
    for (let i = 0; i < 3; i++) { const m = new THREE.Mesh(rg, new THREE.MeshBasicMaterial({ color: 0x5ff0d2, transparent: true, opacity: 0, depthWrite: false, blending: THREE.AdditiveBlending, side: THREE.DoubleSide })); m.position.set(-6.4, 9.2, 4.5); root.add(m); pulses.push({ m, p: i / 3 }); }
  }

  // ── EV charging ────────────────────────────────────────
  const evLeds = [], carCols = [0xe4572e, 0x2f7be0, 0xf2f4f7, 0x1fa88a, 0xe0558a, 0x6b4ce6];
  function makeCar(col) {
    const g = new THREE.Group(), body = M(col, { roughness: 0.35, metalness: 0.3 });
    box(3.4, 0.85, 1.6, body, 0, 0.75, 0, g); box(1.9, 0.75, 1.45, M(0x1c2430, { roughness: 0.2, metalness: 0.4 }), -0.1, 1.5, 0, g); box(1.95, 0.08, 1.5, body, -0.1, 1.92, 0, g);
    const wg = new THREE.CylinderGeometry(0.38, 0.38, 0.3, 14); wg.rotateX(Math.PI / 2);
    for (const [x, z] of [[1.05, 0.8], [1.05, -0.8], [-1.05, 0.8], [-1.05, -0.8]]) add(wg, dark, x, 0.38, z, g);
    const hl = new THREE.MeshBasicMaterial({ color: 0xfff3c4 }); for (const z of [-0.5, 0.5]) { const l = new THREE.Mesh(new THREE.BoxGeometry(0.06, 0.16, 0.34), hl); l.position.set(1.72, 0.85, z); g.add(l); }
    return g;
  }
  {
    const cx = 12, cz = RZ;
    box(15, 0.35, 5.2, white, cx, 4.3, cz, root); box(15.2, 0.12, 5.4, greenM, cx, 4.06, cz);
    for (const x of [-6.8, 6.8]) for (const z of [-2, 2]) cyl(0.14, 0.14, 4.2, steel, cx + x, 2.1, cz + z, root, 8);
    box(14, 0.08, 4.6, panelMat, cx, 4.52, cz, root, false);
    for (let i = 0; i < 4; i++) {
      const x = cx - 4.5 + i * 3, c = new THREE.Group(); box(0.7, 2.1, 0.55, white, 0, 1.05, 0, c);
      const scr = new THREE.Mesh(new THREE.BoxGeometry(0.45, 0.5, 0.04), glow(0x4dff9a, 1.2, 2.6)); scr.position.set(0, 1.5, 0.3); c.add(scr); evLeds.push(scr); c.position.set(x, 0, cz - 1.3); root.add(c);
      if (i !== 1) { const car = makeCar(carCols[i + 1]); car.position.set(x, 0, cz + 0.7); car.rotation.y = Math.PI / 2; root.add(car); }
    }
  }
  const drivers = [0, 1, 2, 3].map((i) => { const c = makeCar(carCols[(i * 2) % 6]); root.add(c); return { c, off: i / 4 }; });
  const stadium = (u) => {
    const bs = RS * 2, ar = Math.PI * RR, P = 2 * bs + 2 * ar, d = (((u % 1) + 1) % 1) * P;
    if (d < bs) return [-RS + d, RZ + RR, 0];
    if (d < bs + ar) { const a = (d - bs) / RR; return [RS + Math.sin(a) * RR, RZ + Math.cos(a) * RR, a]; }
    if (d < 2 * bs + ar) return [RS - (d - bs - ar), RZ - RR, Math.PI];
    const a = (d - 2 * bs - ar) / RR; return [-RS - Math.sin(a) * RR, RZ - Math.cos(a) * RR, Math.PI + a];
  };

  // ── trees & pond ───────────────────────────────────────
  {
    const rects = [[-34, -4, -33, -4], [8, 34, -33, -13], [9, 33, -8, 10], [-3, 11, -8, 4], [-14, -2, 1, 10], [-30, 30, 9, 22]];
    const N = mobile ? 40 : 70, trunk = new THREE.InstancedMesh(new THREE.CylinderGeometry(0.12, 0.18, 1.1, 6), M(0x5b4128), N);
    const c1 = new THREE.InstancedMesh(new THREE.ConeGeometry(1.1, 2.6, 7), M(0xffffff, { flatShading: true }), N), c2 = new THREE.InstancedMesh(new THREE.ConeGeometry(0.8, 2, 7), M(0xffffff, { flatShading: true }), N);
    const o = new THREE.Object3D(), col = new THREE.Color(); let n = 0, tries = 0;
    while (n < N && tries++ < 3000) {
      const x = (rnd() - 0.5) * (IX - 4), z = CZ + (rnd() - 0.5) * (IZ - 4);
      if (rects.some(([a, b, c, d]) => x > a - 1 && x < b + 1 && z > c - 1 && z < d + 1)) continue;
      if (Math.hypot((x + 22) / 1.5, (z - 26) / 0.9) < 6) continue;
      const s = 0.7 + rnd() * 0.8; o.rotation.y = rnd() * 6; o.scale.setScalar(s);
      o.position.set(x, 0.55 * s, z); o.updateMatrix(); trunk.setMatrixAt(n, o.matrix);
      o.position.set(x, 2 * s, z); o.updateMatrix(); c1.setMatrixAt(n, o.matrix);
      o.position.set(x, 3.4 * s, z); o.updateMatrix(); c2.setMatrixAt(n, o.matrix);
      col.setHSL(0.3 + rnd() * 0.05, 0.38 + rnd() * 0.15, 0.28 + rnd() * 0.1); c1.setColorAt(n, col); c2.setColorAt(n, col); n++;
    }
    [trunk, c1, c2].forEach(m => { m.count = n; m.castShadow = true; m.receiveShadow = true; root.add(m); });
    const pond = new THREE.Mesh(new THREE.CircleGeometry(4.2, 28), new THREE.MeshStandardMaterial({ color: 0x4f9fd0, roughness: 0.1, metalness: 0.2 })); pond.rotation.x = -Math.PI / 2; pond.position.set(-22, 0.09, 26); pond.scale.set(1.4, 1, 0.8); root.add(pond);
  }

  // ── energy flows (animated dots) ───────────────────────
  const flows = [], Y = 0.6;
  function flow(pts, color, kind) {
    const path = new THREE.CurvePath(); for (let i = 0; i < pts.length - 1; i++) path.add(new THREE.LineCurve3(pts[i], pts[i + 1]));
    const line = new THREE.Line(new THREE.BufferGeometry().setFromPoints(path.getPoints(80)), new THREE.LineBasicMaterial({ color, transparent: true, opacity: 0.4 })); root.add(line);
    const dots = [], mat = new THREE.MeshBasicMaterial({ color }), dg = new THREE.SphereGeometry(0.3, 8, 6);
    for (let i = 0; i < 6; i++) { const d = new THREE.Mesh(dg, mat); root.add(d); dots.push(d); }
    flows.push({ path, dots, kind, line });
  }
  flow([V(-13, Y, -12), V(-3, Y, -12), V(-3, Y, -7), V(2, Y, -6)], 0xffb42a, 'solar');
  flow([V(12, Y, -20), V(4, Y, -18), V(4, Y, -8)], 0x7fe9ff, 'wind');
  flow([V(6, Y, -1.5), V(10, Y, -1.5), V(10, Y, 0.5), V(11, Y, 0.5)], 0x4da3ff, 'h2');
  flow([V(4, Y, 3), V(4, Y, 9), V(12, Y, 12), V(12, Y, RZ - 1.5)], 0x4dff9a, 'ev');
  flow([V(-8, 9, 5.5), V(-8, 9, -12), V(-18, 9, -12)], 0x5ff0d2, 'data');

  // ── sun / moon cycle ───────────────────────────────────
  const sunDir = V(), moonDir = V(), tod = { t: 0, target: 0 }, _c = new THREE.Color();
  let night = 0, sunE = 0.6, irr = 0;
  const readout = { angle: 0, irradiance: 0, wind: 6, h2: 0, ev: 0 };
  function updateTod() {
    const e = lerp(0.7, -0.7, ss(0, 0.55, tod.t)), em = lerp(-0.7, 0.62, ss(0.45, 1, tod.t));
    sunDir.set(-0.55 * Math.cos(e), Math.sin(e), 0.65 * Math.cos(e)).normalize();
    moonDir.set(-0.55 * Math.cos(em), Math.sin(em), 0.65 * Math.cos(em)).normalize();
    sunE = sunDir.y; night = 1 - ss(-0.2, 0.08, sunE);
    const day = ss(-0.05, 0.3, sunE), dusk = ss(-0.25, 0, sunE) * (1 - ss(0, 0.3, sunE));
    key.color.set(night > 0.5 ? 0xa9bfff : 0xfff1d6).lerp(_c.set(0xff9a52), dusk * 0.7);
    key.position.copy(night > 0.5 ? moonDir : sunDir).multiplyScalar(160); key.target.position.set(0, 0, -3);
    key.intensity = night > 0.5 ? 0.8 * ss(0.5, 0.9, night) : 3.1 * ss(-0.02, 0.2, sunE);
    hemi.intensity = lerp(0.5, 0.95, day); hemi.color.set(0x4a63b0).lerp(_c.set(0xcfe4ff), day); hemi.groundColor.set(0x1a2236).lerp(_c.set(0x8a7d62), day);
    renderer.toneMappingExposure = lerp(1.3, 1.0, day);
    glowMats.forEach(({ m, day: d, night: n }) => { m.emissiveIntensity = lerp(d, n, night); });
    grassMat.color.set(0x35502f).lerp(_c.set(0x8fb86a), day);
    tiltGoal = sunE > 0.05 ? -clamp(Math.atan2(sunDir.x, sunDir.y), -1, 1) : 0;
    irr = Math.round(1000 * Math.pow(Math.max(sunE, 0), 0.6) * ss(0.02, 0.12, sunE));
    panelMat.emissiveIntensity = 0.3 * day;
  }

  // ── camera & loop ──────────────────────────────────────
  const mouse = { x: 0, y: 0, sx: 0, sy: 0 };
  addEventListener('pointermove', e => { mouse.x = e.clientX / innerWidth - 0.5; mouse.y = e.clientY / innerHeight - 0.5; }, { passive: true });
  let vw = 800, vh = 400, running = true, active = true, carT = 0;
  const clock = new THREE.Clock(), look = V(0, 3, CZ + 1);

  function frame() {
    if (!running || !active) return;
    const dt = Math.min(clock.getDelta(), 0.05), t = clock.elapsedTime;
    if (Math.abs(tod.target - tod.t) > 0.0005) { tod.t += (tod.target - tod.t) * (1 - Math.exp(-dt * 1.8)); if (Math.abs(tod.target - tod.t) < 0.001) tod.t = tod.target; updateTod(); }
    mouse.sx += (mouse.x - mouse.sx) * 0.05; mouse.sy += (mouse.y - mouse.sy) * 0.05;
    const az = 0.42 + Math.sin(t * 0.12) * 0.32 + mouse.sx * 0.25, el = 0.62 + mouse.sy * 0.08, asp = vw / vh;
    const dist = 118 * Math.max(1, (1.95 / asp) * 0.95);
    camera.position.set(Math.sin(az) * Math.cos(el) * dist, Math.sin(el) * dist, CZ + Math.cos(az) * Math.cos(el) * dist);
    camera.lookAt(look);
    tilt += (tiltGoal - tilt) * (1 - Math.exp(-dt * 1.5)); updateTrackers();
    const wind = 6.5 + Math.sin(t * 0.15) * 2.5 + Math.sin(t * 0.37);
    turbines.forEach((b, i) => { b.rotor.rotation.z = -t * wind * 0.12 * (0.9 + i * 0.05) + b.ph * 6; b.bc.visible = Math.sin(t * 2.4 + i) > -0.2; });
    const solarKW = irr * 0.6, windKW = Math.round(Math.pow(wind / 11, 3) * 900), surplus = Math.max(0, solarKW + windKW - 420);
    readout.angle = -tilt * 180 / Math.PI; readout.irradiance = irr; readout.wind = +wind.toFixed(1); readout.h2 = +(surplus / 52).toFixed(1); readout.ev = 2 + (Math.floor(t / 7) % 3);
    flows.forEach(f => {
      const on = f.kind === 'solar' ? irr > 20 : f.kind === 'h2' ? surplus > 15 : true, sp = f.kind === 'solar' ? 0.04 + irr / 12000 : f.kind === 'wind' ? 0.05 + wind / 200 : 0.06;
      f.line.visible = on; f.dots.forEach((d, i) => { d.visible = on; if (on) d.position.copy(f.path.getPointAt((((t * sp * 4 + i / f.dots.length) % 1) + 1) % 1)); });
    });
    carT += dt * 0.012;
    drivers.forEach(({ c, off }) => { const [x, z, a] = stadium(carT + off); c.position.set(x, 0, z); c.rotation.y = a; });
    pulses.forEach(p => { const k = (t * 0.45 + p.p) % 1; p.m.scale.setScalar(0.5 + k * 9); p.m.material.opacity = (1 - k) * 0.55; });
    evLeds.forEach((l, i) => { l.visible = Math.sin(t * 3 + i) > -0.7; });
    renderer.render(scene, camera);
    onFrame && onFrame(readout);
    requestAnimationFrame(frame);
  }
  function resize() {
    const host = canvas.parentElement; vw = host.clientWidth || 800; vh = host.clientHeight || 400;
    renderer.setSize(vw, vh, false); camera.aspect = vw / vh; camera.updateProjectionMatrix();
  }
  addEventListener('resize', resize); if (window.ResizeObserver) new ResizeObserver(resize).observe(canvas.parentElement);
  document.addEventListener('visibilitychange', () => { const w = running; running = !document.hidden; if (running && !w) { clock.getDelta(); requestAnimationFrame(frame); } });
  resize(); updateTod(); tilt = tiltGoal; updateTrackers();

  return {
    start() { clock.start(); requestAnimationFrame(frame); },
    setRoute() {}, focusAircraft() {},
    setActive(a) { if (a && !active) { active = true; clock.getDelta(); requestAnimationFrame(frame); } else if (!a) active = false; },
    setNight(nt, instant = false) { tod.target = nt ? 1 : 0; if (instant) { tod.t = tod.target; updateTod(); tilt = tiltGoal; } },
  };
}
