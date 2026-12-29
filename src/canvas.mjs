// 개 눈높이의 풀밭과 고무 장난감을 코드로 그린다. 사진은 쓰지 않는다.
// 장난감을 깎고, 앞을 가리는 풀잎을 세우고, 떨어지는 움직임과 두 눈이 바뀌는 순간을 그린다.
// 여덟 겹 풀밭과 공원 나무의 붓질은 src/scenery.mjs의 meadow()에 있다
import {FLOORS, toDog} from './cam.mjs'
import {HORIZON, blade, clamp, leaf, meadow, near, oval, seeded} from './scenery.mjs'
import {make, pen, rgb} from './util.mjs'

/* 1. 장난감: 모양마다 높이(z)를 식으로 만들고, 점마다 빛을 계산해 고무처럼 칠한다.
   KONG은 돌려 깎은 모양: 넓은 아래 링, 잘록한 허리, 가운데 링, 작은 꼭지. [가운데, 반높이, 반지름] */
const RINGS = [[0.5, 0.56, 0.86], [-0.28, 0.44, 0.67], [-0.88, 0.33, 0.47]]
const LOBES = [[-0.98, -0.25], [-0.98, 0.25], [0.98, -0.25], [0.98, 0.25]]
const TILT = {kong: 1.85, ball: 0.4, bone: -0.24, ring: 0}
/** 땅에 닿는 자리 */
const FOOT = {kong: 0.7, ball: 0.88, bone: 0.62, ring: 0.8}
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
		join([0.32 * dome(u / 1.3, v / 0.34), ...LOBES.map(([x, y]) => 0.42 * dome((u - x) / 0.44, (v - y) / 0.4))], 5),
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
		return [blade(bx, low + r * (0.04 + q() * 0.3), len, lean, Math.max(1.2, r * 0.07)), leaf(base, q)]
	})
}
export const toyR = (w, h, y) => Math.max(13, Math.min(w, h * 0.95) * 0.075 * near(y))
function settle(x, toy, cx, cy, r, floor, shake) {
	x.fillStyle = 'rgba(18,16,6,.2)'
	for (const k of [1.35, 1.1, 0.85]) x.fill(new Path2D(oval(cx + r * 0.08, cy + r * FOOT[toy.shape], r * k, r * 0.26 * k)))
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
/** 풀밭 한 장면. 크기나 바닥이 바뀔 때만 두 눈의 바닥을 다시 그린다 */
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
		x.drawImage(s, fromX + (X - fromX) * fly - P, -r + up * fly - Math.sin(fly * 3.1416) * h * 0.2 - P)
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
/** 던질 자리. 두 번째는 화면 한가운데를 축으로 맞은편, 같은 거리에 둔다. 가리는 풀도 똑같다 */
export function place(first) {
	if (first) return {x: Math.abs(first.x - 0.5) > 0.1 ? 1 - first.x : first.x + 0.28, y: first.y}
	const side = Math.random() < 0.5 ? 0.14 : 0.64
	return {x: side + Math.random() * 0.22, y: 0.48 + Math.random() * 0.24}
}
