// 개 눈에 가까운 색과 색 차이(ΔE)를 계산하고, 화면의 글을 채운다. 서버와 브라우저가 함께 쓴다.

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
export function toDog(x, w, h) {
	const image = x.getImageData(0, 0, w, h)
	const d = image.data
	for (let k = 0; k < d.length; k += 4) {
		const [r, g, b] = [LIN[d[k]], LIN[d[k + 1]], LIN[d[k + 2]]]
		for (let i = 0; i < 3; i++) d[k + i] = mix(DOG[i], r, g, b)
	}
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
export const FLOORS = {
	lawn: {name: '초록 잔디', color: '#557832', ground: '잔디밭'},
	dry: {name: '마른 풀', color: '#967d50', ground: '풀밭'},
	wood: {name: '나무 마루', color: '#aa784b', ground: '마루'},
	dusk: {name: '저녁 공원', color: '#2f4030', ground: '공원', dim: 0.5}
}
export const contrast = (colors, ground) => {
	const most = see => Math.round(Math.max(...colors.map(c => deltaE(see(c), see(ground)))))
	return {human: most(c => c), dog: most(dogRgb)}
}
const dimmed = (colors, {dim = 1}) => colors.map(h => rgb(h).map(v => v * dim))
export const gap = (colors, floor) =>
	contrast(dimmed(colors, FLOORS[floor]), rgb(FLOORS[floor].color))
/** 30 아래는 묻힘, 50 아래는 조금 튐, 그 위는 또렷하게 튐. 우리가 정한 구간이다 */
export const level = d =>
	d < 30 ? ['바닥에 묻힘', 0] : d < 50 ? ['조금 튐', 1] : ['또렷하게 튐', 2]
export const CHEW = {puppy: '9개월이 안 된 강아지', mid: '보통으로 무는 개', hard: '세게 무는 개'}
export const onlyFor = t => t.chew.length === 1 && CHEW[t.chew[0]]
export const keyOf = ({t, c}) => `${t.id}.${c.id}`
export const look = ({t, c}, floor) => {
	const f = FLOORS[floor]
	const spot = see => {
		const [a, b] = dimmed(c.hex, f).map(v => see(hex(v)))
		const paint = b ? `linear-gradient(115deg,${a} 34%,${b} 34% 66%,${a} 66%)` : a
		return `<i style="background:${see(f.color)}"><b style="background:${paint}"></b></i>`
	}
	const g = gap(c.hex, floor)
	const [[word, n], [humanWord]] = [level(g.dog), level(g.human)]
	const more = {word, n, humanWord, a: spot(dogHex), b: spot(h => h)}
	return {t, c, key: keyOf({t, c}), at: f.name, ground: f.ground, ...g, ...more}
}
/** 장난감마다 색을 하나씩 펴서, 이 바닥에서 개 눈에 튀는 것부터 */
export const ranked = (toys, floor) =>
	toys.flatMap(t => t.colors.map(c => look({t, c}, floor))).sort((a, b) => b.dog - a.dog)

/* 2. 문구. 긴 글 T는 data/copy.json에 있고, 브라우저는 답 파일과 함께 받는다 */
export const T = {}
export const dots = week => week.replaceAll('-', '.')
export const esc = s => String(s).replace(/[&<>"']/g, c => `&#${c.charCodeAt()};`)
export const josa = (word, open, closed) => {
	const c = word.charCodeAt(word.length - 1) - 0xac00
	return word + ((c >= 0 && c < 11172 ? c % 28 : /(KONG|Chuckit!)$/.test(word)) ? closed : open)
}
export const segment = s => (/^[\p{L}\p{N}._~-]+$/u.test(s) ? s : encodeURIComponent(s))
const PIPE = {e: esc, d: dots, s: segment}
const MARK = /\{([?!#])([\w.]+)\}([^]*?)\{\/\2\}|\{>(\w+)\}|\{([\w.]+)(?:\|(.)(.?))?\}/g
/** {t.name} 값, {c.name|를을} 조사까지, {x|e} 안전하게, {?x}…{/x} 있을 때, {!x}…{/x} 없을 때,
    {#x}…{/x} 하나마다, {>x} 다른 문구 */
export const tell = (key, v = {}, text = T[key]) =>
	text.replace(MARK, (_, how, path, body, part, name, a, b) => {
		if (part) return tell(part, v)
		const got = (path || name).split('.').reduce((o, k) => o?.[k], v)
		if (how === '#') return got.map(o => tell('', {...v, ...o}, body)).join('\n')
		if (how) return !got === (how === '!') ? tell('', v, body) : ''
		return b ? josa(got, a, b) : a ? PIPE[a](got) : got || got === 0 ? got : ''
	})

/* 3. 화면에서 찾고 적기 */
export const $ = s => document.querySelector(s)
export const $$ = s => [...document.querySelectorAll(s)]
export const put = (at, text) => ($(at).textContent = text)
