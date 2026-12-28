// 잔디밭과 장난감, 던져 준 사람의 다리, 물어뜯는 링을 캔버스에 그린다. 사진이나 그림 파일은 쓰지 않는다.
import {FLOORS, deltaE, dogRgb, hex, rgb, toDog} from './vision.mjs'

/* 1. 붓 */
export const $ = s => document.querySelector(s)
export const $$ = s => [...document.querySelectorAll(s)]
export const seeded = s => () => {
	s = (s + 0x6d2b79f5) | 0
	let t = Math.imul(s ^ (s >>> 15), 1 | s)
	t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t
	return ((t ^ (t >>> 14)) >>> 0) / 4294967296
}
const css = (c, k = 1, a = 1) => `rgba(${c.map(v => Math.min(255, Math.round(v * k))).join()},${a})`
const lift = (c, n) => c.map(v => v + n)
export const make = (w, h = w) => {
	const [width, height] = [w, h].map(v => Math.max(1, Math.round(v)))
	return Object.assign(document.createElement('canvas'), {width, height})
}
export const pen = c => c.getContext('2d', {willReadFrequently: true})
const oval = (x, fill, cx, cy, rx, ry, turn = 0) => {
	x.fillStyle = fill
	x.beginPath()
	x.ellipse(cx, cy, rx, ry, turn, 0, 6.3)
	x.fill()
}
const shape = (x, fill, points) => {
	x.fillStyle = fill
	x.beginPath()
	for (const [a, b] of points) x.lineTo(a, b)
	x.fill()
}
const arc = (x, stroke, width, cy, r, from = 0, to = 6.3) => {
	Object.assign(x, {strokeStyle: stroke, lineWidth: width})
	x.beginPath()
	x.arc(0, cy, r, from, to)
	x.stroke()
}
const fade = (g, ...stops) => {
	for (const [at, c] of stops) g.addColorStop(at, c)
	return g
}

/* 2. 장난감. 색은 제조사가 적은 색 이름에 우리가 대표 색을 정했다 */
const round = (x, cy, r, c, dim) =>
	fade(
		x.createRadialGradient(-r * 0.35, cy - r * 0.45, r * 0.1, 0, cy, r * 1.25),
		...[
			[0, css(lift(c, 34), 1.05 * dim)],
			[0.45, css(c, dim)],
			[1, css(c, 0.62 * dim)]
		]
	)
const TOYS = {
	kong(x, r, [c], {dim}) {
		for (const [oy, k] of [
			[0.42, 1],
			[-0.32, 0.78],
			[-0.88, 0.52]
		])
			oval(x, round(x, oy * r, r * k, c, dim), 0, oy * r, r * k, r * k * 0.66)
		oval(x, css(c, 0.55 * dim), 0, -1.12 * r, r * 0.2, r * 0.08)
		oval(x, `rgba(255,255,255,${0.2 * dim})`, -0.42 * r, 0.2 * r, r * 0.2, r * 0.1, -0.6)
	},
	ball(x, r, [c, band = c], {dim}) {
		oval(x, round(x, 0, r, c, dim), 0, 0, r, r)
		x.save()
		x.clip()
		Object.assign(x, {strokeStyle: css(band, dim), lineWidth: r * 0.42})
		x.beginPath()
		x.ellipse(0, r * 0.05, r * 1.15, r * 0.42, -0.35, 0, 6.3)
		x.stroke()
		x.restore()
		oval(x, `rgba(255,255,255,${0.3 * dim})`, -0.4 * r, -0.5 * r, r * 0.22, r * 0.12, -0.6)
	},
	bone(x, r, [c], {dim}) {
		const fill = round(x, 0, r * 1.4, c, dim)
		x.rotate(-0.22)
		for (const [i, j] of [
			[-1, -1],
			[-1, 1],
			[1, -1],
			[1, 1]
		])
			oval(x, fill, i * r * 1.05, j * r * 0.3, r * 0.46, r * 0.42)
		x.fillRect(-r * 1.05, -r * 0.36, r * 2.1, r * 0.72)
	},
	/** bite(0~1)는 물려서 속이 드러난 정도, core는 안쪽 색 */
	ring(x, r, [c], {dim, core, bite}) {
		const [R, t] = [r * 1.05, r * 0.52]
		x.scale(1, 0.72)
		arc(x, css(c, 0.62 * dim), t, t * 0.16, R)
		arc(x, css(c, dim), t * 0.86, 0, R)
		arc(x, css(lift(c, 40), dim, 0.55), t * 0.16, -t * 0.12, R, 3.6, 5.4)
		if (!bite) return
		const end = 0.9 + 0.75 * bite
		const torn = (fill, inset, outer, inner) => {
			const steps = Array.from(
				{length: 24},
				(_, i) => 0.5 + inset + ((end - 0.5 - 2 * inset) * i) / 23
			)
			const edge = k => a => {
				const far = R + Math.sin(a * 17) * t * 0.06 + k * t * 0.36
				return [Math.cos(a) * far, Math.sin(a) * far]
			}
			shape(x, fill, [...steps.map(edge(outer)), ...steps.reverse().map(edge(inner))])
		}
		torn(css(c, 0.7 * dim), 0, 1.1, -0.75)
		if (bite > 0.55 && core) torn(css(rgb(core), dim), 0.1, 0.75, -0.45)
	}
}
export function drawToy(x, {shape: kind, colors, core = null, bite = 0}, cx, cy, r, dim = 1) {
	x.save()
	x.translate(cx, cy)
	TOYS[kind](x, r, colors.map(rgb), {dim, core, bite})
	x.restore()
}

/* 3. 개 눈높이의 바닥. 사람 눈 색으로 그린 뒤 픽셀을 바꿔 개 눈 화면을 만든다 */
export const HORIZON = 0.2
const near = (y, h) => 0.3 + Math.max(0, (y / h - HORIZON) / (1 - HORIZON))
export const toyR = (w, h, y) => Math.max(13, Math.min(w, h * 0.95) * 0.0675 * near(y * h, h))
/** 풀 한 포기. 밑동 (bx, by)에서 lean만큼 기울어 len만큼 자란다 */
function blade(x, bx, by, len, lean, wide, base, r) {
	x.fillStyle = css(
		base.map(v => v + (r() - 0.5) * 14),
		0.62 + r() * 0.72
	)
	x.beginPath()
	x.moveTo(bx - wide / 2, by)
	x.quadraticCurveTo(bx + lean * 0.35, by - len * 0.6, bx + lean, by - len)
	x.quadraticCurveTo(bx + lean * 0.45 + wide / 2, by - len * 0.55, bx + wide / 2, by)
	x.fill()
}
const SKY = {wood: ['#e4ddcd', '#d6cdb9'], dusk: ['#27355a', '#8a86a0']}
function drawFloor(x, w, h, floor, seed) {
	const base = rgb(FLOORS[floor].color)
	const r = seeded(seed)
	const hz = h * HORIZON
	const [wood, dusk, dry] = ['wood', 'dusk', 'dry'].map(k => k === floor)
	const [top, low] = SKY[floor] || ['#bcd3e4', '#e6ebe6']
	x.fillStyle = fade(x.createLinearGradient(0, 0, 0, hz), [0, top], [1, low])
	x.fillRect(0, 0, w, hz + 2)
	for (let i = 0; i < (wood ? 0 : 26); i++) {
		const s = h * (0.02 + r() * 0.045)
		oval(x, css(base, 0.58 + r() * 0.25), r() * w, hz, s * 1.9, s)
	}
	const ground = x.createLinearGradient(0, hz, 0, h)
	const [far, close] = wood ? [0.98, 0.86] : [0.74, 0.6]
	x.fillStyle = fade(ground, [0, css(base, far)], [1, css(base, close)])
	x.fillRect(0, hz, w, h - hz)
	if (wood) planks(x, w, h, hz, base, r)
	legs(x, w, h, dusk ? 0.5 : 1)
	if (wood) return
	const count = Math.round((w * h) / (w > 800 ? 95 : 62))
	const ys = Array.from({length: count}, () => hz + (h * 1.06 - hz) * r() ** 0.8)
	for (const y of ys.sort((a, b) => a - b)) {
		const g = near(y, h)
		const len = h * 0.075 * g * (0.55 + r() * 0.8)
		const lean = (r() - 0.5) * len * (dry ? 1.5 : 0.9)
		blade(x, r() * w, y + len * 0.3, len, lean, Math.max(1, h * 0.0062 * g), base, r)
	}
	// 민들레 몇 송이. 노랑은 개 눈 화면에도 남는다
	for (let i = 0; i < (dusk ? 0 : 5); i++) {
		const [y, at] = [h * (0.34 + r() * 0.6), [0.62, 0.09, 0.9, 0.31, 0.5][i] + r() * 0.08]
		const s = h * 0.016 * near(y, h)
		oval(x, dry ? '#7a5a33' : '#e9c93a', w * at, y, s, s * 0.6)
	}
}
function planks(x, w, h, hz, base, r) {
	const [vx, vy, wide] = [w / 2, hz - h * 0.5, w * 0.17]
	const at = (bx, y) => [vx + ((bx - vx) * (y - vy)) / (h - vy), y]
	for (let i = -14; i <= 14; i++) {
		const [a, b] = [vx + i * wide, vx + (i + 0.97) * wide]
		shape(x, css(base, 0.6), [at(b, hz), [b, h], [a + wide, h], at(a + wide, hz)])
		shape(x, css(base, 0.88 + r() * 0.24, 0.75), [at(a, hz), [a, h], [b, h], at(b, hz)])
	}
}
/** 던져 준 사람의 다리. “물어 와!”가 누구의 말인지 글 없이 알린다 */
function legs(x, w, h, dim) {
	const s = Math.min(w * 0.115, h * 0.1)
	for (const [side, f] of [
		[-0.62, 0.335],
		[0.62, 0.352]
	]) {
		const [cx, foot] = [w * 0.79 + side * s, h * f]
		const [knee, cuff] = [s * 0.4, s * 0.33]
		const leg = [
			[-knee, -2],
			[knee, -2],
			[cuff, foot * 0.86],
			[-cuff, foot * 0.86]
		]
		shape(
			x,
			css([52, 66, 104], dim),
			leg.map(([a, b]) => [cx + a, b])
		)
		oval(x, css([236, 234, 226], dim), cx - s * 0.14, foot * 0.95, s * 0.62, s * 0.27)
		x.fillStyle = css([150, 146, 134], dim)
		x.fillRect(cx - s * 0.74, foot, s * 1.18, s * 0.1)
	}
}
/** 장난감 앞을 덮는 풀 */
function tuft(x, cx, cy, r, floor, seed) {
	const q = seeded(seed)
	const base = rgb(FLOORS[floor].color)
	for (let i = 0; i < (floor === 'wood' ? 0 : 74); i++) {
		const len = r * (0.8 + q() * 1.7)
		const [bx, by] = [cx + (q() - 0.5) * r * 3.8, cy + r * (0.95 + q() * 0.7)]
		blade(x, bx, by, len, (q() - 0.5) * len * 0.8, Math.max(1.3, r * 0.12), base, q)
	}
}
function paw(x, cx, cy, s, a, turn) {
	const ink = `rgba(28,25,8,${0.62 * a})`
	x.save()
	x.translate(cx, cy)
	x.rotate(turn)
	oval(x, ink, 0, s * 0.35, s * 0.62, s * 0.5)
	for (const [dx, dy] of [
		[-0.72, -0.2],
		[-0.27, -0.62],
		[0.27, -0.62],
		[0.72, -0.2]
	])
		oval(x, ink, dx * s, dy * s, s * 0.24, s * 0.3)
	x.restore()
}
export class Yard {
	constructor(canvas) {
		Object.assign(this, {c: canvas, x: canvas.getContext('2d'), key: ''})
	}
	/** 크기나 바닥이 바뀌었을 때만 두 눈의 바닥을 다시 그린다 */
	set(width, height, floor) {
		const d = width > 800 ? 1 : Math.min(1.5, Math.max(1, devicePixelRatio || 1))
		const [w, h] = [Math.round(width * d), Math.round(height * d)]
		if (this.key === [w, h, floor].join()) return
		Object.assign(this.c, {width: w, height: h})
		const [human, dog] = [make(w, h), make(w * 0.62, h * 0.62)]
		drawFloor(pen(human), w, h, floor, 7)
		pen(dog).drawImage(human, 0, 0, dog.width, dog.height)
		toDog(pen(dog), dog.width, dog.height)
		Object.assign(this, {key: [w, h, floor].join(), w, h, kind: floor, human, dog})
	}
	/** fly(0~1)는 날아온 만큼, marks는 헛짚은 발자국, nose는 키보드로 옮기는 코 */
	draw(eye, toy, {fly = 1, marks = [], nose = null, seed = 3} = {}) {
		const {x, w, h, kind} = this
		x.drawImage(this[eye], 0, 0, w, h)
		const r = toyR(w, h, toy.y)
		const P = Math.ceil(r * 3.2)
		const s = make(P * 2)
		const sx = pen(s)
		let [X, Y] = [toy.x * w, toy.y * h]
		if (fly < 1) {
			X = w * 0.7 + (X - w * 0.7) * fly
			Y = -r + (Y + r) * fly * fly - Math.sin(fly * Math.PI) * h * 0.12
		} else oval(sx, SHADOW, P, P + r * 0.95, r * 1.15, r * 0.3)
		sx.translate(P, P)
		sx.rotate(fly < 1 ? fly * 7 : 0)
		drawToy(sx, toy, 0, 0, r, FLOORS[kind].dim)
		sx.setTransform(1, 0, 0, 1, 0, 0)
		if (fly >= 1) tuft(sx, P, P, r, kind, seed)
		if (eye === 'dog') toDog(sx, P * 2, P * 2)
		x.drawImage(s, X - P, Y - P)
		for (const m of marks) paw(x, m.x * w, m.y * h, h * 0.029 * near(m.y * h, h), m.a, m.turn)
		if (!nose) return
		oval(x, '#fff', nose.x * w, nose.y * h, h * 0.036, h * 0.026)
		oval(x, '#1c1908', nose.x * w, nose.y * h, h * 0.028, h * 0.018)
	}
}
const SHADOW = 'rgba(20,18,6,.3)'
/** 카드와 보기 그림에 쓰는 정사각 그림: 바닥 한가운데 장난감 하나 */
export function still(size, floor, toy) {
	const [c, big, mid, r] = [make(size), make(size * 1.25), size / 2, size * 0.115]
	drawFloor(big.getContext('2d'), big.width, big.height, floor, 11)
	pen(c).drawImage(big, -size * 0.125, -size * 0.25)
	oval(pen(c), SHADOW, mid, mid + r * 0.95, r * 1.2, r * 0.3)
	drawToy(pen(c), toy, mid, mid, r, FLOORS[floor].dim)
	tuft(pen(c), mid, mid, r, floor, 5)
	return c
}

/* 4. 물어뜯는 링: 네 번 물면 빨간 속이 드러난다. 그 신호가 개 눈 화면에서도 보이는지 묻는다 */
export function openRing(ring, noise) {
	const canvas = $('#ring')
	const R = {}
	function set(more) {
		Object.assign(R, more)
		const {bites, asked, color, dog} = R
		const over = bites > 3
		$('#bite').hidden = over
		$('#ring-q').hidden = !over || asked
		$('#ring-flip').hidden = !asked
		$('#ring-eye').textContent = dog ? '강아지 눈' : '사람 눈'
		const d = Math.round(deltaE(...[color.hex[0], ring.core].map(h => dogRgb(rgb(h)))))
		$('#ring-say').textContent = asked
			? `드러나 있습니다. 개 눈 화면에서는 ${color.name} 겉과 색 차이가 ${d}입니다. 거둘 때는 사람이 봅니다.`
			: over
				? '많이 뜯겼습니다. 지금 빨간 속이 드러났을까요?'
				: `링을 네 번 물어뜯어 보세요. ${bites}번 물었습니다.`
		const [w, h] = [canvas.width, canvas.height]
		const x = pen(canvas)
		x.fillStyle = '#e9e4d2'
		x.fillRect(0, 0, w, h)
		const worn = {shape: 'ring', colors: color.hex, core: ring.core, bite: bites / 4}
		drawToy(x, worn, w / 2, h / 2, h * 0.31)
		if (dog) toDog(x, w, h)
	}
	const fresh = () => {
		const {value} = $('input[name=ringc]:checked')
		set({color: ring.colors.find(c => c.id === value), bites: 0, dog: true, asked: false})
	}
	const chew = () => {
		if (R.bites > 3) return
		set({bites: R.bites + 1})
		noise(0.13, 900, 1.2, 0.3)
	}
	for (const at of [canvas, $('#bite')]) at.addEventListener('click', chew)
	for (const b of $$('[data-seen]'))
		b.addEventListener('click', () => set({asked: true, dog: false}))
	$('#ring-flip').addEventListener('click', () => set({dog: !R.dog}))
	for (const input of $$('input[name=ringc]')) input.addEventListener('change', fresh)
	fresh()
}
