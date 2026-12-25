import {
  BOARDS,
  F,
  POCKETS,
  PR,
  PUCKS,
  R,
  SR,
  STRIKERS,
  W,
  XMAX,
  XMIN,
  type DiscType,
} from './constants.ts';

export function disk(
  c: CanvasRenderingContext2D,
  x: number,
  y: number,
  r: number,
  fill: string | CanvasGradient | null,
  stroke?: string | CanvasGradient,
  lw?: number
): void {
  c.beginPath();
  c.arc(x, y, r, 0, Math.PI * 2);
  if (fill) {
    c.fillStyle = fill;
    c.fill();
  }
  if (stroke) {
    c.strokeStyle = stroke;
    c.lineWidth = lw || 1;
    c.stroke();
  }
}

export function box(
  c: CanvasRenderingContext2D,
  x: number,
  y: number,
  w: number,
  h: number,
  r: number,
  fill: string | CanvasGradient
): void {
  c.beginPath();
  if (typeof c.roundRect === 'function') c.roundRect(x, y, w, h, r);
  else c.rect(x, y, w, h);
  c.fillStyle = fill;
  c.fill();
}

export function lin(
  c: CanvasRenderingContext2D,
  x0: number,
  y0: number,
  x1: number,
  y1: number,
  ...st: string[]
): CanvasGradient {
  const g = c.createLinearGradient(x0, y0, x1, y1);
  st.forEach((s, i) => g.addColorStop(i / (st.length - 1), s));
  return g;
}

function grain(
  c: CanvasRenderingContext2D,
  x: number,
  y: number,
  w: number,
  h: number,
  n: number,
  rgb: string,
  seedInit = 7,
  vertical = false
): void {
  let s = seedInit;
  const r = () => (s = (s * 16807) % 2147483647) / 2147483647;
  c.save();
  c.beginPath();
  c.rect(x, y, w, h);
  c.clip();
  for (let i = 0; i < n; i++) {
    c.strokeStyle = `rgba(${rgb},${0.025 + r() * 0.085})`;
    c.lineWidth = 0.6 + r() * 2.6;
    c.beginPath();
    if (!vertical) {
      const yy = y + r() * h;
      c.moveTo(x, yy);
      c.bezierCurveTo(
        x + w * 0.3,
        yy + r() * 24 - 12,
        x + w * 0.7,
        yy + r() * 24 - 12,
        x + w,
        yy + r() * 10 - 5
      );
    } else {
      const xx = x + r() * w;
      c.moveTo(xx, y);
      c.bezierCurveTo(
        xx + r() * 24 - 12,
        y + h * 0.3,
        xx + r() * 24 - 12,
        y + h * 0.7,
        xx + r() * 10 - 5,
        y + h
      );
    }
    c.stroke();
  }
  c.restore();
}

function drawBrassScrew(c: CanvasRenderingContext2D, x: number, y: number, rad = 13): void {
  disk(c, x + 1, y + 1.5, rad + 1.5, '#00000060');
  disk(
    c,
    x,
    y,
    rad,
    lin(c, x - rad, y - rad, x + rad, y + rad, '#fff4cf', '#c7973c', '#6e4c11', '#f3d280')
  );
  disk(c, x, y, rad - 1.5, null, '#4a320855', 1.2);
  c.strokeStyle = '#3b2605cc';
  c.lineWidth = 2.6;
  c.lineCap = 'round';
  c.beginPath();
  c.moveTo(x - rad * 0.56, y - rad * 0.56);
  c.lineTo(x + rad * 0.56, y + rad * 0.56);
  c.stroke();
  c.strokeStyle = '#fff5d466';
  c.lineWidth = 1.1;
  c.beginPath();
  c.moveTo(x - rad * 0.5, y - rad * 0.42);
  c.lineTo(x + rad * 0.44, y + rad * 0.52);
  c.stroke();
}

function drawMitredRail(
  c: CanvasRenderingContext2D,
  pts: [number, number][],
  grad: CanvasGradient,
  gx: number,
  gy: number,
  gw: number,
  gh: number,
  vertical: boolean,
  grainCount: number,
  seed: number
): void {
  c.save();
  c.beginPath();
  c.moveTo(pts[0][0], pts[0][1]);
  for (let i = 1; i < pts.length; i++) c.lineTo(pts[i][0], pts[i][1]);
  c.closePath();
  c.clip();
  c.fillStyle = grad;
  c.fillRect(gx, gy, gw, gh);
  grain(c, gx, gy, gw, gh, grainCount, '0,0,0', seed, vertical);
  grain(c, gx, gy, gw, gh, Math.floor(grainCount * 0.35), '255,225,180', seed + 31, vertical);
  c.restore();
}

export function paintBoard(
  c: CanvasRenderingContext2D,
  px: number,
  th: number,
  highQuality = true
): void {
  const [, , f1, f2, ply] = BOARDS[th] || BOARDS[0];
  const k = px / W;
  const darkBoard = th === 1 || th === 6;
  const ink = th === 6 ? '#1f2338' : darkBoard ? '#26211c' : '#231b16';
  const accentRed = th === 2 || th === 5 ? '#b31b24' : th === 6 ? '#e11d48' : th === 7 ? '#b91c1c' : '#c42b23';
  const accentGreen = th === 3 || th === 6 ? '#2563eb' : th === 4 ? '#15803d' : th === 7 ? '#0f766e' : '#1b7344';

  c.setTransform(k, 0, 0, k, F * k, F * k);

  // Base rounded frame block
  box(c, -F, -F, W, W, 62, lin(c, -F, -F, 1000 + F, 1000 + F, f1, f2, f1));

  // True mitred 4-rail wood frame with directional grain along each rail
  const railGrain = highQuality ? 56 : 22;
  drawMitredRail(
    c,
    [
      [-F, -F],
      [1000 + F, -F],
      [1000, 0],
      [0, 0],
    ],
    lin(c, 0, -F, 0, 0, f1, f2, f1),
    -F,
    -F,
    W,
    F,
    false,
    railGrain,
    17
  );
  drawMitredRail(
    c,
    [
      [-F, 1000 + F],
      [0, 1000],
      [1000, 1000],
      [1000 + F, 1000 + F],
    ],
    lin(c, 0, 1000, 0, 1000 + F, f2, f1, f2),
    -F,
    1000,
    W,
    F,
    false,
    railGrain,
    29
  );
  drawMitredRail(
    c,
    [
      [-F, -F],
      [0, 0],
      [0, 1000],
      [-F, 1000 + F],
    ],
    lin(c, -F, 0, 0, 0, f1, f2, f1),
    -F,
    -F,
    F,
    W,
    true,
    railGrain,
    41
  );
  drawMitredRail(
    c,
    [
      [1000 + F, -F],
      [1000 + F, 1000 + F],
      [1000, 1000],
      [1000, 0],
    ],
    lin(c, 1000, 0, 1000 + F, 0, f2, f1, f2),
    1000,
    -F,
    F,
    W,
    true,
    railGrain,
    53
  );

  // Subtle corner mitre seams
  c.save();
  c.strokeStyle = '#00000050';
  c.lineWidth = 2.5;
  for (const [x1, y1, x2, y2] of [
    [-F + 14, -F + 14, 0, 0],
    [1000 + F - 14, -F + 14, 1000, 0],
    [-F + 14, 1000 + F - 14, 0, 1000],
    [1000 + F - 14, 1000 + F - 14, 1000, 1000],
  ]) {
    c.beginPath();
    c.moveTo(x1, y1);
    c.lineTo(x2, y2);
    c.stroke();
  }
  c.restore();

  // Outer bevel highlight & chamfer shadow
  c.strokeStyle = '#ffffff42';
  c.lineWidth = 4;
  c.beginPath();
  if (typeof c.roundRect === 'function') c.roundRect(-F + 5, -F + 5, W - 10, W - 10, 58);
  c.stroke();

  c.strokeStyle = '#00000055';
  c.lineWidth = 3;
  c.beginPath();
  if (typeof c.roundRect === 'function') c.roundRect(-F + 1.5, -F + 1.5, W - 3, W - 3, 61);
  c.stroke();

  // Rubber cushion inner frame & bevel well
  box(c, -16, -16, 1032, 1032, 20, lin(c, -16, -16, 1016, 1016, '#140f0c', '#2c221b', '#0d0907'));
  c.strokeStyle = '#f3d29655';
  c.lineWidth = 2;
  c.beginPath();
  if (typeof c.roundRect === 'function') c.roundRect(-16, -16, 1032, 1032, 20);
  c.stroke();

  // Playable satin-varnished birch/plywood surface
  box(c, 0, 0, 1000, 1000, 12, ply);
  grain(c, 0, 0, 1000, 1000, highQuality ? 280 : 120, '135,78,24', 11, false);
  if (highQuality) {
    grain(c, 0, 0, 1000, 1000, 70, '255,245,220', 77, false);
  }

  // Soft overhead studio lighting & subtle warm vignette
  const light = c.createRadialGradient(380, 310, 60, 500, 500, 780);
  light.addColorStop(0, '#ffffff48');
  light.addColorStop(0.55, '#fff6e008');
  light.addColorStop(1, '#4a210042');
  box(c, 0, 0, 1000, 1000, 12, light);

  // Ambient occlusion shadow cast by the raised wood frame rails onto the playfield
  const aoTop = c.createLinearGradient(0, 0, 0, 26);
  aoTop.addColorStop(0, '#00000050');
  aoTop.addColorStop(1, '#00000000');
  c.fillStyle = aoTop;
  c.fillRect(0, 0, 1000, 26);
  const aoLeft = c.createLinearGradient(0, 0, 26, 0);
  aoLeft.addColorStop(0, '#00000048');
  aoLeft.addColorStop(1, '#00000000');
  c.fillStyle = aoLeft;
  c.fillRect(0, 0, 26, 1000);
  const aoBot = c.createLinearGradient(0, 1000, 0, 976);
  aoBot.addColorStop(0, '#00000034');
  aoBot.addColorStop(1, '#00000000');
  c.fillStyle = aoBot;
  c.fillRect(0, 976, 1000, 24);
  const aoRight = c.createLinearGradient(1000, 0, 976, 0);
  aoRight.addColorStop(0, '#00000030');
  aoRight.addColorStop(1, '#00000000');
  c.fillStyle = aoRight;
  c.fillRect(976, 0, 24, 1000);

  // Subtle decorative thin outer rule around the playing lanes
  c.save();
  c.strokeStyle = '#201a1728';
  c.lineWidth = 2;
  if (typeof c.roundRect === 'function') {
    c.beginPath();
    c.roundRect(14, 14, 972, 972, 10);
    c.stroke();
  }
  c.restore();

  // Four-side tournament baselines, base circles, and corner diagonal arrows
  c.strokeStyle = ink;
  for (let s = 0; s < 4; s++) {
    c.save();
    c.translate(500, 500);
    c.rotate((s * Math.PI) / 2);
    c.translate(-500, -500);

    // Subtle baseline recess tint
    c.fillStyle = '#00000008';
    c.fillRect(XMIN, 787, XMAX - XMIN, 56);

    // Outer heavy baseline & inner hairline
    c.lineWidth = 7;
    c.beginPath();
    c.moveTo(XMIN, 843);
    c.lineTo(XMAX, 843);
    c.stroke();
    c.lineWidth = 2.6;
    c.beginPath();
    c.moveTo(XMIN, 787);
    c.lineTo(XMAX, 787);
    c.stroke();

    // Fine centre tick marks along the baseline for tournament precision
    c.strokeStyle = '#201a1740';
    c.lineWidth = 1.6;
    c.beginPath();
    c.moveTo(500, 793);
    c.lineTo(500, 837);
    c.stroke();
    c.strokeStyle = ink;

    // Base circles with crisp inner bevel
    for (const x of [XMIN, XMAX]) {
      disk(c, x, 815, 29, ply, ink, 3.2);
      disk(
        c,
        x,
        815,
        21,
        lin(c, x - 18, 797, x + 18, 833, '#df3e32', accentRed, '#881814')
      );
      disk(c, x, 815, 16, null, '#ffffff38', 1.2);
      disk(c, x, 815, 21, null, '#201a1770', 1.2);
    }

    // Crisp diagonal foul/pocket arrow
    c.lineWidth = 2.8;
    c.lineCap = 'round';
    c.beginPath();
    c.moveTo(106, 894);
    c.lineTo(306, 694);
    c.stroke();

    // Decorative arrowhead pointing toward corner pocket
    c.beginPath();
    c.moveTo(106, 894);
    c.lineTo(109, 864);
    c.moveTo(106, 894);
    c.lineTo(136, 891);
    c.stroke();

    // Curved base arrow arc with tiny tips
    c.beginPath();
    c.arc(276, 724, 42, -0.25, 4.15);
    c.stroke();
    c.beginPath();
    c.moveTo(317, 714);
    c.lineTo(311, 700);
    c.moveTo(317, 714);
    c.lineTo(303, 717);
    c.stroke();

    c.restore();
  }

  // Ornate 8-point Carrom Center Compass Rosette
  // IMPORTANT: center dot is intentionally small & dark-gold so it NEVER looks like a Red Queen in Disc Pool!
  disk(c, 500, 500, 138, null, ink, 4);
  disk(c, 500, 500, 131, null, '#9f752b88', 1.8);
  disk(c, 500, 500, 125, null, ink, 2);

  // Subtle parchment halo inside the rosette
  const rosBg = c.createRadialGradient(500, 500, 12, 500, 500, 124);
  rosBg.addColorStop(0, '#ffffff35');
  rosBg.addColorStop(0.7, '#00000006');
  rosBg.addColorStop(1, '#00000018');
  disk(c, 500, 500, 124, rosBg);

  for (let i = 0; i < 8; i++) {
    const a = (i * Math.PI) / 4;
    const len = i % 2 ? 102 : 122;
    for (const side of [-1, 1]) {
      c.beginPath();
      c.moveTo(500, 500);
      c.lineTo(500 + Math.cos(a) * len, 500 + Math.sin(a) * len);
      c.lineTo(500 + Math.cos(a + side * 0.36) * 40, 500 + Math.sin(a + side * 0.36) * 40);
      c.closePath();
      if (i % 2 === 0) {
        c.fillStyle = side < 0 ? accentRed : '#7e1714';
      } else {
        c.fillStyle = side < 0 ? accentGreen : '#124d2d';
      }
      c.fill();
      c.strokeStyle = '#201a1760';
      c.lineWidth = 1;
      c.stroke();
    }
  }
  // Small compass inner medallion (flat painted look, clearly NOT a coin)
  disk(c, 500, 500, 26, '#231b16');
  disk(c, 500, 500, 22, '#e8cfa1', '#9f752b', 1.6);
  // Subtle 4-point inner star
  for (let i = 0; i < 4; i++) {
    const a = (i * Math.PI) / 2;
    c.beginPath();
    c.moveTo(500 + Math.cos(a) * 18, 500 + Math.sin(a) * 18);
    c.lineTo(500 + Math.cos(a + 0.45) * 6, 500 + Math.sin(a + 0.45) * 6);
    c.lineTo(500 + Math.cos(a - 0.45) * 6, 500 + Math.sin(a - 0.45) * 6);
    c.closePath();
    c.fillStyle = '#231b16';
    c.fill();
  }
  disk(c, 500, 500, 6.5, '#c49335', '#231b16', 1.4);

  // Corner pockets with machined metal collars and woven deep nets
  for (const [x, y] of POCKETS) {
    // Chamfered collar outer lip
    disk(c, x, y, PR + 9, '#00000055');
    disk(
      c,
      x,
      y,
      PR + 7.5,
      lin(c, x - 52, y - 52, x + 52, y + 52, '#f2f5f9', '#6e7580', '#2b3038', '#d0d5dd')
    );
    disk(c, x, y, PR + 3.5, '#1b1613');

    // Deep cavity gradient
    const hole = c.createRadialGradient(x, y - 8, 4, x, y, PR + 2);
    hole.addColorStop(0, '#000000');
    hole.addColorStop(0.68, '#0c0806');
    hole.addColorStop(1, '#322419');
    disk(c, x, y, PR + 1, hole);

    // Woven net cross-hatch inside pocket
    c.save();
    c.beginPath();
    c.arc(x, y, PR - 4, 0, Math.PI * 2);
    c.clip();
    c.strokeStyle = '#d4be9a2c';
    c.lineWidth = 1.8;
    for (let i = -58; i <= 58; i += 12) {
      c.beginPath();
      c.moveTo(x + i - 44, y - 44);
      c.lineTo(x + i + 44, y + 44);
      c.moveTo(x + i + 44, y - 44);
      c.lineTo(x + i - 44, y + 44);
      c.stroke();
    }
    const netSh = c.createRadialGradient(x, y + 6, 8, x, y, PR);
    netSh.addColorStop(0, '#00000000');
    netSh.addColorStop(0.75, '#00000070');
    netSh.addColorStop(1, '#000000e8');
    disk(c, x, y, PR, netSh);
    c.restore();
  }

  // Fine boric-acid carrom powder dusting (heavier around active play zone & baselines)
  if (highQuality) {
    const patch = c.createRadialGradient(500, 500, 60, 500, 500, 440);
    patch.addColorStop(0, '#ffffff14');
    patch.addColorStop(1, '#ffffff00');
    disk(c, 500, 500, 440, patch);
  }
  let sd = 99;
  const rn = () => (sd = (sd * 16807) % 2147483647) / 2147483647;
  const speckCount = highQuality ? 1150 : 320;
  for (let i = 0; i < speckCount; i++) {
    const x = rn() * 1000;
    const y = rn() * 1000;
    if (POCKETS.some((q) => Math.hypot(q[0] - x, q[1] - y) < PR + 14)) continue;
    const dist = Math.hypot(x - 500, y - 500);
    const boost = dist < 340 ? 1.25 : 0.85;
    disk(c, x, y, 0.5 + rn() * 1.4, `rgba(255,253,248,${(0.08 + rn() * 0.24) * boost})`);
  }

  // Diagonal varnish gloss reflection across the smooth plywood
  box(
    c,
    0,
    0,
    1000,
    1000,
    12,
    lin(
      c,
      0,
      0,
      1000,
      1000,
      '#ffffff00',
      '#ffffff08',
      '#ffffff28',
      '#ffffff08',
      '#ffffff00'
    )
  );

  // Brass inlay rectangle & four countersunk corner screws
  c.strokeStyle = '#f3d08a6b';
  c.lineWidth = 2.6;
  c.strokeRect(-48, -48, 1096, 1096);
  c.strokeStyle = '#00000038';
  c.lineWidth = 1.2;
  c.strokeRect(-46, -46, 1092, 1092);

  for (const [x, y] of [
    [-48, -48],
    [1048, -48],
    [-48, 1048],
    [1048, 1048],
  ]) {
    drawBrassScrew(c, x, y, 14);
  }

  // Engraved metallic brand stamps on top and bottom rails
  c.save();
  c.font = '900 38px Georgia,serif';
  c.textAlign = 'center';
  c.textBaseline = 'middle';
  c.fillStyle = '#00000070';
  c.fillText('GAMURA', 500, 1045);
  c.fillText('G C B', 500, -41);
  c.fillStyle = '#f6dca8';
  c.fillText('GAMURA', 500, 1043);
  c.fillText('G C B', 500, -43);
  c.restore();
}

const sprites: Record<string, HTMLCanvasElement> = {};

export function sprite(t: DiscType, strikerIdx: number, puckIdx: number): HTMLCanvasElement {
  const key = `${t}-${strikerIdx}-${puckIdx}`;
  if (sprites[key]) return sprites[key];

  const r = t === 's' ? SR : R;
  const c = document.createElement('canvas');
  const S = 192;
  c.width = c.height = S;
  const x = c.getContext('2d')!;
  x.translate(S / 2, S / 2);
  x.scale(S / 2 / r, S / 2 / r);

  const sk = STRIKERS[strikerIdx] || STRIKERS[0];
  const pk = PUCKS[puckIdx] || PUCKS[0];
  const base: string =
    t === 's' ? sk[2] : t === 'q' ? '#c8131f' : t === 'g' ? '#f9b914' : t === 0 ? pk[2] : pk[3];

  let seed = (t === 's' ? 5 : t === 'q' ? 11 : t === 'g' ? 13 : 17 + t * 7) * 97;
  const rand = () => (seed = (seed * 16807) % 2147483647) / 2147483647;

  // Outer turned cylinder wall (3D thickness bevel)
  disk(x, 0, 0, r, base);
  disk(x, 0, 0, r, lin(x, -r, -r, r, r, '#ffffff45', '#00000028', '#000000b5'));
  disk(x, 0, 0, r - 0.6, null, '#00000050', 0.9);

  // Raised smooth top face
  const face = r * 0.89;
  const fy = -r * 0.04;
  disk(x, 0, fy, face, base);

  // Fine lathe / wood / acrylic texture
  x.save();
  x.beginPath();
  x.arc(0, fy, face, 0, Math.PI * 2);
  x.clip();
  for (let i = 0; i < 36; i++) {
    x.strokeStyle =
      rand() > 0.5
        ? `rgba(255,255,255,${0.03 + rand() * 0.075})`
        : `rgba(45,22,4,${0.03 + rand() * 0.085})`;
    x.lineWidth = 0.25 + rand() * 0.9;
    const yy = -r + (i * r) / 18;
    x.beginPath();
    x.moveTo(-r, yy);
    x.bezierCurveTo(-r / 3, yy + rand() * 5 - 2.5, r / 3, yy + rand() * 5 - 2.5, r, yy + rand() * 2.5);
    x.stroke();
  }
  x.restore();

  // Lathe-turned concentric grip grooves with top highlight & shadow lip
  const groove = (q: number, w: number) => {
    disk(x, 0, fy, r * q, null, '#00000055', w);
    disk(x, 0, fy + w * 0.65, r * q, null, '#ffffff55', w * 0.55);
  };
  groove(0.76, 1.35);
  groove(0.64, 0.78);
  groove(0.35, 1.25);

  // Recessed inner dish
  const dish = x.createRadialGradient(r * 0.12, r * 0.12, 0, 0, fy, r * 0.35);
  dish.addColorStop(0, '#ffffff34');
  dish.addColorStop(1, '#00000038');
  disk(x, 0, fy, r * 0.34, dish);

  // Queen & Golden coin signature emblems
  if (t === 'q') {
    disk(x, 0, fy, r * 0.56, null, '#ffd77d88', 1.2);
    x.fillStyle = '#ffe59c';
    x.beginPath();
    for (let i = 0; i < 8; i++) {
      const a = (i * Math.PI) / 4;
      const rr = i % 2 ? r * 0.14 : r * 0.29;
      if (i === 0) x.moveTo(Math.cos(a) * rr, fy + Math.sin(a) * rr);
      else x.lineTo(Math.cos(a) * rr, fy + Math.sin(a) * rr);
    }
    x.closePath();
    x.fill();
  } else if (t === 'g') {
    disk(x, 0, fy, r * 0.68, null, '#fff4b8cc', 1.4);
    x.fillStyle = '#7a4b00cc';
    x.beginPath();
    for (let i = 0; i < 10; i++) {
      const a = (i * Math.PI) / 5 - Math.PI / 2;
      const rr = i % 2 ? r * 0.14 : r * 0.32;
      if (i === 0) x.moveTo(Math.cos(a) * rr, fy + Math.sin(a) * rr);
      else x.lineTo(Math.cos(a) * rr, fy + Math.sin(a) * rr);
    }
    x.closePath();
    x.fill();
  }

  // Custom ornate artwork per Striker skin (0–13)
  if (t === 's') {
    const accent = sk[3];
    if (strikerIdx === 6) {
      // Striker Master: blazing crimson-to-gold flame starburst
      for (let i = 0; i < 16; i++) {
        const a = (i * Math.PI * 2) / 16;
        const len = i % 2 ? r * 0.62 : r * 0.8;
        x.beginPath();
        x.moveTo(Math.cos(a - 0.16) * r * 0.34, fy + Math.sin(a - 0.16) * r * 0.34);
        x.lineTo(Math.cos(a + 0.08) * len, fy + Math.sin(a + 0.08) * len);
        x.lineTo(Math.cos(a + 0.18) * r * 0.34, fy + Math.sin(a + 0.18) * r * 0.34);
        x.closePath();
        x.fillStyle = i % 2 ? '#ffbe0b' : '#ff3d00';
        x.fill();
      }
      disk(x, 0, fy, r * 0.8, null, '#ff922b', 2);
      disk(x, 0, fy, r * 0.36, lin(x, -r * 0.3, fy - r * 0.3, r * 0.3, fy + r * 0.3, '#ffe066', '#e03131'));
      disk(x, 0, fy, r * 0.18, '#fff3bf');
    } else if (strikerIdx === 7) {
      // Neon Crown: electric cyan-magenta gradient crown ring
      const neon = lin(x, -r * 0.8, fy - r * 0.8, r * 0.8, fy + r * 0.8, '#22d3ee', '#a855f7', '#ec4899');
      disk(x, 0, fy, r * 0.8, null, neon, 2.4);
      disk(x, 0, fy, r * 0.62, null, '#38bdf866', 1.2);
      x.beginPath();
      x.moveTo(-r * 0.38, fy + r * 0.24);
      x.lineTo(-r * 0.42, fy - r * 0.16);
      x.lineTo(-r * 0.18, fy + r * 0.02);
      x.lineTo(0, fy - r * 0.3);
      x.lineTo(r * 0.18, fy + r * 0.02);
      x.lineTo(r * 0.42, fy - r * 0.16);
      x.lineTo(r * 0.38, fy + r * 0.24);
      x.closePath();
      x.fillStyle = neon;
      x.fill();
      x.strokeStyle = '#ffffffaa';
      x.lineWidth = 0.8;
      x.stroke();
    } else if (strikerIdx === 8) {
      // Never Miss: tactical red laser crosshair reticle
      disk(x, 0, fy, r * 0.8, null, '#6b7280', 1.6);
      disk(x, 0, fy, r * 0.56, null, '#ef4444', 1.8);
      disk(x, 0, fy, r * 0.3, null, '#ffffffcc', 1.2);
      x.strokeStyle = '#ef4444';
      x.lineWidth = 1.8;
      for (let i = 0; i < 4; i++) {
        const a = (i * Math.PI) / 2;
        x.beginPath();
        x.moveTo(Math.cos(a) * r * 0.22, fy + Math.sin(a) * r * 0.22);
        x.lineTo(Math.cos(a) * r * 0.78, fy + Math.sin(a) * r * 0.78);
        x.stroke();
      }
      disk(x, 0, fy, r * 0.1, '#ff595e');
    } else if (strikerIdx === 9) {
      // Dragon Flame: ornate crimson/gold dragon crest rays
      for (let i = 0; i < 8; i++) {
        const a = (i * Math.PI) / 4;
        x.beginPath();
        x.moveTo(Math.cos(a - 0.28) * r * 0.35, fy + Math.sin(a - 0.28) * r * 0.35);
        x.quadraticCurveTo(
          Math.cos(a + 0.15) * r * 0.72,
          fy + Math.sin(a + 0.15) * r * 0.72,
          Math.cos(a) * r * 0.78,
          fy + Math.sin(a) * r * 0.78
        );
        x.lineTo(Math.cos(a + 0.16) * r * 0.35, fy + Math.sin(a + 0.16) * r * 0.35);
        x.closePath();
        x.fillStyle = i % 2 ? '#e11d48' : '#f59e0b';
        x.fill();
      }
      disk(x, 0, fy, r * 0.8, null, '#fbbf24', 2);
      disk(x, 0, fy, r * 0.32, '#7f1d1d', '#fbbf24', 1.5);
      x.fillStyle = '#fde68a';
      x.beginPath();
      x.moveTo(0, fy - r * 0.24);
      x.lineTo(r * 0.18, fy + r * 0.14);
      x.lineTo(0, fy + r * 0.05);
      x.lineTo(-r * 0.18, fy + r * 0.14);
      x.closePath();
      x.fill();
    } else if (strikerIdx === 10) {
      // Carrom Queen: winged ruby crown medallion
      for (const side of [-1, 1]) {
        for (let k = 0; k < 3; k++) {
          x.beginPath();
          x.moveTo(side * r * 0.22, fy + r * (0.12 - k * 0.1));
          x.lineTo(side * r * (0.76 - k * 0.08), fy - r * (0.18 - k * 0.14));
          x.lineTo(side * r * 0.56, fy + r * (0.18 - k * 0.08));
          x.closePath();
          x.fillStyle = k === 0 ? '#ffd43b' : '#f59f00';
          x.fill();
        }
      }
      disk(x, 0, fy, r * 0.8, null, '#ffcf5c', 2);
      disk(x, 0, fy, r * 0.36, '#e11d48', '#ffcf5c', 1.8);
      disk(x, 0, fy, r * 0.14, '#ffe5ec');
    } else if (strikerIdx === 11) {
      // Skull Striker: blazing obsidian-and-ember ring with twin eye mark
      for (let i = 0; i < 12; i++) {
        const a = (i * Math.PI) / 6;
        x.beginPath();
        x.moveTo(Math.cos(a - 0.18) * r * 0.44, fy + Math.sin(a - 0.18) * r * 0.44);
        x.lineTo(Math.cos(a) * r * 0.78, fy + Math.sin(a) * r * 0.78);
        x.lineTo(Math.cos(a + 0.18) * r * 0.44, fy + Math.sin(a + 0.18) * r * 0.44);
        x.closePath();
        x.fillStyle = i % 2 ? '#ff6b35' : '#e03131';
        x.fill();
      }
      disk(x, 0, fy, r * 0.44, '#f1f5f9', '#111827', 1.2);
      disk(x, -r * 0.14, fy - r * 0.05, r * 0.1, '#ef4444');
      disk(x, r * 0.14, fy - r * 0.05, r * 0.1, '#ef4444');
      x.fillStyle = '#111827';
      x.beginPath();
      x.moveTo(0, fy + r * 0.06);
      x.lineTo(r * 0.06, fy + r * 0.16);
      x.lineTo(-r * 0.06, fy + r * 0.16);
      x.closePath();
      x.fill();
    } else if (strikerIdx === 12) {
      // Race Mode: checkered motorsport ring
      for (let i = 0; i < 16; i++) {
        const a0 = (i * Math.PI) / 8;
        const a1 = a0 + Math.PI / 8;
        x.beginPath();
        x.arc(0, fy, r * 0.78, a0, a1);
        x.arc(0, fy, r * 0.56, a1, a0, true);
        x.closePath();
        x.fillStyle = i % 2 ? '#111827' : '#ffffff';
        x.fill();
      }
      disk(x, 0, fy, r * 0.81, null, '#dc2626', 2);
      disk(x, 0, fy, r * 0.48, '#dc2626', '#111827', 1.4);
      x.fillStyle = '#ffffff';
      x.font = `900 ${r * 0.42}px system-ui,-apple-system,sans-serif`;
      x.textAlign = 'center';
      x.textBaseline = 'middle';
      x.fillText('G', 0, fy + 0.5);
    } else if (strikerIdx === 13) {
      // Gamura Legend: royal sapphire & gold crest
      for (let i = 0; i < 16; i++) {
        const a = (i * Math.PI) / 8;
        x.beginPath();
        x.moveTo(Math.cos(a - 0.12) * r * 0.4, fy + Math.sin(a - 0.12) * r * 0.4);
        x.lineTo(Math.cos(a) * r * (i % 2 ? 0.62 : 0.76), fy + Math.sin(a) * r * (i % 2 ? 0.62 : 0.76));
        x.lineTo(Math.cos(a + 0.12) * r * 0.4, fy + Math.sin(a + 0.12) * r * 0.4);
        x.closePath();
        x.fillStyle = i % 2 ? '#60a5fa' : '#facc15';
        x.fill();
      }
      disk(x, 0, fy, r * 0.81, null, '#facc15', 2.2);
      disk(x, 0, fy, r * 0.4, '#1e3a8a', '#facc15', 1.8);
      x.fillStyle = '#fde047';
      x.font = `900 ${r * 0.42}px system-ui,-apple-system,sans-serif`;
      x.textAlign = 'center';
      x.textBaseline = 'middle';
      x.fillText('★', 0, fy + 1);
    } else {
      const petals = strikerIdx === 5 ? 16 : strikerIdx === 3 ? 10 : 12;
      for (let i = 0; i < petals; i++) {
        const a = (i * Math.PI * 2) / petals;
        x.beginPath();
        x.moveTo(Math.cos(a - 0.15) * r * 0.37, fy + Math.sin(a - 0.15) * r * 0.37);
        x.lineTo(Math.cos(a) * r * 0.63, fy + Math.sin(a) * r * 0.63);
        x.lineTo(Math.cos(a + 0.15) * r * 0.37, fy + Math.sin(a + 0.15) * r * 0.37);
        x.closePath();
        x.fillStyle = accent;
        x.fill();
      }
      disk(x, 0, fy, r * 0.81, null, accent, 1.9);
      disk(x, 0, fy, r * 0.38, null, accent, 1.1);
      x.fillStyle = accent;
      x.font = `900 ${r * 0.45}px system-ui,-apple-system,sans-serif`;
      x.textAlign = 'center';
      x.textBaseline = 'middle';
      x.fillText('G', 0, fy + 0.5);
    }
  }

  // Soft overhead studio gloss & edge drop-off
  const sheen = x.createRadialGradient(-r * 0.44, -r * 0.56, 0, -r * 0.08, -r * 0.08, r * 1.24);
  sheen.addColorStop(0, '#ffffff94');
  sheen.addColorStop(0.36, '#ffffff18');
  sheen.addColorStop(1, '#00000058');
  disk(x, 0, fy, face, sheen);

  // Crisp crescent specular rim highlight
  x.lineCap = 'round';
  x.strokeStyle = '#ffffffc0';
  x.lineWidth = 1.45;
  x.beginPath();
  x.arc(0, fy, face - 1.1, 3.45, 4.92);
  x.stroke();

  return (sprites[key] = c);
}

/**
 * Draws crisp high-DPI live thumbnails for the Equipment tab (Strikers, Coins, Boards).
 */
export function drawEquipmentPreview(
  canvas: HTMLCanvasElement,
  kind: 's' | 'p' | 'b',
  index: number,
  strikerIdx: number,
  puckIdx: number
): void {
  const ctx = canvas.getContext('2d');
  if (!ctx) return;
  const w = canvas.width;
  const h = canvas.height;
  ctx.setTransform(1, 0, 0, 1, 0, 0);
  ctx.clearRect(0, 0, w, h);

  if (kind === 's') {
    const pad = w * 0.08;
    const rad = (w - pad * 2) / 2;
    const g = ctx.createRadialGradient(w * 0.5 + 2, h * 0.5 + 4, rad * 0.5, w * 0.5 + 2, h * 0.5 + 4, rad * 1.05);
    g.addColorStop(0, '#00000045');
    g.addColorStop(1, '#0000');
    disk(ctx, w * 0.5 + 2, h * 0.5 + 4, rad * 1.05, g);
    ctx.drawImage(sprite('s', index, puckIdx), pad, pad, w - pad * 2, h - pad * 2);
  } else if (kind === 'p') {
    const sz = w * 0.62;
    ctx.drawImage(sprite(1, strikerIdx, index), w * 0.34, h * 0.24, sz, sz);
    ctx.drawImage(sprite(0, strikerIdx, index), w * 0.04, h * 0.14, sz, sz);
  } else {
    paintBoard(ctx, w, index, false);
  }
}

export interface LuckyTarget {
  x: number;
  y: number;
  rGold: number;
  rRed: number;
  rCyan: number;
}

export function drawLuckyTarget(
  c: CanvasRenderingContext2D,
  target: LuckyTarget,
  timeSec: number
): void {
  const pulse = 1 + Math.sin(timeSec * 3.4) * 0.035;
  c.save();
  // Outer cyan ambient glow
  const outer = c.createRadialGradient(
    target.x,
    target.y,
    target.rRed * 0.7,
    target.x,
    target.y,
    target.rCyan * 1.18
  );
  outer.addColorStop(0, 'rgba(34,211,238,0.18)');
  outer.addColorStop(0.75, 'rgba(34,211,238,0.10)');
  outer.addColorStop(1, 'rgba(34,211,238,0)');
  disk(c, target.x, target.y, target.rCyan * 1.18, outer);

  // Cyan outer ring
  disk(c, target.x, target.y, target.rCyan, 'rgba(34,211,238,0.10)', '#22d3ee', 5.5);
  disk(c, target.x, target.y, target.rCyan - 4, null, 'rgba(255,255,255,0.45)', 1.6);

  // Red middle ring
  const redFill = c.createRadialGradient(
    target.x,
    target.y,
    target.rGold * 0.5,
    target.x,
    target.y,
    target.rRed
  );
  redFill.addColorStop(0, 'rgba(239,68,68,0.34)');
  redFill.addColorStop(1, 'rgba(239,68,68,0.12)');
  disk(c, target.x, target.y, target.rRed, redFill, '#ef4444', 5.5);

  // Pulsing Gold bullseye
  const goldGrad = c.createRadialGradient(
    target.x,
    target.y,
    0,
    target.x,
    target.y,
    target.rGold * pulse
  );
  goldGrad.addColorStop(0, 'rgba(254,240,138,0.9)');
  goldGrad.addColorStop(0.7, 'rgba(250,204,21,0.75)');
  goldGrad.addColorStop(1, 'rgba(217,119,6,0.4)');
  disk(c, target.x, target.y, target.rGold * pulse, goldGrad, '#fef08a', 5);
  c.restore();
}

export function drawGoldenHalo(
  c: CanvasRenderingContext2D,
  x: number,
  y: number,
  r: number,
  timeSec: number
): void {
  const pulse = 1.45 + Math.sin(timeSec * 4.5) * 0.14;
  const g = c.createRadialGradient(x, y, r * 0.5, x, y, r * pulse);
  g.addColorStop(0, 'rgba(253,224,71,0.72)');
  g.addColorStop(0.55, 'rgba(245,158,11,0.32)');
  g.addColorStop(1, 'rgba(245,158,11,0)');
  disk(c, x, y, r * pulse, g);
}

