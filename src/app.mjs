// 물어 와! 화면 동작: 자료 읽기와 안 될 때 안내, 잔디밭, 찾은 뒤의 답.
import {$, $$, colorOf, copy, dare, dareLabel, openBox} from './box.mjs'
import {startCam, startRing} from './cam.mjs'
import {HORIZON, Yard, audio, chomp, rustle, thud, toyR} from './scene.mjs'
import * as V from './view.mjs'
import {FLOORS, gap, ranked} from './vision.mjs'

const {CHEW, dots, josa, secs} = V
const boot = JSON.parse($('#boot').textContent)
const params = new URLSearchParams(location.search)

/* 1. 안 될 때 화면에 알리는 네 가지. 시험 주소: /?demo=empty, slow, api, nocam */
const demo = params.get('demo')
const AGAIN = '<a href="">다시 읽기</a>'
const NOTICE = {
	empty: word => [
		'찾는 장난감이 없습니다',
		`“${word}” 이름은 색을 확인한 목록에 없습니다. 카메라로 직접 비춰 보세요.`
	],
	slow: () => [
		'연결이 느립니다',
		'3초가 넘었습니다. 지금 보이는 답은 그대로 쓸 수 있고, 새 측정이 나왔는지 확인하는 중입니다.'
	],
	// API 오류: 서버가 GenRank.com에서 새 답을 못 받음
	api: week => [
		'GenRank.com의 새 답을 받지 못했습니다',
		`${week} 측정 주의 저장된 답으로 보여 드립니다. 내일 아침에 다시 받습니다.`
	],
	// 네트워크 오류: 이 화면이 저장된 답을 못 읽음
	offline: week => [
		'이번 주 자료를 읽지 못했습니다',
		`연결을 확인하고 새로 고치면 다시 읽습니다. 지금은 ${week} 측정 주의 저장된 답을 보여 드립니다.`
	],
	broken: () => [
		'장난감 자료를 읽지 못했습니다',
		`연결을 확인하고 ${AGAIN}를 눌러 주세요. 아래 글과 표는 그대로 볼 수 있습니다.`
	],
	nocam: () => [
		'카메라를 켤 수 없습니다',
		'브라우저에서 카메라 권한이 꺼져 있거나 카메라가 없습니다. 사진을 고르거나 아래 보기 그림을 눌러 보세요.'
	]
}
function notice(kind, about, where = $('#state')) {
	if (!where) return
	const [title, text] = NOTICE[kind](about)
	const state = ['offline', 'broken'].includes(kind) ? 'api' : kind
	const role = kind === 'broken' ? 'alert' : 'status'
	where.innerHTML =
		`<div class="note" data-state="${state}" role="${role}"><strong>${title}</strong>` +
		`<p>${text}</p></div>`
}
const clearNotice = (kind, where = $('#state')) => {
	if (where?.querySelector(`[data-state=${kind}]`)) where.innerHTML = ''
}

/* 2. 자료 읽기 */
const full = list => Array.isArray(list) && list.length > 0
const goodToy = t =>
	t?.id &&
	t.name &&
	t.genrank &&
	t.count >= 0 &&
	full(t.chew) &&
	full(t.colors) &&
	t.colors.every(c => full(c.hex))
const sound = n =>
	[n?.total, n?.dogsight, n?.dogOnly, n?.sightDog].every(Number.isInteger) &&
	!!n.status &&
	!!n.parts &&
	full(n.log) &&
	n.log.at(-1).dogsight >= 0 &&
	full(n.toys) &&
	n.toys.every(goodToy) &&
	!!n.picks?.every(p => n.toys.some(t => t.id === p.toy))
async function saved(ms, cache) {
	const response = await fetch('/data/now.json', {signal: AbortSignal.timeout(ms), cache})
	if (!response.ok) throw new Error(`응답 ${response.status}`)
	const n = await response.json()
	if (!sound(n)) throw new Error('자료 모양이 다름')
	return n
}
/** 이 HTML과 같은 판의 답. 파일이 끊기면 now.json으로, 그것도 안 되면 다시 읽을 길을 보인다 */
async function firstData() {
	const hint = $('.hint') || {}
	const slow = setTimeout(() => (hint.textContent = '장난감을 받아 오는 중입니다'), 2000)
	const late = new Promise((_, no) => setTimeout(no, 6000, new Error('6초를 넘김')))
	const same = n => {
		if (sound(n) && n.week === boot.week && n.version === boot.version) return n
		throw new Error('이 쪽과 맞는 자료가 아님')
	}
	try {
		const file = Promise.race([import(boot.data), late]).then(m => same(m.default))
		return await file.catch(async () => same(await saved(6000)))
	} catch (e) {
		hint.innerHTML = `장난감 자료를 읽지 못했습니다. ${AGAIN}`
		notice('broken')
		throw e
	} finally {
		clearTimeout(slow)
	}
}
const now = await firstData()
Object.assign(V.parts, now.parts)
/** 새 주가 나왔는지 본다. 3초를 넘기면 느리다고, 20초를 넘기거나 끊기면 못 받았다고 알린다 */
async function checkNew() {
	const slow = setTimeout(() => $('#state')?.innerHTML.trim() || notice('slow'), 3000)
	try {
		if (demo === 'slow') await new Promise(done => setTimeout(done, 6000))
		if (demo === 'api') throw new Error('시험: API 오류')
		const latest = await saved(20000, 'no-cache')
		clearNotice('slow')
		if (!latest.status.ok && latest.week === boot.week) notice('api', dots(latest.week))
		return latest
	} catch {
		notice(demo === 'api' ? 'api' : 'offline', dots(now.week))
		return now
	} finally {
		clearTimeout(slow)
	}
}

/* 3. 잔디밭: 톡톡 쳐서 찾고, 누르면 사람 눈. 잔디밭이 없는 쪽에서 던지면 첫 화면으로 간다 */
const yard = $('#yard')
const hero = $('.hero')
const view = yard && new Yard(yard)
const S = {
	view: 'dog',
	floor: boot.floor || 'lawn',
	phase: 'fly',
	misses: 0,
	marks: [],
	x: 0.2 + Math.random() * 0.42,
	y: 0.5 + Math.random() * 0.2,
	first: null,
	turn: 0
}
const box = openBox({now, S, only: boot.only})
const {saved: mine, toyOf} = box
const calm = matchMedia('(prefers-reduced-motion: reduce)').matches
const behavior = calm ? 'auto' : 'smooth'
const hint = text => ($('.hint').textContent = text)
let raf = 0
const ask = () => (raf ||= requestAnimationFrame(paint))
function paint(t) {
	raf = 0
	const fly = S.phase === 'fly' ? Math.min(1, Math.max(0, t - S.thrown) / (calm ? 1 : 720)) : 1
	S.marks = S.marks.filter(m => (m.a = 1 - (t - m.t) / 2600) > 0)
	const toy = {shape: S.t.shape, colors: S.c.hex, x: S.x, y: S.y, seed: S.turn + 3}
	view.draw(S.view, toy, {fly, marks: S.marks})
	if (S.phase === 'fly' && fly >= 1) {
		S.phase = 'look'
		S.landed = t
		thud()
		if (S.view === 'human') done('peek')
		else if (S.friend) hint(`친구의 기록은 ${S.friend.s}초`)
		else hint(`${S.floor === 'wood' ? '바닥을' : '잔디를'} 톡톡 쳐서 찾아보세요`)
	}
	if (S.nose && S.phase === 'look') view.nose(S.nose)
	if (S.phase === 'fly' || S.marks.length) ask()
}
function fit() {
	const {width, height} = yard.parentElement.getBoundingClientRect()
	if (!width) return
	view.size(width, height)
	view.floor(S.floor)
	ask()
}
const spot = () => {
	for (let i = 0; i < 30; i++) {
		const x = 0.12 + Math.random() * 0.56
		const y = 0.44 + Math.random() * 0.28
		if (Math.hypot(x - S.x, (y - S.y) * 1.2) > 0.2) return {x, y}
	}
	return {x: 0.3, y: 0.6}
}
function throwToy(id, colorId, {same = false, first = null, said = null, friend = null} = {}) {
	const t = toyOf(id) || now.toys[0]
	const c = colorOf(t, colorId)
	if (!yard) return location.assign(`/?t=${t.id}.${c.id}&floor=${S.floor}`)
	const one = $('.one')
	one.dataset.first ||= one.textContent
	one.textContent = friend
		? `친구의 기록은 ${friend.s}초. 같은 자리에 던졌습니다`
		: one.dataset.first
	yard.setAttribute(
		'aria-label',
		`개 눈높이의 ${FLOORS[S.floor].name}. ${josa(`${t.name} ${c.name}`, '가', '이')} ` +
			'떨어져 있습니다. 톡톡 치거나, 화살표로 코를 옮기고 Enter로 뭅니다.'
	)
	const next = {t, c, said, friend, first, phase: 'fly', misses: 0, marks: [], turn: S.turn + 1}
	Object.assign(S, next, {thrown: performance.now()}, same ? {} : spot())
	look('dog')
	hint('던졌습니다')
	view.floor(S.floor)
	const source = V.toySource(t, now.week)
	$('#say').innerHTML = V.part('thrown', {
		...{toy: `${t.name} ${c.name}`, source, day: dots(now.week), total: now.total},
		...{
			count: t.count,
			said: !!said,
			color: said?.color || '',
			told: said?.told ? josa(said.told, '를', '을') : ''
		}
	})
}
function look(eye) {
	const human = eye === 'human'
	S.view = eye
	$('#eye').setAttribute('aria-pressed', human)
	$('#eye span').textContent = human ? '강아지 눈으로 돌아가기' : '사람 눈으로 보기'
	$('.yard .eyes').textContent = human ? '사람 눈' : '강아지 눈'
	ask()
}
function paw(x, y) {
	$('#paw')?.remove()
	if (S.phase === 'fly' || y < HORIZON) return
	const b = yard.getBoundingClientRect()
	S.marks.push({x, y, a: 1, t: performance.now(), r: (Math.random() - 0.5) * 0.9})
	rustle()
	ask()
	if (S.phase === 'done') return
	const reach = Math.max(30, (toyR(view.w, view.h, S.y) / view.w) * b.width * 1.5)
	const dx = (x - S.x) * b.width
	const dy = (y - S.y) * b.height
	if (Math.hypot(dx, dy) <= reach) return done('find')
	S.misses++
	const side = Math.abs(dx) > Math.abs(dy)
	const way = side ? (dx > 0 ? '왼쪽' : '오른쪽') : dy > 0 ? '위쪽' : '아래쪽'
	if (S.misses === 1) hint(`거기는 ${S.floor === 'wood' ? '마루' : '풀'}뿐입니다`)
	else if (S.misses === 2) hint('킁킁, 다른 곳입니다')
	else if (S.misses < 6) hint(`킁킁, 냄새는 ${way}에서 납니다`)
	else hint('아래 단추로 사람 눈을 빌려 보세요')
}

/* 4. 찾은 뒤: 같은 자리를 두 눈으로 견준 두 칸과 다음에 할 일 */
function pickLoud() {
	const chew = $('#chew')?.value || mine.chew
	const fits = now.toys.filter(t => !chew || t.chew.includes(chew))
	const all = ranked(fits.length ? fits : now.toys, S.floor)
	const alike = all.filter(o => o.t.shape === S.t.shape && o.d >= 45)
	return alike.find(o => o.c.id !== 'black') || alike[0] || all[0]
}
function done(how) {
	const {t, c, floor, friend, first} = S
	const ms = performance.now() - S.landed
	const found = how === 'find'
	S.phase = 'done'
	S.last = {how, ms}
	S.first = first ? null : {name: c.name, ms: found ? ms : 0}
	$('#paw')?.remove()
	// 찾은 뒤로는 결과가 잔디밭에 붙고 바닥 고르기는 그 아래에 머문다
	if (!('found' in hero.dataset)) hero.append($('.walk'))
	hero.dataset.found = ''
	hint(found ? `찾았습니다, ${secs(ms)}` : '여기 있었습니다')
	if (found) chomp()
	const next = gap(c.hex, floor).dog < 45 && !first && pickLoud()
	const other = next && next.t !== t && next.t.chew.length === 1
	$('#say').innerHTML = V.part('result', {
		...V.verdict({t, c, floor, how, ms, first}),
		duo: V.duoHtml(t, c, floor),
		versus: friend && found ? V.versus(ms, friend) : '',
		next: next && {key: `${next.t.id}.${next.c.id}`, color: next.c.name},
		dare: dareLabel(floor),
		fact: next ? '' : V.foundLine(now) + V.fitAsk(),
		other: other && {name: next.t.name, bite: CHEW[next.t.chew[0]]},
		quote: V.quoteHtml(S.said ? {...t, quote: S.said} : t)
	})
	$(next ? '#say .go' : '.fit').scrollIntoView({behavior, block: 'nearest'})
}
function answer(chew = mine.chew) {
	$('#say').innerHTML = chew
		? V.betterHtml(now.toys, chew, S.floor, +mine.kg, now.week, mine.box)
		: V.fitAsk()
}
const refit = () => $('[data-answer]') && answer()

/* 5. 고르기: 바닥, 무는 힘, 몸무게, 이름, 그리고 단추 */
const FLOOR_INPUTS = 'input[name^=floor]'
function setFloor(floor) {
	S.floor = floor
	mine.floor = floor
	for (const i of $$(FLOOR_INPUTS)) i.checked = i.value === floor
	view?.floor(floor)
	box.list()
	box.today()
}
function setChew(chew) {
	mine.chew = chew
	box.list()
	box.weekly()
	box.today()
}
document.addEventListener('change', ({target}) => {
	if (target.matches(FLOOR_INPUTS)) {
		const chosen = $('[data-answer]') && mine.chew
		setFloor(target.value)
		if (yard) throwToy(S.t.id, S.c.id)
		if (chosen) answer()
	} else if (target.id === 'chew') {
		setChew(target.value)
		refit()
	} else return
	box.keep()
})
/* 몸무게는 넣는 동안 바로 바꾼다. 나중에 바꾸면 그사이 누른 단추가 사라진다 */
document.addEventListener('input', ({target}) => {
	if (target.id === 'kg') {
		const bad = target.value !== '' && !V.kgOk(+target.value)
		$('#kg-note').textContent = bad ? '몸무게는 1kg부터 90kg까지 넣을 수 있습니다.' : ''
		mine.kg = bad ? '' : target.value
		box.keep()
		refit()
	}
	if (['kg', 'find'].includes(target.id)) box.list()
})
function fetchToy(key, how) {
	audio()
	yard?.focus({preventScroll: true})
	hero?.scrollIntoView({behavior, block: 'start'})
	throwToy(...key.split('.'), how)
}
const PRESS = {
	again: key => fetchToy(key, {same: true, first: S.first}),
	throw: key => fetchToy(key),
	pick(i) {
		const said = now.picks[i]
		const dull = ranked([toyOf(said.toy)], S.floor).at(-1).c.id
		fetchToy(`${said.toy}.${said.color || dull}`, {said})
	},
	fit(chew) {
		if ($('#chew')) $('#chew').value = chew
		setChew(chew)
		box.keep()
		answer()
		$('[data-answer]').focus({preventScroll: true})
	},
	async copy(text, button) {
		const was = (button.dataset.was ||= button.textContent)
		button.textContent = (await copy(text)) ? `“${text}” 복사함` : text
		setTimeout(() => (button.textContent = was), 2600)
	},
	box: box.put,
	out: box.drop,
	dare: (_, button) => dare(button, S)
}
document.addEventListener('click', ({target}) => {
	const button = target.closest('button')
	for (const [name, value] of Object.entries(button?.dataset ?? {})) PRESS[name]?.(value, button)
})
if (yard) {
	yard.addEventListener('pointerdown', e => {
		const b = yard.getBoundingClientRect()
		S.nose = null
		paw((e.clientX - b.left) / b.width, (e.clientY - b.top) / b.height)
	})
	const STEP = {ArrowLeft: [-1, 0], ArrowRight: [1, 0], ArrowUp: [0, -1], ArrowDown: [0, 1]}
	yard.addEventListener('keydown', e => {
		const step = STEP[e.key]
		if (!step && e.key !== 'Enter' && e.key !== ' ') return
		e.preventDefault()
		const n = (S.nose ||= {x: 0.5, y: 0.6})
		if (!step) return paw(n.x, n.y)
		n.x = Math.min(0.96, Math.max(0.04, n.x + step[0] * 0.05))
		n.y = Math.min(0.94, Math.max(HORIZON + 0.04, n.y + step[1] * 0.05))
		ask()
	})
	/* 짧게 누르면 바뀐 채로 있고, 길게 누르면 누르는 동안만 사람 눈. 키보드와 보조기기는 누를 때마다 바뀐다 */
	const eye = $('#eye')
	const turn = () => {
		if (S.view === 'human') return look('dog')
		look('human')
		if (S.phase === 'look') done('peek')
	}
	let held = 0
	eye.addEventListener('pointerdown', e => {
		e.preventDefault()
		eye.focus()
		held = S.view === 'dog' ? performance.now() : 0
		turn()
	})
	const release = () => {
		if (held && performance.now() - held > 420) look('dog')
		held = 0
	}
	for (const type of ['pointerup', 'pointercancel']) addEventListener(type, release)
	eye.addEventListener('contextmenu', e => e.preventDefault())
	eye.addEventListener('keydown', e => e.repeat && e.preventDefault())
	eye.addEventListener('click', e => e.detail === 0 && turn())
	new ResizeObserver(fit).observe(yard.parentElement)
}

/* 6. 시작: 친구가 보낸 주소(?t=장난감.색&at=바닥.x.y&s=초)면 같은 자리에 던진다 */
{
	const [, id, color] = (params.get('t') || '').match(/^([a-z-]+)\.([a-z-]+)$/) || []
	const at = (params.get('at') || '').match(/^(lawn|dry|wood|dusk)\.(\d{1,2})\.(\d{1,2})$/)
	const seconds = /^\d{1,3}(\.\d)?$/.test(params.get('s')) ? Number(params.get('s')) : 0
	const known = toyOf(id)?.colors.some(c => c.id === color)
	const friend = seconds && at && known ? {s: seconds, by: '친구'} : null
	const asked = params.get('floor')
	if (at) {
		S.floor = at[1]
		S.x = Math.min(0.9, Math.max(0.08, at[2] / 100))
		S.y = Math.min(0.88, Math.max(0.36, at[3] / 100))
	} else if (asked in FLOORS) S.floor = asked
	else if (!boot.floor && mine.floor && yard) S.floor = mine.floor
	if (yard) {
		fit()
		throwToy(toyOf(id) ? id : boot.toy, color || boot.color, {same: true, friend})
	}
	setFloor(S.floor)
	box.weekly()
}
startRing(toyOf('goughnuts-ring'))
startCam({toyOf, dogName: box.dogName, week: now.week, notice, clearNotice, demo})
if (demo === 'empty' && $('#find')) {
	$('#find').value = '없는 장난감'
	box.list()
	notice('empty', '없는 장난감')
}
const latest = await checkNew()
const seen = `mureowa-${latest.week}`
let reload = false
try {
	// 새 주가 나왔는데 옛 HTML이면 한 번만 새로 읽는다. 답은 늘 이 HTML과 같은 판을 쓴다
	reload = latest.week > boot.week && !sessionStorage.getItem(seen)
	if (reload) sessionStorage.setItem(seen, '1')
} catch {
	reload = false // 저장이 막힌 브라우저
}
if (reload) location.reload()
else document.documentElement.dataset.ready = '1'
