import { createCosmos } from './cosmos.js';
import { createWorld } from './world.js';

/* The whole page is rendered from content.json, which the Django admin (backend/) rewrites
   every time you save. Nothing in here needs editing to change text, order or visibility. */

const $ = (s, r = document) => r.querySelector(s);
const el = (tag, cls, html) => { const e = document.createElement(tag); if (cls) e.className = cls; if (html != null) e.innerHTML = html; return e; };
const esc = (s) => String(s ?? '').replace(/[&<>"]/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' }[c]));
const params = new URLSearchParams(location.search);

// tiny markup: [text](https://url) links and *accent* words
const inline = (s, em = false) => {
  let t = esc(s).replace(/\[([^\]]+)\]\((https?:\/\/[^)\s]+)\)/g, '<a href="$2" target="_blank" rel="noopener">$1</a>');
  if (em) t = t.replace(/\*([^*]+)\*/g, '<em>$1</em>');
  return t;
};
const paras = (s) => (s || '').split(/\n\s*\n/).map(p => p.trim()).filter(Boolean).map(p => `<p>${inline(p)}</p>`).join('');
const lum = (hex) => { const [r, g, b] = [1, 3, 5].map(i => parseInt(hex.slice(i, i + 2), 16) / 255); return 0.2126 * r + 0.7152 * g + 0.0722 * b; };

const SV = (inner) => `<svg viewBox="0 0 400 400" fill="none" stroke="currentColor" stroke-width="1.2" stroke-linecap="round" stroke-linejoin="round">${inner}</svg>`;
const star = (x, y, r = 3) => `<circle cx="${x}" cy="${y}" r="${r}" fill="currentColor" stroke="none"/>`;
const txt = (x, y, t, anchor = 'start') => `<text x="${x}" y="${y}" text-anchor="${anchor}" font-size="9" font-family="JetBrains Mono, monospace" fill="currentColor" stroke="none" letter-spacing="1.2">${t}</text>`;
function constellation(stars, lines, dashed = [], title = '') {
  const L = (a, b, d) => `<path d="M${stars[a][0]} ${stars[a][1]}L${stars[b][0]} ${stars[b][1]}"${d ? ' stroke-dasharray="3 6"' : ''}/>`;
  return SV(`${lines.map(([a, b]) => L(a, b)).join('')}${dashed.map(([a, b]) => L(a, b, 1)).join('')}${Object.values(stars).map(([x, y, r, n]) => star(x, y, r || 3) + (n ? txt(x + 9, y + 3, n) : '')).join('')}${title ? txt(20, 384, title) : ''}`);
}
// real constellations, simplified positions
const CRUX = constellation({ ac: [205, 300, 5, 'ACRUX'], mi: [255, 230, 4.2, 'MIMOSA'], ga: [205, 130, 4.6, 'GACRUX'], de: [150, 215, 3, ''], ep: [178, 250, 2.4, ''], ha: [84, 292, 4.4, 'HADAR'], rk: [44, 316, 5, 'RIGIL KENT.'] }, [['ac', 'ga'], ['de', 'mi']], [['ha', 'rk'], ['ha', 'ac']], 'CRUX · THE SOUTHERN CROSS · SYDNEY SKY');
const ORION = constellation({ be: [150, 90, 5.4, 'BETELGEUSE'], bl: [276, 104, 3.6, 'BELLATRIX'], mk: [238, 190, 3.4, ''], al: [206, 196, 3.8, 'ALNILAM'], at: [174, 203, 3.4, ''], sa: [138, 322, 3.4, 'SAIPH'], ri: [284, 316, 5.2, 'RIGEL'], me: [210, 44, 2.6, ''] }, [['be', 'at'], ['bl', 'mk'], ['at', 'al'], ['al', 'mk'], ['at', 'sa'], ['mk', 'ri'], ['be', 'me'], ['bl', 'me']], [['be', 'bl'], ['sa', 'ri']], 'ORION · THE HUNTER');
const DIPPER = constellation({ du: [304, 104, 4.6, 'DUBHE'], me: [310, 176, 3.6, 'MERAK'], ph: [238, 190, 3.4, ''], mg: [226, 132, 3, ''], al: [170, 122, 3.8, 'ALIOTH'], mz: [112, 104, 3.8, 'MIZAR'], ak: [54, 134, 4, 'ALKAID'] }, [['du', 'me'], ['me', 'ph'], ['ph', 'mg'], ['mg', 'du'], ['mg', 'al'], ['al', 'mz'], ['mz', 'ak']], [['du', 'me']], 'URSA MAJOR · THE BIG DIPPER');
// flight-route map (equirectangular), real city coordinates
function routesMap() {
  const P = ([lat, lon]) => [10 + (lon + 180) / 360 * 380, 200 - lat * 1.5];
  const C = { SYD: [-33.9, 151.2], SIN: [1.35, 103.8], BLR: [13, 77.6], DXB: [25.2, 55.3], LHR: [51.5, -0.1], SFO: [37.8, -122.4], NRT: [35.7, 139.7], AKL: [-37, 174.8], JNB: [-26.1, 28.2] };
  const R = [['SYD', 'SIN'], ['SIN', 'BLR'], ['BLR', 'DXB'], ['DXB', 'LHR'], ['SYD', 'AKL'], ['SIN', 'NRT'], ['DXB', 'JNB'], ['LHR', 'SFO']];
  let g = ''; for (let lat = -60; lat <= 60; lat += 30) { const y = 200 - lat * 1.5; g += `<path d="M10 ${y}H390" stroke-dasharray="1 5" opacity=".6"/>`; }
  for (let lon = -150; lon <= 150; lon += 30) { const x = 10 + (lon + 180) / 360 * 380; g += `<path d="M${x} 80V300" stroke-dasharray="1 5" opacity=".6"/>`; }
  g += R.map(([a, b]) => { const [x1, y1] = P(C[a]), [x2, y2] = P(C[b]), d = Math.hypot(x2 - x1, y2 - y1); return `<path d="M${x1} ${y1}Q${(x1 + x2) / 2} ${(y1 + y2) / 2 - d * 0.28} ${x2} ${y2}" stroke-dasharray="4 5"/>`; }).join('');
  g += Object.entries(C).map(([k, v]) => { const [x, y] = P(v); return `<circle cx="${x}" cy="${y}" r="3.4" fill="currentColor" stroke="none"/>${txt(x + 6, y - 6, k)}`; }).join('');
  return SV(g + txt(20, 330, 'ROUTES I LIKE TO FOLLOW · SYD · SIN · BLR · DXB · LHR'));
}
const DECOR = {
  crux: CRUX, orion: ORION, dipper: DIPPER, routes: routesMap(),
  astro: SV(`<ellipse cx="200" cy="200" rx="178" ry="62" transform="rotate(-24 200 200)"/><ellipse cx="200" cy="200" rx="124" ry="42" transform="rotate(-24 200 200)" stroke-dasharray="3 6"/><circle cx="200" cy="200" r="24"/><circle cx="338" cy="136" r="9" fill="currentColor"/><circle cx="70" cy="268" r="6"/><circle cx="296" cy="304" r="13"/><ellipse cx="296" cy="304" rx="30" ry="8" transform="rotate(-20 296 304)"/><path d="M40 60l38 26 30-34 52 20 24-38" stroke-dasharray="2 5"/><g fill="currentColor" stroke="none"><circle cx="40" cy="60" r="2.4"/><circle cx="78" cy="86" r="2.4"/><circle cx="108" cy="52" r="2.4"/><circle cx="160" cy="72" r="2.4"/><circle cx="184" cy="34" r="2.4"/><circle cx="360" cy="40" r="1.8"/><circle cx="372" cy="250" r="1.8"/><circle cx="130" cy="360" r="1.8"/></g>`),
  astro2: SV(`<circle cx="210" cy="210" r="120"/><circle cx="210" cy="210" r="84" stroke-dasharray="2 6"/><path d="M60 330 330 90"/><path d="M96 342 342 126" stroke-dasharray="4 6"/><circle cx="318" cy="96" r="10" fill="currentColor"/><circle cx="92" cy="110" r="5"/><path d="M50 50l20 16M70 66l28-12" /><g fill="currentColor" stroke="none"><circle cx="50" cy="50" r="2.2"/><circle cx="70" cy="66" r="2.2"/><circle cx="98" cy="54" r="2.2"/><circle cx="350" cy="330" r="1.8"/></g>`),
  stars: SV(`<path d="M60 300l60-90 70 30 50-100 80 40 40-110"/><path d="M190 140l-70 70M190 140l60-70" stroke-dasharray="3 6"/><g fill="currentColor"><circle cx="60" cy="300" r="4"/><circle cx="120" cy="210" r="5"/><circle cx="190" cy="240" r="3.4"/><circle cx="240" cy="140" r="6"/><circle cx="320" cy="180" r="3.4"/><circle cx="360" cy="70" r="4.4"/><circle cx="250" cy="70" r="2.6"/></g>`),
  solar: SV(`<g transform="translate(0 40)"><path d="M40 240l60-70h110l-60 70z"/><path d="M130 240l60-70h110l-60 70z" transform="translate(70 -40)"/><path d="M70 170h110M55 205h110M85 240l60-70M115 240l60-70M145 240l60-70" opacity=".7"/><path d="M70 240v50M180 240v50M230 200v50M340 200v50"/></g><circle cx="320" cy="70" r="26"/><g stroke-dasharray="3 7"><path d="M320 24v-14M320 130v-14M274 70h-14M380 70h-14M287 37l-10-10M353 103l10 10M353 37l10-10M287 103l-10 10"/></g>`),
  net: SV(`<path d="M70 90l120 60 130-40M190 150l-40 130 140 20M320 110l-30 190M70 90l80 190" stroke-dasharray="3 6"/><g><circle cx="70" cy="90" r="14"/><circle cx="190" cy="150" r="20"/><circle cx="320" cy="110" r="12"/><circle cx="150" cy="280" r="16"/><circle cx="290" cy="300" r="22"/></g><g fill="currentColor" stroke="none"><circle cx="190" cy="150" r="5"/><circle cx="290" cy="300" r="6"/></g>`),
  air: SV(`<path d="M20 330Q190 20 380 250" stroke-dasharray="4 7"/><path d="M40 360Q210 110 380 330" stroke-dasharray="2 8" opacity=".7"/><circle cx="20" cy="330" r="6"/><circle cx="380" cy="250" r="6" fill="currentColor"/><g transform="translate(206 112) rotate(22)"><path d="M-22 0l44-12-14 12 14 12z" fill="currentColor"/></g><path d="M150 150l-60 26M140 170l-64 24M128 190l-54 22" opacity=".6"/><circle cx="330" cy="70" r="30"/><path d="M300 70h60" stroke-dasharray="2 5"/>`),
  peaks: SV(`<path d="M10 330l90-150 50 70 70-130 60 100 40-50 70 160z"/><path d="M200 120l-18 30 18-8 20 10z" fill="currentColor"/><path d="M248 250l26 80" stroke-dasharray="3 6"/><circle cx="320" cy="70" r="22"/><g fill="currentColor" stroke="none"><circle cx="60" cy="70" r="2.2"/><circle cx="130" cy="40" r="2.2"/><circle cx="210" cy="64" r="2.2"/><circle cx="260" cy="30" r="1.8"/></g><path d="M70 330l16-34 16 34z"/>`),
  food: SV(`<path d="M80 220h240c0 70-56 110-120 110S80 290 80 220z"/><path d="M70 220h260"/><path d="M150 190c-14-20 14-28 0-48M200 190c-14-20 14-28 0-56M250 190c-14-20 14-28 0-48" opacity=".8"/><path d="M280 120l70-70M296 132l70-70"/><path d="M60 90c24-8 34 10 22 30-14 20-40 10-22-30z"/><path d="M66 84l-14-12"/><g fill="currentColor" stroke="none"><circle cx="140" cy="260" r="3"/><circle cx="190" cy="284" r="3"/><circle cx="240" cy="258" r="3"/><circle cx="214" cy="236" r="2.4"/><circle cx="330" cy="300" r="2.4"/><circle cx="110" cy="330" r="2.4"/></g>`),
  plane: SV(`<path d="M30 330c90-10 120-130 200-150" stroke-dasharray="4 7"/><path d="M230 180l130-60-50 130-30-50z" fill="currentColor" fill-opacity=".1"/><path d="M360 120L260 200M280 220l20 44 14-62"/><circle cx="30" cy="330" r="5"/>`),
};

/* ── animated airport: a plane lands, another takes off, a third cruises past ── */
function startFlight(canvas, fleet, isNight, onPlane) {
  const ctx = canvas.getContext('2d'); let W = 0, H = 0, dpr = 1, selected = fleet[0], visible = false, t0 = performance.now();
  const TAIL = { b747: '#e4572e', a380: '#6b4ce6', b777: '#1fa88a', b787: '#2f7be0', a350: '#e0558a' };
  const SIZE = { a380: 7.4, b747: 6.6, b777: 6.4, b787: 6, a350: 6.1 };
  const geom = (a) => {
    const L = a.length_m, D = SIZE[a.key] || 6.2, big = a.key === 'a380', H_ = D * (big ? 1.2 : 1), top = big ? -D * 0.2 : 0, fh = D * 1.75;
    const body = `M0 ${H_ * .62} C0 ${H_ * .16} ${D * .5} ${top} ${D * 1.1} ${top} L${L * .72} ${top} C${L * .86} ${top} ${L * .94} ${top - D * .25} ${L} ${top - D * .55} L${L} ${top - D * .15} C${L * .97} ${H_ * .35} ${L * .9} ${H_ * .8} ${L * .74} ${H_} L${L * .18} ${H_} C${D * .5} ${H_} 0 ${H_ * .92} 0 ${H_ * .62}Z`;
    return { L, D, H: H_, top, fh, key: a.key, eng: a.engines, body: new Path2D(body),
      tail: new Path2D(`M${L * .8} ${top} L${L * .89} ${-fh} L${L * .955} ${-fh} L${L * .975} ${top - D * .2}Z`),
      hump: a.key === 'b747' ? new Path2D(`M${L * .06} ${top} C${L * .08} ${-D * .45} ${L * .15} ${-D * .45} ${L * .21} ${-D * .08} L${L * .23} ${top}Z`) : null,
      wing: new Path2D(`M${L * .4} ${H_ * .78} L${L * .62} ${H_ * .78} L${L * .53} ${H_ * 1.0} L${L * .42} ${H_ * 1.0}Z`) };
  };
  const cache = {}; const G = (a) => cache[a.key] || (cache[a.key] = geom(a));
  // draws a plane facing LEFT (nose at x=0); flip=true mirrors it to face right
  function plane(a, x, y, sc, pitch, flip, gear, night, strobe) {
    const g = G(a); ctx.save(); ctx.translate(x, y); if (flip) ctx.scale(-1, 1); ctx.rotate(pitch); ctx.scale(sc, sc); ctx.translate(-g.L * 0.5, -(g.H + 3.2 * gear));
    const ink = night ? '#dfe5f5' : '#f6f2ee', line = night ? 'rgba(10,16,38,.9)' : '#14232e';
    ctx.lineWidth = 0.5; ctx.strokeStyle = line;
    ctx.fillStyle = TAIL[a.key] || '#888'; ctx.fill(g.tail);
    if (g.hump) { ctx.fillStyle = ink; ctx.fill(g.hump); ctx.stroke(g.hump); }
    ctx.fillStyle = ink; ctx.fill(g.body); ctx.stroke(g.body);
    ctx.fillStyle = '#c4cad6'; ctx.fill(g.wing); ctx.stroke(g.wing);
    ctx.fillStyle = '#9aa3b2'; const ex = g.eng === 4 ? [.36, .45] : [.4]; ex.forEach(e => { ctx.beginPath(); ctx.ellipse(g.L * e, g.H + g.D * .22, g.D * .5, g.D * .24, 0, 0, 7); ctx.fill(); ctx.stroke(); });
    ctx.strokeStyle = '#6b7a99'; ctx.lineWidth = 0.55; ctx.setLineDash([0.9, 1.1]); ctx.beginPath(); ctx.moveTo(g.D * 1.6, g.H * .3); ctx.lineTo(g.L * .78, g.H * .3); ctx.stroke(); ctx.setLineDash([]);
    if (gear) { ctx.strokeStyle = '#2a2f38'; ctx.lineWidth = 0.7; ctx.fillStyle = '#23282f'; for (const gx of [.2, .5]) { ctx.beginPath(); ctx.moveTo(g.L * gx, g.H); ctx.lineTo(g.L * gx, g.H + 2.6 * gear); ctx.stroke(); ctx.beginPath(); ctx.arc(g.L * gx, g.H + 3 * gear, 0.7, 0, 7); ctx.fill(); } }
    if (night) { ctx.fillStyle = Math.sin(performance.now() / 120) > 0.7 ? '#fff' : '#ff4a4a'; ctx.beginPath(); ctx.arc(g.L * .93, g.top - g.fh, 0.8, 0, 7); ctx.fill(); ctx.fillStyle = '#4dff9a'; ctx.beginPath(); ctx.arc(g.L * .46, g.H * 1.0, 0.7, 0, 7); ctx.fill(); }
    ctx.restore();
  }
  const clamp01 = v => Math.max(0, Math.min(1, v)), ease = t => t * t * (3 - 2 * t), eo = t => 1 - (1 - t) * (1 - t), ei = t => t * t;
  // astronomical backdrop: deep-space sky, milky-way band, ringed planet, moon, shooting stars; runway below
  let stars = [];
  function makeStars() { stars = []; for (let i = 0; i < 140; i++) stars.push({ x: Math.random(), y: Math.random() * 0.78, r: Math.random() * 1.3 + 0.3, p: Math.random() * 6 }); }
  function bg(night, tt) {
    const gy = H * 0.8;
    const sky = ctx.createLinearGradient(0, 0, 0, gy); sky.addColorStop(0, '#04071a'); sky.addColorStop(0.6, '#0e1b45'); sky.addColorStop(1, '#2a2f66'); ctx.fillStyle = sky; ctx.fillRect(0, 0, W, H);
    // milky way
    ctx.save(); ctx.translate(W * 0.5, gy * 0.45); ctx.rotate(-0.35); const mw = ctx.createLinearGradient(0, -H * 0.3, 0, H * 0.3); mw.addColorStop(0, 'rgba(160,170,255,0)'); mw.addColorStop(0.5, 'rgba(190,180,255,.16)'); mw.addColorStop(1, 'rgba(160,170,255,0)'); ctx.fillStyle = mw; ctx.fillRect(-W, -H * 0.3, W * 2, H * 0.6); ctx.restore();
    stars.forEach(s => { ctx.globalAlpha = 0.45 + 0.55 * Math.abs(Math.sin(tt * 0.8 + s.p)); ctx.fillStyle = '#fff'; ctx.beginPath(); ctx.arc(s.x * W, s.y * H, s.r, 0, 7); ctx.fill(); }); ctx.globalAlpha = 1;
    // ringed planet
    const px = W * 0.2, py = H * 0.27, pr = Math.min(W, H) * 0.1;
    const pg = ctx.createRadialGradient(px - pr * 0.4, py - pr * 0.4, pr * 0.1, px, py, pr); pg.addColorStop(0, '#ffd9a0'); pg.addColorStop(1, '#9a4f2a');
    ctx.save(); ctx.strokeStyle = 'rgba(255,214,160,.55)'; ctx.lineWidth = 3; ctx.beginPath(); ctx.ellipse(px, py, pr * 1.9, pr * 0.4, -0.3, Math.PI, 0); ctx.stroke(); ctx.restore();
    ctx.fillStyle = pg; ctx.beginPath(); ctx.arc(px, py, pr, 0, 7); ctx.fill();
    ctx.save(); ctx.strokeStyle = 'rgba(255,214,160,.8)'; ctx.lineWidth = 3; ctx.beginPath(); ctx.ellipse(px, py, pr * 1.9, pr * 0.4, -0.3, 0, Math.PI); ctx.stroke(); ctx.restore();
    // moon with craters
    const mx = W * 0.82, my = H * 0.2, mr = Math.min(W, H) * 0.065;
    const mg = ctx.createRadialGradient(mx - mr * 0.3, my - mr * 0.3, mr * 0.1, mx, my, mr); mg.addColorStop(0, '#fffbea'); mg.addColorStop(1, '#bfc3d6'); ctx.fillStyle = mg; ctx.beginPath(); ctx.arc(mx, my, mr, 0, 7); ctx.fill();
    ctx.fillStyle = 'rgba(120,125,150,.35)'; [[-.3, -.1, .22], [.25, .2, .16], [.1, -.35, .12]].forEach(([a, b, r]) => { ctx.beginPath(); ctx.arc(mx + a * mr, my + b * mr, r * mr, 0, 7); ctx.fill(); });
    // orbit arc + satellite
    ctx.strokeStyle = 'rgba(160,190,255,.22)'; ctx.setLineDash([3, 6]); ctx.beginPath(); ctx.ellipse(W * 0.5, gy + H * 0.55, W * 0.55, H * 0.95, 0, Math.PI * 1.1, Math.PI * 1.9); ctx.stroke(); ctx.setLineDash([]);
    const sa = Math.PI * 1.1 + ((tt * 0.02) % 1) * Math.PI * 0.8; ctx.fillStyle = '#cfe0ff'; ctx.beginPath(); ctx.arc(W * 0.5 + Math.cos(sa) * W * 0.55, gy + H * 0.55 + Math.sin(sa) * H * 0.95, 2.2, 0, 7); ctx.fill();
    // shooting star
    { const u = (tt % 9) / 9; if (u < 0.12) { const k = u / 0.12, x = W * (0.55 + 0.3 * k), y = H * (0.05 + 0.25 * k); const g = ctx.createLinearGradient(x, y, x - 70, y - 28); g.addColorStop(0, 'rgba(255,255,255,.9)'); g.addColorStop(1, 'rgba(255,255,255,0)'); ctx.strokeStyle = g; ctx.lineWidth = 1.6; ctx.beginPath(); ctx.moveTo(x, y); ctx.lineTo(x - 70, y - 28); ctx.stroke(); } }
    // horizon silhouette
    ctx.fillStyle = '#0a1230'; ctx.beginPath(); ctx.moveTo(0, gy);
    for (let x = 0; x <= W; x += 20) ctx.lineTo(x, gy - H * (0.05 + 0.04 * Math.sin(x * 0.008 + 1) + 0.025 * Math.sin(x * 0.021))); ctx.lineTo(W, gy); ctx.fill();
    // tower
    const tx = W * 0.8; ctx.fillStyle = '#18224a'; ctx.fillRect(tx - 5, gy - H * 0.22, 10, H * 0.22); ctx.fillStyle = '#26345c'; ctx.fillRect(tx - 17, gy - H * 0.26, 34, 14); ctx.fillStyle = '#ffd9a0'; ctx.fillRect(tx - 14, gy - H * 0.25, 28, 8);
    ctx.fillStyle = Math.sin(tt * 3) > 0 ? '#ff4a4a' : '#802020'; ctx.beginPath(); ctx.arc(tx, gy - H * 0.275, 2.4, 0, 7); ctx.fill();
    // runway
    ctx.fillStyle = '#0b1020'; ctx.fillRect(0, gy, W, H - gy); ctx.fillStyle = '#0e1424'; ctx.fillRect(0, gy + 2, W, H * 0.085);
    ctx.fillStyle = '#9aa6c8'; for (let x = 10; x < W; x += 60) ctx.fillRect(x, gy + 2 + H * 0.04, 30, 2);
    for (let x = 6; x < W; x += 36) { ctx.fillStyle = '#ffe3a8'; ctx.beginPath(); ctx.arc(x, gy + 2, 2.2, 0, 7); ctx.fill(); ctx.fillStyle = 'rgba(255,227,168,.18)'; ctx.beginPath(); ctx.arc(x, gy + 2, 7, 0, 7); ctx.fill(); }
    for (let i = 0; i < 8; i++) { const on = Math.floor(tt * 8) % 8 === 7 - i; ctx.fillStyle = on ? '#fff' : 'rgba(255,255,255,.25)'; ctx.beginPath(); ctx.arc(W * 0.7 + i * 26, gy + 2, 2, 0, 7); ctx.fill(); }
  }
  function frame(now) {
    if (!visible) return;
    const ft = new URLSearchParams(location.search).get('ft'), tt = ft !== null ? +ft : (now - t0) / 1000, night = true, gy = H * 0.8, ground = gy + 2 + H * 0.02;
    ctx.setTransform(dpr, 0, 0, dpr, 0, 0); ctx.clearRect(0, 0, W, H); bg(night, tt);
    const sc = W * 0.0036 * (W < 600 ? 1.5 : 1), cyc = 24, p = tt % cyc, ci = Math.floor(tt / cyc); selected = fleet[ci % fleet.length]; if (ci !== lastCi) { lastCi = ci; onPlane && onPlane(selected); }
    // cruise flyover with contrail
    { const u = ((tt % 17) / 17), cx = W * (1.2 - u * 1.5), cy = H * 0.14 + Math.sin(u * 3) * 4, other = fleet[(fleet.indexOf(selected) + 2) % fleet.length];
      const grd = ctx.createLinearGradient(cx, 0, cx + W * 0.7, 0); grd.addColorStop(0, night ? 'rgba(220,230,255,.7)' : 'rgba(255,255,255,.95)'); grd.addColorStop(1, 'rgba(255,255,255,0)');
      ctx.strokeStyle = grd; ctx.lineWidth = 2.4; ctx.beginPath(); ctx.moveTo(cx + 30 * sc * 0.5, cy - 1); ctx.lineTo(cx + W * 0.7, cy - 1); ctx.stroke();
      ctx.lineWidth = 1.4; ctx.beginPath(); ctx.moveTo(cx + 30 * sc * 0.5, cy + 3); ctx.lineTo(cx + W * 0.7, cy + 3); ctx.stroke();
      plane(other, cx, cy, sc * 0.42, 0, false, false, night); }
    // landing (right → left): glide down the slope, flare, touch down, brake. Nose-up = positive pitch.
    if (p < 11) { const u = p / 11; let x, alt, pitch;
      if (u < 0.5) { const k = u / 0.5; x = lerp(W * 1.15, W * 0.62, k); alt = H * 0.34 * Math.pow(1 - k, 1.1); pitch = lerp(-0.05, 0.1, ease(clamp01((k - 0.8) / 0.2))); }
      else { const k = (u - 0.5) / 0.5; x = lerp(W * 0.62, -W * 0.25, eo(k)); alt = 0; pitch = 0.1 * Math.max(0, 1 - k * 6); }
      plane(selected, x, ground - alt, sc, pitch, false, 1, night); }
    // take-off (left → right): accelerate, rotate, lift off, retract gear and climb
    if (p > 11.5 && p < 22.5) { const u = (p - 11.5) / 11, a = fleet[(fleet.indexOf(selected) + 1) % fleet.length]; let x, alt, pitch, gear = 1;
      if (u < 0.55) { const k = u / 0.55; x = lerp(-W * 0.2, W * 0.62, ei(k)); alt = 0; pitch = 0.22 * ease(clamp01((k - 0.8) / 0.2)); }
      else { const k = (u - 0.55) / 0.45; x = lerp(W * 0.62, W * 1.25, k); alt = H * 0.4 * Math.pow(k, 1.2); pitch = 0.22; gear = 1 - ease(clamp01((k - 0.12) / 0.25)); }
      plane(a, x, ground - alt, sc, pitch, true, gear, night); }
    requestAnimationFrame(frame);
  }
  let lastCi = -1;
  const lerp = (a, b, k) => a + (b - a) * k;
  function size() { const r = canvas.parentElement.getBoundingClientRect(); dpr = Math.min(devicePixelRatio || 1, 2); W = r.width; H = r.height; canvas.width = W * dpr; canvas.height = H * dpr; }
  size(); makeStars(); addEventListener('resize', () => { size(); makeStars(); });
  new IntersectionObserver(es => { const v = es[0].isIntersecting; if (v && !visible) { visible = true; requestAnimationFrame(frame); } else if (!v) visible = false; }).observe(canvas);
  return {};
}

async function boot() {
  let data;
  try {
    const r = await fetch('content.json', { cache: 'no-cache' });
    if (!r.ok) throw new Error(r.status);
    data = await r.json();
  } catch (e) {
    $('#loader').innerHTML = '<p>Could not load content.json. Run the site from a web server (see README).</p>';
    throw e;
  }
  start(data);
}

function start(D) {
  const S = D.settings;
  const secs = D.sections.filter(s => s.visible).sort((a, b) => a.order - b.order);

  // ── head, accents ───────────────────────────────────────
  document.title = `${S.name} · ${S.role}`;
  $('meta[name=description]').content = S.meta_description || '';
  $('#brandName').textContent = S.name;
  const on = (h) => lum(h) > 0.55 ? '#1a1204' : '#ffffff';
  $('#accentStyle').textContent =
    `html[data-theme='day']{--accent:${S.accent_day};--on-accent:${on(S.accent_day)}}` +
    `html[data-theme='night']{--accent:${S.accent_night};--on-accent:${on(S.accent_night)}}`;

  // ── section builders ────────────────────────────────────
  const epoch = s => s.epoch ? `<p class="epoch">${esc(s.epoch)}</p>` : '';
  const head = s => `${epoch(s)}${s.kicker ? `<p class="kicker">${esc(s.kicker)}</p>` : ''}<h2>${inline(s.title, true)}</h2>`;
  const tail = s => `${s.muted ? `<p class="muted">${inline(s.muted)}</p>` : ''}${s.link_url ? `<a class="link-arrow" href="${esc(s.link_url)}" target="_blank" rel="noopener">${esc(s.link_label || s.link_url)} <span>→</span></a>` : ''}`;
  const minis = (arr, cls = 'mini') => (arr || []).map(i => `<div class="${cls}"><h4>${esc(i.title)}</h4>${i.description ? `<p>${esc(i.description)}</p>` : ''}</div>`).join('');
  const CI = D.company_items || {};

  const B = {
    hero: s => `<div class="wrap">
        ${epoch(s)}<p class="eyebrow reveal"><span class="dot"></span> ${esc(s.kicker)}</p>
        <h1 class="reveal d1">${inline(s.title, true)}</h1>
        <p class="lede reveal d2">${inline(s.body)}</p>
        <div class="cta reveal d3"><a class="btn primary" href="#projects">Explore the work</a><a class="btn ghost" href="#contact">Say hello</a></div>
        <div class="hint reveal d4"><span class="mouse"></span> Scroll · the sun and moon toggle is top-right</div>
      </div>`,

    about: s => card(`${head(s)}${paras(s.body)}
        <div class="stats">${D.stats.filter(x => x.visible).map(x => `<div><b data-count="${x.value}" data-dec="${x.decimals}" data-suf="${esc(x.suffix)}">0</b><span>${esc(x.label)}</span></div>`).join('')}</div>
        <div class="skills">${D.skills.map(g => `<div class="skill-row"><h4>${esc(g.group)}</h4><div class="tags">${g.items.map(i => `<span>${esc(i)}</span>`).join('')}</div></div>`).join('')}</div>${tail(s)}`),

    energxiq: s => card(`${head(s)}${paras(s.body)}
        <div class="model reveal"><canvas id="solar" aria-label="3D model of a solar tracker farm"></canvas>${S.show_telemetry ? `<div class="telemetry"><div class="tm-head"><span class="dot"></span> Tracker telemetry <i>simulated</i></div>
        <div class="tm-row"><span>Mode</span><b id="tmMode">Tracking</b></div><div class="tm-row"><span>Panel tilt</span><b id="tmAngle">0.0°</b></div><div class="tm-row"><span>Irradiance</span><b id="tmIrr">0 W/m²</b></div><div class="tm-row"><span>Wind</span><b id="tmWind">0 m/s</b></div><div class="tm-row"><span>Hydrogen</span><b id="tmH2">0 kg/h</b></div><div class="tm-row"><span>EV charging</span><b id="tmEv">0 cars</b></div></div>` : ''}<span class="cap">Miniature of a connected plant · solar, wind, hydrogen and EV charging on one grid</span><div class="legend"><span style="--c:#ffb42a">Solar trackers</span><span style="--c:#7fe9ff">Wind</span><span style="--c:#4da3ff">Hydrogen</span><span style="--c:#4dff9a">EV charging</span><span style="--c:#5ff0d2">Control &amp; data</span></div></div>
        <div class="grid2">${minis(CI.energxiq?.capability)}</div>
        <h3 class="sub">Platform modules I built &amp; shipped</h3>
        <div class="chips-grid">${minis(CI.energxiq?.module)}</div>${tail(s)}`, 'wide'),

    altimis: s => card(`${head(s)}${paras(s.body)}
        <div class="grid2">${minis(CI.altimis?.service)}</div>
        <h3 class="sub">Products in progress</h3>
        <div class="products">${(CI.altimis?.product || []).map(i => `<div class="mini"><span class="st">${esc(i.status)}</span><h4>${esc(i.title)}</h4><p>${esc(i.description)}</p></div>`).join('')}</div>
        <div class="tags" id="focusTags">${(CI.altimis?.focus || []).map(i => `<span>${esc(i.title)}</span>`).join('')}</div>${tail(s)}`),

    experience: s => card(`${head(s)}${paras(s.body)}<ol class="timeline">${D.timeline.filter(t => t.visible).map(t =>
        `<li><span class="when">${esc(t.when)}</span><h3>${esc(t.title)}</h3><div class="org">${esc(t.org)}</div><ul>${t.points.map(p => `<li>${esc(p)}</li>`).join('')}</ul></li>`).join('')}</ol>${tail(s)}`, 'wide'),

    projects: s => `<div class="wrap reveal">${epoch(s)}<p class="kicker">${esc(s.kicker)}</p><h2>${inline(s.title, true)}</h2><p class="intro">${inline(s.body)}</p>
        <div class="filters" id="filters" role="tablist" aria-label="Filter projects"></div><div class="project-grid" id="projectGrid"></div></div>`,

    research: s => card(`${head(s)}${metrics(s.metrics)}${paras(s.body)}${tail(s)}`),

    aviation: s => card(`${head(s)}${paras(s.body)}<div class="flight reveal"><canvas id="flight" aria-label="Animated aircraft landing and taking off"></canvas></div><div class="spec" id="spec"></div>${tail(s)}`),

    trek: s => card(`${head(s)}${paras(s.body)}${tail(s)}`),
    food: s => card(`${head(s)}${paras(s.body)}${tail(s)}`),

    contact: s => `<div class="wrap">${card(`${head(s)}${paras(s.body)}<div class="cta center">
        <a class="btn primary" href="mailto:${esc(S.email)}">Email me</a>
        ${S.github ? `<a class="btn ghost" href="${esc(S.github)}" target="_blank" rel="noopener">GitHub</a>` : ''}
        ${S.linkedin ? `<a class="btn ghost" href="${esc(S.linkedin)}" target="_blank" rel="noopener">LinkedIn</a>` : ''}</div>
        <p class="foot-note">© ${new Date().getFullYear()} ${esc(S.name)} · ${esc(S.location)}${S.footer_note ? ' · ' + esc(S.footer_note) : ''}</p>`, 'center', true)}</div>`,
  };
  function card(inner, cls = '', bare) { const c = `<div class="card reveal ${cls}">${inner}</div>`; return bare ? c : `<div class="wrap">${c}</div>`; }
  function metrics(m) {
    const rows = (m || '').split('\n').map(l => l.split('|')).filter(r => r[0]?.trim());
    return rows.length ? `<div class="stats metrics">${rows.map(([v, l]) => `<div><b>${esc(v.trim())}</b><span>${esc((l || '').trim())}</span></div>`).join('')}</div>` : '';
  }

  // ── build DOM ───────────────────────────────────────────
  const main = $('#main');
  let side = 0;
  secs.forEach(s => {
    if (!B[s.key]) return;
    const special = ['hero', 'projects', 'contact'].includes(s.key);
    const dir = special ? '' : (side++ % 2 === 0 ? 'right' : 'left');
    const sec = el('section', `panel ${s.key} ${dir}`, B[s.key](s));
    sec.id = s.key; sec.dataset.label = s.nav_label || s.key;
    main.append(sec);
  });
  const sections = [...document.querySelectorAll('.panel')];
  const DECOR_FOR = { about: 'orion', energxiq: 'solar', altimis: 'net', research: 'dipper', aviation: 'routes', trek: 'peaks', food: 'food', contact: 'plane' };
  sections.forEach(sec => { const k = DECOR_FOR[sec.id]; if (k && DECOR[k]) sec.insertAdjacentHTML('afterbegin', `<div class="decor decor-${k}" aria-hidden="true">${DECOR[k]}</div>`); });

  // nav (grouped) + rail
  const groups = [['about', 'About', ['about']], ['energxiq', 'Companies', ['energxiq', 'altimis']], ['experience', 'Experience', ['experience']],
    ['projects', 'Projects', ['projects', 'research']], ['aviation', 'Beyond code', ['aviation', 'trek', 'food']], ['contact', 'Contact', ['contact']]];
  const navMap = {};
  groups.forEach(([target, label, keys]) => {
    const first = keys.find(k => sections.some(x => x.id === k)); if (!first) return;
    const a = el('a', '', esc(label)); a.href = '#' + first; $('#navLinks').append(a);
    keys.forEach(k => navMap[k] = a);
  });

  // little animated pipeline on each project card
  const flowHTML = (steps) => !steps || steps.length < 2 ? '' :
    `<div class="flow" aria-hidden="true">${steps.map((t, i) => `${i ? '<i class="ln" style="--i:' + i + '"></i>' : ''}<span class="nd" style="--i:${i}">${esc(t)}</span>`).join('')}</div>`;

  // ── projects ────────────────────────────────────────────
  const grid = $('#projectGrid');
  const dlg = $('#caseDlg');
  if (grid) {
    const projects = D.projects.filter(p => p.visible).sort((a, b) => a.order - b.order);
    projects.forEach(p => {
      const host = (u) => { try { return new URL(u).hostname.replace(/^www\./, ''); } catch { return 'link'; } };
      const acts = [];
      if (p.case) acts.push('<button type="button" class="go case-btn">Read case study</button>');
      if (p.site_url) acts.push(`<a class="go" href="${esc(p.site_url)}" target="_blank" rel="noopener">${esc(host(p.site_url))} →</a>`);
      const whole = p.repo_url && !p.case && !p.site_url;
      const c = el(whole ? 'a' : 'div', 'pcard' + (p.featured ? ' feat' : ''),
        `<span class="org">${esc(p.org)}</span><h3>${esc(p.name)}</h3>${flowHTML(p.flow)}<p>${esc(p.description)}</p>
         <div class="tags">${p.tags.map(t => `<span>${esc(t)}</span>`).join('')}</div>
         <div class="foot"><span>${p.repo_url ? 'Public repo' : 'Private · case study'}</span><span class="acts">${p.repo_url && !whole ? `<a class="go" href="${esc(p.repo_url)}" target="_blank" rel="noopener">Code →</a>` : whole ? '<span class="go">View code →</span>' : ''}${acts.join('')}</span></div>`);
      if (whole) { c.href = p.repo_url; c.target = '_blank'; c.rel = 'noopener'; }
      if (p.case) c.querySelector('.case-btn').addEventListener('click', () => openCase(p));
      c.dataset.cat = p.categories.join(' ');
      grid.append(c);
    });
    const fEl = $('#filters');
    const used = new Set(projects.flatMap(p => p.categories));
    [{ slug: 'all', label: 'All' }, ...D.categories.filter(c => used.has(c.slug))].forEach((c, i) => {
      const b = el('button', i === 0 ? 'on' : '', esc(c.label)); b.type = 'button';
      b.addEventListener('click', () => {
        fEl.querySelectorAll('button').forEach(x => x.classList.toggle('on', x === b));
        grid.querySelectorAll('.pcard').forEach(card => card.classList.toggle('hide', c.slug !== 'all' && !card.dataset.cat.split(' ').includes(c.slug)));
        measure();
      });
      fEl.append(b);
    });
  }
  function openCase(p) {
    const k = p.case;
    $('#caseBody').innerHTML = `<p class="kicker">${esc(p.org)}</p><h2>${esc(p.name)}</h2><p class="lead">${esc(k.summary)}</p>
      ${k.sections.map(x => `<h3 class="sub">${esc(x.heading)}</h3><p>${esc(x.text)}</p>`).join('')}
      <div class="tags">${k.stack.map(t => `<span>${esc(t)}</span>`).join('')}</div>
      ${p.site_url ? `<a class="link-arrow" href="${esc(p.site_url)}" target="_blank" rel="noopener">See it on ${esc(new URL(p.site_url).hostname.replace(/^www\./, ''))} <span>→</span></a>` : ''}
      <p class="note">Source code is private; this write-up describes the design only.</p>`;
    dlg.showModal();
  }
  dlg.addEventListener('click', e => { if (e.target === dlg || e.target.closest('.dlg-x')) dlg.close(); });

  // ── solar model (only the energy section has a canvas) ──
  const noWorld = { setNight() {}, setActive() {}, start() {} };
  let world = noWorld;
  const solar = $('#solar');
  if (solar) {
    try { world = createWorld(solar, { onFrame: updateTelemetry }); new IntersectionObserver(es => world.setActive(es[0].isIntersecting)).observe(solar); }
    catch (err) { console.warn('WebGL unavailable', err); solar.closest('.model')?.remove(); world = noWorld; }
  }

  // aircraft: animated landing / take-off / fly-past scene (no static bodies)
  const fleet = D.fleet.filter(a => a.visible).sort((a, b) => a.order - b.order);
  const flightEl = $('#flight');
  if (flightEl && fleet.length) {
    const show = (a) => {
      $('#spec').innerHTML = `<div><span class="maker">${esc(a.maker)}</span><h4>${esc(a.name)}</h4><p>${esc(a.note)}</p></div>
        <dl><div><dt>Length</dt><dd>${a.length_m} m</dd></div><div><dt>Wingspan</dt><dd>${a.span_m} m</dd></div><div><dt>Engines</dt><dd>${a.engines}</dd></div></dl>`;
    };
    show(fleet[0]);
    startFlight(flightEl, fleet, () => true, show);
  }

  // theme
  const html = document.documentElement, toggle = $('#themeToggle');
  const stored = localStorage.getItem('theme');
  const pref = params.get('theme') || (S.default_theme !== 'auto' ? S.default_theme : stored) ;
  let night = pref ? pref === 'night' : matchMedia('(prefers-color-scheme: dark)').matches;
  function applyTheme(n, instant) {
    night = n; html.dataset.theme = n ? 'night' : 'day';
    toggle.setAttribute('aria-pressed', String(n));
    $('meta[name=theme-color]').content = n ? '#060a1a' : '#fde3c6';
    world.setNight(n, instant);
  }
  applyTheme(night, true);
  toggle.addEventListener('click', () => { applyTheme(!night); localStorage.setItem('theme', night ? 'night' : 'day'); });
  addEventListener('keydown', e => { if ((e.key === 't' || e.key === 'T') && !e.metaKey && !e.ctrlKey) toggle.click(); });

  // telemetry
  const tmA = $('#tmAngle'), tmI = $('#tmIrr'), tmM = $('#tmMode'); let tmT = 0;
  function updateTelemetry(r) {
    if (!tmA) return;
    const now = performance.now(); if (now - tmT < 120) return; tmT = now;
    tmA.textContent = (r.angle >= 0 ? '+' : '') + r.angle.toFixed(1) + '°';
    tmI.textContent = r.irradiance + ' W/m²';
    tmM.textContent = r.irradiance > 20 ? 'Tracking sun' : 'Night stow';
    $('#tmWind').textContent = r.wind + ' m/s'; $('#tmH2').textContent = r.h2 + ' kg/h'; $('#tmEv').textContent = r.ev + ' cars';
  }

  // ── scroll → sun / moon position, nav highlight ─────────
  const dbg = params.get('p');
  const cosmos = createCosmos($('#cosmos'));
  let centers = [], active = -1;
  function measure() { centers = sections.map(s => s.offsetTop); }
  function onScroll() {
    const max = Math.max(1, document.documentElement.scrollHeight - innerHeight), p = clamp01(scrollY / max);
    cosmos.setProgress(params.get('cp') !== null ? +params.get('cp') : p);
    let idx = 0; centers.forEach((c, i) => { if (scrollY + innerHeight * 0.4 >= c) idx = i; });
    if (idx !== active) {
      active = idx;
      const a = navMap[sections[idx].id];
      document.querySelectorAll('.links a').forEach(x => x.classList.toggle('on', x === a));
    }
  }
  const clamp01 = v => Math.max(0, Math.min(1, v)), ease = t => t * t * (3 - 2 * t);
  addEventListener('scroll', onScroll, { passive: true });
  addEventListener('resize', () => { measure(); onScroll(); });

  // stars
  (function stars() {
    const c = $('#stars'), g = c.getContext('2d');
    const draw = () => { c.width = innerWidth; c.height = innerHeight; g.clearRect(0, 0, c.width, c.height); for (let i = 0; i < 220; i++) { const r = Math.random(); g.globalAlpha = 0.25 + r * 0.7; g.fillStyle = r > .85 ? '#ffe8c0' : '#fff'; g.beginPath(); g.arc(Math.random() * c.width, Math.random() * c.height * 0.85, 0.4 + r * 1.3, 0, 7); g.fill(); } };
    draw(); let t; addEventListener('resize', () => { clearTimeout(t); t = setTimeout(draw, 200); });
  })();

  const io = new IntersectionObserver(es => es.forEach(e => {
    if (!e.isIntersecting) return;
    e.target.classList.add('in'); io.unobserve(e.target);
    e.target.querySelectorAll('[data-count]').forEach(countUp);
  }), { threshold: 0.15 });
  document.querySelectorAll('.reveal').forEach(n => io.observe(n));
  function countUp(n) {
    const to = parseFloat(n.dataset.count), dec = +n.dataset.dec, suf = n.dataset.suf, t0 = performance.now(), Dur = 1600;
    const fmt = v => (dec ? v.toFixed(dec) : Math.round(v).toLocaleString('en-US')) + suf;
    (function step(t) { const k = Math.min((t - t0) / Dur, 1); n.textContent = fmt(to * (1 - Math.pow(1 - k, 3))); if (k < 1) requestAnimationFrame(step); })(t0);
  }

  measure();
  if (dbg !== null) {                         // ?p=3.5&only=about&theme=night → QA helper
    const only = params.get('only');
    if (only) sections.forEach(x => { if (x.id !== only) x.hidden = true; });
    document.querySelectorAll('.reveal').forEach(n => { n.classList.add('in'); n.querySelectorAll('[data-count]').forEach(countUp); });
    $('#loader').remove(); scrollTo(0, 0);
  } else onScroll();
  world.start();
  document.fonts?.ready.finally(() => { measure(); onScroll(); });
  requestAnimationFrame(() => requestAnimationFrame(() => setTimeout(() => $('#loader')?.classList.add('done'), 400)));
  if (location.hash && dbg === null) setTimeout(() => $(location.hash)?.scrollIntoView(), 60);
}

boot();
