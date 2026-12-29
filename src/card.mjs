// 친구에게 보내는 두 가지: 같은 풀밭 같은 자리로 열리는 도전장 /?c=…,
// 우리 개 이름을 넣은 두 눈 비교 카드(PNG. 위는 사람 눈 ΔE 86, 아래는 강아지 눈 ΔE 15)
import {$, FLOORS, T, level, look, onlyFor, ranked, tell, toDog} from './vision.mjs'
import {make, pen, still} from './yard.mjs'

/* 1. 도전장: 받은 사람은 같은 장난감, 같은 자리에서 시작해 친구의 기록과 견준다 */
export const secs = ms => `${(Math.max(100, ms) / 1000).toFixed(1)}초`
/** /?c=장난감.색.바닥.x.y.기록(0.1초) */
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
	const at = ok ? {x: within(x, 0.08, 0.9), y: within(y, 0.36, 0.88)} : null
	const friend = ok && /^\d{1,4}$/.test(s) && +s ? s / 10 : 0
	return {id, color, floor: FLOORS[floor]?.color ? floor : '', at, friend}
}
const dareText = (r, floor) => tell('dare', {...look(r, floor), s: r.ms && secs(r.ms)})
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

/* 2. 두 눈 비교 카드: 같은 그림을 두 눈으로 놓고 색 차이를 크게 적는다 */
export const [INK, SOFT, BLUE] = ['#25230f', '#5a5534', '#174a96']
export async function shareCard({image, gap, title, lines: [record, ...rest], text, url}) {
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
		x.drawImage(half, 0, N * 0.22, N, N * 0.66, 48, top, 666, 440)
		write(i ? '강아지 눈' : '사람 눈', 750, top + 76, 46, 'Jua', color)
		write(String(gap[eye]), 744, top + 262, 190, 'Jua', color)
		write('색 차이 ΔE', 750, top + 330, 32, '400 Plex', SOFT)
		write(level(gap[eye])[0], 750, top + 388, 38, '600 Plex', color)
	}
	write(record, 48, 1112, 40, '600 Plex')
	;[T.near, ...rest].forEach((line, i) => write(line, 48, 1170 + i * 42, 28, '400 Plex', SOFT))
	write(`물어 와!  ${url.replace(/^https?:\/\//, '')}`, 48, 1306, 34)
	const blob = await new Promise(done => card.toBlob(done, 'image/png'))
	const file = new File([blob], 'mureowa.png', {type: 'image/png'})
	if (await share({files: [file], text: `${text} ${url}`})) return ''
	const href = URL.createObjectURL(blob)
	Object.assign(document.createElement('a'), {href, download: file.name}).click()
	setTimeout(() => URL.revokeObjectURL(href), 9000)
	const copied = await copy(`${text} ${url}`)
	return copied ? '카드를 저장하고 도전장을 복사했습니다' : `카드를 저장했습니다 ${url}`
}
export function sendCard({first, r, floor}, mine, week) {
	const quiz = first || r
	const {t, c} = quiz
	const records = [first, r].filter(Boolean).map(o => `${o.c.name} ${score(o)}`)
	return shareCard({
		image: still(720, floor, {shape: t.shape, colors: c.hex}),
		gap: look(quiz, floor),
		title: `${mine.name || '우리 개'} 눈으로 본 ${t.name} ${c.name}`,
		lines: [`내 기록: ${records.join(', ')}`, ...tell('cardLines', {t, week}).split('\n')],
		...{text: dareText(quiz, floor), url: dareUrl(quiz, floor)}
	})
}

/* 3. 던졌을 때와 찾았을 때의 말 */
const score = r => (r.ms ? `${secs(r.ms)} ${r.taps}번` : '사람 눈을 빌림')
export function verdict(r, floor, first) {
	const c = r.c.name
	if (first) return [`${first.c.name} ${score(first)}, ${c} ${score(r)}`, T.twice]
	const {dog, human, n, at} = look(r, floor)
	const seen = !n && human >= 30 ? 'lost' : Math.abs(dog - human) < 5 ? 'alike' : 'differ'
	const big = r.ms ? `${secs(r.ms)}, ${r.taps}번 만에 물었습니다` : tell('nose', {c})
	return [big, `${r.t.name} ${c}입니다. ${tell(seen, {at, more: dog > human ? '더' : '덜'})}`]
}
export const versus = (ms, s) => {
	const mine = parseFloat(secs(ms))
	if (mine === s) return '친구와 같은 기록입니다'
	return mine < s ? '친구보다 빨랐습니다' : '친구가 더 빨랐습니다'
}
/** 같은 거리에 던져 볼, 모양이 같고 이 바닥에서 잘 튀는 색 */
const rival = (r, now, floor) => {
	const alike = ranked(now.toys, floor).filter(o => o.t.shape === r.t.shape && o.dog >= 45)
	return look(r, floor).dog < 45 && (alike.find(o => o.c.id !== 'black') || alike[0])
}
export const thrown = (r, now, floor, said) => {
	const url = dareUrl({x: 0.36, y: 0.63, ...r}, floor, '')
	return tell('thrown', {...now, ...look(r, floor), next: rival(r, now, floor), said, url})
}
export function resultHtml({r, first, floor, friend, said}, found, now, mine) {
	const next = !first && rival(r, now, floor)
	const [big, sub] = verdict(r, floor, first)
	const only = next && next.t !== r.t && onlyFor(next.t)
	const duos = (first ? [first, r] : [r]).map(o => ({...look(o, floor), of: first && score(o)}))
	const more = {duos, beat: friend && found && versus(r.ms, friend), q: said || r.t.quote}
	return tell('result', {...now, ...look(r, floor), big, sub, next, only, mine, ...more})
}

/* 4. 소리(assets/sound)는 손을 댄 뒤에만 난다 */
export const sound = (name, playbackRate = 1) =>
	navigator.userActivation?.hasBeenActive &&
	Object.assign(new Audio(`/sound/${name}.wav`), {playbackRate, preservesPitch: false})
		.play()
		.catch(() => {})
