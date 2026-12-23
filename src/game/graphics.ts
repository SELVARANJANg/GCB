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
  stroke?: string,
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
  rgb: string
): void {
  let s = 7;
  const r = () => (s = (s * 16807) % 2147483647) / 2147483647;
  c.save();
  c.beginPath();
  c.rect(x, y, w, h);
  c.clip();
  for (let i = 0; i < n; i++) {
    const yy = y + r() * h;
    c.strokeStyle = `rgba(${rgb},${0.03 + r() * 0.09})`;
    c.lineWidth = 0.6 + r() * 3;
    c.beginPath();
    c.moveTo(x, yy);
    c.bezierCurveTo(
      x + w * 0.3,
      yy + r() * 24 - 12,
      x + w * 0.7,
      yy + r() * 24 - 12,
      x + w,
      yy + r() * 10 - 5
    );
    c.stroke();
  }
  c.restore();
}

export function paintBoard(c: CanvasRenderingContext2D, px: number, th: number): void {
  const [, , f1, f2, ply] = BOARDS[th] || BOARDS[0];
  const k = px / W;
  c.setTransform(k, 0, 0, k, F * k, F * k);
  box(c, -F, -F, W, W, 64, lin(c, -F, -F, 1000 + F, 1000 + F, f1, f2, f1));
  grain(c, -F, -F, W, W, 240, '0,0,0');
  c.strokeStyle = '#ffffff38';
  c.lineWidth = 5;
  c.beginPath();
  if (typeof c.roundRect === 'function') c.roundRect(-F + 8, -F + 8, W - 16, W - 16, 58);
  c.stroke();

  box(c, -14, -14, 1028, 1028, 20, '#0007');
  box(c, 0, 0, 1000, 1000, 10, ply);
  grain(c, 0, 0, 1000, 1000, 260, '140,80,25');
  const g = c.createRadialGradient(420, 360, 60, 500, 500, 760);
  g.addColorStop(0, '#fff3');
  g.addColorStop(1, '#5a2a0038');
  box(c, 0, 0, 1000, 1000, 10, g);

  c.strokeStyle = '#201a17';
  for (let s = 0; s < 4; s++) {
    c.save();
    c.translate(500, 500);
    c.rotate((s * Math.PI) / 2);
    c.translate(-500, -500);
    c.lineWidth = 8;
    c.beginPath();
    c.moveTo(XMIN, 843);
    c.lineTo(XMAX, 843);
    c.stroke();
    c.lineWidth = 3;
    c.beginPath();
    c.moveTo(XMIN, 787);
    c.lineTo(XMAX, 787);
    c.stroke();
    for (const x of [XMIN, XMAX]) {
      disk(c, x, 815, 28, ply, '#201a17', 3);
      disk(c, x, 815, 20, '#c92a22');
    }
    c.lineWidth = 3;
    c.beginPath();
    c.moveTo(105, 895);
    c.lineTo(305, 695);
    c.stroke();
    c.beginPath();
    c.moveTo(105, 895);
    c.lineTo(108, 866);
    c.moveTo(105, 895);
    c.lineTo(134, 892);
    c.stroke();
    c.beginPath();
    c.arc(275, 725, 42, -0.2, 4.2);
    c.stroke();
    c.restore();
  }

  disk(c, 500, 500, 135, null, '#201a17', 4);
  disk(c, 500, 500, 126, null, '#201a17', 2);
  for (let i = 0; i < 8; i++) {
    const a = (i * Math.PI) / 4;
    const len = i % 2 ? 104 : 122;
    for (const side of [-1, 1]) {
      c.beginPath();
      c.moveTo(500, 500);
      c.lineTo(500 + Math.cos(a) * len, 500 + Math.sin(a) * len);
      c.lineTo(500 + Math.cos(a + side * 0.39) * 42, 500 + Math.sin(a + side * 0.39) * 42);
      c.fillStyle = side < 0 ? (i % 2 ? '#1f7a46' : '#c92a22') : i % 2 ? '#155c33' : '#8f1a15';
      c.fill();
    }
  }
  disk(c, 500, 500, 27, '#c92a22', '#201a17', 3);

  for (const [x, y] of POCKETS) {
    disk(c, x, y, PR + 7, lin(c, x - 50, y - 50, x + 50, y + 50, '#e9edf2', '#565c66', '#c4c9d2'));
    const h = c.createRadialGradient(x, y - 8, 4, x, y, PR);
    h.addColorStop(0, '#000');
    h.addColorStop(0.75, '#120c08');
    h.addColorStop(1, '#3a2a1c');
    disk(c, x, y, PR, h);
  }

  for (const [x, y] of POCKETS) {
    c.save();
    c.beginPath();
    c.arc(x, y, PR - 5, 0, Math.PI * 2);
    c.clip();
    c.strokeStyle = '#c9b79a30';
    c.lineWidth = 2;
    for (let i = -60; i <= 60; i += 13) {
      c.beginPath();
      c.moveTo(x + i - 45, y - 45);
      c.lineTo(x + i + 45, y + 45);
      c.moveTo(x + i + 45, y - 45);
      c.lineTo(x + i - 45, y + 45);
      c.stroke();
    }
    const sh = c.createRadialGradient(x, y + 6, 8, x, y, PR);
    sh.addColorStop(0, '#0000');
    sh.addColorStop(1, '#000d');
    disk(c, x, y, PR, sh);
    c.restore();
  }

  let sd = 99;
  const rn = () => (sd = (sd * 16807) % 2147483647) / 2147483647;
  for (let i = 0; i < 900; i++) {
    const x = rn() * 1000;
    const y = rn() * 1000;
    if (POCKETS.some((q) => Math.hypot(q[0] - x, q[1] - y) < PR + 12)) continue;
    disk(c, x, y, 0.6 + rn() * 1.6, `rgba(255,255,255,${0.12 + rn() * 0.3})`);
  }

  box(
    c,
    0,
    0,
    1000,
    1000,
    10,
    lin(c, 0, 0, 1000, 1000, '#ffffff00', '#ffffff00', '#ffffff26', '#ffffff00', '#ffffff00')
  );
  c.strokeStyle = '#f3cf8a66';
  c.lineWidth = 3;
  c.strokeRect(-48, -48, 1096, 1096);
  for (const [x, y] of [
    [-48, -48],
    [1048, -48],
    [-48, 1048],
    [1048, 1048],
  ]) {
    disk(c, x, y, 15, lin(c, x - 15, y - 15, x + 15, y + 15, '#fff3cc', '#8a6420'));
    c.strokeStyle = '#4a3208';
    c.lineWidth = 3;
    c.beginPath();
    c.moveTo(x - 8, y - 8);
    c.lineTo(x + 8, y + 8);
    c.stroke();
  }
  c.fillStyle = '#f6d9a6';
  c.font = '900 40px Georgia,serif';
  c.textAlign = 'center';
  c.textBaseline = 'middle';
  c.fillText('GAMURA', 500, 1043);
  c.fillText('G C B', 500, -43);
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
    t === 's' ? sk[2] : t === 'q' ? '#c8131f' : t === 'g' ? '#ffc414' : t === 0 ? pk[2] : pk[3];
  let seed = (t === 's' ? 5 : t === 'q' ? 11 : t === 'g' ? 13 : 17 + t * 7) * 97;
  const rand = () => (seed = (seed * 16807) % 2147483647) / 2147483647;

  disk(x, 0, 0, r, base);
  disk(x, 0, 0, r, lin(x, -r, -r, r, r, '#ffffff30', '#00000035', '#000000a0'));
  const face = r * 0.9;
  disk(x, 0, -r * 0.035, face, base);

  x.save();
  x.beginPath();
  x.arc(0, -r * 0.035, face, 0, Math.PI * 2);
  x.clip();
  for (let i = 0; i < 34; i++) {
    x.strokeStyle =
      rand() > 0.5
        ? `rgba(255,255,255,${0.03 + rand() * 0.08})`
        : `rgba(60,30,5,${0.03 + rand() * 0.09})`;
    x.lineWidth = 0.3 + rand();
    const yy = -r + (i * r) / 17;
    x.beginPath();
    x.moveTo(-r, yy);
    x.bezierCurveTo(-r / 3, yy + rand() * 6 - 3, r / 3, yy + rand() * 6 - 3, r, yy + rand() * 3);
    x.stroke();
  }
  x.restore();

  const groove = (q: number, w: number) => {
    disk(x, 0, -r * 0.035, r * q, null, '#00000055', w);
    disk(x, 0, -r * 0.035 + w * 0.8, r * q, null, '#ffffff60', w * 0.6);
  };
  groove(0.72, 1.5);
  groove(0.62, 0.8);
  groove(0.34, 1.3);

  const dish = x.createRadialGradient(r * 0.1, r * 0.1, 0, 0, 0, r * 0.34);
  dish.addColorStop(0, '#ffffff2a');
  dish.addColorStop(1, '#00000030');
  disk(x, 0, -r * 0.035, r * 0.33, dish);

  if (t === 's') {
    for (let i = 0; i < 12; i++) {
      const a = (i * Math.PI) / 6;
      x.beginPath();
      x.moveTo(Math.cos(a - 0.16) * r * 0.36, Math.sin(a - 0.16) * r * 0.36);
      x.lineTo(Math.cos(a) * r * 0.6, Math.sin(a) * r * 0.6);
      x.lineTo(Math.cos(a + 0.16) * r * 0.36, Math.sin(a + 0.16) * r * 0.36);
      x.fillStyle = sk[3];
      x.fill();
    }
    disk(x, 0, 0, r * 0.8, null, sk[3], 1.8);
    x.fillStyle = sk[3];
    x.font = `900 ${r * 0.46}px system-ui,-apple-system,sans-serif`;
    x.textAlign = 'center';
    x.textBaseline = 'middle';
    x.fillText('G', 0, 0);
  }

  const g = x.createRadialGradient(-r * 0.45, -r * 0.55, 0, -r * 0.1, -r * 0.1, r * 1.25);
  g.addColorStop(0, '#ffffff85');
  g.addColorStop(0.4, '#ffffff10');
  g.addColorStop(1, '#00000055');
  disk(x, 0, -r * 0.035, face, g);

  x.lineCap = 'round';
  x.strokeStyle = '#ffffffb0';
  x.lineWidth = 1.3;
  x.beginPath();
  x.arc(0, -r * 0.035, face - 1, 3.5, 4.9);
  x.stroke();

  return (sprites[key] = c);
}
