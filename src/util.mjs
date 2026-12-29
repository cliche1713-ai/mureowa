// 글과 화면을 다루는 작은 도구. 서버와 브라우저가 함께 쓴다
export const rgb = hex => [1, 3, 5].map(i => parseInt(hex.slice(i, i + 2), 16))
export const hex = c => '#' + c.map(v => Math.round(v).toString(16).padStart(2, '0')).join('')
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
