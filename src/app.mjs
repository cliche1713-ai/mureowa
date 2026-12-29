// 첫 화면을 움직인다: 안 될 때의 안내, 열자마자 던지는 잔디밭 찾기, 고른 대로 바뀌는 목록과 상자
import * as Box from './box.mjs'
import {FLOORS, openCamera, ranked} from './cam.mjs'
import {Yard, place} from './canvas.mjs'
import {PAINTS, copy, nextThrow, readDare, say, score, sendDare, sound} from './card.mjs'
import {hintOf, introHtml, oneOf, resultHtml} from './render.mjs'
import {openRing} from './ring.mjs'
import {HORIZON} from './scenery.mjs'
import {boxHtml, listen, rows, todayOne} from './shelf.mjs'
import {sendCard} from './snapshot.mjs'
import {$, $$, dots, josa, put} from './util.mjs'

/* 1. 안 될 때 화면에 뜨는 안내. /?demo=empty, slow, api, nocam으로 직접 본다 */
export const NOTICE = {
	// 빈 결과
	empty: () => ['찾는 장난감이 없습니다', '색을 확인한 목록에 없는 이름입니다. 카메라로 비춰 보세요.'],
	// 느린 응답: 3초를 넘기면
	slow: () => ['연결이 느립니다', '지금 보이는 답은 쓸 수 있고, 새 측정이 나왔는지 확인하는 중입니다.'],
	// API 오류: 저장한 마지막 주를 보인다
	api: day => ['GenRank.com의 새 답을 받지 못했습니다', `${day} 측정 주에 저장한 답을 보여 드립니다.`],
	// 카메라 권한이 꺼졌거나 없다
	nocam: () => ['카메라를 켤 수 없습니다', '권한이 꺼져 있거나 카메라가 없습니다. 사진을 골라도 됩니다.'],
	offline: day => ['새 측정을 확인하지 못했습니다', `지금은 ${day} 측정 주의 저장된 답입니다.`],
	lost: () => ['장난감 자료를 읽지 못했습니다', '<a href="">다시 읽기</a>']
}
function notice(kind, day = '', where = $('#state')) {
	const [title, text] = NOTICE[kind](day)
	const html = `<strong>${title}</strong><p>${text}</p>`
	if (where) where.innerHTML = `<div class="note" data-state="${kind}" role="status">${html}</div>`
}
async function patient(work) {
	const slow = setTimeout(() => notice('slow'), 3000)
	try {
		return await work
	} finally {
		clearTimeout(slow)
		$('#state [data-state=slow]')?.remove()
	}
}
async function json(file, ms, cache) {
	const response = await fetch(file, {signal: AbortSignal.timeout(ms), cache})
	if (!response.ok) throw new Error(`응답 ${response.status}`)
	return response.json()
}
async function checkNew(boot, demo) {
	const day = dots(boot.week)
	const late = new Promise(done => setTimeout(done, demo === 'slow' ? 6000 : 0))
	const read = () => json('/data/status.json', 20000, 'no-cache')
	try {
		const {week, ok} = await patient(late.then(read))
		if (demo === 'api' || !ok) notice('api', day)
		if (week <= boot.week || sessionStorage.getItem(week)) return
		sessionStorage.setItem(week, '1') // 한 번만 새로 읽는다
		location.reload()
	} catch {
		notice('offline', day)
	}
}

/* 2. 잔디밭. S.phase는 fly(날아옴), look(찾는 중), done */
const calm = globalThis.matchMedia?.('(prefers-reduced-motion: reduce)').matches
const behavior = calm ? 'auto' : 'smooth'
const TIME = {fly: 760, rest: 600, sweep: 450, mark: 900, hint: 8000}
const hint = text => put('.hint', text)
function openYard({now, S, mine, toyOf}) {
	const [yard, eye, give] = ['#yard', '#eye', '#give'].map($)
	const view = new Yard(yard)
	let [raf, late] = [0, 0]
	const ask = () => (raf ||= requestAnimationFrame(paint))
	const since = (t, start, ms) => (calm ? 1 : Math.min(1, Math.max(0, t - start) / ms))
	function paint(t) {
		raf = 0
		const fly = S.phase === 'fly' ? since(t, S.start, TIME.fly) : 1
		const rest = S.phase === 'look' ? 1 - since(t, S.start, TIME.rest) : 0
		const sweep = since(t, S.turned, TIME.sweep)
		S.marks = S.marks.filter(m => (m.a = 1 - (t - m.t) / TIME.mark) > 0)
		const {x, y, t: toy, c} = S.r
		const nose = S.phase === 'look' && S.nose
		const drawn = {shape: toy.shape, colors: c.hex, x, y}
		view.draw(S.eye, drawn, {fly, rest, sweep, nose, marks: S.marks})
		if (S.phase === 'fly' && fly >= 1) land()
		if (S.phase === 'fly' || rest || sweep < 1 || S.marks.length) ask()
	}
	function land() {
		Object.assign(S, {phase: 'look', start: performance.now()})
		sound('drop')
		late = setTimeout(() => {
			give.hidden = S.phase !== 'look'
			if (S.phase === 'look') hint('못 찾겠으면 정답을 봐도 됩니다')
		}, TIME.hint)
		hint(S.friend ? `친구의 기록은 ${S.friend}초` : hintOf(S.floor))
	}
	function throwToy(id, color, {at, first = null, pair = null, friend = 0, dare, keep} = {}) {
		const t = toyOf(id) || now.toys[0]
		const c = t.colors.find(c => c.id === color) || (Object.hasOwn(PAINTS, color) && PAINTS[color])
		clearTimeout(late)
		const r = {t, c: c || t.colors[0], ...(at || place(first)), taps: 0, hits: [], peeks: 0, ms: 0}
		Object.assign(S, {r, first, pair, friend, phase: 'fly', marks: [], start: performance.now()})
		yard.ariaLabel = `${FLOORS[S.floor].name} 위 ${josa(`${t.name} ${r.c.name}`, '를', '을')} 찾습니다. 톡 치거나, ` +
			'화살표로 코를 옮기고 Enter로 뭅니다.'
		if (!keep) put('.one', oneOf(r, {dare, friend}))
		$('#say').innerHTML = first
			? `<p class="big">같은 모양 ${r.c.name}, 같은 거리</p>
<p>${first.c.name}은 ${score(first)}. 이번에는 몇 초일까요?</p>`
			: introHtml(r, now)
		$('#hero').classList.remove('done')
		give.hidden = true
		turn('dog')
		hint('던졌습니다')
	}
	/** 찾은 자리에서부터 다른 눈의 색이 원으로 퍼진다 */
	function turn(to, sweep) {
		Object.assign(S, {eye: to, turned: sweep ? performance.now() : -1e4})
		const [human, done] = [to === 'human', S.phase === 'done']
		eye.ariaPressed = human
		eye.textContent = !done ? '꾹 눌러 사람 눈 엿보기' : human ? '강아지 눈으로 보기' : '사람 눈으로 보기'
		put('.yard .eyes', human ? '사람 눈' : '강아지 눈')
		fit()
	}
	function fit() {
		const {width, height} = yard.parentElement.getBoundingClientRect()
		if (width) view.set(width, height, S.floor)
		ask()
	}
	function tap(x, y) {
		if (S.phase === 'fly' || y < HORIZON) return
		const {r} = S
		S.marks.push({x, y, t: performance.now(), turn: (Math.random() - 0.5) * 0.9})
		sound('rustle', 0.8 + Math.random() * 0.4)
		navigator.vibrate?.(9)
		ask()
		if (S.phase === 'done') return
		r.taps++
		r.hits.push(performance.now())
		const way = view.missed(x - r.x, y - r.y, r.y)
		if (!way) return done(true)
		put('#live', `${r.taps}번 헛짚음, ${way}에서 냄새`)
		hint(r.taps < 2 ? '거기는 바닥뿐입니다' : `킁킁, 냄새는 ${way}에서 납니다`)
	}
	function done(found) {
		const {r} = S
		clearTimeout(late)
		if (found) r.ms = performance.now() - S.start
		S.phase = 'done'
		give.hidden = true
		turn('human', true)
		hint(found ? score(r) : '여기 있었습니다')
		if (found) navigator.vibrate?.([14, 40, 22]), sound('found')
		$('#hero').classList.add('done')
		$('#today-one').hidden = false
		$('#say').innerHTML = resultHtml(S, now, mine)
		$(S.first ? '#say .duo' : '#say .go').scrollIntoView({behavior, block: 'nearest'})
	}
	yard.onpointerdown = e => {
		const b = yard.getBoundingClientRect()
		S.nose = null
		tap((e.clientX - b.left) / b.width, (e.clientY - b.top) / b.height)
	}
	const STEP = {ArrowLeft: [-1, 0], ArrowRight: [1, 0], ArrowUp: [0, -1], ArrowDown: [0, 1]}
	const press = e => e.key === 'Enter' || e.key === ' '
	yard.onkeydown = e => {
		const step = STEP[e.key]
		if (!step && !press(e)) return
		e.preventDefault()
		const n = (S.nose ||= {x: 0.5, y: 0.6})
		if (!step) return tap(n.x, n.y)
		n.x = Math.min(0.96, Math.max(0.04, n.x + step[0] * 0.05))
		n.y = Math.min(0.94, Math.max(HORIZON + 0.04, n.y + step[1] * 0.05))
		ask()
	}
	/* 엿보기: 누르고 있는 동안만 사람 눈 */
	let held = 0
	const peek = on => {
		if (S.phase === 'done' || on === (S.eye === 'human')) return
		if (on) held = S.r.peeks++ || 1
		turn(on ? 'human' : 'dog')
	}
	eye.onpointerdown = () => peek(true)
	eye.onkeydown = e => press(e) && peek(true)
	for (const off of ['pointerup', 'pointercancel', 'pointerleave', 'blur', 'keyup'])
		eye.addEventListener(off, () => peek(false))
	eye.oncontextmenu = e => e.preventDefault()
	eye.onclick = () => {
		if (S.phase === 'done') return turn(S.eye === 'human' ? 'dog' : 'human', true)
		if (held) return (held = 0)
		peek(true) // 화면 낭독기는 누르고 있을 수 없다
		setTimeout(() => peek(false), 1500)
	}
	give.onclick = () => S.phase === 'look' && done(false)
	new ResizeObserver(fit).observe(yard.parentElement)
	return throwToy
}

/* 3. 시작: 친구가 보낸 자리나 지난번 바닥에 바로 던진다 */
async function start(boot) {
	const demo = new URLSearchParams(location.search).get('demo')
	const read = cache => json(boot.data, 12000, cache)
	const now = await patient(read().catch(() => read('reload')))
	const mine = Box.load(now.toys)
	const isNew = !!mine.week && mine.week < now.week
	const toyOf = id => now.toys.find(t => t.id === id)
	const dare = readDare(location.search)
	const S = {floor: dare.floor || boot.floor || ($('#yard') && mine.floor) || 'lawn', marks: []}
	const throwToy = $('#yard') && openYard({now, S, mine, toyOf})
	const fill = (at, html) => $(at) && ($(at).innerHTML = html)
	function list() {
		if (!$('#list')) return
		const find = $('#find').value
		const toys = boot.only && !find.trim() ? [toyOf(boot.only)] : now.toys
		fill('#list', rows(toys, {...mine, floor: S.floor, week: now.week, kg: +mine.kg, find}))
		put('[data-floor-name]', `${FLOORS[S.floor].name}에서`)
	}
	function refresh() {
		list()
		fill('#today-one', todayOne(now, S.floor, mine))
		if (mine.box[0] && $('#today-one')) $('#today-one').hidden = false
		fill('#today', boxHtml(now, S.floor, mine))
		fill('#weekly', Box.weeklyHtml(now, mine, isNew))
		for (const i of $$('input[name^=floor]')) i.checked = i.value === S.floor
	}
	function fetchToy(key, how) {
		if (!throwToy) return location.assign(`/?c=${key}.${S.floor}`)
		$('#hero').scrollIntoView({behavior})
		$('#yard').focus({preventScroll: true})
		throwToy(...key.split('.'), how)
	}
	const keep = more => {
		Box.save(Object.assign(mine, more), now.week)
		refresh()
	}
	/* data-<이름> 단추 */
	const PRESS = {
		again() {
			const {c, ...how} = nextThrow(S, S.floor)
			fetchToy(`${S.r.t.id}.${c.id}`, how)
		},
		throw: key => fetchToy(key),
		pick(i) {
			const said = now.picks[i]
			fetchToy(`${said.toy}.${said.color || ranked([toyOf(said.toy)], S.floor).at(-1).c.id}`)
		},
		copy: (text, button) => say(button, copy(text).then(ok => (ok ? `“${text}” 복사함` : text))),
		box: key => keep({box: [...new Set([...mine.box, key])]}),
		out: key => keep({box: mine.box.filter(k => k !== key)}),
		dare: (_, button) => say(button, sendDare(S.first || S.r, S.floor)),
		card: (_, button) => say(button, sendCard(S, mine.name, now))
	}
	document.onclick = ({target}) => {
		const button = target.closest('button')
		for (const [name, value] of Object.entries(button?.dataset ?? {})) PRESS[name]?.(value, button)
	}
	const onFloor = floor => {
		S.floor = floor
		if (!throwToy) return
		/* 비교하던 중이면 실제로 파는 색으로 새로 던진다 */
		const {t, c} = S.r
		throwToy(t.id, ((S.pair || [c]).find(one => !(one.id in PAINTS)) || c).id)
	}
	listen({mine, now, keep, list, onFloor})
	const known = toyOf(dare.id)
	const [id, color] = known ? [dare.id, dare.color] : [boot.toy, boot.color]
	throwToy?.(id, color, {at: dare.at, friend: known ? dare.friend : 0, dare: known, keep: !known})
	refresh()
	if ($('#ring')) openRing(toyOf('goughnuts-ring'))
	if ($('#lens')) openCamera({mine, toyOf, demo, notice})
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
