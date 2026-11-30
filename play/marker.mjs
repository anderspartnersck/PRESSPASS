// PRESS PASS — PLAY: the heavy 2D MARKER look (Joe 1130: 2D mimicking 3D, almost marker-drawn). Paper, ink washes,
// doubled wobbly marker strokes, hatching, ONE red (the car). Fake 3D the old way: cities are blocks with a lit front
// face and a lifted roof, and everything throws a shadow to the south-east. The road atlas is drawn ONCE to an
// offscreen canvas from the engine's MAP (perf budget); tokens are drawn per frame.
export function makeRng(seed) { let t = seed >>> 0; return () => { t = (t + 0x6D2B79F5) | 0; let r = Math.imul(t ^ (t >>> 15), t | 1); r ^= r + Math.imul(r ^ (r >>> 7), r | 61); return ((r ^ (r >>> 14)) >>> 0) / 4294967296; }; }
export const INK = "#16121a", PAPER = "#ebe2d0", RED = "#c0281f", AMBER = "#d8a24a", SNOW = "#9fb6c8", DUSK = "#2a2238";
export const FONT = '"Marker Felt","Chalkboard SE",cursive';

export function pen(x, seed = 1) {
  const R = makeRng(seed), J = (v, a = 1.1) => v + (R() - .5) * 2 * a;
  const P = {
    R, J,
    line(pts, w, col = INK, alpha = .92, j = 1.0) {                 // a marker stroke: two wobbly passes
      for (let pass = 0; pass < 2; pass++) {
        x.beginPath(); pts.forEach(([a, b], i) => { const X = J(a, j), Y = J(b, j); i ? x.lineTo(X, Y) : x.moveTo(X, Y); });
        x.strokeStyle = col; x.globalAlpha = alpha * (pass ? .5 : 1); x.lineWidth = w * (pass ? .55 : 1); x.lineCap = "round"; x.lineJoin = "round"; x.stroke();
      } x.globalAlpha = 1;
    },
    rect(X, Y, w, h, lw, col) { P.line([[X, Y], [X + w, Y], [X + w, Y + h], [X, Y + h], [X, Y + .6]], lw, col); },
    wash(X, Y, w, h, col, j = 1.6, a = 1) { x.globalAlpha = a; x.fillStyle = col; x.beginPath(); x.moveTo(J(X, j), J(Y, j)); x.lineTo(J(X + w, j), J(Y, j)); x.lineTo(J(X + w, j), J(Y + h, j)); x.lineTo(J(X, j), J(Y + h, j)); x.closePath(); x.fill(); x.globalAlpha = 1; },
    hatch(X, Y, w, h, step, col = INK, lw = 1, slope = 1, a = .5) {
      x.save(); x.beginPath(); x.rect(X, Y, w, h); x.clip(); x.strokeStyle = col; x.lineWidth = lw; x.globalAlpha = a;
      for (let k = -h * Math.abs(slope); k < w + h; k += step) { x.beginPath(); x.moveTo(J(X + k, .7), J(Y + h, .7)); x.lineTo(J(X + k + h * slope, .7), J(Y, .7)); x.stroke(); }
      x.restore(); x.globalAlpha = 1;
    },
    shadow(X, Y, w, h, lift, sx = 7, sy = 5) { x.globalAlpha = .26; x.fillStyle = "#2a2030"; x.beginPath(); x.moveTo(X + w, Y - lift); x.lineTo(X + w + sx + lift * .5, Y - lift + sy); x.lineTo(X + w + sx + lift * .5, Y + h + sy); x.lineTo(X + sx, Y + h + sy); x.lineTo(X, Y + h); x.lineTo(X + w, Y + h); x.closePath(); x.fill(); x.globalAlpha = 1; },
    // a fake-3D block: shadow, lit front face, lifted roof
    block(X, Y, w, h, lift, roof = "#4a4252", face = "#bdb3a3") {
      P.shadow(X, Y, w, h, lift);
      P.wash(X, Y + h - lift, w, lift, face, .8); P.rect(X, Y + h - lift, w, lift, 2.2);
      for (let k = X + 4; k < X + w - 2; k += 6) P.wash(k, Y + h - lift * .75, 3, lift * .4, "#2a2430", .3);
      P.wash(X, Y - lift, w, h, roof, .8); P.hatch(X, Y - lift, w, h, 4, INK, 1, 1, .35); P.rect(X, Y - lift, w, h, 2.6);
    },
  };
  return P;
}

export function paper(x, W, H, seed = 3) {
  const R = makeRng(seed);
  x.fillStyle = PAPER; x.fillRect(0, 0, W, H);
  for (let i = 0; i < W * H / 110; i++) { x.fillStyle = R() < .5 ? "rgba(60,40,30,.06)" : "rgba(255,255,255,.10)"; x.fillRect(R() * W, R() * H, 1 + R() * 1.5, 1 + R() * 1.5); }
}

// the road atlas, drawn once. L = { W, H, px(node), py(node) }
export function renderAtlas(MAP, ROUTE_NAMES, BLACKOUT_ROUTE, L, scale = 2) {
  const { W, H, px, py } = L;
  const c = document.createElement("canvas"); c.width = W * scale; c.height = H * scale;
  const x = c.getContext("2d"); x.scale(scale, scale);
  paper(x, W, H, 11);
  const P = pen(x, 1130), N = MAP.N;
  // the route bands: the cold north is washed with snow hatching, the south with warm dust
  const band = (route, col, hcol) => {
    for (const [a, b] of MAP.E) { const A = N[a], B = N[b]; if (A.route !== route && B.route !== route) continue;
      x.strokeStyle = col; x.globalAlpha = .55; x.lineWidth = 34; x.lineCap = "round"; x.beginPath(); x.moveTo(px(A), py(A)); x.lineTo(px(B), py(B)); x.stroke(); x.globalAlpha = 1; }
  };
  band(BLACKOUT_ROUTE, "#cdd7de"); band("SOUTH", "#e3cfae");
  // the roads: doubled ink, a dashed centre line
  for (const [a, b] of MAP.E) { const A = N[a], B = N[b];
    P.line([[px(A), py(A)], [px(B), py(B)]], 5.5, INK, .9, .8);
    const d = Math.hypot(px(B) - px(A), py(B) - py(A)), n = Math.floor(d / 14);
    for (let i = 1; i < n; i += 2) { const t0 = i / n, t1 = (i + .5) / n; x.strokeStyle = "#efe6d6"; x.lineWidth = 1.4; x.beginPath(); x.moveTo(px(A) + (px(B) - px(A)) * t0, py(A) + (py(B) - py(A)) * t0); x.lineTo(px(A) + (px(B) - px(A)) * t1, py(A) + (py(B) - py(A)) * t1); x.stroke(); } }
  // road spaces: small marker discs; the named hazards get their mark
  for (const n of Object.values(N)) { if (n.city) continue; const X = px(n), Y = py(n);
    x.fillStyle = PAPER; x.beginPath(); x.arc(X, Y, 6, 0, 7); x.fill(); P.line([[X + 6, Y], ...Array.from({ length: 12 }, (_, i) => [X + Math.cos(i / 11 * 6.3) * 6, Y + Math.sin(i / 11 * 6.3) * 6])], 1.8);
    if (n.g === "^") P.line([[X - 4, Y + 2], [X, Y - 4], [X + 4, Y + 2]], 1.8, "#3c5a72");
    if (n.g === "#") { P.line([[X - 3, Y - 2], [X + 3, Y - 2]], 1.6); P.line([[X - 3, Y + 2], [X + 3, Y + 2]], 1.6); } }
  // the cities: fake-3D blocks, names on paper tags
  for (const n of Object.values(N)) { if (!n.city) continue; const X = px(n), Y = py(n);
    const north = n.route === BLACKOUT_ROUTE;
    P.block(X - 15, Y - 8, 30, 16, 10, north ? "#55606e" : n.route === "SOUTH" ? "#6a5848" : "#4a4252");
    x.font = `13px ${FONT}`; x.textAlign = "center"; const tw = x.measureText(n.name).width + 10;
    const ty = Y + 24; P.wash(X - tw / 2, ty - 12, tw, 16, "#f4ecdc", .8); P.rect(X - tw / 2, ty - 12, tw, 16, 1.2, "#5a5060");
    x.fillStyle = INK; x.fillText(n.name, X, ty); }
  // the route names, hand-lettered
  x.font = `bold 16px ${FONT}`; x.textAlign = "left"; x.fillStyle = "#3c5a72"; x.fillText(String(ROUTE_NAMES[BLACKOUT_ROUTE]).toUpperCase(), 18, 22);
  x.fillStyle = "#7a5a3a"; x.fillText(String(ROUTE_NAMES.SOUTH).toUpperCase(), 18, H - 12);
  return c;
}

// tokens (per frame, cheap)
export function car(x, X, Y, t) {
  const bob = Math.sin(t / 300) * 1.2;
  x.globalAlpha = .3; x.fillStyle = "#1a1220"; x.beginPath(); x.ellipse(X + 5, Y + 9, 16, 6, 0, 0, 7); x.fill(); x.globalAlpha = 1;
  x.save(); x.translate(X, Y - 6 + bob);
  x.fillStyle = RED; x.strokeStyle = INK; x.lineWidth = 2.4; x.beginPath(); x.roundRect(-15, -5, 30, 11, 4); x.fill(); x.stroke();
  x.fillStyle = "#e9a59e"; x.beginPath(); x.roundRect(-7, -10, 14, 7, 3); x.fill(); x.stroke();
  x.fillStyle = INK; x.beginPath(); x.arc(-8, 6, 3.2, 0, 7); x.arc(8, 6, 3.2, 0, 7); x.fill(); x.restore();
}
export function badge(x, X, Y, label, moss) {
  x.globalAlpha = .28; x.fillStyle = "#1a1220"; x.beginPath(); x.ellipse(X + 4, Y + 8, 11, 4, 0, 0, 7); x.fill(); x.globalAlpha = 1;
  x.strokeStyle = INK; x.lineWidth = 2.2;
  if (moss) { x.fillStyle = "#7fa6c9"; x.beginPath(); for (let i = 0; i < 10; i++) { const a = -Math.PI / 2 + i * Math.PI / 5, r = i % 2 ? 5 : 11; x.lineTo(X + Math.cos(a) * r, Y + Math.sin(a) * r); } x.closePath(); x.fill(); x.stroke(); }
  else { x.fillStyle = "#9a96a2"; x.beginPath(); x.roundRect(X - 9, Y - 9, 18, 18, 3); x.fill(); x.stroke(); x.fillStyle = PAPER; x.beginPath(); x.ellipse(X, Y, 6, 3.5, 0, 0, 7); x.fill(); x.fillStyle = INK; x.beginPath(); x.arc(X, Y, 2, 0, 7); x.fill(); }
  x.font = `11px ${FONT}`; x.textAlign = "center"; x.fillStyle = INK; x.fillText(label, X, Y - 14);
}
export function pin(x, X, Y, text, hot) {
  x.save(); x.translate(X, Y); x.rotate(-.06);
  x.font = `11px ${FONT}`; const w = Math.max(40, x.measureText(text).width + 10);
  x.fillStyle = hot ? "#f6d9a0" : "#fbf5e6"; x.strokeStyle = INK; x.lineWidth = 1.4; x.fillRect(-w / 2, -40, w, 16); x.strokeRect(-w / 2, -40, w, 16);
  x.fillStyle = INK; x.textAlign = "center"; x.fillText(text, 0, -28);
  x.beginPath(); x.moveTo(0, -24); x.lineTo(0, -12); x.stroke(); x.fillStyle = AMBER; x.beginPath(); x.arc(0, -12, 3, 0, 7); x.fill(); x.stroke();
  x.restore();
}
