// 사진 없이 코드로 그린 풀밭과 고무 장난감, 찾은 자리에서 사람 눈의 색이 퍼지는 순간
// 풀밭은 [선, 색] 목록이라 화면(캔버스)과 공유 그림(SVG)이 같은 붓질을 쓴다
import {FLOORS, rgb} from './vision.mjs'
import {clamp, make, seeded} from './share.mjs'
import {planks} from './yard.mjs'

/* 1. 풀밭: 하늘, 먼 숲, 공원 나무, 여덟 겹의 풀, 토끼풀 */
export const HORIZON = 0.24
export const near = y => 0.26 + Math.max(0, (y - HORIZON) / (1 - HORIZON))
export const f = v => v.toFixed(1)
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
/** 풀잎 하나의 색: 바닥색에서 밝기와 노란 기를 조금 바꾼다 */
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
	// 풀 여덟 겹: 먼 것은 짧고 촘촘하게, 가까운 것은 굵고 길게. 겹마다 뿌리 쪽이 어둡다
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
/* 2. 장난감: 모양마다 높이(z)를 식으로 만들고, 점마다 빛을 계산해 고무처럼 칠한다.
   KONG은 돌려 깎은 모양: 넓은 아래 링, 잘록한 허리, 가운데 링, 작은 꼭지. [가운데, 반높이, 반지름] */
const RINGS = [[0.5, 0.56, 0.86], [-0.28, 0.44, 0.67], [-0.88, 0.33, 0.47]]
const LOBES = [[-0.98, -0.25], [-0.98, 0.25], [0.98, -0.25], [0.98, 0.25]]
const TILT = {kong: 1.85, ball: 0.4, bone: -0.24, ring: 0}
const dome = (...parts) => Math.sqrt(Math.max(0, 1 - Math.hypot(...parts) ** 2))
const join = (list, p) => list.reduce((sum, z) => sum + z ** p, 0) ** (1 / p)
const FORMS = {
	kong: (u, v) => {
		if (v > 0.96) return 0
		const waist = v > -1.05 ? 0.54 + 0.17 * v : 0
		const radius = join([waist, ...RINGS.map(([c, h, w]) => w * dome((v - c) / h) ** 0.8)], 8)
		return Math.sqrt(Math.max(0, radius ** 2 - u ** 2))
	},
	ball: (u, v) => 0.9 * dome(u / 0.9, v / 0.9),
	bone: (u, v) =>
		join([0.32 * dome(u / 1.3, v / 0.34),
			...LOBES.map(([x, y]) => 0.42 * dome((u - x) / 0.44, (v - y) / 0.4))], 5),
	ring: (u, v) => Math.sqrt(Math.max(0, 0.085 - (Math.hypot(u, v / 0.72) - 0.95) ** 2))
}
/** 반지름 r인 장난감의 픽셀. bite(0~4)는 링을 문 횟수이고, 세 번째부터 빨간 속(core)이 드러난다 */
export function sculpt({shape, colors, core, bite = 0}, r) {
	const [size, tilt, height] = [Math.ceil(r * 3.1), TILT[shape], FORMS[shape]]
	const data = new Uint8ClampedArray(size * size * 4)
	const [main, band, red] = [colors[0], colors.at(-1), core || colors[0]].map(rgb)
	const [cos, sin, e] = [Math.cos(tilt), Math.sin(tilt), 0.02]
	for (let k = 0; k < size * size; k++) {
		const [i, j] = [((k % size) - size / 2) / r, (Math.floor(k / size) - size / 2) / r]
		const [u, v] = [i * cos + j * sin, j * cos - i * sin]
		const z = height(u, v)
		if (!z) continue
		const [du, dv] = [z - height(u + e, v), z - height(u, v + e)].map(d => d / e)
		const [nx, ny] = [du * cos - dv * sin, du * sin + dv * cos]
		const n = Math.hypot(nx, ny, 1)
		const lit = Math.max(0, (-0.45 * nx - 0.68 * ny + 0.58) / n)
		const shine = Math.max(0, (-0.26 * nx - 0.4 * ny + 0.88) / n) ** 34
		let c = shape === 'ball' && Math.abs(v + 0.16 * u) < 0.24 ? band : main
		let k1 = 0.48 + 0.74 * lit
		if (shape === 'kong' && (u / 0.15) ** 2 + ((v + 1.12) / 0.07) ** 2 < 1) k1 *= 0.4
		const from = Math.abs(Math.atan2(v / 0.72, u) - 0.95) - 0.02 * Math.sin(u * 40)
		if (bite && from < 0.1 + bite * 0.11) {
			const inside = bite > 2 && from < bite * 0.09 && z > 0.12
			c = inside ? red : c
			k1 *= inside ? 0.95 : 0.6
		}
		for (let q = 0; q < 3; q++) data[k * 4 + q] = c[q] * k1 + 72 * shine
		data[k * 4 + 3] = 255 * clamp((z * r) / 4, 0, 1)
	}
	return {size, data}
}
const kept = new Map()
function sprite(toy, r) {
	const key = [toy.shape, toy.colors, toy.bite, Math.round(r)].join()
	if (!kept.has(key)) {
		const {size, data} = sculpt(toy, Math.round(r))
		kept.set(key, make(size)).get(key).getContext('2d').putImageData(new ImageData(data, size), 0, 0)
	}
	return kept.get(key)
}
export function drawToy(x, toy, cx, cy, r, {dim = 1, turn = 0} = {}) {
	const s = sprite(toy, r)
	x.save()
	x.translate(cx, cy)
	x.rotate(turn)
	x.filter = dim < 1 ? `brightness(${dim})` : 'none'
	x.drawImage(s, -s.width / 2, -s.height / 2)
	x.restore()
}

/* 3. 눈이 바뀌는 순간: 찾은 자리(X, Y)에서 다른 눈으로 본 장면(scene)이 원으로 퍼진다. k는 0~1 */
export function wave(x, {X, Y, r, w, h}, k, scene) {
	const radius = r + Math.hypot(w, h) * k ** 1.6
	x.save()
	x.clip(new Path2D(oval(X, Y, radius)))
	scene()
	x.restore()
	for (const [size, width] of [[radius, h * 0.008], [r * (4 - 2.2 * k), h * 0.006]]) {
		Object.assign(x, {lineWidth: width, strokeStyle: '#fbf8ea'})
		x.stroke(new Path2D(oval(X, Y, size)))
	}
}
