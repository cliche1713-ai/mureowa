// 화면에서 움직이는 것 모두: 잔디밭에서 찾기, 하늘색과 비교, 카드와 도전 링크, 카메라, 우리 개 상자, 안 될 때 안내.
// 1번의 조각은 서버(render.mjs)도 써서, 첫 HTML과 고른 뒤의 화면이 같은 글을 보인다.
import {FLOORS, HORIZON, Yard, deltaE, dogHex, dogRgb, drawToy, gap, hex, level} from './vision.mjs'
import {loudest, make, pen, ranked, rgb, still, toDog, toyR} from './vision.mjs'

/* 1. 함께 쓰는 조각 */
const SAFE = {'&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;'}
export const esc = s => String(s).replace(/[&<>"']/g, c => SAFE[c])
export const each = (list, one) => list.map(one).join('\n')
export const dots = week => week.replaceAll('-', '.')
/** 받침에 맞는 조사: josa('빨강', '가', '이') → 빨강이 */
export const josa = (word, open, closed) => {
	const c = word.charCodeAt(word.length - 1)
	const shut = c >= 0xac00 && c <= 0xd7a3 ? (c - 0xac00) % 28 : /(?:KONG|Chuckit!)$/.test(word)
	return word + (shut ? closed : open)
}
/** GenRank.com의 정식 주소 세 가지: 질문 q, 브랜드 e, 카테고리 c */
export const segment = s => (/^[\p{L}\p{N}._~-]+$/u.test(s) ? s : encodeURIComponent(s))
export const genrank = (kind, slug) => `https://www.genrank.com/ko-kr/${kind}/${segment(slug)}`
export const ALL_TOYS = [genrank('c', 'products-pets-toys'), '반려동물 장난감']
export const source = (week, ...links) =>
	`<p class="src">출처: GenRank.com ` +
	links.map(([url, name]) => `<a href="${url}">${esc(name)}</a>`).join(', ') +
	` <span class="nb">${dots(week)} 측정 주</span></p>`
export const toySource = (t, week) => source(week, [genrank('e', t.genrank), t.maker], ALL_TOYS)
export const quoteHtml = (t, q = t.quote) =>
	q
		? `<blockquote>“${esc(q.text)}”</blockquote>\n<p class="src">${q.by}, ${dots(q.week)} 측정 주. ` +
			`출처: GenRank.com <a href="${genrank('q', q.q)}">질문 “${esc(q.qText)}”</a>, ` +
			`<a href="${genrank('e', t.genrank)}">${esc(t.maker)}</a></p>`
		: ''
export const floorChips = (floor, group) =>
	`<div class="chips floors" role="radiogroup" aria-label="바닥">` +
	each(
		Object.entries(FLOORS),
		([key, {name}]) =>
			`<label><input type="radio" name="${group}" value="${key}"${key === floor ? ' checked' : ''}>` +
			`<span>${name}</span></label>`
	) +
	'</div>'

/** 바닥 위 장난감의 색 견본. see가 dogHex면 개 눈, 없으면 사람 눈 */
const spot = (colors, floor, see = h => h) => {
	const {color, dim = 1} = FLOORS[floor]
	const [a, b] = colors.map(h => see(hex(rgb(h).map(v => v * dim))))
	const paint = b ? `linear-gradient(115deg,${a} 34%,${b} 34% 66%,${a} 66%)` : a
	return `<i style="background:${see(color)}"><b style="background:${paint}"></b></i>`
}
export const pair = (colors, floor) =>
	'<span class="pair" role="img" aria-label="왼쪽은 개 눈 화면, 오른쪽은 사람 눈">' +
	`${spot(colors, floor, dogHex)}${spot(colors, floor)}</span>`
const duo = ({t, c}, floor, note = '') => {
	const {dog, human} = gap(c.hex, floor)
	return `<ul class="duo" aria-label="${t.name} ${c.name}, 바닥과의 색 차이(ΔE)">
${note && `<li class="of">${note}</li>`}
<li class="key">${spot(c.hex, floor, dogHex)}<p>강아지
눈<strong>${dog}</strong>${level(dog)[0]}</p></li>
<li>${spot(c.hex, floor)}<p>사람 눈<strong>${human}</strong>${level(human)[0]}</p></li>
</ul>`
}
export const thrown = ({t, c}, now, said) => `<p class="big">${t.name} ${c.name}</p>
<p>${
	said
		? `이번 주 AI가 ${said.told ? josa(said.told, '를', '을') : '색 없이'} 말한 문장에서 골랐습니다.`
		: `AI 답 ${now.total}편 중 ${t.count}편에 나온 장난감입니다.`
}</p>
${toySource(t, now.week)}`

/** 색 목록: 이 바닥에서 개 눈 화면의 색 차이가 큰 것부터. open이 있으면 그만큼만 펼친다(첫 HTML) */
const CHEW = {puppy: '9개월이 안 된 강아지', mid: '보통으로 무는 개', hard: '세게 무는 개'}
const kgOk = kg => kg >= 1 && kg <= 90
/** 제조사 크기표에서 맞는 크기. 둘에 걸치면 KONG 안내대로 큰 쪽 */
export const sizeFor = (t, kg) =>
	(kgOk(kg) && t.sizes?.filter(([min, max]) => kg >= min && kg <= max).at(-1)?.[2]) || ''
const keyOf = ({t, c}) => `${t.id}.${c.id}`
const boxLabel = on => (on ? '상자에 있음' : '상자에 넣기')
const searchFor = ({t, c}, kg) => {
	const name = t.search.replace(/ (빨강|블루|검정|주황 파랑|Aqua Blue)$/, '')
	const own = c.id === 'orange-blue' ? '주황 파랑' : t.id === 'west-paw-hurley' ? c.why : c.name
	return [name, own, sizeFor(t, kg)].filter(Boolean).join(' ')
}
const row = (o, {floor, week, kg, box}) => {
	const {t, c} = o
	const {dog, human} = gap(c.hex, floor)
	const [word, n] = level(dog)
	const use = [t.chew.length === 1 && `${CHEW[t.chew[0]]}용`, t.use === '던지기' && '던지기용']
	const size = sizeFor(t, kg)
	const sized = size ? `이 몸무게는 ${size} 크기` : kg && t.sizes ? '이 몸무게는 크기표에 없음' : ''
	const facts = [...use, sized, `AI 답 ${t.count}편에 나옴`].filter(Boolean).join('. ')
	const button = (act, value, text, style) =>
		`<button type="button" class="${style}" data-${act}="${esc(value)}" ` +
		`aria-label="${t.name} ${c.name} ${text}">${text}</button>`
	return `<li class="opt lv${n}">${pair(c.hex, floor)}
<div><h3><a href="/b/${t.id}/">${t.name}</a> ${c.name}</h3>
<p><strong>${word}</strong> <span class="nb">개 눈 ${dog},</span> <span class="nb">사람 눈
${human}</span></p>
<p class="src">${facts}. <a class="nb" href="${genrank('e', t.genrank)}">GenRank.com ${t.maker}</a>
<span class="nb">${dots(week)} 측정 주까지.</span> <a class="nb" href="${t.src}">${t.srcKind} 색
안내</a></p></div>
<div class="opt-b">${button('throw', keyOf(o), '던져 보기', 'btn sm')}
${button('copy', searchFor(o, kg), '검색어 복사', 'link')}
${button('box', keyOf(o), boxLabel(box.includes(keyOf(o))), 'link')}</div></li>`
}
const brief = ({t, c, d}) =>
	`<li class="brief"><a href="/b/${t.id}/">${t.name}</a> ${c.name} 개 눈 ${d}</li>`
export function rows(toys, {floor, week, chew = '', kg = 0, find = '', box = [], open = 0}) {
	const words = find
		.toLowerCase()
		.replace(/[^0-9a-z가-힣]+/g, ' ')
		.trim()
		.split(' ')
	const told = ({t, c}) => [t.name, t.maker, t.also, c.name, c.why, c.also].join(' ').toLowerCase()
	const hit = o => !find.trim() || (words[0] && words.every(w => told(o).includes(w)))
	const list = ranked(
		toys.filter(t => !chew || t.chew.includes(chew)),
		floor
	).filter(hit)
	const title = find.trim() ? `“${esc(find)}”에 맞는` : `${CHEW[chew]}에게 맞는`
	if (!list.length)
		return `<div class="note" data-state="empty"><strong>${title} 장난감이 없습니다</strong>
<p>가진 장난감이라면 <a href="/#cam">카메라로 비춰 보세요</a>.</p></div>`
	const cut = open || (find.trim() || list.length < 8 ? list.length : 5)
	const full = part => each(part, o => row(o, {floor, week, kg, box}))
	const rest = list.slice(cut)
	/* 첫 HTML에는 나머지 장난감마다 한 색씩 짧게 적고, 화면이 켜지면 모두 펼친다 */
	const first = (o, i) => list.findIndex(other => other.t === o.t) === i + cut
	const more = open ? each(rest.filter(first), brief) : ''
	return `<ul class="opts">${full(list.slice(0, cut))}${more}</ul>${
		open || !rest.length
			? ''
			: `<details><summary>덜 튀는 색 ${rest.length}개 더 보기</summary>
<ul class="opts">${full(rest)}</ul></details>`
	}`
}

/** 상자에 든 것을 오늘 바닥에서 튀는 순서로. 무는 힘이 다른 것은 뒤로 보낸다 */
const NONE = {box: [], name: '', chew: ''}
const boxOrder = (now, {box, chew}, floor) =>
	ranked(now.toys, floor)
		.filter(o => box.includes(keyOf(o)))
		.map(o => ({...o, off: !!chew && !o.t.chew.includes(chew)}))
		.sort((a, b) => a.off - b.off)
export const change = (t, {before, week}) =>
	`${dots(before).slice(5)} ${t.was}편 → ${dots(week).slice(5)} ${t.now}편`
/** 잔디밭 바로 아래 한 줄: 오늘 바닥에 챙길 것 하나 */
export const todayOne = (now, floor, mine = NONE) => {
	const [own] = boxOrder(now, mine, floor)
	const o = own || ranked(now.toys, floor)[0]
	const who = own ? `${esc(mine.name || '우리 개')} 상자에서 ` : ''
	const more = own
		? `<button type="button" class="link" data-throw="${keyOf(o)}">던져 보기</button>`
		: '<a href="#box">우리 개 장난감에서 고르기</a>'
	return `<p>오늘 ${FLOORS[floor].name}에는 ${who}<strong>${o.t.name} ${o.c.name}</strong>
<span class="nb">개 눈 ${o.d}, ${level(o.d)[0]}</span> ${more}</p>`
}
export const boxHtml = (now, floor, mine = NONE) => {
	const kept = boxOrder(now, mine, floor)
	const at = `${FLOORS[floor].name}에서`
	const add = o =>
		`<button type="button" class="btn sm line" data-box="${keyOf(o)}">
${o.t.name} ${o.c.name}</button>`
	if (!kept.length)
		return `<p>집에 있는 것을 누르세요. ${at}는 무엇이 가장 튀는지 골라 드립니다.</p>
<div class="go">${each(now.toys, t => add({t, c: t.colors[0]}))}</div>`
	const line = ({t, c, d, off}) => `<li><span>${t.name} ${c.name} <span class="nb">개 눈 ${d}</span>
<span class="src">AI 답 ${change(t, now)} <a href="${genrank('e', t.genrank)}">GenRank.com</a>${
		off ? ' 무는 힘이 다름' : ''
	}</span></span> <button type="button" class="link" data-out="${t.id}.${c.id}"
aria-label="${t.name} ${c.name} 빼기">빼기</button></li>`
	return `<p class="big">오늘 ${at}는 ${kept[0].t.name} ${kept[0].c.name}</p>
<ul class="mine">${each(kept, line)}</ul>`
}
/** 지난주와 이번 주. 상자가 비었으면 편수가 바뀐 장난감, 담았으면 담은 것만 */
export const weeklyHtml = (now, mine = NONE, isNew = false) => {
	const own = now.toys.filter(t => mine.box.some(key => key.startsWith(`${t.id}.`)))
	const list = own.length ? own : now.toys.filter(t => t.was !== t.now)
	const li = t => `<li><a href="${genrank('e', t.genrank)}">${t.name}</a> ${change(t, now)}</li>`
	const {dogs, sight, dry} = now.track
	return `<p><strong>${isNew ? `${esc(mine.name || '우리 개')} 상자에 새 측정이 왔습니다. ` : ''}${
		own.length ? '상자 속 장난감이' : '지난주와 달라진 장난감이'
	} AI 답에 나온 편수</strong></p>
${list.length ? `<ul>${each(list, li)}</ul>` : '<p>지난주와 모두 같습니다.</p>'}
<p>개가 잘 보는 색을 설명한 답은 이번 주 강아지 질문 ${dogs}편 중 <strong>${sight}편</strong>${
		sight ? '. 이번 주에 나왔습니다' : `, ${dry}주째 없습니다`
	}. ${dots(now.week)} 측정 주</p>`
}

/* 2. 결과의 말과 도전 링크 */
const secs = ms => `${(Math.max(100, ms) / 1000).toFixed(1)}초`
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
async function copy(text) {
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

/* 3. 두 눈 비교 카드(PNG): 같은 그림을 위는 사람 눈, 아래는 강아지 눈으로 놓고 색 차이를 크게 적는다 */
const [INK, SOFT, BLUE] = ['#25230f', '#5a5534', '#174a96']
async function shareCard({image, gap: g, title, lines, text, url}) {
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
	return copied ? '카드를 저장하고 도전 링크를 복사했습니다' : `카드를 저장했습니다 ${url}`
}

/* 4. 잔디밭: 열자마자 던지고, 톡 치면 찾는다. S.phase는 fly(날아옴), look(찾는 중), done */
const $ = s => document.querySelector(s)
const $$ = s => [...document.querySelectorAll(s)]
const calm = globalThis.matchMedia?.('(prefers-reduced-motion: reduce)').matches
const behavior = calm ? 'auto' : 'smooth'
const hint = text => ($('.hint').textContent = text)
function openYard({now, S, mine, toyOf}) {
	const yard = $('#yard')
	const view = new Yard(yard)
	let [raf, late] = [0, 0]
	const ask = () => (raf ||= requestAnimationFrame(paint))
	function paint(t) {
		raf = 0
		const fly = S.phase === 'fly' ? Math.min(1, Math.max(0, t - S.start) / (calm ? 1 : 720)) : 1
		S.marks = S.marks.filter(m => (m.a = 1 - (t - m.t) / 2600) > 0)
		const {x, y, t: toy, c} = S.r
		const nose = S.phase === 'look' && S.nose
		view.draw(
			S.eye,
			{shape: toy.shape, colors: c.hex, x, y},
			{fly, marks: S.marks, nose, seed: S.turn}
		)
		if (S.phase === 'fly' && fly >= 1) land()
		if (S.phase === 'fly' || S.marks.length) ask()
	}
	function land() {
		Object.assign(S, {phase: 'look', start: performance.now()})
		noise(0.09, 190, 1, 0.5, 'lowpass')
		if (S.eye === 'human') return done(false)
		const slow = '10초가 지났습니다. 사람 눈을 빌려 보세요'
		late = setTimeout(() => S.phase === 'look' && hint(slow), 10000)
		hint(S.friend ? `친구의 기록은 ${S.friend}초` : '톡 쳐서 물어 오세요')
	}
	/** 새 자리. first가 있으면 가로로만 옮겨, 앞에 던진 것과 같은 거리, 같은 크기로 둔다 */
	const place = first => {
		const [x, y] = [0.12 + Math.random() * 0.56, first ? first.y : 0.44 + Math.random() * 0.28]
		return !S.r || Math.hypot(x - S.r.x, y - S.r.y) > 0.2 ? {x, y} : place(first)
	}
	function throwToy(id, color, {at, first = null, said = null, friend = 0} = {}) {
		const t = toyOf(id) || now.toys[0]
		const c = t.colors.find(c => c.id === color) || t.colors[0]
		clearTimeout(late)
		const r = {t, c, ...(at || place(first)), taps: 0, ms: 0}
		Object.assign(S, {r, first, said, friend, phase: 'fly', marks: [], turn: (S.turn || 2) + 1})
		S.start = performance.now()
		const ground = `개 눈높이의 ${FLOORS[S.floor].name}. ${josa(`${t.name} ${c.name}`, '가', '이')}`
		const how = '톡 치거나, 화살표로 코를 옮기고 Enter로 뭅니다.'
		yard.setAttribute('aria-label', `${ground} 떨어져 있습니다. ${how}`)
		if (friend) $('.one').textContent = `친구는 ${friend}초. 같은 자리에 던졌습니다`
		look('dog')
		hint('던졌습니다')
		$('#say').innerHTML = thrown(r, now, said)
	}
	function look(eye) {
		const human = eye === 'human'
		S.eye = eye
		$('#eye').setAttribute('aria-pressed', human)
		$('#eye').textContent = human ? '강아지 눈으로 돌아가기' : '사람 눈으로 보기'
		$('.yard .eyes').textContent = human ? '사람 눈' : '강아지 눈'
		fit()
	}
	function fit() {
		const {width, height} = yard.parentElement.getBoundingClientRect()
		if (width) view.set(width, height, S.floor)
		ask()
	}
	function tap(x, y) {
		$('#paw')?.remove()
		if (S.phase === 'fly' || y < HORIZON) return
		const {r} = S
		const {width, height} = yard.getBoundingClientRect()
		S.marks.push({x, y, t: performance.now(), turn: (Math.random() - 0.5) * 0.9})
		noise(0.16, 3400 + Math.random() * 1600, 0.8, 0.16)
		navigator.vibrate?.(9)
		ask()
		if (S.phase === 'done') return
		r.taps++
		const reach = Math.max(30, (toyR(view.w, view.h, r.y) / view.w) * width * 1.5)
		const [dx, dy] = [(x - r.x) * width, (y - r.y) * height]
		if (Math.hypot(dx, dy) <= reach) return done(true)
		const wide = Math.abs(dx) > Math.abs(dy)
		const way = wide ? (dx > 0 ? '왼쪽' : '오른쪽') : dy > 0 ? '위쪽' : '아래쪽'
		if (r.taps < 3) hint(r.taps < 2 ? '거기는 바닥뿐입니다' : '킁킁, 다른 곳입니다')
		else hint(r.taps < 6 ? `킁킁, 냄새는 ${way}에서 납니다` : '아래 단추로 사람 눈을 빌려 보세요')
	}
	function done(found) {
		const {r, floor, friend, first} = S
		clearTimeout(late)
		if (found) r.ms = performance.now() - S.start
		S.phase = 'done'
		$('#paw')?.remove()
		$('#hero').append($('.walk')) // 결과가 잔디밭에 바로 붙는다
		hint(found ? `찾았습니다, ${secs(r.ms)}` : '여기 있었습니다')
		if (found) chomp()
		const next = !first && gap(r.c.hex, floor).dog < 45 && loudest(now.toys, r.t, floor)
		const [big, sub] = verdict(r, floor, first)
		const both = first ? [first, r] : [r]
		const only = next && next.t !== r.t && next.t.chew.length === 1 && CHEW[next.t.chew[0]]
		$('#say').innerHTML = `<p class="big">${big}</p>
${each(both, o => duo(o, floor, first ? `${o.c.name} ${score(o)}` : ''))}
<p class="told">${sub}${friend && found ? ` <strong>${versus(r.ms, friend)}.</strong>` : ''}</p>
<div class="go">${
			next
				? `<button type="button" class="btn" data-again="${keyOf(next)}">
같은 거리에 ${next.c.name} 던져 비교하기</button>`
				: ''
		}
<button type="button" class="btn line" data-dare>친구에게 ${GROUND[floor]} 던지기</button></div>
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
${quoteHtml(r.t, S.said || r.t.quote) || toySource(r.t, now.week)}
<p class="gap"><a class="link" href="#colors">우리 개 무는 힘에 맞는 색 고르기</a></p>`
		$('#say .go').scrollIntoView({behavior, block: 'nearest'})
	}
	/** 카드와 도전 링크는 먼저 찾은 쪽(덜 튀는 색)을 문제로 낸다 */
	const quiz = () => S.first || S.r
	async function dare() {
		const [text, url] = [dareText(quiz(), S.floor), dareUrl(quiz(), S.floor)]
		if (await share({text, url})) return ''
		return (await copy(`${text} ${url}`)) ? '링크를 복사했습니다' : url
	}
	function card() {
		const {t, c} = quiz()
		const records = [S.first, S.r].filter(Boolean).map(o => `${o.c.name} ${score(o)}`)
		return shareCard({
			image: still(720, S.floor, {shape: t.shape, colors: c.hex}),
			gap: gap(c.hex, S.floor),
			title: `${mine.name || '우리 개'} 눈으로 본 ${t.name} ${c.name}`,
			lines: [
				`내 기록: ${records.join(', ')}`,
				`AI 답 ${t.count}편에 나온 장난감. 색 차이는 대표 색으로 계산했습니다.`,
				`장난감 자료 출처: GenRank.com ${dots(now.week)} 측정 주`
			],
			...{text: dareText(quiz(), S.floor), url: dareUrl(quiz(), S.floor)}
		})
	}
	yard.addEventListener('pointerdown', e => {
		const b = yard.getBoundingClientRect()
		S.nose = null
		tap((e.clientX - b.left) / b.width, (e.clientY - b.top) / b.height)
	})
	const STEP = {ArrowLeft: [-1, 0], ArrowRight: [1, 0], ArrowUp: [0, -1], ArrowDown: [0, 1]}
	yard.addEventListener('keydown', e => {
		const step = STEP[e.key]
		if (!step && e.key !== 'Enter' && e.key !== ' ') return
		e.preventDefault()
		const n = (S.nose ||= {x: 0.5, y: 0.6})
		if (!step) return tap(n.x, n.y)
		n.x = Math.min(0.96, Math.max(0.04, n.x + step[0] * 0.05))
		n.y = Math.min(0.94, Math.max(HORIZON + 0.04, n.y + step[1] * 0.05))
		ask()
	})
	$('#eye').addEventListener('click', () => {
		look(S.eye === 'human' ? 'dog' : 'human')
		if (S.eye === 'human' && S.phase === 'look') done(false)
	})
	new ResizeObserver(fit).observe(yard.parentElement)
	return {throwToy, dare, card}
}
const GROUND = {lawn: '이 잔디밭', dry: '이 풀밭', wood: '이 마루', dusk: '이 공원'}

/* 5. 소리: 손을 댄 뒤에만 난다. 풀 스침, 떨어짐, 물었을 때의 두 음 */
let speaker
const audio = () => {
	speaker ||= globalThis.AudioContext && new AudioContext()
	if (speaker?.state === 'suspended') speaker.resume()
	return speaker
}
function noise(seconds, frequency, Q, gain, type = 'bandpass') {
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
function chomp() {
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

/* 6. 카메라: 우리 집 바닥과 장난감의 색 차이를 재고, 두 눈의 경계를 손가락으로 민다. 사진은 보내지 않는다 */
const LENS = 480
const PRESETS = {
	a: ['lawn', 'kong-classic', 'red'],
	b: ['lawn', 'chuckit-ultra-ball', 'orange-blue'],
	c: ['wood', 'goughnuts-ring', 'green'],
	d: ['dry', 'west-paw-hurley', 'blue']
}
/** 가운데와 둘레의 색 차이. 색이 여럿인 장난감은 가장 튀는 색으로 본다 */
function measure({data}) {
	const average = (px, py, r) => {
		const sum = [0, 0, 0]
		for (let j = -r; j <= r; j++)
			for (let i = -r; i <= r; i++)
				for (let k = 0; k < 3; k++) sum[k] += data[((py + j) * LENS + px + i) * 4 + k]
		return sum.map(v => v / (2 * r + 1) ** 2)
	}
	const [mid, out] = [LENS / 2, 158]
	const around = [
		average(mid - out, mid, 14),
		average(mid + out, mid, 14),
		average(mid, mid + out, 14)
	]
	const ground = [0, 1, 2].map(k => around.reduce((sum, c) => sum + c[k] / 3, 0))
	const steps = [-16, -8, 0, 8, 16]
	const spots = steps.flatMap(i => steps.map(j => average(mid + i, mid + j, 5)))
	const most = see => Math.round(Math.max(...spots.map(c => deltaE(see(c), see(ground)))))
	return {human: most(c => c), dog: most(dogRgb)}
}
function openCamera({now, mine, toyOf, demo}) {
	const canvas = $('#lens')
	const x = pen(canvas)
	const video = Object.assign(document.createElement('video'), {playsInline: true, muted: true})
	const C = {stream: null, want: 0, split: 0.5, tick: 0}
	const note = text => ($('#cam-note').textContent = text)
	function frame(src, w, h) {
		const m = Math.min(w, h)
		x.fillStyle = '#fff'
		x.fillRect(0, 0, LENS, LENS)
		x.drawImage(src, (w - m) / 2, (h - m) / 2, m, m, 0, 0, LENS, LENS)
		C.clean = x.getImageData(0, 0, LENS, LENS)
		C.gap = measure(C.clean)
		const cut = Math.round(LENS * C.split)
		if (cut) toDog(x, cut, LENS)
		x.fillRect(cut - 1.5, 0, 3, LENS)
		for (const [width, color, r] of [
			[3, '#fff', 26],
			[1.5, INK, 29]
		]) {
			Object.assign(x, {lineWidth: width, strokeStyle: color})
			x.beginPath()
			x.arc(LENS / 2, LENS / 2, r, 0, 6.3)
			x.stroke()
		}
		if (C.tick++ % 20) return
		const {dog, human} = C.gap
		$('#lens-say').innerHTML =
			`<strong>${level(dog)[0]}</strong> 개 눈 화면 ${dog}, 사람 눈 ${human}`
	}
	const loop = () => {
		if (!C.stream) return
		if (video.videoWidth) frame(video, video.videoWidth, video.videoHeight)
		requestAnimationFrame(loop)
	}
	const end = stream => stream?.getTracks().forEach(track => track.stop())
	function stop() {
		C.want++
		end(C.stream)
		C.stream = null
		$('#cam-on').textContent = '카메라 켜기'
		$('#cam-off').hidden = true
	}
	function show(src, w, h, name, key = '') {
		stop()
		Object.assign(C, {src: [src, w, h], tick: 0, name})
		frame(src, w, h)
		for (const b of $$('[data-pre]')) b.setAttribute('aria-pressed', b.dataset.pre === key)
	}
	const preset = key => {
		const [floor, id, color] = PRESETS[key]
		const {shape, name, colors} = toyOf(id)
		const picture = still(LENS, floor, {shape, colors: colors.find(c => c.id === color).hex})
		show(picture, LENS, LENS, `${FLOORS[floor].name} 위 ${name}`, key)
	}
	async function turnOn() {
		$('#cam-state').innerHTML = ''
		stop()
		const {want} = C
		const ask = {video: {facingMode: 'environment', width: {ideal: 1280}}}
		try {
			if (demo === 'nocam') throw new Error('카메라 없음')
			const stream = await navigator.mediaDevices.getUserMedia(ask)
			// 허락을 기다리는 사이에 지나쳤으면 켜지 않는다
			if (want !== C.want || document.hidden) return end(stream)
			Object.assign(C, {stream, name: '우리 집'})
			video.srcObject = stream
			await video.play()
			$('#cam-on').textContent = '찍기'
			$('#cam-off').hidden = false
			loop()
		} catch {
			stop()
			notice('nocam', '', $('#cam-state'))
		}
	}
	$('#cam-on').addEventListener('click', () => {
		if (!C.stream) return turnOn()
		const shot = make(video.videoWidth, video.videoHeight)
		pen(shot).drawImage(video, 0, 0)
		show(shot, shot.width, shot.height, '우리 집')
	})
	$('#cam-off').addEventListener('click', () => preset('a'))
	$('#photo').addEventListener('change', async ({target}) => {
		const photo = await createImageBitmap(target.files[0]).catch(() => null)
		if (photo) show(photo, photo.width, photo.height, '우리 집')
		note(
			photo ? '사진은 이 휴대폰 안에서만 바꿉니다.' : '열지 못했습니다. 다른 사진을 골라 주세요.'
		)
		target.value = ''
	})
	for (const b of $$('[data-pre]')) b.addEventListener('click', () => preset(b.dataset.pre))
	$('#split').addEventListener('input', ({target}) => {
		Object.assign(C, {split: target.value / 100, tick: 0})
		if (!C.stream && C.src) frame(...C.src)
	})
	$('#card').addEventListener('click', async () => {
		if (!C.gap) return note('먼저 장난감을 비춰 주세요.')
		const image = make(LENS)
		pen(image).putImageData(C.clean, 0, 0)
		const {dog, human} = C.gap
		const card = {
			...{image, gap: C.gap, url: `${location.origin}/#cam`},
			title: `${mine.name || '우리 개'} 눈으로 본 ${C.name}`,
			lines: ['가운데와 둘레의 색 차이', '조명과 카메라에 따라 달라집니다.'],
			text: `사람 눈엔 색 차이 ${human}, 강아지 눈 화면에선 ${dog}. 너희 집은?`
		}
		note(await shareCard(card).catch(() => '카드를 만들지 못했습니다. 다시 눌러 주세요.'))
	})
	/* 화면에 들어오면 보기 그림을 깔고, 지나치거나 떠나면 카메라를 끈다 */
	const seen = entries => {
		if (entries.at(-1).isIntersecting) return C.src || C.stream || preset('a')
		if (C.stream) preset('a')
		C.want++
	}
	new IntersectionObserver(seen, {rootMargin: '120px'}).observe(canvas)
	addEventListener('pagehide', stop)
	document.addEventListener('visibilitychange', () => document.hidden && stop())
	if (demo === 'nocam') notice('nocam', '', $('#cam-state'))
}

/* 7. 물어뜯는 링: 네 번 물면 빨간 속이 드러난다. 그 신호가 개 눈 화면에서도 보이는지 묻는다 */
function openRing(ring) {
	const canvas = $('#ring')
	const R = {}
	function set(more) {
		Object.assign(R, more)
		const {bites, asked, color, dog} = R
		const over = bites > 3
		$('#bite').hidden = over
		$('#ring-q').hidden = !over || asked
		$('#ring-flip').hidden = !asked
		$('#ring-eye').textContent = dog ? '강아지 눈' : '사람 눈'
		const d = Math.round(deltaE(...[color.hex[0], ring.core].map(h => dogRgb(rgb(h)))))
		$('#ring-say').textContent = asked
			? `드러나 있습니다. 개 눈 화면에서는 ${color.name} 겉과 색 차이가 ${d}입니다. 거둘 때는 사람이 봅니다.`
			: over
				? '많이 뜯겼습니다. 지금 빨간 속이 드러났을까요?'
				: `링을 네 번 물어뜯어 보세요. ${bites}번 물었습니다.`
		const [w, h] = [canvas.width, canvas.height]
		const x = pen(canvas)
		x.fillStyle = '#e9e4d2'
		x.fillRect(0, 0, w, h)
		const worn = {shape: 'ring', colors: color.hex, core: ring.core, bite: bites / 4}
		drawToy(x, worn, w / 2, h / 2, h * 0.31)
		if (dog) toDog(x, w, h)
	}
	const fresh = () => {
		const {value} = $('input[name=ringc]:checked')
		set({color: ring.colors.find(c => c.id === value), bites: 0, dog: true, asked: false})
	}
	const chew = () => {
		if (R.bites > 3) return
		set({bites: R.bites + 1})
		noise(0.13, 900, 1.2, 0.3)
	}
	for (const at of [canvas, $('#bite')]) at.addEventListener('click', chew)
	for (const b of $$('[data-seen]'))
		b.addEventListener('click', () => set({asked: true, dog: false}))
	$('#ring-flip').addEventListener('click', () => set({dog: !R.dog}))
	for (const input of $$('input[name=ringc]')) input.addEventListener('change', fresh)
	fresh()
}

/* 8. 안 될 때: 빈 결과, 느린 연결, API 오류, 끊긴 연결, 꺼진 카메라. 볼 주소는 /?demo=empty, slow, api, nocam */
const NOTICE = {
	empty: () => [
		'찾는 장난감이 없습니다',
		'색을 확인한 목록에 없는 이름입니다. 카메라로 비춰 보세요.'
	],
	slow: () => [
		'연결이 느립니다',
		'지금 보이는 답은 쓸 수 있고, 새 측정이 나왔는지 확인하는 중입니다.'
	],
	api: day => [
		'GenRank.com의 새 답을 받지 못했습니다',
		`${day} 측정 주에 저장한 답을 보여 드립니다.`
	],
	offline: day => ['새 측정을 확인하지 못했습니다', `지금은 ${day} 측정 주의 저장된 답입니다.`],
	nocam: () => [
		'카메라를 켤 수 없습니다',
		'권한이 꺼져 있거나 카메라가 없습니다. 사진을 골라도 됩니다.'
	],
	lost: () => ['장난감 자료를 읽지 못했습니다', '<a href="">다시 읽기</a>']
}
function notice(kind, day = '', where = $('#state')) {
	const [title, text] = NOTICE[kind](day)
	if (where)
		where.innerHTML = `<div class="note" data-state="${kind}" role="status">
<strong>${title}</strong><p>${text}</p></div>`
}
async function json(file, ms, cache) {
	const response = await fetch(file, {signal: AbortSignal.timeout(ms), cache})
	if (!response.ok) throw new Error(`응답 ${response.status}`)
	return response.json()
}
/** 서버가 새 답을 받았는지 본다. 3초를 넘기면 느리다고, 못 받았으면 까닭을 알린다 */
async function checkNew(boot, demo) {
	const day = dots(boot.week)
	const slow = setTimeout(() => notice('slow'), 3000)
	try {
		if (demo === 'slow') await new Promise(done => setTimeout(done, 6000))
		const {week, ok} = await json('/data/status.json', 20000, 'no-cache')
		$('#state [data-state=slow]')?.remove()
		if (demo === 'api' || !ok) notice('api', day)
		if (week <= boot.week || sessionStorage.getItem(week)) return
		sessionStorage.setItem(week, '1') // 새 주가 나왔으면 한 번만 새로 읽는다
		location.reload()
	} catch {
		notice('offline', day)
	} finally {
		clearTimeout(slow)
	}
}

/* 9. 우리 개: 이 휴대폰에만 저장한다. 저장값이 깨졌거나 옛것이면 아는 것만 남긴다 */
function load(toys) {
	let o = null
	try {
		o = JSON.parse(localStorage.getItem('mureowa'))
	} catch {
		/* 저장이 막혔거나 깨진 값 */
	}
	const known = toys.flatMap(t => t.colors.map(c => keyOf({t, c})))
	return {
		name: typeof o?.name === 'string' ? o.name.slice(0, 12) : '',
		chew: o?.chew in CHEW ? o.chew : '',
		kg: kgOk(+o?.kg) ? String(o.kg) : '',
		floor: o?.floor in FLOORS ? o.floor : '',
		week: /^\d{4}-\d\d-\d\d$/.test(o?.week) ? o.week : '',
		box: known.filter(key => Array.isArray(o?.box) && o.box.includes(key))
	}
}

/* 10. 시작: 자료를 읽고, 친구가 보낸 자리나 지난번 바닥에 바로 던진다 */
async function start(boot) {
	const demo = new URLSearchParams(location.search).get('demo')
	const now = await json(boot.data, 12000).catch(() => json(boot.data, 12000, 'reload'))
	const mine = load(now.toys)
	const isNew = !!mine.week && mine.week < now.week
	const toyOf = id => now.toys.find(t => t.id === id)
	const dare = readDare(location.search)
	const S = {floor: dare.floor || boot.floor || ($('#yard') && mine.floor) || 'lawn', marks: []}
	const play = $('#yard') && openYard({now, S, mine, toyOf})
	const fill = (id, html) => $(id) && ($(id).innerHTML = html)
	function save() {
		let ok = true
		try {
			localStorage.setItem('mureowa', JSON.stringify({...mine, week: now.week}))
		} catch {
			ok = false
		}
		const saved = '이 휴대폰에 저장했습니다. 다음에 열면 이 상자부터 봅니다.'
		if ($('#save-note'))
			$('#save-note').textContent = ok ? saved : '이 브라우저는 저장이 막혀 있습니다.'
	}
	function list() {
		if (!$('#list')) return
		const find = $('#find').value
		const toys = boot.only && !find.trim() ? [toyOf(boot.only)] : now.toys
		const mineNow = {floor: S.floor, week: now.week, chew: mine.chew, kg: +mine.kg, box: mine.box}
		fill('#list', rows(toys, {...mineNow, find}))
		$('[data-floor-name]').textContent = `${FLOORS[S.floor].name}에서`
	}
	function refresh() {
		list()
		fill('#today-one', todayOne(now, S.floor, mine))
		fill('#today', boxHtml(now, S.floor, mine))
		fill('#weekly', weeklyHtml(now, mine, isNew))
		for (const i of $$('input[name^=floor]')) i.checked = i.value === S.floor
	}
	/** 잔디밭이 없는 쪽에서 던지면 첫 화면으로 간다 */
	function fetchToy(key, how) {
		if (!play) return location.assign(`/?c=${key}.${S.floor}`)
		$('#hero').scrollIntoView({behavior})
		$('#yard').focus({preventScroll: true})
		play.throwToy(...key.split('.'), how)
	}
	async function say(button, work) {
		const was = (button.dataset.was ||= button.textContent)
		const told = (await work) || was
		const [url] = told.match(/https?:\S+$/) || []
		const text = url ? told.slice(0, -url.length).trim() : told
		button.textContent = text || '아래 주소를 보내 주세요'
		// 복사가 막힌 브라우저: 골라서 가져갈 수 있게 주소를 남겨 둔다
		if (url) {
			const field = $('#link') || Object.assign(document.createElement('input'), {id: 'link'})
			Object.assign(field, {type: 'text', readOnly: true, value: url, ariaLabel: '도전 주소'})
			button.after(field)
			field.select()
		}
		setTimeout(() => (button.textContent = was), 3000)
	}
	const keep = box => {
		mine.box = box
		save()
		refresh()
	}
	/* data-<이름>="값"이 붙은 단추는 모두 여기로 온다 */
	const PRESS = {
		again: key => fetchToy(key, {first: S.r}),
		throw: key => fetchToy(key),
		pick(i) {
			const said = now.picks[i]
			const dull = ranked([toyOf(said.toy)], S.floor).at(-1).c.id
			fetchToy(`${said.toy}.${said.color || dull}`, {said})
		},
		copy: (text, button) =>
			say(
				button,
				copy(text).then(ok => (ok ? `“${text}” 복사함` : text))
			),
		box: key => keep([...new Set([...mine.box, key])]),
		out: key => keep(mine.box.filter(k => k !== key)),
		dare: (_, button) => say(button, play.dare()),
		card: (_, button) => say(button, play.card())
	}
	document.addEventListener('click', ({target}) => {
		const button = target.closest('button')
		for (const [name, value] of Object.entries(button?.dataset ?? {})) PRESS[name]?.(value, button)
	})
	document.addEventListener('change', ({target}) => {
		if (target.matches('input[name^=floor]')) {
			S.floor = mine.floor = target.value
			play?.throwToy(S.r.t.id, S.r.c.id)
		} else if (target.id === 'chew') mine.chew = target.value
		else return
		save()
		refresh()
	})
	document.addEventListener('input', ({target}) => {
		if (target.id === 'kg') {
			const bad = target.value !== '' && !kgOk(+target.value)
			$('#kg-note').textContent = bad ? '몸무게는 1kg부터 90kg까지 넣을 수 있습니다.' : ''
			mine.kg = bad ? '' : target.value
		} else if (target.matches('[data-name]')) {
			mine.name = target.value.trim().slice(0, 12)
			for (const i of $$('[data-name]')) if (i !== target) i.value = mine.name
		} else if (target.id !== 'find') return
		if (target.id !== 'find') save()
		list()
	})
	for (const i of $$('[data-name]')) i.value = mine.name
	for (const id of ['chew', 'kg']) if ($(`#${id}`)) $(`#${id}`).value = mine[id]
	const known = toyOf(dare.id)
	const [id, color] = known ? [dare.id, dare.color] : [boot.toy, boot.color]
	play?.throwToy(id, color, {at: dare.at, friend: known ? dare.friend : 0})
	refresh()
	if ($('#ring')) openRing(toyOf('goughnuts-ring'))
	if ($('#lens')) openCamera({now, mine, toyOf, demo})
	if (demo === 'empty' && $('#find')) {
		$('#find').value = '없는 장난감'
		list()
		notice('empty')
	}
	await checkNew(boot, demo)
	document.documentElement.dataset.ready = '1'
}
const boot = globalThis.document?.querySelector('#boot')
if (boot)
	start(JSON.parse(boot.textContent)).catch(e => {
		notice('lost')
		throw e
	})
