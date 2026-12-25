// 개 눈높이의 바닥과 장난감을 캔버스에 그린다. 사람 눈 색으로 그린 뒤 픽셀을 vision.mjs로 바꿔 개 눈 근사를 만든다.
import {dogPixels, rgb, FLOORS} from './vision.mjs'
export const seeded = s => () => {
	s |= 0
	s = (s + 0x6d2b79f5) | 0
	let t = Math.imul(s ^ (s >>> 15), 1 | s)
	t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t
	return ((t ^ (t >>> 14)) >>> 0) / 4294967296
}
const css = (c, k = 1, a = 1) =>
	`rgba(${c.map(v => Math.max(0, Math.min(255, Math.round(v * k)))).join()},${a})`
const lift = (c, n) => c.map(v => v + n)
export const HORIZON = 0.2
const grow = (y, h) => 0.3 + 1.0 * Math.max(0, (y / h - HORIZON) / (1 - HORIZON))
export const toyR = (w, h, y) => Math.max(13, Math.min(w, h * 0.95) * 0.05 * grow(y * h, h) * 1.35)
export const make = (w, h) =>
	Object.assign(document.createElement('canvas'), {
		width: Math.max(1, Math.round(w)),
		height: Math.max(1, Math.round(h))
	})
export const pen = c => c.getContext('2d', {willReadFrequently: true})

const oval = (x, c, cx, cy, rx, ry, turn = 0, from = 0, to = 6.3) => {
	x.fillStyle = c
	x.beginPath()
	x.ellipse(cx, cy, rx, ry, turn, from, to)
	x.fill()
}
const path = (x, points) => {
	x.beginPath()
	points.forEach(([a, b], i) => (i ? x.lineTo(a, b) : x.moveTo(a, b)))
}
const shape = (x, c, points) => {
	x.fillStyle = c
	path(x, points)
	x.fill()
}
const line = (x, c, width, points) => {
	x.strokeStyle = c
	x.lineWidth = width
	path(x, points)
	x.stroke()
}
const arc = (x, c, width, cy, r, from = 0, to = 6.3) => {
	x.strokeStyle = c
	x.lineWidth = width
	x.beginPath()
	x.arc(0, cy, r, from, to)
	x.stroke()
}
const fade = (g, ...stops) => {
	for (const [at, c] of stops) g.addColorStop(at, c)
	return g
}
export const toDog = (x, w, h) => {
	const im = x.getImageData(0, 0, w, h)
	dogPixels(im.data)
	x.putImageData(im, 0, 0)
}

function blade(x, bx, by, len, lean, wid, c) {
	x.beginPath()
	x.moveTo(bx - wid / 2, by)
	x.quadraticCurveTo(bx + lean * 0.35, by - len * 0.6, bx + lean, by - len)
	x.quadraticCurveTo(bx + lean * 0.45 + wid * 0.5, by - len * 0.55, bx + wid / 2, by)
	x.fillStyle = c
	x.fill()
}
const tinted = (base, r) => base.map(v => v + (r() - 0.5) * 14)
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

const shade = (x, cy, r, c, dim) =>
	fade(
		x.createRadialGradient(-r * 0.35, cy - r * 0.45, r * 0.1, 0, cy, r * 1.25),
		[0, css(lift(rgb(c), 34), 1.05 * dim)],
		[0.45, css(rgb(c), dim)],
		[1, css(rgb(c), 0.62 * dim)]
	)
const TOYS = {
	kong(x, r, [c], {dim}) {
		for (const [oy, k] of [
			[0.42, 1],
			[-0.32, 0.78],
			[-0.88, 0.52]
		])
			oval(x, shade(x, oy * r, r * k, c, dim), 0, oy * r, r * k, r * k * 0.66)
		oval(x, css(rgb(c), 0.55 * dim), 0, -1.12 * r, r * 0.2, r * 0.08)
		oval(x, `rgba(255,255,255,${0.2 * dim})`, -0.42 * r, 0.2 * r, r * 0.2, r * 0.1, -0.6)
	},
	ball(x, r, [c, band = c], {dim}) {
		x.fillStyle = shade(x, 0, r, c, dim)
		x.beginPath()
		x.arc(0, 0, r, 0, 6.3)
		x.fill()
		x.save()
		x.clip()
		x.strokeStyle = css(rgb(band), dim)
		x.lineWidth = r * 0.42
		x.beginPath()
		x.ellipse(0, r * 0.05, r * 1.15, r * 0.42, -0.35, 0, 6.3)
		x.stroke()
		x.restore()
		oval(x, `rgba(255,255,255,${0.3 * dim})`, -0.4 * r, -0.5 * r, r * 0.22, r * 0.12, -0.6)
	},
	bone(x, r, [c], {dim}) {
		x.rotate(-0.22)
		x.fillStyle = shade(x, 0, r * 1.4, c, dim)
		x.beginPath()
		for (const s of [-1, 1]) {
			x.ellipse(s * r * 1.05, -r * 0.3, r * 0.46, r * 0.42, 0, 0, 6.3)
			x.closePath()
			x.moveTo(s * r * 1.5, r * 0.3)
			x.ellipse(s * r * 1.05, r * 0.3, r * 0.46, r * 0.42, 0, 0, 6.3)
			x.closePath()
		}
		x.rect(-r * 1.05, -r * 0.36, r * 2.1, r * 0.72)
		x.fill('nonzero')
	},
	/** bite(0~1)는 물려서 속이 드러난 정도 */
	ring(x, r, [c], {dim, core, bite}) {
		const R = r * 1.05
		const t = r * 0.52
		x.scale(1, 0.72)
		arc(x, css(rgb(c), 0.62 * dim), t, t * 0.16, R)
		arc(x, css(rgb(c), dim), t * 0.86, 0, R)
		arc(x, css(lift(rgb(c), 40), dim, 0.55), t * 0.16, -t * 0.12, R, 3.6, 5.4)
		if (!bite) return
		const end = 0.5 + 1.15 * Math.min(1, 0.35 + bite * 0.65)
		const torn = (fill, inset, outer, inner) => {
			const [a0, a1] = [0.5 + inset, end - inset]
			const at = (a, k) => {
				const far = R + Math.sin(a * 17) * t * 0.06 + k * t * 0.36
				return [Math.cos(a) * far, Math.sin(a) * far]
			}
			const edge = []
			for (let a = a0; a <= a1; a += 0.05) edge.push(at(a, outer))
			for (let a = a1; a >= a0; a -= 0.05) edge.push(at(a, inner))
			shape(x, fill, edge)
		}
		torn(css(rgb(c), 0.7 * dim), 0, 1.1, -0.75)
		if (bite > 0.55 && core) torn(css(rgb(core), dim), 0.1, 0.75, -0.45)
	}
}
export function drawToy(x, kind, colors, cx, cy, r, {dim = 1, core = null, bite = 0} = {}) {
	x.save()
	x.translate(cx, cy)
	;(TOYS[kind] || TOYS.ring)(x, r, colors, {dim, core, bite})
	x.restore()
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

let ac
export const audio = () => {
	try {
		ac ||= new (window.AudioContext || window.webkitAudioContext)()
		if (ac.state === 'suspended') ac.resume()
	} catch {}
	return ac
}
export function noise(len, freq, q, vol, type = 'bandpass') {
	const a = audio()
	if (!a) return
	const buffer = a.createBuffer(1, a.sampleRate * len, a.sampleRate)
	const d = buffer.getChannelData(0)
	const swell = i => Math.sin((Math.PI * i) / d.length) ** 0.6 * (0.5 + 0.5 * Math.sin(i / 260))
	for (let i = 0; i < d.length; i++) d[i] = (Math.random() * 2 - 1) * swell(i)
	const from = new AudioBufferSourceNode(a, {buffer})
	const filter = new BiquadFilterNode(a, {type, frequency: freq, Q: q})
	const loud = new GainNode(a, {gain: vol})
	from.connect(filter).connect(loud).connect(a.destination)
	from.start()
}
export const rustle = () => {
	noise(0.16, 3400 + Math.random() * 1600, 0.8, 0.16)
	navigator.vibrate?.(9)
}
export const thud = () => ac && noise(0.09, 190, 1, 0.5, 'lowpass')
export function chomp() {
	const a = audio()
	navigator.vibrate?.([14, 40, 22])
	if (!a) return
	for (const [wait, f] of [
		[0, 620],
		[0.09, 880]
	]) {
		const t = a.currentTime + wait
		const tone = new OscillatorNode(a, {type: 'triangle', frequency: f})
		const g = new GainNode(a, {gain: 0.0001})
		tone.frequency.setValueAtTime(f, t)
		tone.frequency.exponentialRampToValueAtTime(f * 1.5, t + 0.09)
		g.gain.setValueAtTime(0.0001, t)
		g.gain.exponentialRampToValueAtTime(0.13, t + 0.015)
		g.gain.exponentialRampToValueAtTime(0.0001, t + 0.15)
		tone.connect(g).connect(a.destination)
		tone.start(t)
		tone.stop(t + 0.17)
	}
}
