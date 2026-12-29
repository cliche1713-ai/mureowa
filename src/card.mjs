// 친구에게 보내는 두 가지: 같은 풀밭 같은 자리로 열리는 도전장 /?c=…,
// 우리 개 이름을 넣은 두 눈 비교 카드(PNG. 위는 사람 눈 ΔE 86, 아래는 강아지 눈 ΔE 15)
import {still} from './canvas.mjs'
import {$, FLOORS, dots, josa, level, look, make, pen, toDog} from './vision.mjs'

/* 1. 기록: 걸린 시간과 헛짚은 횟수를 늘 함께 적는다 */
export const secs = ms => `${(Math.max(100, ms) / 1000).toFixed(1)}초`
/** 마구 두드려 찾은 기록은 눈으로 찾은 것이 아니라서 ‘연타’라고 적는다 */
export const wild = r => r.taps > 8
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
export const rival = (r, floor) => PAINTS[look(r, floor).dog < 45 ? '~blue' : '~red']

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
function dareText(r, floor) {
	const {human, dog, at, t, c} = look(r, floor)
	const mine = r.ms ? `나는 ${secs(r.ms)} 걸렸어.` : '나는 못 찾고 정답을 봤어.'
	return `사람 눈엔 색 차이 ${human}, 강아지 눈 화면에선 ${dog}. ${at}에서 ${t.name} ${
		josa(c.name, '를', '을')} 찾아봐. ${mine}`
}
export const copy = async text =>
	!!navigator.clipboard && navigator.clipboard.writeText(text).then(() => true, () => false)
const share = async data =>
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

/* 3. 두 눈 비교 카드: 같은 그림을 두 눈으로 놓고 색 차이를 크게 적는다 */
export const [INK, SOFT, BLUE] = ['#25230f', '#5a5534', '#174a96']
export async function shareCard({image, gap, title, record, fact, text, url}) {
	const card = make(1080, 1350)
	const x = card.getContext('2d')
	const fonts = ['60px Jua', '400 30px Plex', '600 30px Plex']
	await Promise.allSettled(fonts.map(font => document.fonts.load(font, '물')))
	x.fillStyle = '#f3edd2'
	x.fillRect(0, 0, 1080, 1350)
	const write = (words, left, top, size, font = 'Jua', color = INK) => {
		x.fillStyle = color
		do x.font = `${font.replace(/(\S+)$/, `${size--}px $1`)}, sans-serif`
		while (x.measureText(words).width > 1032 - left && size > 20)
		x.fillText(words, left, top)
	}
	write(title, 48, 104, 66)
	const N = image.width
	for (const [i, eye] of ['human', 'dog'].entries()) {
		const [top, color, half] = [146 + i * 452, i ? BLUE : INK, make(N)]
		pen(half).drawImage(image, 0, 0)
		if (i) toDog(pen(half), N, N)
		x.drawImage(half, 0, N * 0.17, N, N * 0.66, 48, top, 666, 440)
		write(i ? '강아지 눈' : '사람 눈', 750, top + 76, 46, 'Jua', color)
		write(i ? '근사 색차 ΔE' : '색차 ΔE', 750, top + 128, 32, '400 Plex', SOFT)
		write(String(gap[eye]), 744, top + 300, 190, 'Jua', color)
		write(level(gap[eye])[0], 750, top + 372, 38, '600 Plex', color)
	}
	write(fact, 48, 1112, 40, '600 Plex')
	write(record, 48, 1170, 30, '400 Plex')
	write('사람의 적록 색각 변환식을 빌린 근사입니다. 개는 냄새와 움직임으로도 찾습니다.',
		48, 1214, 28, '400 Plex', SOFT)
	write(`물어 와!  ${url.replace(/^https?:\/\//, '')}`, 48, 1300, 34)
	const blob = await new Promise(done => card.toBlob(done, 'image/png'))
	const file = new File([blob], 'mureowa.png', {type: 'image/png'})
	if (await share({files: [file], text: `${text} ${url}`})) return ''
	const href = URL.createObjectURL(blob)
	Object.assign(document.createElement('a'), {href, download: file.name}).click()
	setTimeout(() => URL.revokeObjectURL(href), 9000)
	const copied = await copy(`${text} ${url}`)
	return copied ? '카드를 저장하고 도전장을 복사했습니다' : `카드를 저장했습니다 ${url}`
}
export function sendCard({first, r, floor}, name, {dogs, week}) {
	const quiz = first || r
	const {t, c} = quiz
	const records = [first, r].filter(Boolean).map(o => `${o.c.name} ${score(o)}`)
	return shareCard({
		image: still(720, floor, {shape: t.shape, colors: c.hex}),
		gap: look(quiz, floor),
		title: `${name || '우리 개'} 눈으로 본 ${t.name} ${c.name}`,
		fact: `강아지 장난감 AI 답변 ${dogs.total}편 중 개가 잘 보는 색 설명 ${dogs.sight}편`,
		record: `내 기록: ${records.join(' / ')} (GenRank.com ${dots(week)} 측정 주)`,
		...{text: dareText(quiz, floor), url: dareUrl(quiz, floor)}
	})
}

/* 4. 소리(assets/sound)는 손을 댄 뒤에만 난다 */
export const sound = (name, playbackRate = 1) =>
	navigator.userActivation?.hasBeenActive &&
	Object.assign(new Audio(`/sound/${name}.wav`), {playbackRate, preservesPitch: false})
		.play()
		.catch(() => {})
