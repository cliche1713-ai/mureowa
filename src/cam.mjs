// 개 눈에 가까운 색, 바닥과의 색 차이(ΔE), 두 눈을 반반 보여 주는 카메라. 화면 도구 말고는 부르는 모듈이 없다
import {INK, make, pen} from './screen.mjs'

export const rgb = hex => [1, 3, 5].map(i => parseInt(hex.slice(i, i + 2), 16))
export const hex = c => '#' + c.map(v => Math.round(v).toString(16).padStart(2, '0')).join('')

/* 1. 개는 원뿔세포가 두 가지다(Neitz 외 1989). 개 전용 공개 변환식을 찾지 못해
   사람의 적록 색각 변환식을 빌린다(Machado 외 2009, 녹색형 1.0) */
const DOG = [
	[0.367322, 0.860646, -0.227968],
	[0.280085, 0.672501, 0.047413],
	[-0.01182, 0.04294, 0.968881]
]
const toLinear = v => (v <= 0.04045 ? v / 12.92 : ((v + 0.055) / 1.055) ** 2.4)
const toScreen = v => 255 * (v <= 0.0031308 ? 12.92 * v : 1.055 * v ** (1 / 2.4) - 0.055)
const LIN = Float32Array.from({length: 256}, (_, i) => toLinear(i / 255))
const GAM = Uint8ClampedArray.from({length: 4097}, (_, i) => Math.round(toScreen(i / 4096)))
const mix = ([a, b, c], x, y, z) => {
	const v = a * x + b * y + c * z
	return GAM[v <= 0 ? 0 : v >= 1 ? 4096 : (v * 4096 + 0.5) | 0]
}
const linear = c => c.map(v => LIN[Math.round(v)])
export const dogRgb = c => DOG.map(row => mix(row, ...linear(c)))
export const dogHex = h => hex(dogRgb(rgb(h)))
/** 픽셀 배열을 그 자리에서 개 눈에 가까운 색으로 바꾼다 */
export function dogPixels(d) {
	for (let k = 0; k < d.length; k += 4) {
		const [r, g, b] = [LIN[d[k]], LIN[d[k + 1]], LIN[d[k + 2]]]
		for (let i = 0; i < 3; i++) d[k + i] = mix(DOG[i], r, g, b)
	}
	return d
}
export function toDog(x, w, h) {
	const image = x.getImageData(0, 0, w, h)
	dogPixels(image.data)
	x.putImageData(image, 0, 0)
}
/** CIELAB 색 차이 ΔE*ab(1976). 사람 눈 기준의 자라서 개가 느끼는 양은 아니다 */
export const deltaE = (...two) => {
	const [p, q] = two.map(c => {
		const [r, g, b] = linear(c)
		const f = t => (t > 0.008856 ? Math.cbrt(t) : 7.787 * t + 16 / 116)
		const y = f(0.2126 * r + 0.7152 * g + 0.0722 * b)
		const x = f((0.4124 * r + 0.3576 * g + 0.1805 * b) / 0.95047)
		const z = f((0.0193 * r + 0.1192 * g + 0.9505 * b) / 1.08883)
		return [116 * y - 16, 500 * (x - y), 200 * (y - z)]
	})
	return Math.hypot(...p.map((v, i) => v - q[i]))
}

/* 2. 바닥 네 가지와, 그 위에서 장난감이 얼마나 튀는지 */
export const FLOORS = {
	lawn: {name: '초록 잔디', color: '#557832', ground: '잔디밭'},
	dry: {name: '마른 풀', color: '#967d50', ground: '풀밭'},
	wood: {name: '나무 마루', color: '#aa784b', ground: '마루'},
	dusk: {name: '저녁 공원', color: '#2f4030', ground: '공원', dim: 0.5}
}
/** 같은 모양에 색만 바꾼 비교용 색. 파는 제품의 색이 아니다 */
export const PAINTS = {
	'~blue': {id: '~blue', name: '파랑', hex: ['#1f5fc4']},
	'~red': {id: '~red', name: '빨강', hex: ['#c82828']}
}
/** 두 색 장난감은 겉에 보이는 넓이(area)만큼 섞고, 색마다의 차이도 parts에 남긴다 */
export function gap({hex: colors, area = [1], parts: names = []}, floor) {
	const {color, dim = 1} = FLOORS[floor]
	const each = see => colors.map(h => deltaE(see(rgb(h).map(v => v * dim)), see(rgb(color))))
	const [human, dog] = [each(c => c), each(dogRgb)]
	const sum = list => Math.round(list.reduce((s, v, i) => s + v * area[i], 0))
	const part = (name, i) => ({name, dog: Math.round(dog[i]), human: Math.round(human[i])})
	return {human: sum(human), dog: sum(dog), parts: names.map(part)}
}
/** 30 아래는 묻힘, 50 아래는 조금 튐, 그 위는 또렷하게 튐. 이 구간은 우리가 정했다 */
export const level = d =>
	d < 30 ? ['바닥에 묻힘', 0] : d < 50 ? ['조금 튐', 1] : ['또렷하게 튐', 2]
export const keyOf = ({t, c}) => `${t.id}.${c.id}`
export function look({t, c}, floor) {
	const g = gap(c, floor)
	const [[word, n], [humanWord]] = [level(g.dog), level(g.human)]
	return {t, c, key: keyOf({t, c}), floor, at: FLOORS[floor].name, ...g, word, n, humanWord}
}
/** 장난감마다 색을 하나씩 펴서, 이 바닥에서 개 눈에 튀는 것부터 */
export const ranked = (toys, floor) =>
	toys.flatMap(t => t.colors.map(c => look({t, c}, floor))).sort((a, b) => b.dog - a.dog)

/* 3. 반반 카메라: 경계 왼쪽은 개 눈, 오른쪽은 사람 눈. 이 기기 안에서만 바꾸고 보내지 않는다.
   단추와 보기 그림은 src/studio.mjs */
export const LENS = 480
const AIM = 62 // 조준 네모의 반쪽
/** 네모 안 225점과 둘레 3곳을 잰다. 바닥은 가운뎃값, 장난감은 바닥과 다른 순서로 세워
    50~90% 자리의 평균을 쓴다. 맨 위 10%는 반사광일 수 있어 뺀다 */
export function measure({data}) {
	const at = (x, y) => [0, 1, 2].map(k => data[(y * LENS + x) * 4 + k])
	const grid = (cx, cy, half, n) => Array.from({length: n * n}, (_, i) =>
		at(...[[cx, i % n], [cy, Math.floor(i / n)]].map(([c, k]) =>
			Math.round(c - half + (2 * half * k) / (n - 1)))))
	const middle = list => list.sort((a, b) => a - b)[list.length >> 1]
	const around = [[74, 240], [406, 240], [240, 412]].flatMap(([x, y]) => grid(x, y, 30, 9))
	const ground = [0, 1, 2].map(k => middle(around.map(c => c[k])))
	const toy = grid(240, 240, AIM - 8, 15)
	const gap = see => {
		const all = toy.map(c => deltaE(see(c), see(ground))).sort((a, b) => a - b).slice(112, 203)
		return Math.round(all.reduce((sum, v) => sum + v, 0) / all.length)
	}
	return {human: gap(c => c), dog: gap(dogRgb)}
}
/** C는 지금 상태. 잰 색 차이는 told({human, dog})로 알린다 */
export function splitCamera(canvas, told) {
	const x = pen(canvas)
	const video = Object.assign(document.createElement('video'), {playsInline: true, muted: true})
	const C = {want: 0, split: 0.5, tick: 0}
	function frame(src = C.src, w = src.width, h = src.height) {
		const m = Math.min(w, h)
		x.fillStyle = '#fff'
		x.fillRect(0, 0, LENS, LENS)
		x.drawImage(src, (w - m) / 2, (h - m) / 2, m, m, 0, 0, LENS, LENS)
		C.clean = x.getImageData(0, 0, LENS, LENS)
		if (C.tick++ % 20 === 0) told((C.gap = measure(C.clean)))
		/* 손잡이(너비 48px)의 가운데가 늘 경계선 위에 온다 */
		const knob = 24 / (canvas.clientWidth || LENS)
		const cut = Math.round(LENS * (knob + C.split * (1 - 2 * knob)))
		toDog(x, cut, LENS)
		x.fillRect(cut - 1.5, 0, 3, LENS)
		/* 조준 네모는 모서리만 */
		const [corner, side] = [AIM * 0.45, AIM * 2]
		for (const [lineWidth, strokeStyle] of [[8, INK], [4, '#fff']]) {
			Object.assign(x, {lineWidth, strokeStyle, lineDashOffset: corner})
			x.setLineDash([corner * 2, side - corner * 2])
			x.strokeRect(LENS / 2 - AIM, LENS / 2 - AIM, side, side)
		}
	}
	const loop = () => {
		if (!C.stream) return
		if (video.videoWidth) frame(video, video.videoWidth, video.videoHeight)
		requestAnimationFrame(loop)
	}
	const end = stream => stream?.getTracks().forEach(track => track.stop())
	const stop = () => {
		C.want++
		end(C.stream)
		C.stream = null
	}
	const show = (src, name, key) => {
		stop()
		Object.assign(C, {src, tick: 0, name, key})
		frame()
	}
	/** 켜기를 기다리는 사이에 껐으면 켜지 않는다 */
	async function turnOn(name) {
		const {want} = C
		const ask = {video: {facingMode: 'environment', width: {ideal: 1280}}}
		const stream = await navigator.mediaDevices.getUserMedia(ask)
		if (want !== C.want || document.hidden) return end(stream)
		Object.assign(C, {stream, name, key: ''})
		video.srcObject = stream
		await video.play()
		loop()
		return true
	}
	const snap = () => {
		const shot = make(video.videoWidth, video.videoHeight)
		pen(shot).drawImage(video, 0, 0)
		return shot
	}
	return {C, frame, show, stop, turnOn, snap}
}
