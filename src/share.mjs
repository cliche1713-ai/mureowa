// 기록과 견줄 두 색, 친구가 같은 조건으로 다시 해 보는 주소(/b/<장난감>/?c=…), 두 눈 비교 카드(PNG), 상자 저장
import {dots, josa} from './links.mjs'
import {CHEW, FLOORS, keyOf, level, look, rgb, toDog} from './vision.mjs'
import {still} from './yard.mjs'
/* 1. 기록: 걸린 시간과 헛짚은 횟수를 늘 함께 적는다 */
const tenths = ms => Math.max(1, Math.round(ms / 100)) // 화면, 주소, 승패가 모두 이 0.1초 단위
export const secs = ms => `${(tenths(ms) / 10).toFixed(1)}초`
/** 연타: 1초 안에 네 번을 쳤거나, 세 번 이상을 평균 0.22초보다 촘촘히 쳤다. hits는 친 시각(ms) */
export const wild = ({hits = []}) =>
	hits.some((t, i) => hits[i + 3] - t <= 1000) ||
	(hits.length > 2 && (hits.at(-1) - hits[0]) / (hits.length - 1) < 220)
/** 눈으로 찾은 기록만 시간을 겨룬다 */
export const fair = r => !!r.ms && !r.peeks && !wild(r)
export function versus(r, friend) {
	if (!friend || !fair(r)) return ''
	const [his, gap] = [secs(friend * 1000), Math.round(friend * 10) - tenths(r.ms)]
	const far = secs(Math.abs(gap) * 100)
	if (!gap) return `친구와 같은 기록(${his})입니다`
	return gap > 0 ? `친구(${his})보다 ${far} 빨랐습니다` : `친구가 ${far} 더 빨랐습니다`
}
/** 친구가 보낸 두 색의 기록(초, [먼저, 나중])이 내 기록과 같은 쪽인지. 눈으로 찾은 기록 넷이 다 있을 때만 */
export function echo(two, theirs) {
	if (!theirs?.every(Boolean) || !two.every(fair)) return ''
	const [his, mine] = [theirs.map(s => Math.round(s * 10)), two.map(r => tenths(r.ms))]
	const gap = his[0] - his[1]
	const [his1, my1] = [gap, mine[0] - mine[1]].map(Math.sign)
	const who = his1 === my1 ? '친구도' : his1 && my1 ? '친구는 반대로' : '친구는'
	const told = gap ? `${josa(two[gap > 0 ? 1 : 0].c.name, '를', '을')} ${
		secs(Math.abs(gap) * 100)} 더 빨리` : `두 색을 똑같이 ${secs(theirs[0] * 1000)} 만에`
	return `${who} ${told} 찾았습니다. 두 사람뿐이라 우연일 수 있습니다.`
}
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

/* 2. 도전장 /b/장난감/?c=장난감.색.바닥.x.y.기록(0.1초): 받은 사람도 같은 자리에서 시작한다.
   두 색을 견준 뒤에는 .둘째 색.x.y.기록이 더 붙어, 두 번째 색까지 같은 조건으로 이어진다(0은 겨루지 않는 기록).
   장난감 쪽의 주소라서 메신저 미리보기에 그 장난감의 제목과 공유 그림이 뜬다 */
export const dareUrl = (r, floor, origin = location.origin, then = null) => {
	const at = ({x, y}) => [x, y].map(v => Math.round(v * 100))
	const best = r => fair(r) && r.ms < 999000 ? tenths(r.ms) : 0
	const one = [r.t.id, r.c.id, floor, ...at(r), ...(then || best(r) ? [best(r)] : [])]
	const two = then ? [then.c.id, ...at(then), best(then)] : []
	return `${origin}/b/${r.t.id}/?c=${[...one, ...two].join('.')}`
}
const spot = (x, y) => [x, y].every(v => /^\d{1,2}$/.test(v))
	? {x: clamp(x / 100, 0.08, 0.92), y: clamp(y / 100, 0.36, 0.88)} : null
const time = s => /^\d{1,4}$/.test(s) ? s / 10 : 0
export function readDare(search) {
	const q = new URLSearchParams(search)
	/* 전에 보낸 주소 ?t=장난감.색&at=바닥.x.y&s=초 */
	const old = [q.get('t'), q.get('at') || q.get('floor'), q.get('s') && Math.round(q.get('s') * 10)]
	const [id, color, floor, x, y, s, ...then] =
		(q.get('c') || old.filter(Boolean).join('.')).split('.')
	const [at, at2] = [spot(x, y), spot(then[1], then[2])]
	const next = at && at2 && {color: then[0], at: at2, friend: time(then[3])}
	return {id, color, floor: FLOORS[floor]?.color ? floor : '', at, friend: at ? time(s) : 0,
		...(next && {next})}
}
export function dareText(r, floor, then) {
	const {human, dog, at, t, c} = look(r, floor)
	if (then) {
		const two = [r, then]
		const told = two.every(fair) ? `나는 ${two.map(o => `${o.c.name} ${secs(o.ms)}`).join(', ')} 걸렸어.`
			: '나는 두 색 다 찾아봤어.'
		return `${at}에서 같은 모양 ${t.name}, 강아지 눈 화면의 색 차이는 ${
			two.map(o => `${o.c.name} ${look(o, floor).dog}`).join(', ')}. ${told} 같은 자리에서 너도 해 봐.`
	}
	const mine = fair(r) ? `나는 ${secs(r.ms)} 걸렸어.` : !r.ms ? '나는 못 찾고 정답을 봤어.'
		: r.peeks ? '나는 사람 눈을 엿봤어.' : '나는 마구 두드려 찾았어.'
	return `사람 눈엔 색 차이 ${human}, 강아지 눈 화면에선 ${dog}. ${at}에서 ${t.name} ${
		josa(c.name, '를', '을')} 찾아봐. ${mine}`
}
export const copy = async text =>
	!!navigator.clipboard && navigator.clipboard.writeText(text).then(() => true, () => false)
export const share = async data =>
	!!navigator.share &&
	(!data.files || !!navigator.canShare?.(data)) &&
	navigator.share({title: '물어 와!', ...data}).then(() => true, e => e.name === 'AbortError')
/** 두 색을 다 찾았으면 둘 다, 아니면 방금 찾은 하나를 보낸다 */
const letter = ({first, r}, floor) => {
	const [one, then] = first ? [first, r] : [r]
	return {text: dareText(one, floor, then), url: dareUrl(one, floor, location.origin, then)}
}
export async function sendDare(S) {
	const {text, url} = letter(S, S.floor)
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

/* 3. 소리(web/assets/sound)는 손을 댄 뒤에만 난다 */
export const sound = (name, playbackRate = 1) =>
	navigator.userActivation?.hasBeenActive &&
	Object.assign(new Audio(`/sound/${name}.wav`), {playbackRate, preservesPitch: false})
		.play()
		.catch(() => {})
/* 4. 비교 카드(PNG 1080 × 1350): 같은 그림을 두 눈으로 놓고 색 차이를 크게 적어 보낸다 */
export const [INK, SOFT, BLUE] = ['#25230f', '#5a5534', '#174a96']
async function shareCard({image, gap, title, record, fact, text, url}) {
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
	write(`물어 와!  ${url.replace(/^https?:\/\/|\?.*/g, '')}`, 48, 1300, 34)
	const blob = await new Promise(done => card.toBlob(done, 'image/png'))
	const file = new File([blob], 'mureowa.png', {type: 'image/png'})
	if (await share({files: [file], text: `${text} ${url}`})) return ''
	const href = URL.createObjectURL(blob)
	Object.assign(document.createElement('a'), {href, download: file.name}).click()
	setTimeout(() => URL.revokeObjectURL(href), 9000)
	const copied = await copy(`${text} ${url}`)
	return copied ? '카드를 저장하고 도전장을 복사했습니다' : `카드를 저장했습니다 ${url}`
}
/** 풀밭에서 찾은 것으로 */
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
		...letter({first, r}, floor)
	})
}
/** 카메라에 비친 것으로. clean은 바꾸기 전의 화면 */
export function camCard({clean, gap, name}, owner) {
	const image = make(clean.width)
	pen(image).putImageData(clean, 0, 0)
	return shareCard({
		...{image, gap, url: `${location.origin}/#cam`},
		title: `${owner || '우리 개'} 눈으로 본 ${name}`,
		fact: '네모 안 장난감과 둘레 바닥의 색 차이',
		record: '조명과 카메라에 따라 달라집니다.',
		text: `사람 눈엔 색 차이 ${gap.human}, 강아지 눈 화면에선 ${gap.dog}. 너희 집은?`
	})
}
/* 5. 우리 개 상자는 이 휴대폰에만 저장한다 */
export const kgOk = kg => kg >= 1 && kg <= 90
/** 저장값이 깨졌으면 아는 것만 남긴다 */
export function load(toys) {
	let o
	try {
		o = JSON.parse(localStorage.getItem('mureowa'))
	} catch {}
	const known = toys.flatMap(t => t.colors.map(c => keyOf({t, c})))
	const kept = (key, ok) => (typeof o?.[key] === 'string' && ok(o[key]) ? o[key] : '')
	return {
		name: kept('name', v => v).slice(0, 12),
		chew: kept('chew', v => Object.hasOwn(CHEW, v)),
		kg: kept('kg', kgOk),
		floor: kept('floor', v => Object.hasOwn(FLOORS, v)),
		week: kept('week', v => /^\d{4}-\d\d-\d\d$/.test(v)),
		box: known.filter(key => Array.isArray(o?.box) && o.box.includes(key))
	}
}
export function save(mine, week) {
	let told = '이 브라우저는 저장이 막혀 있습니다.'
	try {
		localStorage.setItem('mureowa', JSON.stringify({...mine, week}))
		told = '이 휴대폰에 저장했습니다. 다음에 열면 이 상자부터 봅니다.'
	} catch {}
	if ($('#save-note')) put('#save-note', told)
}
/** 바닥, 무는 힘, 몸무게, 강아지 이름, 찾는 말이 바뀔 때 */
export function listen({mine, now, keep, list, onFloor}) {
	document.addEventListener('change', ({target}) => {
		if (target.id === 'chew') keep({chew: target.value})
		if (!target.matches('input[name^=floor]')) return
		onFloor(target.value)
		keep({floor: target.value})
	})
	document.addEventListener('input', ({target}) => {
		if (target.id === 'kg') {
			const bad = target.value !== '' && !kgOk(+target.value)
			put('#kg-note', bad ? '몸무게는 1kg부터 90kg까지 넣을 수 있습니다.' : '')
			mine.kg = bad ? '' : target.value
		} else if (target.matches('[data-name]')) {
			mine.name = target.value.trim().slice(0, 12)
			for (const i of $$('[data-name]')) if (i !== target) i.value = mine.name
		} else if (target.id !== 'find') return
		if (target.id !== 'find') save(mine, now.week)
		list()
	})
	for (const i of $$('[data-name]')) i.value = mine.name
	for (const id of ['chew', 'kg']) if ($(`#${id}`)) $(`#${id}`).value = mine[id]
}

/* 6. 화면 도구 */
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
