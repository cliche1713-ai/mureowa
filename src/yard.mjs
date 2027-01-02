// 풀밭 놀이: 풀에 묻힌 장난감, 두 눈으로 번갈아 그리기, 손가락·화살표·엿보기
import {FLOORS, rgb, toDog} from './cam.mjs'
import {HORIZON, drawToy, meadow, near, paint, wave} from './canvas.mjs'
import {$, calm, clamp, make, pen, put, seeded} from './screen.mjs'
import {blade, leaf, oval} from './strokes.mjs'

/* 1. 풀밭에 놓인 장난감 */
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
/** 던질 자리. 두 번째는 맞은편, 같은 거리. 가리는 풀도 똑같다 */
export function place(first) {
	if (first) return {x: Math.abs(first.x - 0.5) > 0.1 ? 1 - first.x : first.x + 0.28, y: first.y}
	const side = Math.random() < 0.5 ? 0.14 : 0.64
	return {x: side + Math.random() * 0.22, y: 0.48 + Math.random() * 0.24}
}

/* 2. 그리기와 손길 */
const TIME = {fly: 760, rest: 600, sweep: 450, mark: 900}
const STEP = {ArrowLeft: [-1, 0], ArrowRight: [1, 0], ArrowUp: [0, -1], ArrowDown: [0, 1]}
const isPress = e => e.key === 'Enter' || e.key === ' '
/** S는 놀이의 상태, on.land()는 떨어졌을 때, on.tap(x, y)는 두드렸을 때 */
export class Yard {
	constructor(S, on) {
		const [c, eye] = ['#yard', '#eye'].map($)
		Object.assign(this, {S, on, c, eye, x: c.getContext('2d')})
		this.listen()
		this.peeking()
		new ResizeObserver(() => this.fit()).observe(c.parentElement)
	}
	/** 두 눈의 바닥은 크기나 바닥이 바뀔 때만 그린다 */
	fit() {
		const {width, height} = this.c.parentElement.getBoundingClientRect()
		const [d, {floor}] = [Math.min(devicePixelRatio || 1, 2), this.S]
		const [w, h] = [width, height].map(v => Math.round(v * d))
		this.ask()
		if (!width || (this.w === w && this.h === h && this.floor === floor)) return
		const [human, dog] = [make(w, h), make(w, h)]
		const p = pen(human)
		p.scale(d, d)
		paint(p, meadow(width, height, floor))
		pen(dog).drawImage(human, 0, 0)
		toDog(pen(dog), w, h)
		Object.assign(this.c, {width: w, height: h})
		Object.assign(this, {w, h, floor, human, dog})
	}
	ask() {
		this.raf ||= requestAnimationFrame(t => this.step(t))
	}
	/** 날아오거나 흔들리거나 퍼지는 동안만 다시 그린다 */
	step(t) {
		const {S} = this
		const since = (start, ms) => (calm ? 1 : clamp((t - start) / ms, 0, 1))
		this.raf = 0
		const fly = S.phase === 'fly' ? since(S.start, TIME.fly) : 1
		const rest = S.phase === 'look' ? 1 - since(S.start, TIME.rest) : 0
		const sweep = since(S.turned, TIME.sweep)
		S.marks = S.marks.filter(m => (m.a = 1 - (t - m.t) / TIME.mark) > 0)
		this.draw({fly, rest}, sweep)
		if (S.phase === 'fly' && fly >= 1) this.on.land()
		if (S.phase === 'fly' || rest || sweep < 1 || S.marks.length) this.ask()
	}
	turn(to, sweep) {
		const {S, eye} = this
		Object.assign(S, {eye: to, turned: sweep ? performance.now() : -1e4})
		const [human, done] = [to === 'human', S.phase === 'done']
		eye.ariaPressed = human
		eye.textContent = !done ? '꾹 눌러 사람 눈 엿보기' : human ? '강아지 눈으로 보기' : '사람 눈으로 보기'
		put('.yard .eyes', human ? '사람 눈' : '강아지 눈')
		this.fit()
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
	/** 한쪽 눈으로 본 장면. fly는 떨어지는 만큼(0~1), rest는 떨어진 뒤 풀이 흔들리는 만큼(1~0) */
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
	/** sweep(0~1)은 다른 눈의 색이 퍼진 만큼. 친 자리에는 발자국과 물결이 남는다 */
	draw(how, sweep) {
		const {x, w, h, S} = this
		const {r, eye, marks} = S
		const toy = {shape: r.t.shape, colors: r.c.hex, x: r.x, y: r.y}
		const spot = {X: r.x * w, Y: r.y * h, r: toyR(w, h, r.y), w, h}
		this.scene(sweep < 1 ? (eye === 'human' ? 'dog' : 'human') : eye, toy, how)
		if (sweep < 1) wave(x, spot, sweep, () => this.scene(eye, toy, how))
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
		const nose = S.phase === 'look' && S.nose
		if (!nose) return
		Object.assign(x, {fillStyle: '#1c1908', strokeStyle: '#fbf8ea', lineWidth: h * 0.012})
		const tip = new Path2D(oval(nose.x * w, nose.y * h, h * 0.032, h * 0.021))
		x.stroke(tip)
		x.fill(tip)
	}
	/** 톡 치거나, 화살표로 코를 옮기고 Enter로 문다 */
	listen() {
		const {c, S, on} = this
		c.onpointerdown = e => {
			const b = c.getBoundingClientRect()
			S.nose = null
			on.tap((e.clientX - b.left) / b.width, (e.clientY - b.top) / b.height)
		}
		c.onkeydown = e => {
			const step = STEP[e.key]
			if (!step && !isPress(e)) return
			e.preventDefault()
			const n = (S.nose ||= {x: 0.5, y: 0.6})
			if (!step) return on.tap(n.x, n.y)
			n.x = clamp(n.x + step[0] * 0.05, 0.04, 0.96)
			n.y = clamp(n.y + step[1] * 0.05, HORIZON + 0.04, 0.94)
			this.ask()
		}
	}
	/** 엿보기: 누르고 있는 동안만 사람 눈 */
	peeking() {
		const {eye, S} = this
		let held = 0
		const peek = on => {
			if (S.phase === 'done' || on === (S.eye === 'human')) return
			if (on) held = S.r.peeks++ || 1
			this.turn(on ? 'human' : 'dog')
		}
		eye.onpointerdown = () => peek(true)
		eye.onkeydown = e => isPress(e) && peek(true)
		for (const off of ['pointerup', 'pointercancel', 'pointerleave', 'blur', 'keyup'])
			eye.addEventListener(off, () => peek(false))
		eye.oncontextmenu = e => e.preventDefault()
		eye.onclick = () => {
			if (S.phase === 'done') return this.turn(S.eye === 'human' ? 'dog' : 'human', true)
			if (held) return (held = 0)
			peek(true) // 화면 낭독기용
			setTimeout(() => peek(false), 1500)
		}
	}
}
