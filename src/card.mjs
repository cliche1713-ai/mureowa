// 찾은 사람이 친구에게 보내는 두 가지를 만든다.
// 1) 도전장: 같은 풀밭, 같은 장난감, 같은 자리로 열리는 주소 /?c=장난감.색.바닥.x.y.기록
// 2) 두 눈 비교 카드: 우리 개 이름을 넣은 PNG. 위는 사람 눈(빨강 ΔE 86), 아래는 강아지 눈(ΔE 15)
import {$, make, pen, still} from './scene.mjs'
import {CHEW, FLOORS, dogHex, dots, each, esc, gap, josa, keyOf, level} from './vision.mjs'
import {loudest, quoteHtml, spot, toDog, toySource} from './vision.mjs'

/* 1. 도전장: 받은 사람은 같은 자리에서 시작해 친구의 기록과 견준다 */
/** 같은 바닥, 같은 장난감, 같은 자리로 열리는 주소: /?c=장난감.색.바닥.x.y.기록(0.1초) */
export const dareUrl = ({t, c, x, y, ms}, floor, origin = location.origin) => {
	const at = [x, y].map(v => Math.round(v * 100))
	const best = ms && ms < 999000 ? [Math.round(parseFloat(secs(ms)) * 10)] : []
	return `${origin}/?c=${[t.id, c.id, floor, ...at, ...best].join('.')}`
}
/** 주소를 읽는다. 전에 보낸 주소(?t=장난감.색&at=바닥.x.y&s=초)도 열린다 */
export function readDare(search) {
	const q = new URLSearchParams(search)
	const old = [q.get('t'), q.get('at') || q.get('floor'), q.get('s') && Math.round(q.get('s') * 10)]
	const [id, color, floor, x, y, s] = (q.get('c') || old.filter(Boolean).join('.')).split('.')
	const within = (v, min, max) => Math.min(max, Math.max(min, v / 100))
	const ok = /^\d{1,2}$/.test(x) && /^\d{1,2}$/.test(y)
	return {
		...{id, color, floor: floor in FLOORS ? floor : ''},
		at: ok ? {x: within(x, 0.08, 0.9), y: within(y, 0.36, 0.88)} : null,
		friend: ok && /^\d{1,4}$/.test(s) && +s ? s / 10 : 0
	}
}
const dareText = (r, floor) => {
	const g = gap(r.c.hex, floor)
	const mine = r.ms ? `나는 ${secs(r.ms)} 걸렸어.` : '나는 사람 눈을 빌렸어.'
	return (
		`사람 눈엔 색 차이 ${g.human}, 강아지 눈 화면에선 ${g.dog}. ` +
		`${FLOORS[floor].name}에서 ${r.t.name} ${josa(r.c.name, '를', '을')} 찾아봐. ${mine}`
	)
}
/** 클립보드가 없거나 막힌 브라우저에서는 false. 그때는 단추 아래에 주소를 적는다 */
export async function copy(text) {
	try {
		await navigator.clipboard.writeText(text)
		return true
	} catch {
		return false
	}
}
/** 휴대폰의 공유 창을 연다. 없으면 false, 사람이 닫으면 true */
async function share(data) {
	if (!navigator.share || (data.files && !navigator.canShare?.(data))) return false
	return navigator.share({title: '물어 와!', ...data}).then(
		() => true,
		e => e.name === 'AbortError'
	)
}

/** 단추 ‘도전장 보내기’. 공유 창이 없으면 복사하고, 복사도 막히면 주소를 돌려준다 */
export async function sendDare(r, floor) {
	const [text, url] = [dareText(r, floor), dareUrl(r, floor)]
	if (await share({text, url})) return ''
	return (await copy(`${text} ${url}`)) ? '도전장을 복사했습니다' : url
}

/** 단추에 결과를 잠깐 적는다. 복사가 막힌 브라우저에서는 주소를 골라 가게 남겨 둔다 */
export async function say(button, work) {
	const was = (button.dataset.was ||= button.textContent)
	const told = (await work) || was
	const [url] = told.match(/https?:\S+$/) || []
	const text = url ? told.slice(0, -url.length).trim() : told
	button.textContent = text || '아래 주소를 보내 주세요'
	if (url) {
		const field = $('#link') || Object.assign(document.createElement('input'), {id: 'link'})
		Object.assign(field, {type: 'text', readOnly: true, value: url, ariaLabel: '도전 주소'})
		button.after(field)
		field.select()
	}
	setTimeout(() => (button.textContent = was), 3000)
}

/* 2. 두 눈 비교 카드(PNG): 같은 그림을 위는 사람 눈, 아래는 강아지 눈으로 놓고 색 차이를 크게 적는다 */
export const [INK, SOFT, BLUE] = ['#25230f', '#5a5534', '#174a96']
export async function shareCard({image, gap: g, title, lines, text, url}) {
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
		const top = 146 + i * 452
		const color = i ? BLUE : INK
		const half = make(N)
		pen(half).drawImage(image, 0, 0)
		if (i) toDog(pen(half), N, N)
		x.drawImage(half, 0, N * 0.22, N, N * 0.66, 48, top, 666, 440)
		write(i ? '강아지 눈' : '사람 눈', 750, top + 76, 46, 'Jua', color)
		write(String(g[eye]), 744, top + 262, 190, 'Jua', color)
		write('색 차이 ΔE', 750, top + 330, 32, '400 Plex', SOFT)
		write(level(g[eye])[0], 750, top + 388, 38, '600 Plex', color)
	}
	const [record, ...rest] = lines
	write(record, 48, 1112, 40, '600 Plex')
	const small = ['개 눈에 가깝게 바꾼 근사입니다. 개는 냄새와 움직임으로도 찾습니다.', ...rest]
	small.forEach((words, i) => write(words, 48, 1170 + i * 42, 28, '400 Plex', SOFT))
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

/** 단추 ‘두 눈 비교 카드 보내기’. 먼저 찾은 쪽(덜 튀는 색)을 문제로 낸다 */
export function sendCard({first, r, floor}, mine, week) {
	const quiz = first || r
	const {t, c} = quiz
	const records = [first, r].filter(Boolean).map(o => `${o.c.name} ${score(o)}`)
	return shareCard({
		image: still(720, floor, {shape: t.shape, colors: c.hex}),
		gap: gap(c.hex, floor),
		title: `${mine.name || '우리 개'} 눈으로 본 ${t.name} ${c.name}`,
		lines: [
			`내 기록: ${records.join(', ')}`,
			`AI 답 ${t.count}편에 나온 장난감. 색 차이는 대표 색으로 계산했습니다.`,
			`장난감 자료 출처: GenRank.com ${dots(week)} 측정 주`
		],
		...{text: dareText(quiz, floor), url: dareUrl(quiz, floor)}
	})
}

/* 3. 던졌을 때와 찾았을 때의 말 */
export const secs = ms => `${(Math.max(100, ms) / 1000).toFixed(1)}초`
/** 4.7초 4번. 사람 눈을 빌렸으면 기록이 없다 */
const score = r => (r.ms ? `${secs(r.ms)} ${r.taps}번` : '사람 눈을 빌림')
const seenBy = ({c}, floor) => {
	const g = gap(c.hex, floor)
	const [dog, human] = [level(g.dog)[1], level(g.human)[1]]
	const at = FLOORS[floor].name
	if (!dog && human) return `사람 눈에는 튀는데, 개 눈 화면에서는 ${at} 색에 묻혔습니다.`
	if (Math.abs(g.dog - g.human) < 5) return '두 눈에 거의 비슷하게 보입니다.'
	return `개 눈 화면에서 사람 눈보다 ${g.dog > g.human ? '더' : '덜'} 튑니다.`
}
/** r은 이번 기록, first는 같은 바닥, 같은 거리에서 먼저 찾은 장난감의 기록 */
export function verdict(r, floor, first) {
	const name = `${r.t.name} ${r.c.name}`
	const twice =
		'같은 바닥, 같은 거리입니다. 두 번째는 요령이 생긴 뒤라 시간 차이가 모두 색 때문은 아닙니다.'
	if (first) return [`${first.c.name} ${score(first)}, ${r.c.name} ${score(r)}`, twice]
	if (r.ms)
		return [`${secs(r.ms)}, ${r.taps}번 만에 물었습니다`, `${name}입니다. ${seenBy(r, floor)}`]
	return [`${josa(r.c.name, '가', '이')} 코앞에 있었습니다`, `${name}입니다. ${seenBy(r, floor)}`]
}
export const versus = (ms, s) => {
	const mine = parseFloat(secs(ms))
	if (mine === s) return '친구와 같은 기록입니다'
	return mine < s ? '친구보다 빨랐습니다' : '친구가 더 빨랐습니다'
}
const duo = ({t, c}, floor, note = '') => {
	const {dog, human} = gap(c.hex, floor)
	return `<ul class="duo" aria-label="${t.name} ${c.name}, 바닥과의 색 차이(ΔE)">
${note && `<li class="of">${note}</li>`}
<li class="key">${spot(c.hex, floor, dogHex)}<p>강아지
눈<strong>${dog}</strong>${level(dog)[0]}</p></li>
<li>${spot(c.hex, floor)}<p>사람 눈<strong>${human}</strong>${level(human)[0]}</p></li>
</ul>`
}
/** 묻힌 색을 찾은 뒤 같은 거리에 던져 볼, 잘 튀는 색 */
const rival = ({t, c}, now, floor) => gap(c.hex, floor).dog < 45 && loudest(now.toys, t, floor)
const GROUND = {lawn: '잔디밭', dry: '풀밭', wood: '마루', dusk: '공원'}
/** 던지자마자, 그리고 첫 HTML에: 무엇이 떨어졌고 찾으면 무엇을 할 수 있는지 */
export const thrown = ({t, c, x = 0.36, y = 0.63}, now, floor, said) => {
	const next = rival({t, c}, now, floor)
	const then = next ? `같은 거리에 ${josa(next.c.name, '를', '을')} 던져 기록을 견주고, ` : ''
	return `<p class="big">${t.name} ${c.name}</p>
<p>${
		said
			? `이번 주 AI가 ${said.told ? josa(said.told, '를', '을') : '색 없이'} 말한 문장에서 골랐습니다.`
			: `AI 답 ${now.total}편 중 ${t.count}편에 나온 장난감입니다.`
	}</p>
${toySource(t, now.week)}
<p class="src">찾으면 ${then}우리 개 이름을 넣은 두 눈 비교 카드와
<a href="${dareUrl({t, c, x, y}, floor, '')}">같은 ${GROUND[floor]} 도전장</a>을 친구에게 보냅니다.</p>`
}
/** 찾은 뒤: 두 눈의 숫자, 같은 거리에 던질 다음 색, 도전장과 카드 */
export function resultHtml({r, first, floor, friend, said}, found, now, mine) {
	const next = !first && rival(r, now, floor)
	const [big, sub] = verdict(r, floor, first)
	const both = first ? [first, r] : [r]
	const only = next && next.t !== r.t && next.t.chew.length === 1 && CHEW[next.t.chew[0]]
	const compare = next
		? `<button type="button" class="btn" data-again="${keyOf(next)}">
같은 거리에 ${next.c.name} 던져 비교하기</button>`
		: ''
	return `<p class="big">${big}</p>
${each(both, o => duo(o, floor, first ? `${o.c.name} ${score(o)}` : ''))}
<p class="told">${sub}${friend && found ? ` <strong>${versus(r.ms, friend)}.</strong>` : ''}</p>
<div class="go">${compare}
<button type="button" class="btn line" data-dare>친구에게 같은 ${GROUND[floor]} 도전장 보내기</button></div>
<div class="card"><label class="src">카드에 넣을 강아지 이름(선택)
<input data-name maxlength="12" autocomplete="off" placeholder="예: 몽이"
value="${esc(mine.name)}"></label>
<button type="button" class="btn ${next ? 'line' : ''}" data-card>두 눈 비교 카드 보내기</button></div>
${
	only
		? `<p class="src">${josa(next.t.name, '는', '은')} ${only}용입니다.
살 때는 무는 힘에 맞는 것을 고르세요.</p>`
		: ''
}
<p class="gap">강아지 장난감을 물은 AI 답 ${now.dogs}편 가운데 규칙으로 찾은, 개가 잘 보는 색을 설명한 답은
<strong>${now.dogSight}편</strong>이었습니다. <a href="/found/">세어 본 문장</a></p>
${quoteHtml(r.t, said || r.t.quote) || toySource(r.t, now.week)}
<p class="gap"><a class="link" href="#colors">우리 개 무는 힘에 맞는 색 고르기</a></p>`
}

/* 4. 소리: 손을 댄 뒤에만 난다. 풀 스침, 떨어짐, 물었을 때의 두 음 */
let speaker
const audio = () => {
	speaker ||= globalThis.AudioContext && new AudioContext()
	if (speaker?.state === 'suspended') speaker.resume()
	return speaker
}
export function noise(seconds, frequency, Q, gain, type = 'bandpass') {
	if (!navigator.userActivation?.hasBeenActive) return
	const a = audio()
	if (!a) return
	const buffer = a.createBuffer(1, a.sampleRate * seconds, a.sampleRate)
	const d = buffer.getChannelData(0)
	d.forEach((_, i) => (d[i] = (Math.random() * 2 - 1) * Math.sin((Math.PI * i) / d.length)))
	const from = new AudioBufferSourceNode(a, {buffer})
	const filter = new BiquadFilterNode(a, {type, frequency, Q})
	from.connect(filter).connect(new GainNode(a, {gain})).connect(a.destination)
	from.start()
}
export function chomp() {
	navigator.vibrate?.([14, 40, 22])
	const a = audio()
	if (!a) return
	for (const [wait, frequency] of [
		[0, 620],
		[0.09, 880]
	]) {
		const t = a.currentTime + wait
		const tone = new OscillatorNode(a, {type: 'triangle', frequency})
		const g = new GainNode(a, {gain: 0})
		g.gain.setValueAtTime(0.13, t)
		g.gain.exponentialRampToValueAtTime(0.0001, t + 0.15)
		tone.connect(g).connect(a.destination)
		tone.start(t)
		tone.stop(t + 0.17)
	}
}
