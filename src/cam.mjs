// 개 눈에 가까운 색, 바닥과의 색 차이(ΔE), 두 눈을 반반 보여 주는 카메라
import {drawToy} from './render.mjs'
import {still} from './scene.mjs'
import {$, $$, INK, camCard, make, pen, put, sound} from './share.mjs'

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
/** 두 색 장난감은 겉에 보이는 넓이(area)만큼 섞고, 색마다의 차이도 parts에 남긴다 */
export function gap({hex: colors, area = [1], parts: names = []}, floor) {
	const {color, dim = 1} = FLOORS[floor]
	const each = see => colors.map(h => deltaE(see(rgb(h).map(v => v * dim)), see(rgb(color))))
	const [human, dog] = [each(c => c), each(dogRgb)]
	const sum = list => Math.round(list.reduce((s, v, i) => s + v * area[i], 0))
	const part = (name, i) => ({name, dog: Math.round(dog[i]), human: Math.round(human[i])})
	return {human: sum(human), dog: sum(dog), parts: names.map(part)}
}
/** 30 아래는 묻힘, 50 아래는 조금 튐, 그 위는 또렷하게 튐. 화면 색차를 나누려고 우리가 정했다 */
export const level = d =>
	d < 30 ? ['바닥에 묻힘', 0] : d < 50 ? ['조금 튐', 1] : ['또렷하게 튐', 2]
export const CHEW = {puppy: '9개월 미만', mid: '보통으로 무는 개', hard: '세게 무는 개'}
export const keyOf = ({t, c}) => `${t.id}.${c.id}`
export function look({t, c}, floor) {
	const g = gap(c, floor)
	const [[word, n], [humanWord]] = [level(g.dog), level(g.human)]
	return {t, c, key: keyOf({t, c}), floor, at: FLOORS[floor].name, ...g, word, n, humanWord}
}
/** 장난감마다 색을 하나씩 펴서, 이 바닥에서 개 눈에 튀는 것부터 */
export const ranked = (toys, floor) =>
	toys.flatMap(t => t.colors.map(c => look({t, c}, floor))).sort((a, b) => b.dog - a.dog)

/* 3. 카메라: 두 눈의 경계를 손잡이로 민다. 사진은 보내지 않는다 */
export const PRESETS = {
	a: ['잔디 위 빨강', 'lawn', 'kong-classic', 'red'],
	b: ['잔디 위 주황과 파랑', 'lawn', 'chuckit-ultra-ball', 'orange-blue'],
	c: ['마루 위 초록 링', 'wood', 'goughnuts-ring', 'green'],
	d: ['마른 풀 위 파랑', 'dry', 'west-paw-hurley', 'blue']
}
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
export function openCamera({mine, toyOf, demo, notice}) {
	const canvas = $('#lens')
	const x = pen(canvas)
	const video = Object.assign(document.createElement('video'), {playsInline: true, muted: true})
	const C = {want: 0, split: 0.5, tick: 0}
	const refuse = () => notice('nocam', '', $('#cam-state'))
	function frame(src, w = src.width, h = src.height) {
		const m = Math.min(w, h)
		x.fillStyle = '#fff'
		x.fillRect(0, 0, LENS, LENS)
		x.drawImage(src, (w - m) / 2, (h - m) / 2, m, m, 0, 0, LENS, LENS)
		C.clean = x.getImageData(0, 0, LENS, LENS)
		$('#lens-demo').hidden = !C.key
		if (C.tick++ % 20 === 0) {
			const {dog, human} = (C.gap = measure(C.clean))
			$('#lens-say').innerHTML = `<b class="lv${level(dog)[1]}">개 눈 화면 ΔE ${dog}</b>
<span>사람 눈 ${human}</span> <span>${level(dog)[0]}</span>`
		}
		/* 손잡이(너비 48px)의 가운데가 늘 경계선 위에 온다 */
		const knob = 24 / (canvas.clientWidth || LENS)
		const cut = Math.round(LENS * (knob + C.split * (1 - 2 * knob)))
		toDog(x, cut, LENS)
		x.fillStyle = '#fff'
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
		put('#cam-on', '카메라 켜기')
		$('#cam-off').hidden = true
	}
	function show(src, name = '우리 집', key = '') {
		stop()
		Object.assign(C, {src, tick: 0, name, key})
		frame(src)
		for (const b of $$('[data-pre]')) b.setAttribute('aria-pressed', b.dataset.pre === key)
	}
	const preset = key => {
		const [, floor, id, color] = PRESETS[key]
		const {shape, name, colors} = toyOf(id)
		const toy = {shape, colors: colors.find(c => c.id === color).hex}
		show(still(LENS, floor, toy), `${FLOORS[floor].name} 위 ${name}`, key)
	}
	async function turnOn() {
		$('#cam-state').innerHTML = ''
		stop()
		const {want} = C
		try {
			if (demo === 'nocam') throw 0
			const ask = {video: {facingMode: 'environment', width: {ideal: 1280}}}
			const stream = await navigator.mediaDevices.getUserMedia(ask)
			if (want !== C.want || document.hidden) return end(stream)
			Object.assign(C, {stream, name: '우리 집', key: ''})
			video.srcObject = stream
			await video.play()
			put('#cam-on', '찍기')
			$('#cam-off').hidden = false
			loop()
		} catch {
			stop()
			refuse()
		}
	}
	$('#cam-on').onclick = () => {
		if (!C.stream) return turnOn()
		const shot = make(video.videoWidth, video.videoHeight)
		pen(shot).drawImage(video, 0, 0)
		show(shot)
	}
	$('#cam-off').onclick = () => preset('a')
	$('#photo').onchange = async ({target}) => {
		const photo = await createImageBitmap(target.files[0]).catch(() => null)
		if (photo) show(photo)
		put('#cam-note', photo ? '사진은 이 휴대폰 안에서만 바꿉니다.'
			: '열지 못했습니다. 다른 사진을 골라 주세요.')
		target.value = ''
	}
	for (const b of $$('[data-pre]')) b.onclick = () => preset(b.dataset.pre)
	$('#split').oninput = ({target}) => {
		C.split = target.value / 100
		if (!C.stream && C.src) frame(C.src)
	}
	$('#card').onclick = async () => {
		const failed = () => '카드를 만들지 못했습니다. 다시 눌러 주세요.'
		put('#cam-note', await camCard(C, mine.name).catch(failed))
	}
	const seen = entries => {
		if (entries.at(-1).isIntersecting) return C.src || C.stream || preset('a')
		if (C.stream) preset('a')
		C.want++
	}
	new IntersectionObserver(seen, {rootMargin: '120px'}).observe(canvas)
	addEventListener('pagehide', stop)
	document.addEventListener('visibilitychange', () => document.hidden && stop())
	if (demo === 'nocam') refuse()
}
/* 4. 물어뜯는 링: 네 번 물면 드러나는 빨간 속이 개 눈에도 보이는지 묻는다 */
export function openRing({colors, core}) {
	const canvas = $('#ring')
	const R = {}
	const set = more => {
		const {bites, asked, color, dog} = Object.assign(R, more)
		const over = bites > 3
		$('#bite').hidden = over
		$('#ring-q').hidden = !over || asked
		$('#ring-flip').hidden = !asked
		put('#ring-eye', dog ? '강아지 눈' : '사람 눈')
		const d = Math.round(deltaE(...[color.hex[0], core].map(h => dogRgb(rgb(h)))))
		put('#ring-say', asked
			? `드러나 있습니다. 개 눈 화면에서는 ${color.name} 겉과 색차 ΔE ${d}입니다. 거둘 때는 사람이 봅니다.`
			: over ? '많이 뜯겼습니다. 지금 빨간 속이 드러났을까요?'
				: `링을 네 번 물어뜯어 보세요. ${bites}번 물었습니다.`)
		const [x, w, h] = [pen(canvas), canvas.width, canvas.height]
		x.fillStyle = '#e9e4d2'
		x.fillRect(0, 0, w, h)
		drawToy(x, {shape: 'ring', colors: color.hex, core, bite: bites}, w / 2, h / 2, h * 0.34)
		if (dog) toDog(x, w, h)
	}
	const fresh = () => {
		const {value} = $('input[name=ringc]:checked')
		set({color: colors.find(c => c.id === value), bites: 0, dog: true, asked: false})
	}
	canvas.onclick = $('#bite').onclick = () => {
		if (R.bites > 3) return
		set({bites: R.bites + 1})
		sound('bite')
	}
	for (const b of $$('[data-seen]')) b.onclick = () => set({asked: true, dog: false})
	$('#ring-flip').onclick = () => set({dog: !R.dog})
	for (const input of $$('input[name=ringc]')) input.onchange = fresh
	fresh()
}
