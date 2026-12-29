// 잔디밭과 장난감, 던져 준 사람의 다리를 캔버스에 그린다. 사진은 쓰지 않는다. 장난감의 선은 data/shapes.json
import {FLOORS, T, contrast, rgb, tell, toDog} from './vision.mjs'

/* 1. 붓과 장난감 */
const seeded = s => () => {
	s = (s + 0x6d2b79f5) | 0
	let t = Math.imul(s ^ (s >>> 15), 1 | s)
	t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t
	return ((t ^ (t >>> 14)) >>> 0) / 4294967296
}
const css = (c, k, a = 1) => `rgba(${c.map(v => Math.min(255, Math.round(v * k))).join()},${a})`
export const make = (w, h = w) => {
	const [width, height] = [w, h].map(v => Math.max(1, Math.round(v)))
	return Object.assign(document.createElement('canvas'), {width, height})
}
export const pen = c => c.getContext('2d', {willReadFrequently: true})
const oval = (x, fill, cx, cy, rx, ry) => {
	x.fillStyle = fill
	x.beginPath()
	x.ellipse(cx, cy, rx, ry, 0, 0, 6.3)
	x.fill()
}
const fade = (g, ...stops) => (stops.forEach(stop => g.addColorStop(...stop)), g)
/** 장난감, 발자국, 다리의 선은 data/shapes.json에 있다(반지름 1). bite(0~4)는 링을 문 횟수 */
export function drawToy(x, {shape, colors, core, bite}, cx, cy, r, dim = 1, turn = 0) {
	const [a, band = a] = colors
	const ink = {a, band, core, white: '#ffffff'}
	const parts = [...T.shapes[shape], ...(T.shapes[shape + bite] || [])]
	x.save()
	x.translate(cx, cy)
	x.rotate(turn)
	x.scale(r, r)
	for (const {d, by = 'a', k = 1, up = 0, alpha = 1, glow, line} of parts) {
		const [path, c] = [new Path2D(d), rgb(ink[by]).map(v => v + up)]
		x.fillStyle = by === 'white' ? css(c, 1, alpha * dim) : css(c, k * dim, alpha)
		if (glow) {
			const [x0, y0, x1, y1, r] = glow
			const lit = css(c.map(v => v + 34), 1.05 * dim)
			const g = x.createRadialGradient(x0, y0, r * 0.1, x1, y1, r * 1.25)
			x.fillStyle = fade(g, [0, lit], [0.45, css(c, dim)], [1, css(c, 0.62 * dim)])
		}
		if (line) {
			Object.assign(x, {strokeStyle: x.fillStyle, lineWidth: line})
			x.clip(new Path2D(parts[0].d)) // 공의 줄무늬는 공 안쪽에만
			x.stroke(path)
		} else x.fill(path)
	}
	x.restore()
}

/* 2. 개 눈높이의 바닥. 사람 눈 색으로 그린 뒤 픽셀을 바꿔 개 눈 화면을 만든다 */
export const HORIZON = 0.2
const near = y => 0.3 + Math.max(0, (y - HORIZON) / (1 - HORIZON))
const toyR = (w, h, y) => Math.max(13, Math.min(w, h * 0.95) * 0.0675 * near(y))
function blade(x, bx, by, len, lean, wide, base, r) {
	const c = base.map(v => v + (r() - 0.5) * 14)
	x.fillStyle = css(c, 0.62 + r() * 0.72)
	x.beginPath()
	x.moveTo(bx - wide / 2, by)
	x.quadraticCurveTo(bx + lean * 0.35, by - len * 0.6, bx + lean, by - len)
	x.quadraticCurveTo(bx + lean * 0.45 + wide / 2, by - len * 0.55, bx + wide / 2, by)
	x.fill()
}
const SKY = {wood: ['#e4ddcd', '#d6cdb9'], dusk: ['#27355a', '#8a86a0']}
function drawFloor(x, w, h, floor, seed) {
	const {color, dim = 1} = FLOORS[floor]
	const [base, r, hz] = [rgb(color), seeded(seed), h * HORIZON]
	const [wood, dry] = [floor === 'wood', floor === 'dry']
	const paint = (top, low, from, to) => {
		x.fillStyle = fade(x.createLinearGradient(0, from, 0, to), [0, top], [1, low])
		x.fillRect(0, from, w, to - from + 2)
	}
	paint(...(SKY[floor] || ['#bcd3e4', '#e6ebe6']), 0, hz)
	for (let i = 0; i < (wood ? 0 : 26); i++) {
		const s = h * (0.02 + r() * 0.045)
		oval(x, css(base, 0.58 + r() * 0.25), r() * w, hz, s * 1.9, s)
	}
	paint(css(base, wood ? 0.98 : 0.74), css(base, wood ? 0.86 : 0.6), hz, h)
	if (wood) planks(x, w, h, hz, base, r)
	// 던져 준 사람의 다리. “물어 와!”가 누구의 말인지 글 없이 알린다
	const s = Math.min(w * 0.115, h * 0.1)
	const leg = {shape: 'leg', colors: ['#344268', '#eceae2'], core: '#969286'}
	drawToy(x, leg, w * 0.79 - 0.62 * s, h * 0.335, s, dim)
	drawToy(x, leg, w * 0.79 + 0.62 * s, h * 0.352, s, dim)
	if (wood) return
	const count = Math.round((w * h) / (w > 800 ? 95 : 62))
	const ys = Array.from({length: count}, () => hz + (h * 1.06 - hz) * r() ** 0.8)
	for (const y of ys.sort((a, b) => a - b)) {
		const g = near(y / h)
		const len = h * 0.075 * g * (0.55 + r() * 0.8)
		const lean = (r() - 0.5) * len * (dry ? 1.5 : 0.9)
		blade(x, r() * w, y + len * 0.3, len, lean, Math.max(1, h * 0.0062 * g), base, r)
	}
	// 민들레 몇 송이. 노랑은 개 눈 화면에도 남는다
	for (const at of dim < 1 ? [] : [0.62, 0.09, 0.9, 0.31, 0.5]) {
		const [y, cx] = [0.34 + r() * 0.6, w * (at + r() * 0.08)]
		const s = h * 0.016 * near(y)
		oval(x, dry ? '#7a5a33' : '#e9c93a', cx, h * y, s, s * 0.6)
	}
}
function planks(x, w, h, hz, base, r) {
	const far = bx => w / 2 + (bx - w / 2) / 2.6
	const board = (fill, a, b) => {
		x.fillStyle = fill
		x.beginPath()
		for (const [i, j] of [[far(a), hz], [a, h], [b, h], [far(b), hz]]) x.lineTo(i, j)
		x.fill()
	}
	for (let i = -14; i <= 14; i++) {
		const a = w / 2 + i * w * 0.17
		board(css(base, 0.6), a + w * 0.1649, a + w * 0.17)
		board(css(base, 0.88 + r() * 0.24, 0.75), a, a + w * 0.1649)
	}
}
function settle(x, toy, cx, cy, r, floor, seed) {
	const [q, {color, dim}] = [seeded(seed), FLOORS[floor]]
	oval(x, 'rgba(20,18,6,.3)', cx, cy + r * 0.95, r * 1.15, r * 0.3)
	drawToy(x, toy, cx, cy, r, dim)
	for (let i = 0; i < (floor === 'wood' ? 0 : 74); i++) {
		const len = r * (0.8 + q() * 1.7)
		const [bx, by] = [cx + (q() - 0.5) * r * 3.8, cy + r * (0.95 + q() * 0.7)]
		blade(x, bx, by, len, (q() - 0.5) * len * 0.8, Math.max(1.3, r * 0.12), rgb(color), q)
	}
}
export class Yard {
	constructor(c) {
		Object.assign(this, {c, x: c.getContext('2d')})
	}
	/** 크기나 바닥이 바뀌었을 때만 두 눈의 바닥을 다시 그린다 */
	set(width, height, floor) {
		const d = width > 800 ? 1 : Math.min(1.5, Math.max(1, devicePixelRatio || 1))
		const [w, h] = [Math.round(width * d), Math.round(height * d)]
		if (this.w === w && this.h === h && this.floor === floor) return
		const [human, dog] = [make(w, h), make(w * 0.62, h * 0.62)]
		drawFloor(pen(human), w, h, floor, 7)
		pen(dog).drawImage(human, 0, 0, dog.width, dog.height)
		toDog(pen(dog), dog.width, dog.height)
		Object.assign(this.c, {width: w, height: h})
		Object.assign(this, {w, h, floor, human, dog})
	}
	/** 장난감에서 화면 폭의 (dx, dy)만큼 떨어진 곳을 쳤다. 닿았으면 '', 아니면 장난감이 있는 쪽 */
	missed(dx, dy, y) {
		const {width, height} = this.c.getBoundingClientRect()
		const reach = Math.max(30, (toyR(this.w, this.h, y) / this.w) * width * 1.5)
		const [i, j] = [dx * width, dy * height]
		if (Math.hypot(i, j) <= reach) return ''
		if (Math.abs(i) > Math.abs(j)) return i > 0 ? '왼쪽' : '오른쪽'
		return j > 0 ? '위쪽' : '아래쪽'
	}
	/** fly(0~1)는 날아온 만큼, marks는 헛짚은 발자국, nose는 키보드로 옮기는 코 */
	draw(eye, toy, {fly, marks, nose, seed}) {
		const {x, w, h, floor} = this
		x.drawImage(this[eye], 0, 0, w, h)
		const r = toyR(w, h, toy.y)
		const P = Math.ceil(r * 3.2)
		const s = make(P * 2)
		let [X, Y] = [toy.x * w, toy.y * h]
		if (fly < 1) {
			X = w * 0.7 + (X - w * 0.7) * fly
			Y = -r + (Y + r) * fly * fly - Math.sin(fly * Math.PI) * h * 0.12
			drawToy(pen(s), toy, P, P, r, FLOORS[floor].dim, fly * 7)
		} else settle(pen(s), toy, P, P, r, floor, seed)
		if (eye === 'dog') toDog(pen(s), P * 2, P * 2)
		x.drawImage(s, X - P, Y - P)
		for (const m of marks) {
			x.globalAlpha = 0.62 * m.a
			const paw = {shape: 'paw', colors: ['#1c1908']}
			drawToy(x, paw, m.x * w, m.y * h, h * 0.029 * near(m.y), 1, m.turn)
		}
		x.globalAlpha = 1
		if (!nose) return
		oval(x, '#fff', nose.x * w, nose.y * h, h * 0.036, h * 0.026)
		oval(x, '#1c1908', nose.x * w, nose.y * h, h * 0.028, h * 0.018)
	}
}
export function still(size, floor, toy) {
	const [c, big] = [make(size), make(size * 1.25)]
	drawFloor(big.getContext('2d'), big.width, big.height, floor, 11)
	pen(c).drawImage(big, -size * 0.125, -size * 0.25)
	settle(pen(c), toy, size / 2, size / 2, size * 0.115, floor, 5)
	return c
}
/** 발견 구역의 풀밭 그림(SVG). 0 옅은 풀, 1 짙은 풀, 2 파란 풀 */
export function grass(tints) {
	const {lean} = T.shapes
	const blades = tints.map((tint, i) => ({
		...{x: (i % 34) * 13 + 4, y: Math.floor(i / 34) * 13 + 15, k: lean[i % lean.length]},
		fill: ['#c3b77e', '#6d632d', '#174a96'][tint]
	}))
	const size = {w: 442, h: Math.ceil(tints.length / 34) * 13 + 6}
	return {...size, art: tell('art', {...size, blades}) + '\n'}
}
/** 카메라 화면 가운데 25곳과 둘레 3곳의 색 차이 */
export const LENS = 480
const MID = LENS / 2
export function measure({data}) {
	const average = r => ([dx, dy]) => {
		const sum = [0, 0, 0]
		for (let j = -r; j <= r; j++)
			for (let i = -r; i <= r; i++)
				for (let k = 0; k < 3; k++) sum[k] += data[((MID + dy + j) * LENS + MID + dx + i) * 4 + k]
		return sum.map(v => v / (2 * r + 1) ** 2)
	}
	const around = [[-158, 0], [158, 0], [0, 158]].map(average(14))
	const steps = [-16, -8, 0, 8, 16]
	const spots = steps.flatMap(i => steps.map(j => [i, j])).map(average(5))
	return contrast(spots, [0, 1, 2].map(k => around.reduce((sum, c) => sum + c[k] / 3, 0)))
}
