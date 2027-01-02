// 풀밭을 이루는 붓질: 풀잎, 토끼풀, 마루 널. 모두 SVG의 선 글자라 화면과 공유 그림이 함께 쓴다
import {clamp} from './screen.mjs'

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
/** 토끼풀 잎과 작은 들꽃. 노랑과 하양은 개 눈 화면에도 남는다 */
export function flower(out, cx, y, s, i, clover) {
	const petals = (n, d, a) => Array.from({length: n}, (_, k) => {
		const t = (k / n) * 6.283 + i
		return oval(cx + Math.cos(t) * d * s, y + Math.sin(t) * d * s * 0.7, a * s, a * s * 0.72)
	}).join('')
	if (i % 3 || !clover[2])
		return out.push([petals(3, 1, 0.95), clover[0]], [petals(3, 1, 0.4), clover[1]])
	const [petal, heart] = i % 2 ? ['#f3f0e2', '#d9b13a'] : ['#e2bd2f', '#f0d560']
	out.push([petals(8, 0.8, 0.44), petal], [oval(cx, y, s * 0.5, s * 0.36), heart])
}
/** 나무 마루: 앞으로 올수록 넓어지는 널 */
export function planks(w, h, hz, base, r, wash) {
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
