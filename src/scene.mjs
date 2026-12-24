// 개 눈높이의 바닥과 장난감을 캔버스에 그린다. 먼저 사람 눈 색으로 그리고, 픽셀을 vision.mjs로 바꿔 개 눈 근사를 만든다.
import { dogPixels, rgb, FLOORS } from './vision.mjs';
export const seeded = (s) => () => {
  s |= 0;
  s = (s + 0x6d2b79f5) | 0;
  let t = Math.imul(s ^ (s >>> 15), 1 | s);
  t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
  return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
};
const css = (c, k = 1, a = 1) =>
  `rgba(${c.map((v) => Math.max(0, Math.min(255, Math.round(v * k)))).join()},${a})`;
export const HORIZON = 0.2;
const grow = (y, h) => 0.3 + 1.0 * Math.max(0, (y / h - HORIZON) / (1 - HORIZON)); // 가까울수록 크다
export const toyR = (w, h, y) =>
  Math.max(13, Math.min(w, h * 0.95) * 0.05 * grow(y * h, h) * 1.35);
export const make = (w, h) =>
  Object.assign(document.createElement('canvas'), {
    width: Math.max(1, Math.round(w)),
    height: Math.max(1, Math.round(h)),
  });

function blade(x, bx, by, len, lean, wid, color) {
  x.beginPath();
  x.moveTo(bx - wid / 2, by);
  x.quadraticCurveTo(bx + lean * 0.35, by - len * 0.6, bx + lean, by - len);
  x.quadraticCurveTo(bx + lean * 0.45 + wid * 0.5, by - len * 0.55, bx + wid / 2, by);
  x.fillStyle = color;
  x.fill();
}
function blades(x, w, y0, y1, h, n, base, r, spread = 1) {
  const ys = Array.from({ length: n }, () => y0 + (y1 - y0) * r() ** 0.8).sort((a, b) => a - b);
  for (const y of ys) {
    const g = grow(y, h);
    const len = h * 0.075 * g * (0.55 + r() * 0.8);
    const k = 0.62 + r() * 0.72;
    blade(
      x,
      r() * w,
      y + len * 0.3,
      len,
      (r() - 0.5) * len * 0.9 * spread,
      Math.max(1, h * 0.0062 * g),
      css(
        base.map((v) => v + (r() - 0.5) * 14),
        k,
      ),
    );
  }
}

/** 바닥만. 하늘(또는 벽), 멀리 선 사람 다리, 바닥 */
export function drawFloor(x, w, h, floor, seed = 7) {
  const F = FLOORS[floor];
  const base = rgb(F.color);
  const r = seeded(seed);
  const hz = h * HORIZON;
  const wood = floor === 'wood';
  const dusk = floor === 'dusk';
  const sky = x.createLinearGradient(0, 0, 0, hz);
  if (wood) {
    sky.addColorStop(0, '#e4ddcd');
    sky.addColorStop(1, '#d6cdb9');
  } else if (dusk) {
    sky.addColorStop(0, '#27355a');
    sky.addColorStop(1, '#8a86a0');
  } else {
    sky.addColorStop(0, '#bcd3e4');
    sky.addColorStop(1, '#e6ebe6');
  }
  x.fillStyle = sky;
  x.fillRect(0, 0, w, hz + 2);
  if (wood) {
    x.fillStyle = '#f0ebde';
    x.fillRect(0, hz - h * 0.035, w, h * 0.035);
    x.fillStyle = 'rgba(80,60,40,.25)';
    x.fillRect(0, hz - 1, w, 2);
  } else
    for (let i = 0; i < 26; i++) {
      const cx = r() * w;
      const s = h * (0.02 + r() * 0.045);
      x.fillStyle = css(base, dusk ? 0.55 : 0.62 + r() * 0.25);
      x.beginPath();
      x.ellipse(cx, hz, s * 1.9, s, 0, Math.PI, 0);
      x.fill();
    } // 먼 덤불
  const g = x.createLinearGradient(0, hz, 0, h);
  g.addColorStop(0, css(base, wood ? 0.98 : 0.74));
  g.addColorStop(1, css(base, wood ? 0.86 : 0.6));
  x.fillStyle = g;
  x.fillRect(0, hz, w, h - hz);
  if (wood) {
    const vx = w * 0.5;
    const vy = hz - h * 0.5;
    for (let i = -14; i <= 14; i++) {
      const bx = vx + i * w * 0.17;
      const k = (hz - vy) / (h - vy);
      const nx = vx + (bx - vx) * k;
      x.beginPath();
      x.moveTo(nx, hz);
      x.lineTo(bx, h);
      x.lineTo(bx + w * 0.17, h);
      x.lineTo(vx + (bx + w * 0.17 - vx) * k, hz);
      x.fillStyle = css(base, 0.88 + r() * 0.24, 0.75);
      x.fill();
      x.strokeStyle = 'rgba(60,36,16,.38)';
      x.lineWidth = Math.max(1, w * 0.002);
      x.beginPath();
      x.moveTo(nx, hz);
      x.lineTo(bx, h);
      x.stroke();
      for (let j = 0; j < 9; j++) {
        const t0 = r();
        const t1 = Math.min(1, t0 + 0.1 + r() * 0.2);
        const o = r();
        const at = (t) => {
          const y = hz + (h - hz) * t;
          const kk = (y - vy) / (h - vy);
          return [vx + (bx + o * w * 0.17 - vx) * kk, y];
        };
        x.strokeStyle = css(base, 0.7, 0.22);
        x.lineWidth = 1;
        x.beginPath();
        x.moveTo(...at(t0));
        x.lineTo(...at(t1));
        x.stroke();
      }
    }
  }
  legs(x, w, h, dusk ? 0.5 : 1);
  if (!wood) {
    blades(
      x,
      w,
      hz,
      h * 1.06,
      h,
      Math.round((w * h) / (w > 800 ? 95 : 62)),
      base,
      r,
      floor === 'dry' ? 1.7 : 1,
    );
    if (!dusk)
      for (let i = 0; i < 5; i++) {
        const y = h * (0.34 + r() * 0.6);
        const s = h * 0.011 * grow(y, h) * 1.5;
        const fx = w * (0.04 + r() * 0.92);
        x.fillStyle = floor === 'dry' ? '#7a5a33' : '#e9c93a';
        x.beginPath();
        for (let k = 0; k < 7; k++) {
          const a = (k / 7) * 6.283;
          x.ellipse(
            fx + Math.cos(a) * s * 0.6,
            y + Math.sin(a) * s * 0.35,
            s * 0.55,
            s * 0.3,
            a,
            0,
            6.3,
          );
        }
        x.fill();
      }
  }
}
/** 던져 준 사람의 다리. 개의 눈높이라 무릎 아래만 보인다 */
function legs(x, w, h, dim) {
  const s = Math.min(w * 0.115, h * 0.1);
  const bx = w * 0.79;
  const foot = h * 0.335;
  for (const [dx, f] of [
    [-0.62, 1],
    [0.62, 1.05],
  ]) {
    const cx = bx + dx * s;
    x.fillStyle = css([52, 66, 104], dim);
    x.beginPath();
    x.moveTo(cx - s * 0.4, -2);
    x.lineTo(cx + s * 0.42, -2);
    x.lineTo(cx + s * 0.33, foot * 0.86 * f);
    x.lineTo(cx - s * 0.33, foot * 0.86 * f);
    x.fill();
    x.fillStyle = css([34, 44, 74], dim, 0.6);
    x.fillRect(cx - s * 0.34, foot * 0.8 * f, s * 0.68, foot * 0.06);
    x.fillStyle = css([236, 234, 226], dim);
    x.beginPath();
    x.ellipse(cx - s * 0.14, foot * 0.95 * f, s * 0.62, s * 0.27, 0, 0, 6.3);
    x.fill();
    x.fillStyle = css([150, 146, 134], dim);
    x.fillRect(cx - s * 0.74, foot * f, s * 1.18, s * 0.1);
  }
}

const shade = (x, cx, cy, r, c, dim) => {
  const g = x.createRadialGradient(cx - r * 0.35, cy - r * 0.45, r * 0.1, cx, cy, r * 1.25);
  const k = rgb(c);
  g.addColorStop(
    0,
    css(
      k.map((v) => v + 34),
      1.05 * dim,
    ),
  );
  g.addColorStop(0.45, css(k, dim));
  g.addColorStop(1, css(k, 0.62 * dim));
  return g;
};
/** 장난감 하나. bite(0~1)는 링이 물려 속이 드러난 정도 */
export function drawToy(x, shape, colors, cx, cy, r, { dim = 1, core = null, bite = 0 } = {}) {
  const c = colors[0];
  x.save();
  x.translate(cx, cy);
  if (shape === 'kong') {
    for (const [oy, k] of [
      [0.42, 1],
      [-0.32, 0.78],
      [-0.88, 0.52],
    ]) {
      x.fillStyle = shade(x, 0, oy * r, r * k, c, dim);
      x.beginPath();
      x.ellipse(0, oy * r, r * k, r * k * 0.66, 0, 0, 6.3);
      x.fill();
    }
    x.fillStyle = css(rgb(c), 0.55 * dim);
    x.beginPath();
    x.ellipse(0, -1.12 * r, r * 0.2, r * 0.08, 0, 0, 6.3);
    x.fill();
    x.fillStyle = `rgba(255,255,255,${0.2 * dim})`;
    x.beginPath();
    x.ellipse(-0.42 * r, 0.2 * r, r * 0.2, r * 0.1, -0.6, 0, 6.3);
    x.fill();
  } else if (shape === 'ball') {
    x.fillStyle = shade(x, 0, 0, r, c, dim);
    x.beginPath();
    x.arc(0, 0, r, 0, 6.3);
    x.fill();
    x.save();
    x.clip();
    x.strokeStyle = css(rgb(colors[1] || c), dim);
    x.lineWidth = r * 0.42;
    x.beginPath();
    x.ellipse(0, r * 0.05, r * 1.15, r * 0.42, -0.35, 0, 6.3);
    x.stroke();
    x.restore();
    x.fillStyle = `rgba(255,255,255,${0.3 * dim})`;
    x.beginPath();
    x.ellipse(-0.4 * r, -0.5 * r, r * 0.22, r * 0.12, -0.6, 0, 6.3);
    x.fill();
  } else if (shape === 'bone') {
    x.rotate(-0.22);
    x.fillStyle = shade(x, 0, 0, r * 1.4, c, dim);
    x.beginPath();
    for (const s of [-1, 1]) {
      x.ellipse(s * r * 1.05, -r * 0.3, r * 0.46, r * 0.42, 0, 0, 6.3);
      x.closePath();
      x.moveTo(s * r * 1.5, r * 0.3);
      x.ellipse(s * r * 1.05, r * 0.3, r * 0.46, r * 0.42, 0, 0, 6.3);
      x.closePath();
    }
    x.rect(-r * 1.05, -r * 0.36, r * 2.1, r * 0.72);
    x.fill('nonzero');
  } else {
    const R = r * 1.05;
    const t = r * 0.52;
    x.scale(1, 0.72);
    x.lineWidth = t;
    x.strokeStyle = css(rgb(c), 0.62 * dim);
    x.beginPath();
    x.arc(0, t * 0.16, R, 0, 6.3);
    x.stroke();
    x.strokeStyle = css(rgb(c), dim);
    x.lineWidth = t * 0.86;
    x.beginPath();
    x.arc(0, 0, R, 0, 6.3);
    x.stroke();
    x.strokeStyle = css(
      rgb(c).map((v) => v + 40),
      dim,
      0.55,
    );
    x.lineWidth = t * 0.16;
    x.beginPath();
    x.arc(0, -t * 0.12, R, 3.6, 5.4);
    x.stroke();
    if (bite > 0) {
      const a0 = 0.5;
      const a1 = a0 + 1.15 * Math.min(1, 0.35 + bite * 0.65);
      const wob = (a, k) => R + Math.sin(a * 17) * t * 0.06 + k * t * 0.36;
      x.beginPath();
      for (let a = a0; a <= a1; a += 0.05)
        x.lineTo(Math.cos(a) * wob(a, 1.1), Math.sin(a) * wob(a, 1.1));
      for (let a = a1; a >= a0; a -= 0.05)
        x.lineTo(Math.cos(a) * wob(a, -0.75), Math.sin(a) * wob(a, -0.75));
      x.closePath();
      x.fillStyle = css(rgb(c), 0.7 * dim);
      x.fill();
      if (bite > 0.55 && core) {
        x.beginPath();
        for (let a = a0 + 0.1; a <= a1 - 0.1; a += 0.05)
          x.lineTo(Math.cos(a) * wob(a, 0.75), Math.sin(a) * wob(a, 0.75));
        for (let a = a1 - 0.1; a >= a0 + 0.1; a -= 0.05)
          x.lineTo(Math.cos(a) * wob(a, -0.45), Math.sin(a) * wob(a, -0.45));
        x.closePath();
        x.fillStyle = css(rgb(core), dim);
        x.fill();
      }
    }
  }
  x.restore();
}
/** 장난감 발치를 덮는 풀. 이게 있어야 바닥에 놓인 것처럼 보인다 */
export function tuft(x, cx, cy, r, floor, seed = 3, h = 500) {
  if (floor === 'wood') return;
  const q = seeded(seed);
  const base = rgb(FLOORS[floor].color);
  for (let i = 0; i < 74; i++) {
    const bx = cx + (q() - 0.5) * r * 3.8;
    const by = cy + r * (0.95 + q() * 0.7);
    const len = r * (0.8 + q() * 1.7);
    blade(
      x,
      bx,
      by,
      len,
      (q() - 0.5) * len * 0.8,
      Math.max(1.3, r * 0.12),
      css(
        base.map((v) => v + (q() - 0.5) * 14),
        0.62 + q() * 0.72,
      ),
    );
  }
}

/** 한 장면: 바닥은 한 번만 그려 두고 장난감 둘레만 다시 그린다 */
export class Yard {
  constructor(canvas) {
    this.c = canvas;
    this.x = canvas.getContext('2d');
    this.key = '';
  }
  size(w, h) {
    const d = Math.min(1.5, Math.max(1, globalThis.devicePixelRatio || 1));
    this.w = Math.round(w * (w > 800 ? 1 : d));
    this.h = Math.round(h * (w > 800 ? 1 : d));
    if (this.c.width !== this.w || this.c.height !== this.h) {
      this.c.width = this.w;
      this.c.height = this.h;
      this.key = '';
    }
  }
  floor(floor, seed = 7) {
    const key = [floor, seed, this.w, this.h].join();
    if (key === this.key) return;
    this.key = key;
    this.kind = floor;
    this.human = make(this.w, this.h);
    drawFloor(
      this.human.getContext('2d', { willReadFrequently: true }),
      this.w,
      this.h,
      floor,
      seed,
    );
    const k = 0.62;
    const s = make(this.w * k, this.h * k);
    const sx = s.getContext('2d', { willReadFrequently: true });
    sx.drawImage(this.human, 0, 0, s.width, s.height);
    const im = sx.getImageData(0, 0, s.width, s.height);
    dogPixels(im.data);
    sx.putImageData(im, 0, 0);
    this.dog = s;
  } // 개의 시력은 사람보다 흐리다고 알려져 조금 뭉갠다
  /** @param t {{shape,colors,x,y,core,bite,seed}} x,y는 0~1 */
  draw(view, t, { fly = 1, marks = [] } = {}) {
    const { x, w, h } = this;
    x.imageSmoothingEnabled = true;
    x.drawImage(view === 'dog' ? this.dog : this.human, 0, 0, w, h);
    if (t) {
      const r = toyR(w, h, t.y);
      const P = Math.ceil(r * 3.2);
      const dim = FLOORS[this.kind].dim || 1;
      const tx = t.x * w;
      const ty = t.y * h;
      let X = tx;
      let Y = ty;
      if (fly < 1) {
        const e = fly;
        X = w * 0.7 + (tx - w * 0.7) * e;
        Y = -r + (ty + r) * e * e - Math.sin(e * Math.PI) * h * 0.12;
      }
      const s = make(P * 2, P * 2);
      const sx = s.getContext('2d', { willReadFrequently: true });
      if (fly >= 1) {
        sx.fillStyle = 'rgba(20,18,6,.3)';
        sx.beginPath();
        sx.ellipse(P, P + r * 0.95, r * 1.15, r * 0.3, 0, 0, 6.3);
        sx.fill();
      }
      sx.save();
      if (fly < 1) {
        sx.translate(P, P);
        sx.rotate(fly * 7);
        sx.translate(-P, -P);
      }
      drawToy(sx, t.shape, t.colors, P, P, r, { dim, core: t.core, bite: t.bite });
      sx.restore();
      if (fly >= 1) tuft(sx, P, P, r, this.kind, t.seed || 3);
      if (view === 'dog') {
        const im = sx.getImageData(0, 0, P * 2, P * 2);
        dogPixels(im.data);
        sx.putImageData(im, 0, 0);
      }
      x.drawImage(s, X - P, Y - P);
    }
    for (const m of marks)
      paw(x, m.x * w, m.y * h, Math.max(9, h * 0.024) * grow(m.y * h, h) * 1.2, m.a, m.r);
  }
  /** 키보드로 옮기는 코 */
  nose(n) {
    const { x, w, h } = this;
    const X = n.x * w;
    const Y = n.y * h;
    const s = Math.max(12, h * 0.03);
    x.strokeStyle = '#fff';
    x.lineWidth = Math.max(2, h * 0.006);
    x.beginPath();
    x.ellipse(X, Y, s * 1.2, s * 0.85, 0, 0, 6.3);
    x.stroke();
    x.fillStyle = 'rgba(28,25,8,.85)';
    x.beginPath();
    x.ellipse(X, Y, s * 0.6, s * 0.42, 0, 0, 6.3);
    x.fill();
  }
}
function paw(x, cx, cy, s, a, rot) {
  x.save();
  x.translate(cx, cy);
  x.rotate(rot);
  x.fillStyle = `rgba(28,25,8,${0.62 * a})`;
  x.beginPath();
  x.ellipse(0, s * 0.35, s * 0.62, s * 0.5, 0, 0, 6.3);
  for (const [dx, dy] of [
    [-0.72, -0.2],
    [-0.27, -0.62],
    [0.27, -0.62],
    [0.72, -0.2],
  ]) {
    x.moveTo(dx * s + s * 0.24, dy * s);
    x.ellipse(dx * s, dy * s, s * 0.24, s * 0.3, 0, 0, 6.3);
  }
  x.fill();
  x.restore();
}
/** 장난감 하나를 바닥 가운데 놓은 네모 그림(사람 눈 색). 카메라 대신 쓰는 보기와 카드에 쓴다 */
export function still(size, floor, t) {
  const c = make(size, size);
  const x = c.getContext('2d', { willReadFrequently: true });
  const big = make(size * 1.25, size * 1.25);
  const bx = big.getContext('2d');
  drawFloor(bx, big.width, big.height, floor, 11);
  x.drawImage(big, -size * 0.125, -size * 0.25);
  const r = size * 0.115;
  if (floor === 'wood') {
    x.fillStyle = 'rgba(20,18,6,.3)';
    x.beginPath();
    x.ellipse(size / 2, size / 2 + r * 0.95, r * 1.2, r * 0.3, 0, 0, 6.3);
    x.fill();
  }
  drawToy(x, t.shape, t.colors, size / 2, size / 2, r, { dim: FLOORS[floor].dim || 1 });
  tuft(x, size / 2, size / 2, r, floor, 5);
  return c;
}
