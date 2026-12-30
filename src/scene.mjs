// 개 눈높이에서 본 풀밭, 공원 나무, 마루와 그 위의 장난감. 사진은 쓰지 않는다.
// 붓질 목록이라 캔버스와 공유 그림(SVG)이 같은 그림을 쓴다
import {FLOORS, rgb, toDog} from './cam.mjs'
import {drawToy} from './render.mjs'
import {make, pen} from './share.mjs'
export const clamp = (v, min, max) => Math.min(max, Math.max(min, v))
export const seeded = s => () => {
	s = (s + 0x6d2b79f5) | 0
	let t = Math.imul(s ^ (s >>> 15), 1 | s)
	t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t
	return ((t ^ (t >>> 14)) >>> 0) / 4294967296
}

/* [선, 색] 또는 [선, [위 색, 아래 색, 위 y, 아래 y]]의 목록 */
export const HORIZON = 0.24
export const near = y => 0.26 + Math.max(0, (y - HORIZON) / (1 - HORIZON))
const f = v => v.toFixed(1)
export const css = (c, k = 1, a = 1) => `rgba(${
	c.map(v => clamp(Math.round(v * k), 0, 255)).join()},${a})`
export const oval = (x, y, a, b = a) =>
	`M${f(x - a)} ${f(y)}a${f(a)} ${f(b)} 0 1 0 ${f(2 * a)} 0a${f(a)} ${f(b)} 0 1 0 ${f(-2 * a)} 0Z`
export function blade(bx, by, len, lean, wide) {
	const [l, r] = [f(bx - wide / 2), f(bx + wide / 2)]
	const [tip, mid] = [`${f(bx + lean)} ${f(by - len)}`, by - len * 0.58]
	return `M${l} ${f(by)}Q${f(bx + lean * 0.3 - wide / 2)} ${f(mid)} ${tip}Q${f(
		bx + lean * 0.42 + wide / 2)} ${f(mid)} ${r} ${f(by)}Z`
}
/** 풀잎 하나의 색: 바닥색에서 밝기와 노란 기를 조금씩 바꾼다 */
export const leaf = (base, r, k = 1) => {
	const warm = (r() - 0.4) * 26
	return css([base[0] + warm, base[1] + warm * 0.5, base[2] - warm * 0.3], k * (0.62 + r() * 0.72))
}
const SKY = {lawn: ['#a9c6dc', '#eef1e4'], dry: ['#b9cbd6', '#f4ecd8'],
	dusk: ['#26345a', '#98889c']}
export function meadow(w, h, floor, seed = 7) {
	const [base, r, hz] = [rgb(FLOORS[floor].color), seeded(seed), h * HORIZON]
	const box = (y0, y1) => `M0 ${f(y0)}H${f(w)}V${f(y1)}H0Z`
	const wash = (a, b, y0, y1) => [box(y0, y1), [a, b, y0, y1]]
	if (floor === 'wood') return planks(w, h, hz, base, r, wash)
	const out = [wash(...SKY[floor], 0, hz)]
	// 먼 숲과 공원 나무: 뒤로 갈수록 하늘색이 섞인다
	const air = rgb(SKY[floor][1])
	const haze = (k, a) => css(base.map((v, i) => v * k * (1 - a) + air[i] * a))
	const wave = x => Math.sin(x * 9 + seed) * 0.5 +
		Math.sin(x * 23 + 2) * 0.28 + Math.sin(x * 51) * 0.12
	const ridge = Array.from({length: 61}, (_, i) =>
		`L${f((w * i) / 60)} ${f(hz - h * (0.05 + 0.022 * wave(i / 60)))}`)
	out.push([`M0 ${f(hz + 2)}${ridge.join('')}L${f(w)} ${f(hz + 2)}Z`, haze(0.7, 0.5)])
	for (let i = 0, x = -0.02; x < 1.05; i++, x += (0.05 + r() * 0.17) * Math.min(1, (1.2 * h) / w)) {
		const [tall, cx] = [h * (0.055 + r() * 0.085), x * w]
		const crown = Array.from({length: 9}, () => {
			const [a, d] = [r() * 6.3, Math.sqrt(r()) * 0.42]
			const s = tall * (0.2 + r() * 0.16)
			return oval(cx + Math.cos(a) * d * tall * 0.8, hz - tall * (0.62 - Math.sin(a) * d), s, s * 0.86)
		})
		const trunk = `M${f(cx - tall * 0.05)} ${f(hz)}v${f(-tall * 0.5)}h${f(tall * 0.1)}v${
			f(tall * 0.5)}Z`
		out.push([trunk + crown.join(''), haze(0.46 + r() * 0.14, 0.16 + r() * 0.16)])
	}
	out.push(wash(css(base, 1.02), css(base, 0.5), hz, h))
	// 풀: 여덟 겹. 먼 것은 짧고 촘촘하게, 가까운 것은 굵고 길게. 겹마다 뿌리 쪽을 어둡게 깐다
	const [count, clover] = [(w * h) / 74, [css(base, 1.18), css(base, 1.5), floor === 'lawn']]
	for (let row = 0; row < 8; row++) {
		const [from, to] = [row, row + 1].map(i => hz + (h * 1.1 - hz) * (i / 8) ** 1.35)
		if (row > 1) out.push(wash(css(base, 0.42, 0), css(base, 0.42, 0.16), from, to))
		const n = (count / 8) * (1.5 - row * 0.12)
		const ys = Array.from({length: n}, () => from + r() * (to - from)).sort((a, b) => a - b)
		for (const y of ys) {
			const g = near(y / h)
			const len = h * 0.082 * g * (0.45 + r() * r() * 1.5)
			const lean = (r() - 0.5) * len * (floor === 'dry' ? 1.7 : 1.15)
			const wide = Math.max(0.8, h * 0.0068 * g * (0.6 + r() * 0.8))
			out.push([blade(r() * w, y + len * 0.25, len, lean, wide), leaf(base, r, 0.86 + g * 0.14)])
		}
		for (let i = row; floor !== 'dusk' && row > 2 && i < row + (w / h) * 3 + 1; i++) {
			const y = from + r() * (to - from)
			flower(out, r() * w, y, h * 0.0125 * near(y / h), i, clover)
		}
	}
	return out
}
/** 토끼풀 잎과 작은 들꽃. 노랑과 하양은 개 눈 화면에도 남는다 */
function flower(out, cx, y, s, i, clover) {
	const petals = (n, d, a) => Array.from({length: n}, (_, k) => {
		const t = (k / n) * 6.283 + i
		return oval(cx + Math.cos(t) * d * s, y + Math.sin(t) * d * s * 0.7, a * s, a * s * 0.72)
	}).join('')
	if (i % 3 || !clover[2])
		return out.push([petals(3, 1, 0.95), clover[0]], [petals(3, 1, 0.4), clover[1]])
	const [petal, heart] = i % 2 ? ['#f3f0e2', '#d9b13a'] : ['#e2bd2f', '#f0d560']
	out.push([petals(8, 0.8, 0.44), petal], [oval(cx, y, s * 0.5, s * 0.36), heart])
}
function planks(w, h, hz, base, r, wash) {
	const out = [wash('#e9e2d3', '#dcd3c0', 0, hz), wash('#f4efe4', '#cfc5b0', hz * 0.8, hz)]
	out.push(wash(css(base, 0.5), css(base, 0.6), hz, h))
	const step = h * 0.17
	const at = (x, y) => `${f(w / 2 + (x - w / 2) * (0.38 + (0.62 * (y - hz)) / (h - hz)))} ${f(y)}`
	for (let x = w / 2 - step * 14; x < w / 2 + step * 14; x += step)
		for (let a = hz, b; a < h; a = b) {
			b = Math.min(h, a + (a - hz + h * 0.1) * (0.6 + r()))
			const [end, right] = [b - h * 0.004, x + step * 0.975]
			const board = `M${at(x, a)}L${at(right, a)}L${at(right, end)}L${at(x, end)}Z`
			out.push([board, css(base, 0.88 + r() * 0.22)])
		}
	return out
}
/* 2. 풀밭 위의 장난감 */
export function paint(x, strokes) {
	for (const [d, fill] of strokes) {
		x.fillStyle = fill
		if (Array.isArray(fill)) {
			const g = (x.fillStyle = x.createLinearGradient(0, fill[2], 0, fill[3]))
			g.addColorStop(0, fill[0])
			g.addColorStop(1, fill[1])
			x.fillStyle = g
		}
		x.fill(new Path2D(d))
	}
}
/** 장난감 앞을 가리는 풀. 씨앗이 같으면 어떤 색을 던져도 가리는 잎이 똑같다 */
export function cover(cx, low, r, floor, shake = 0) {
	const [q, base] = [seeded(5), rgb(FLOORS[floor].color)]
	return Array.from({length: floor === 'wood' ? 0 : 90}, (_, i) => {
		const [len, bx] = [r * (0.2 + q() * q() * 0.95), cx + (((i * 37) % 90) / 90 - 0.5) * r * 3.3]
		const lean = (q() - 0.5) * len * 0.9 + shake * len * (bx < cx ? -1 : 1)
		return [blade(bx, low + r * (0.04 + q() * 0.3), len, lean, Math.max(1.2, r * 0.07)),
			leaf(base, q)]
	})
}
/** 땅에 닿는 자리 */
const FOOT = {kong: 0.7, ball: 0.88, bone: 0.62, ring: 0.8}
export const toyR = (w, h, y) => Math.max(13, Math.min(w, h * 0.95) * 0.075 * near(y))
function settle(x, toy, cx, cy, r, floor, shake) {
	x.fillStyle = 'rgba(18,16,6,.2)'
	for (const k of [1.35, 1.1, 0.85])
		x.fill(new Path2D(oval(cx + r * 0.08, cy + r * FOOT[toy.shape], r * k, r * 0.26 * k)))
	drawToy(x, toy, cx, cy, r, FLOORS[floor])
	paint(x, cover(cx, cy + r * FOOT[toy.shape], r, floor, shake))
}
export function still(size, floor, toy) {
	const c = make(size)
	const p = pen(c)
	p.save()
	p.translate(-size * 0.2, -size * 0.52)
	paint(p, meadow(size * 1.4, size * 1.55, floor, 11))
	p.restore()
	settle(p, toy, size / 2, size / 2, size * 0.16, floor)
	return c
}
/** 풀밭 한 장면. 두 눈의 바닥은 크기나 바닥이 바뀔 때만 그린다 */
export class Yard {
	constructor(c) {
		Object.assign(this, {c, x: c.getContext('2d')})
	}
	set(width, height, floor) {
		const d = Math.min(devicePixelRatio || 1, 2)
		const [w, h] = [Math.round(width * d), Math.round(height * d)]
		if (this.w === w && this.h === h && this.floor === floor) return
		const [human, dog] = [make(w, h), make(w, h)]
		const p = pen(human)
		p.scale(d, d)
		paint(p, meadow(width, height, floor))
		pen(dog).drawImage(human, 0, 0)
		toDog(pen(dog), w, h)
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
	/** 한쪽 눈으로 본 장면. fly는 던져서 떨어지는 만큼(0~1), rest는 떨어진 뒤 풀이 흔들리는 만큼(1~0) */
	scene(eye, toy, {fly, rest}) {
		const {x, w, h, floor} = this
		x.drawImage(this[eye], 0, 0)
		const r = toyR(w, h, toy.y)
		const [X, Y, P] = [toy.x * w, toy.y * h, Math.ceil(r * 3.2)]
		const s = make(P * 2)
		if (fly < 1) {
			x.fillStyle = `rgba(18,16,6,${0.3 * fly})`
			x.fill(new Path2D(oval(X, Y + r * 0.88, r * (0.4 + fly), r * 0.3 * (0.4 + fly))))
			drawToy(pen(s), toy, P, P, r, {...FLOORS[floor], turn: (1 - fly) * -7})
		} else settle(pen(s), toy, P, P, r, floor, rest && Math.sin(rest * 19) * rest * 0.35)
		if (eye === 'dog') toDog(pen(s), P * 2, P * 2)
		const [fromX, up] = [w * (toy.x < 0.5 ? 0.95 : 0.05), Y + r]
		x.drawImage(s, fromX + (X - fromX) * fly - P,
			-r + up * fly - Math.sin(fly * 3.1416) * h * 0.2 - P)
	}
	/** sweep(0~1)은 찾은 자리에서 다른 눈의 색이 원으로 퍼진 만큼, marks는 친 자리의 발자국 물결 */
	draw(eye, toy, {fly, rest, marks, nose, sweep}) {
		const {x, w, h} = this
		const [X, Y, r] = [toy.x * w, toy.y * h, toyR(w, h, toy.y)]
		const circle = (radius, width, color) => {
			Object.assign(x, {lineWidth: width, strokeStyle: color})
			x.stroke(new Path2D(oval(X, Y, radius)))
		}
		this.scene(sweep < 1 && eye === 'human' ? 'dog' : sweep < 1 ? 'human' : eye, toy, {fly, rest})
		if (sweep < 1) {
			const radius = r + Math.hypot(w, h) * sweep ** 1.6
			x.save()
			x.clip(new Path2D(oval(X, Y, radius)))
			this.scene(eye, toy, {fly, rest})
			x.restore()
			circle(radius, h * 0.008, '#fbf8ea')
			circle(r * (4 - 2.2 * sweep), h * 0.006, '#fbf8ea')
		}
		for (const {x: i, y: j, a, turn} of marks) {
			const s = h * 0.03 * near(j)
			x.save()
			x.translate(i * w, j * h)
			x.globalAlpha = a
			Object.assign(x, {lineWidth: s * 0.16, strokeStyle: '#fbf8ea', fillStyle: '#fbf8ea'})
			x.stroke(new Path2D(oval(0, 0, s * (4 - 2.6 * a), s * (2.6 - 1.7 * a))))
			x.rotate(turn)
			const toes = [[-0.72, -0.2], [-0.27, -0.66], [0.27, -0.66], [0.72, -0.2]]
			x.fill(new Path2D(oval(0, s * 0.35, s * 0.6, s * 0.48)
				+ toes.map(([p, q]) => oval(p * s, q * s, s * 0.22, s * 0.29)).join('')))
			x.restore()
		}
		if (!nose) return
		Object.assign(x, {fillStyle: '#1c1908', strokeStyle: '#fbf8ea', lineWidth: h * 0.012})
		const tip = new Path2D(oval(nose.x * w, nose.y * h, h * 0.032, h * 0.021))
		x.stroke(tip)
		x.fill(tip)
	}
}
/** 던질 자리. 두 번째는 맞은편, 같은 거리. 가리는 풀도 똑같다 */
export function place(first) {
	if (first) return {x: Math.abs(first.x - 0.5) > 0.1 ? 1 - first.x : first.x + 0.28, y: first.y}
	const side = Math.random() < 0.5 ? 0.14 : 0.64
	return {x: side + Math.random() * 0.22, y: 0.48 + Math.random() * 0.24}
}
