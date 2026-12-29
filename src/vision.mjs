// 개 눈에 가까운 색과 색 차이(ΔE)를 계산한다. 서버와 브라우저가 함께 쓴다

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
export const rgb = hex => [1, 3, 5].map(i => parseInt(hex.slice(i, i + 2), 16))
export const hex = c => '#' + c.map(v => Math.round(v).toString(16).padStart(2, '0')).join('')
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

/* 3. 글과 화면을 다루는 작은 도구 */
export const dots = week => week.replaceAll('-', '.')
export const esc = s => String(s).replace(/[&<>"']/g, c => `&#${c.charCodeAt()};`)
/** 받침에 맞는 조사: josa('빨강', '를', '을') */
export const josa = (word, open, closed) => {
	const c = word.charCodeAt(word.length - 1) - 0xac00
	return word + ((c >= 0 && c < 11172 ? c % 28 : /(KONG|Chuckit!)$/.test(word)) ? closed : open)
}
export const segment = s => (/^[\p{L}\p{N}._~-]+$/u.test(s) ? s : encodeURIComponent(s))
export const make = (w, h = w) => {
	const [width, height] = [w, h].map(v => Math.max(1, Math.round(v)))
	return Object.assign(document.createElement('canvas'), {width, height})
}
export const pen = c => c.getContext('2d', {willReadFrequently: true})
export const $ = s => document.querySelector(s)
export const $$ = s => [...document.querySelectorAll(s)]
export const put = (at, text) => $(at) && ($(at).textContent = text)
