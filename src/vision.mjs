// 색 계산. 화면과 서버가 같은 파일을 쓴다.
// 개는 원뿔세포가 두 가지다(약 429nm, 555nm. Neitz, Geist, Jacobs 1989).
// 개의 눈을 그대로 옮긴 공개 변환식은 없어서, 사람의 적록 이색형 변환식(Machado, Oliveira, Fernandes 2009, 녹색형 1.0)을 빌린다.
export const DOG = [
	[0.367322, 0.860646, -0.227968],
	[0.280085, 0.672501, 0.047413],
	[-0.01182, 0.04294, 0.968881]
]
const LIN = new Float32Array(256)
for (let i = 0; i < 256; i++) {
	const v = i / 255
	LIN[i] = v <= 0.04045 ? v / 12.92 : ((v + 0.055) / 1.055) ** 2.4
}
const GAM = new Uint8ClampedArray(4097)
for (let i = 0; i <= 4096; i++) {
	const v = i / 4096
	GAM[i] = Math.round(255 * (v <= 0.0031308 ? 12.92 * v : 1.055 * v ** (1 / 2.4) - 0.055))
}
const back = v => GAM[v <= 0 ? 0 : v >= 1 ? 4096 : (v * 4096 + 0.5) | 0]
export const rgb = hex => [1, 3, 5].map(i => parseInt(hex.slice(i, i + 2), 16))
export const hex = c => '#' + c.map(v => Math.round(v).toString(16).padStart(2, '0')).join('')
export const dogRgb = c => {
	const l = c.map(v => LIN[Math.round(v)])
	return DOG.map(m => back(m[0] * l[0] + m[1] * l[1] + m[2] * l[2]))
}
export const dogHex = h => hex(dogRgb(rgb(h)))
/** ImageData 하나를 그 자리에서 개 눈 근사로 바꾼다 */
export function dogPixels(d) {
	const [[a, b, c], [e, f, g], [h, i, j]] = DOG
	for (let k = 0; k < d.length; k += 4) {
		const r = LIN[d[k]]
		const G = LIN[d[k + 1]]
		const B = LIN[d[k + 2]]
		d[k] = back(a * r + b * G + c * B)
		d[k + 1] = back(e * r + f * G + g * B)
		d[k + 2] = back(h * r + i * G + j * B)
	}
}
export function lab(c) {
	const [r, g, b] = c.map(v => LIN[Math.round(v)])
	const f = t => (t > 0.008856 ? Math.cbrt(t) : 7.787 * t + 16 / 116)
	const x = f((0.4124 * r + 0.3576 * g + 0.1805 * b) / 0.95047)
	const y = f(0.2126 * r + 0.7152 * g + 0.0722 * b)
	const z = f((0.0193 * r + 0.1192 * g + 0.9505 * b) / 1.08883)
	return [116 * y - 16, 500 * (x - y), 200 * (y - z)]
}
/** 두 색의 차이 ΔE*ab(1976). 사람 눈 기준의 자라서 개가 느끼는 양은 아니다 */
export const deltaE = (a, b) => {
	const p = lab(a)
	const q = lab(b)
	return Math.hypot(p[0] - q[0], p[1] - q[1], p[2] - q[2])
}
/** 장난감 색이 바닥(FLOORS의 이름)과 얼마나 다른가. 색이 여럿이면 가장 튀는 색으로 본다. 저녁에는 장난감도 어두워진다 */
export const gap = (colors, floor) => {
	const F = FLOORS[floor]
	const f = rgb(F.color)
	const one = h => {
		const c = rgb(h).map(v => v * (F.dim || 1))
		return {human: deltaE(c, f), dog: deltaE(dogRgb(c), dogRgb(f))}
	}
	const all = [colors].flat().map(one)
	return {
		human: Math.round(Math.max(...all.map(x => x.human))),
		dog: Math.round(Math.max(...all.map(x => x.dog)))
	}
}
/** 장난감마다 색을 하나씩 펴서, 이 바닥에서 개 눈에 튀는 것부터 */
export const ranked = (toys, floor) =>
	toys.flatMap(t => t.colors.map(c => ({t, c, d: gap(c.hex, floor).dog}))).sort((a, b) => b.d - a.d)
/** 이 바닥에서 묻힌 장난감과 견줄, 모양이 같고 잘 튀는 것 */
export const loudest = (toys, like, floor, chew) => {
	const fits = toys.filter(t => !chew || t.chew.includes(chew))
	const all = ranked(fits.length ? fits : toys, floor)
	const alike = all.filter(o => o.t.shape === like.shape && o.d >= 45)
	return alike.find(o => o.c.id !== 'black') || alike[0] || all[0]
}
export const FLOORS = {
	lawn: {name: '초록 잔디', color: '#557832'},
	dry: {name: '마른 풀', color: '#967d50'},
	wood: {name: '나무 마루', color: '#aa784b'},
	dusk: {name: '저녁 공원', color: '#2f4030', dim: 0.5}
}
/** 화면 문구: 30 아래는 묻힘, 50 아래는 조금 보임, 그 위는 잘 튐. 우리가 정한 구간이다 */
export const level = d =>
	d < 30 ? ['바닥에 묻힘', 0] : d < 50 ? ['조금 튐', 1] : ['또렷하게 튐', 2]
