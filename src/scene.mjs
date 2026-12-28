// 개 눈높이의 바닥을 캔버스에 그린다. 사람 눈 색으로 그린 뒤 픽셀을 vision.mjs로 바꿔 개 눈 근사를 만든다.
import {blade, css, drawToy, fade, line, make, oval} from './toys.mjs'
import {pen, seeded, shape, tinted, toDog} from './toys.mjs'
import {FLOORS, rgb} from './vision.mjs'

export const HORIZON = 0.2
const grow = (y, h) => 0.3 + 1.0 * Math.max(0, (y / h - HORIZON) / (1 - HORIZON))
export const toyR = (w, h, y) => Math.max(13, Math.min(w, h * 0.95) * 0.05 * grow(y * h, h) * 1.35)
function blades(x, w, y0, h, n, base, r, spread) {
	const y1 = h * 1.06
	const ys = Array.from({length: n}, () => y0 + (y1 - y0) * r() ** 0.8).sort((a, b) => a - b)
	for (const y of ys) {
		const g = grow(y, h)
		const len = h * 0.075 * g * (0.55 + r() * 0.8)
		const k = 0.62 + r() * 0.72
		const bx = r() * w
		const lean = (r() - 0.5) * len * 0.9 * spread
		blade(x, bx, y + len * 0.3, len, lean, Math.max(1, h * 0.0062 * g), css(tinted(base, r), k))
	}
}

function drawFloor(x, w, h, floor, seed) {
	const base = rgb(FLOORS[floor].color)
	const r = seeded(seed)
	const hz = h * HORIZON
	const [wood, dusk, dry] = ['wood', 'dusk', 'dry'].map(k => k === floor)
	const [top, low] = wood
		? ['#e4ddcd', '#d6cdb9']
		: dusk
			? ['#27355a', '#8a86a0']
			: ['#bcd3e4', '#e6ebe6']
	x.fillStyle = fade(x.createLinearGradient(0, 0, 0, hz), [0, top], [1, low])
	x.fillRect(0, 0, w, hz + 2)
	if (wood) {
		x.fillStyle = '#f0ebde'
		x.fillRect(0, hz - h * 0.035, w, h * 0.035)
		x.fillStyle = 'rgba(80,60,40,.25)'
		x.fillRect(0, hz - 1, w, 2)
	} else
		for (let i = 0; i < 26; i++) {
			const cx = r() * w
			const s = h * (0.02 + r() * 0.045)
			const bush = css(base, dusk ? 0.55 : 0.62 + r() * 0.25)
			oval(x, bush, cx, hz, s * 1.9, s, 0, Math.PI, 0)
		}
	const [far, near] = wood ? [0.98, 0.86] : [0.74, 0.6]
	const ground = x.createLinearGradient(0, hz, 0, h)
	x.fillStyle = fade(ground, [0, css(base, far)], [1, css(base, near)])
	x.fillRect(0, hz, w, h - hz)
	if (wood) planks(x, w, h, hz, base, r)
	legs(x, w, h, dusk ? 0.5 : 1)
	if (wood) return
	const count = Math.round((w * h) / (w > 800 ? 95 : 62))
	blades(x, w, hz, h, count, base, r, dry ? 1.7 : 1)
	for (let i = 0; i < (dusk ? 0 : 5); i++) {
		const y = h * (0.34 + r() * 0.6)
		const s = h * 0.011 * grow(y, h) * 1.5
		const fx = w * (0.04 + r() * 0.92)
		x.fillStyle = dry ? '#7a5a33' : '#e9c93a'
		x.beginPath()
		for (let k = 0; k < 7; k++) {
			const a = (k / 7) * 6.283
			const [cx, cy] = [fx + Math.cos(a) * s * 0.6, y + Math.sin(a) * s * 0.35]
			x.ellipse(cx, cy, s * 0.55, s * 0.3, a, 0, 6.3)
		}
		x.fill()
	}
}
function planks(x, w, h, hz, base, r) {
	const vx = w * 0.5
	const vy = hz - h * 0.5
	const wide = w * 0.17
	const at = (bx, y) => [vx + ((bx - vx) * (y - vy)) / (h - vy), y]
	for (let i = -14; i <= 14; i++) {
		const bx = vx + i * wide
		const board = [at(bx, hz), [bx, h], [bx + wide, h], at(bx + wide, hz)]
		shape(x, css(base, 0.88 + r() * 0.24, 0.75), board)
		line(x, 'rgba(60,36,16,.38)', Math.max(1, w * 0.002), board.slice(0, 2))
		for (let j = 0; j < 9; j++) {
			const t0 = r()
			const t1 = Math.min(1, t0 + 0.1 + r() * 0.2)
			const o = bx + r() * wide
			line(
				x,
				css(base, 0.7, 0.22),
				1,
				[t0, t1].map(t => at(o, hz + (h - hz) * t))
			)
		}
	}
}
function legs(x, w, h, dim) {
	const s = Math.min(w * 0.115, h * 0.1)
	const foot = h * 0.335
	for (const [dx, f] of [
		[-0.62, 1],
		[0.62, 1.05]
	]) {
		const cx = w * 0.79 + dx * s
		const cuff = foot * 0.86 * f
		shape(x, css([52, 66, 104], dim), [
			[cx - s * 0.4, -2],
			[cx + s * 0.42, -2],
			[cx + s * 0.33, cuff],
			[cx - s * 0.33, cuff]
		])
		x.fillStyle = css([34, 44, 74], dim, 0.6)
		x.fillRect(cx - s * 0.34, foot * 0.8 * f, s * 0.68, foot * 0.06)
		oval(x, css([236, 234, 226], dim), cx - s * 0.14, foot * 0.95 * f, s * 0.62, s * 0.27)
		x.fillStyle = css([150, 146, 134], dim)
		x.fillRect(cx - s * 0.74, foot * f, s * 1.18, s * 0.1)
	}
}

function tuft(x, cx, cy, r, floor, seed) {
	if (floor === 'wood') return
	const q = seeded(seed)
	const base = rgb(FLOORS[floor].color)
	for (let i = 0; i < 74; i++) {
		const bx = cx + (q() - 0.5) * r * 3.8
		const by = cy + r * (0.95 + q() * 0.7)
		const len = r * (0.8 + q() * 1.7)
		const lean = (q() - 0.5) * len * 0.8
		blade(x, bx, by, len, lean, Math.max(1.3, r * 0.12), css(tinted(base, q), 0.62 + q() * 0.72))
	}
}
const SHADOW = 'rgba(20,18,6,.3)'

export class Yard {
	constructor(canvas) {
		this.c = canvas
		this.x = canvas.getContext('2d')
		this.key = ''
	}
	size(w, h) {
		const d = w > 800 ? 1 : Math.min(1.5, Math.max(1, globalThis.devicePixelRatio || 1))
		this.w = Math.round(w * d)
		this.h = Math.round(h * d)
		if (this.c.width === this.w && this.c.height === this.h) return
		Object.assign(this.c, {width: this.w, height: this.h})
		this.key = ''
	}
	floor(floor, seed = 7) {
		const key = [floor, seed, this.w, this.h].join()
		if (key === this.key) return
		Object.assign(this, {key, kind: floor, human: make(this.w, this.h)})
		drawFloor(pen(this.human), this.w, this.h, floor, seed)
		this.dog = make(this.w * 0.62, this.h * 0.62)
		const {width, height} = this.dog
		pen(this.dog).drawImage(this.human, 0, 0, width, height)
		toDog(pen(this.dog), width, height)
	}
	draw(view, t, {fly = 1, marks = []} = {}) {
		const {x, w, h} = this
		x.drawImage(view === 'dog' ? this.dog : this.human, 0, 0, w, h)
		const r = toyR(w, h, t.y)
		const P = Math.ceil(r * 3.2)
		let X = t.x * w
		let Y = t.y * h
		const s = make(P * 2, P * 2)
		const sx = pen(s)
		if (fly >= 1) oval(sx, SHADOW, P, P + r * 0.95, r * 1.15, r * 0.3)
		sx.save()
		if (fly < 1) {
			X = w * 0.7 + (X - w * 0.7) * fly
			Y = -r + (Y + r) * fly * fly - Math.sin(fly * Math.PI) * h * 0.12
			sx.translate(P, P)
			sx.rotate(fly * 7)
			sx.translate(-P, -P)
		}
		const dim = FLOORS[this.kind].dim || 1
		drawToy(sx, t.shape, t.colors, P, P, r, {dim, core: t.core, bite: t.bite})
		sx.restore()
		if (fly >= 1) tuft(sx, P, P, r, this.kind, t.seed || 3)
		if (view === 'dog') toDog(sx, P * 2, P * 2)
		x.drawImage(s, X - P, Y - P)
		for (const m of marks)
			paw(x, m.x * w, m.y * h, Math.max(9, h * 0.024) * grow(m.y * h, h) * 1.2, m.a, m.r)
	}
	nose(n) {
		const {x, h} = this
		const [X, Y] = [n.x * this.w, n.y * h]
		const s = Math.max(12, h * 0.03)
		x.strokeStyle = '#fff'
		x.lineWidth = Math.max(2, h * 0.006)
		x.beginPath()
		x.ellipse(X, Y, s * 1.2, s * 0.85, 0, 0, 6.3)
		x.stroke()
		oval(x, 'rgba(28,25,8,.85)', X, Y, s * 0.6, s * 0.42)
	}
}
function paw(x, cx, cy, s, a, rot) {
	x.save()
	x.translate(cx, cy)
	x.rotate(rot)
	x.fillStyle = `rgba(28,25,8,${0.62 * a})`
	x.beginPath()
	x.ellipse(0, s * 0.35, s * 0.62, s * 0.5, 0, 0, 6.3)
	for (const [dx, dy] of [
		[-0.72, -0.2],
		[-0.27, -0.62],
		[0.27, -0.62],
		[0.72, -0.2]
	]) {
		x.moveTo(dx * s + s * 0.24, dy * s)
		x.ellipse(dx * s, dy * s, s * 0.24, s * 0.3, 0, 0, 6.3)
	}
	x.fill()
	x.restore()
}
export function still(size, floor, t) {
	const c = make(size, size)
	const x = pen(c)
	const big = make(size * 1.25, size * 1.25)
	drawFloor(big.getContext('2d'), big.width, big.height, floor, 11)
	x.drawImage(big, -size * 0.125, -size * 0.25)
	const mid = size / 2
	const r = size * 0.115
	if (floor === 'wood') oval(x, SHADOW, mid, mid + r * 0.95, r * 1.2, r * 0.3)
	drawToy(x, t.shape, t.colors, mid, mid, r, {dim: FLOORS[floor].dim || 1})
	tuft(x, mid, mid, r, floor, 5)
	return c
}

