// 화면 도구: 요소 찾기, 캔버스, 소리, 복사와 공유. 다른 모듈을 부르지 않는다
export const [INK, SOFT, BLUE] = ['#25230f', '#5a5534', '#174a96']
export const make = (w, h = w) => {
	const [width, height] = [w, h].map(v => Math.max(1, Math.round(v)))
	return Object.assign(document.createElement('canvas'), {width, height})
}
export const pen = c => c.getContext('2d', {willReadFrequently: true})
export const $ = s => document.querySelector(s)
export const $$ = s => [...document.querySelectorAll(s)]
export const put = (at, text) => $(at) && ($(at).textContent = text)
export const clamp = (v, min, max) => Math.min(max, Math.max(min, v))
/** 씨앗이 같으면 늘 같은 차례로 나오는 수(0~1) */
export const seeded = s => () => {
	s = (s + 0x6d2b79f5) | 0
	let t = Math.imul(s ^ (s >>> 15), 1 | s)
	t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t
	return ((t ^ (t >>> 14)) >>> 0) / 4294967296
}
export const calm = globalThis.matchMedia?.('(prefers-reduced-motion: reduce)').matches
/* 소리(web/assets/sound)는 손을 댄 뒤에만 난다 */
export const sound = (name, playbackRate = 1) =>
	navigator.userActivation?.hasBeenActive &&
	Object.assign(new Audio(`/sound/${name}.wav`), {playbackRate, preservesPitch: false})
		.play()
		.catch(() => {})
/* 복사와 공유 */
export const copy = async text =>
	!!navigator.clipboard && navigator.clipboard.writeText(text).then(() => true, () => false)
export const share = async data =>
	!!navigator.share &&
	(!data.files || !!navigator.canShare?.(data)) &&
	navigator.share({title: '물어 와!', ...data}).then(() => true, e => e.name === 'AbortError')
/** 단추에 결과를 잠깐 적는다 */
export async function say(button, work) {
	const was = (button.dataset.was ||= button.textContent)
	const told = (await work) || was
	const [url = ''] = told.match(/https?:\S+$/) || []
	button.textContent = told.replace(url, '').trim() || '아래 주소를 보내 주세요'
	if (url) {
		const field = $('#link') || Object.assign(document.createElement('input'), {id: 'link'})
		Object.assign(field, {type: 'text', readOnly: true, value: url, ariaLabel: '도전 주소'})
		button.after(field)
		field.select()
	}
	setTimeout(() => (button.textContent = was), 3000)
}
