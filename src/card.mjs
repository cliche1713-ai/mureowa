// 기록과, 견줄 두 색을 정하는 일, 친구에게 보내는 도전장 /?c=…(같은 풀밭 같은 자리로 열린다).
// 강아지 이름을 넣은 두 눈 비교 카드(PNG)는 src/snapshot.mjs가 그린다
import {FLOORS, look} from './cam.mjs'
import {$, dots, josa, rgb} from './util.mjs'

/* 1. 기록: 걸린 시간과 헛짚은 횟수를 늘 함께 적는다 */
export const secs = ms => `${(Math.max(100, ms) / 1000).toFixed(1)}초`
/** 연타: 1초 안에 네 번을 쳤거나, 세 번 이상을 평균 0.22초보다 촘촘히 쳤다. hits는 친 시각(ms) */
export const wild = ({hits = []}) =>
	hits.some((t, i) => hits[i + 3] - t <= 1000) ||
	(hits.length > 2 && (hits.at(-1) - hits[0]) / (hits.length - 1) < 220)
export const score = r => {
	if (!r.ms) return '정답을 봄'
	const miss = r.taps > 1 ? `${r.taps - 1}번 헛짚음${wild(r) ? '(연타)' : ''}` : '한 번에 찾음'
	return `${secs(r.ms)} · ${miss}${r.peeks ? ` · 엿보기 ${r.peeks}번` : ''}`
}
/** 같은 모양에 색만 바꾼 비교용 색. 파는 제품의 색이 아니다 */
export const PAINTS = {
	'~blue': {id: '~blue', name: '파랑', hex: ['#1f5fc4']},
	'~red': {id: '~red', name: '빨강', hex: ['#c82828']}
}
/** 파랑 계열의 상대는 빨강. 빨강 계열이거나 이 바닥에 묻히는 색의 상대는 파랑 */
export const rival = ({t, c}, floor) => {
	const [r, g, b] = rgb(c.hex[0])
	const blue = b > r + 30
	return PAINTS[!blue && (r > 2 * g || look({t, c}, floor).dog < 45) ? '~blue' : '~red']
}
/** 다음에 던질 것. pair는 견주는 두 색 [먼저, 나중]이고, 두 번째까지 찾으면 순서만 뒤집는다 */
export const nextThrow = ({r, first, pair}, floor) => {
	const two = first ? [...pair].reverse() : pair || [r.c, rival(r, floor)]
	return first ? {c: two[0], first: null, pair: two} : {c: two[1], first: r, pair: two}
}

/* 2. 도전장 /?c=장난감.색.바닥.x.y.기록(0.1초): 받은 사람도 같은 자리에서 시작한다 */
export const dareUrl = ({t, c, x, y, ms}, floor, origin = location.origin) => {
	const at = [x, y].map(v => Math.round(v * 100))
	const best = ms && ms < 999000 ? [Math.round(parseFloat(secs(ms)) * 10)] : []
	return `${origin}/?c=${[t.id, c.id, floor, ...at, ...best].join('.')}`
}
export function readDare(search) {
	const q = new URLSearchParams(search)
	/* 전에 보낸 주소 ?t=장난감.색&at=바닥.x.y&s=초 */
	const old = [q.get('t'), q.get('at') || q.get('floor'), q.get('s') && Math.round(q.get('s') * 10)]
	const [id, color, floor, x, y, s] = (q.get('c') || old.filter(Boolean).join('.')).split('.')
	const within = (v, min, max) => Math.min(max, Math.max(min, v / 100))
	const ok = /^\d{1,2}$/.test(x) && /^\d{1,2}$/.test(y)
	const at = ok ? {x: within(x, 0.08, 0.92), y: within(y, 0.36, 0.88)} : null
	const friend = ok && /^\d{1,4}$/.test(s) && +s ? s / 10 : 0
	return {id, color, floor: FLOORS[floor]?.color ? floor : '', at, friend}
}
export function dareText(r, floor) {
	const {human, dog, at, t, c} = look(r, floor)
	const mine = r.ms ? `나는 ${secs(r.ms)} 걸렸어.` : '나는 못 찾고 정답을 봤어.'
	return `사람 눈엔 색 차이 ${human}, 강아지 눈 화면에선 ${dog}. ${at}에서 ${t.name} ${
		josa(c.name, '를', '을')} 찾아봐. ${mine}`
}
export const copy = async text =>
	!!navigator.clipboard && navigator.clipboard.writeText(text).then(() => true, () => false)
export const share = async data =>
	!!navigator.share &&
	(!data.files || !!navigator.canShare?.(data)) &&
	navigator.share({title: '물어 와!', ...data}).then(() => true, e => e.name === 'AbortError')
export async function sendDare(r, floor) {
	const [text, url] = [dareText(r, floor), dareUrl(r, floor)]
	if (await share({text, url})) return ''
	return (await copy(`${text} ${url}`)) ? '도전장을 복사했습니다' : url
}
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

/* 3. 소리(assets/sound)는 손을 댄 뒤에만 난다 */
export const sound = (name, playbackRate = 1) =>
	navigator.userActivation?.hasBeenActive &&
	Object.assign(new Audio(`/sound/${name}.wav`), {playbackRate, preservesPitch: false})
		.play()
		.catch(() => {})
