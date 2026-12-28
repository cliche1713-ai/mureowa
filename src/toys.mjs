// 붓과 장난감 그림, 소리, 물어뜯는 링. 모두 코드로 그리고 만든다.
import {$, $$} from './box.mjs'
import {part} from './view.mjs'
import {deltaE, dogPixels, dogRgb, rgb} from './vision.mjs'

export const seeded = s => () => {
	s |= 0
	s = (s + 0x6d2b79f5) | 0
	let t = Math.imul(s ^ (s >>> 15), 1 | s)
	t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t
	return ((t ^ (t >>> 14)) >>> 0) / 4294967296
}
export const css = (c, k = 1, a = 1) =>
	`rgba(${c.map(v => Math.max(0, Math.min(255, Math.round(v * k)))).join()},${a})`
export const lift = (c, n) => c.map(v => v + n)
export const make = (w, h) =>
	Object.assign(document.createElement('canvas'), {
		width: Math.max(1, Math.round(w)),
		height: Math.max(1, Math.round(h))
	})
export const pen = c => c.getContext('2d', {willReadFrequently: true})

export const oval = (x, c, cx, cy, rx, ry, turn = 0, from = 0, to = 6.3) => {
	x.fillStyle = c
	x.beginPath()
	x.ellipse(cx, cy, rx, ry, turn, from, to)
	x.fill()
}
const path = (x, points) => {
	x.beginPath()
	points.forEach(([a, b], i) => (i ? x.lineTo(a, b) : x.moveTo(a, b)))
}
export const shape = (x, c, points) => {
	x.fillStyle = c
	path(x, points)
	x.fill()
}
export const line = (x, c, width, points) => {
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
export const fade = (g, ...stops) => {
	for (const [at, c] of stops) g.addColorStop(at, c)
	return g
}
export const toDog = (x, w, h) => {
	const im = x.getImageData(0, 0, w, h)
	dogPixels(im.data)
	x.putImageData(im, 0, 0)
}

export function blade(x, bx, by, len, lean, wid, c) {
	x.beginPath()
	x.moveTo(bx - wid / 2, by)
	x.quadraticCurveTo(bx + lean * 0.35, by - len * 0.6, bx + lean, by - len)
	x.quadraticCurveTo(bx + lean * 0.45 + wid * 0.5, by - len * 0.55, bx + wid / 2, by)
	x.fillStyle = c
	x.fill()
}
export const tinted = (base, r) => base.map(v => v + (r() - 0.5) * 14)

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

/* 물어뜯는 링: 네 번 물면 빨간 속이 드러난다. 개 눈 화면에서도 보이는지 묻는다 */
export function startRing(ring) {
	const canvas = $('#ring')
	if (!canvas) return
	const NEED = 4
	const R = {}
	const draw = () => {
		const w = Math.round(canvas.clientWidth * Math.min(2, devicePixelRatio || 1))
		const h = Math.round(w * 0.72)
		if (!w) return
		Object.assign(canvas, {width: w, height: h})
		const x = pen(canvas)
		x.fillStyle = '#e9e4d2'
		x.fillRect(0, 0, w, h)
		const worn = {core: ring.core, bite: R.bites / NEED}
		drawToy(x, 'ring', R.color.hex, w / 2, h * 0.5, h * 0.31, worn)
		if (R.dog) toDog(x, w, h)
		$('#ring-eye').textContent = R.dog ? '강아지 눈' : '사람 눈'
	}
	const set = more => {
		Object.assign(R, more)
		const over = R.bites >= NEED
		$('#bite').hidden = over
		$('#ring-q').hidden = !over || R.asked
		$('#ring-flip').hidden = !R.asked
		const d = Math.round(deltaE(...[R.color.hex[0], ring.core].map(h => dogRgb(rgb(h)))))
		$('#ring-say').innerHTML = part('ring', {...R, over, d, color: R.color.name})
		draw()
	}
	const fresh = () => {
		const {value} = $('input[name=ringc]:checked')
		set({color: ring.colors.find(c => c.id === value), bites: 0, dog: true, asked: false})
	}
	const chew = () => {
		if (R.bites >= NEED) return
		noise(0.13, 900, 1.2, 0.3)
		navigator.vibrate?.(16)
		set({bites: R.bites + 1})
	}
	for (const at of [canvas, $('#bite')]) at.addEventListener('click', chew)
	for (const b of $$('[data-a]')) b.addEventListener('click', () => set({asked: true, dog: false}))
	$('#ring-flip').addEventListener('click', () => set({dog: !R.dog}))
	for (const input of $$('input[name=ringc]')) input.addEventListener('change', fresh)
	fresh()
	new ResizeObserver(draw).observe(canvas)
}
