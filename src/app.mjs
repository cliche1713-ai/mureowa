// 첫 화면을 움직인다: 안 될 때의 안내, 열자마자 던지는 잔디밭 찾기, 고른 대로 바뀌는 목록과 상자

/* 1. 안 될 때 화면에 뜨는 안내. 직접 보는 주소는 /?demo=empty, /?demo=slow, /?demo=api, /?demo=nocam */
export const NOTICE = {
	// 빈 결과: 목록에 없는 이름
	empty: () => ['찾는 장난감이 없습니다', '색을 확인한 목록에 없는 이름입니다. 카메라로 비춰 보세요.'],
	// 느린 응답: 3초를 넘기면 뜨고, 오면 사라진다
	slow: () => ['연결이 느립니다', '지금 보이는 답은 쓸 수 있고, 새 측정이 나왔는지 확인하는 중입니다.'],
	// API 오류: 서버가 GenRank.com의 새 답을 받지 못했다. 마지막 주를 그대로 보인다
	api: day => ['GenRank.com의 새 답을 받지 못했습니다', `${day} 측정 주에 저장한 답을 보여 드립니다.`],
	// 카메라 권한이 꺼졌거나 없다: 사진으로
	nocam: () => ['카메라를 켤 수 없습니다', '권한이 꺼져 있거나 카메라가 없습니다. 사진을 골라도 됩니다.'],
	offline: day => ['새 측정을 확인하지 못했습니다', `지금은 ${day} 측정 주의 저장된 답입니다.`],
	lost: () => ['장난감 자료를 읽지 못했습니다', '<a href="">다시 읽기</a>']
}
import {copy, readDare, resultHtml, say, secs, sendCard, sendDare, sound, thrown} from './card.mjs'
import {$, $$, FLOORS, T, dots, put, ranked, tell} from './vision.mjs'
import * as W from './webcam.mjs'
import {HORIZON, Yard} from './yard.mjs'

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
		sessionStorage.setItem(week, '1') // 새 주면 한 번만 새로 읽는다
		location.reload()
	} catch {
		notice('offline', day)
	}
}

/* 2. 잔디밭: 열자마자 던지고, 톡 치면 찾는다. S.phase는 fly(날아옴), look(찾는 중), done */
const calm = globalThis.matchMedia?.('(prefers-reduced-motion: reduce)').matches
const behavior = calm ? 'auto' : 'smooth'
const hint = (key, v) => put('.hint', tell(key, v))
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
		const drawn = {shape: toy.shape, colors: c.hex, x, y}
		view.draw(S.eye, drawn, {fly, marks: S.marks, nose, seed: S.turn})
		if (S.phase === 'fly' && fly >= 1) land()
		if (S.phase === 'fly' || S.marks.length) ask()
	}
	function land() {
		Object.assign(S, {phase: 'look', start: performance.now()})
		sound('drop')
		if (S.eye === 'human') return done(false)
		late = setTimeout(() => S.phase === 'look' && hint('late'), 1e4)
		hint(S.friend ? 'friend' : 'look', S)
	}
	/** first가 있으면 가로로만 옮겨, 앞에 던진 것과 같은 거리, 같은 크기로 둔다 */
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
		yard.ariaLabel = tell('yard', {at: FLOORS[S.floor].name, what: `${t.name} ${c.name}`})
		if (friend) put('.one', tell('friendOne', S))
		turn('dog')
		hint('flying')
		$('#say').innerHTML = thrown(r, now, S.floor, said)
	}
	function turn(eye) {
		const human = eye === 'human'
		S.eye = eye
		$('#eye').ariaPressed = human
		put('#eye', human ? '강아지 눈으로 돌아가기' : '사람 눈으로 보기')
		put('.yard .eyes', human ? '사람 눈' : '강아지 눈')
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
		S.marks.push({x, y, t: performance.now(), turn: (Math.random() - 0.5) * 0.9})
		sound('rustle', 0.8 + Math.random() * 0.4)
		navigator.vibrate?.(9)
		ask()
		if (S.phase === 'done') return
		r.taps++
		const way = view.missed(x - r.x, y - r.y, r.y)
		if (!way) return done(true)
		hint(r.taps < 3 ? `miss${r.taps}` : r.taps < 6 ? 'smell' : 'borrow', {way})
	}
	function done(found) {
		const {r} = S
		clearTimeout(late)
		if (found) r.ms = performance.now() - S.start
		S.phase = 'done'
		$('#paw')?.remove()
		$('#hero').append($('.walk'))
		hint(found ? 'got' : 'here', {s: secs(r.ms)})
		if (found) navigator.vibrate?.([14, 40, 22])
		if (found) sound('found')
		$('#say').innerHTML = resultHtml(S, found, now, mine)
		$('#say .go').scrollIntoView({behavior, block: 'nearest'})
	}
	yard.onpointerdown = e => {
		const b = yard.getBoundingClientRect()
		S.nose = null
		tap((e.clientX - b.left) / b.width, (e.clientY - b.top) / b.height)
	}
	const STEP = {ArrowLeft: [-1, 0], ArrowRight: [1, 0], ArrowUp: [0, -1], ArrowDown: [0, 1]}
	yard.onkeydown = e => {
		const step = STEP[e.key]
		if (!step && e.key !== 'Enter' && e.key !== ' ') return
		e.preventDefault()
		const n = (S.nose ||= {x: 0.5, y: 0.6})
		if (!step) return tap(n.x, n.y)
		n.x = Math.min(0.96, Math.max(0.04, n.x + step[0] * 0.05))
		n.y = Math.min(0.94, Math.max(HORIZON + 0.04, n.y + step[1] * 0.05))
		ask()
	}
	$('#eye').onclick = () => {
		turn(S.eye === 'human' ? 'dog' : 'human')
		if (S.eye === 'human' && S.phase === 'look') done(false)
	}
	new ResizeObserver(fit).observe(yard.parentElement)
	return throwToy
}

/* 3. 시작: 자료를 읽고, 친구가 보낸 자리나 지난번 바닥에 바로 던진다 */
async function start(boot) {
	const demo = new URLSearchParams(location.search).get('demo')
	const read = cache => json(boot.data, 12000, cache)
	const now = await patient(read().catch(() => read('reload')))
	Object.assign(T, now.copy, {shapes: now.shapes})
	const mine = W.load(now.toys)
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
		fill('#list', W.rows(toys, {...mine, floor: S.floor, week: now.week, kg: +mine.kg, find}))
		put('[data-floor-name]', `${FLOORS[S.floor].name}에서`)
	}
	function refresh() {
		list()
		fill('#today-one', W.todayOne(now, S.floor, mine))
		fill('#today', W.boxHtml(now, S.floor, mine))
		fill('#weekly', W.weeklyHtml(now, mine, isNew))
		for (const i of $$('input[name^=floor]')) i.checked = i.value === S.floor
	}
	function fetchToy(key, how) {
		if (!throwToy) return location.assign(`/?c=${key}.${S.floor}`)
		$('#hero').scrollIntoView({behavior})
		$('#yard').focus({preventScroll: true})
		throwToy(...key.split('.'), how)
	}
	const keep = more => {
		W.save(Object.assign(mine, more), now.week)
		refresh()
	}
	/* data-<이름>="값"이 붙은 단추 */
	const PRESS = {
		again: key => fetchToy(key, {first: S.r}),
		throw: key => fetchToy(key),
		pick(i) {
			const said = now.picks[i]
			const dull = ranked([toyOf(said.toy)], S.floor).at(-1).c.id
			fetchToy(`${said.toy}.${said.color || dull}`, {said})
		},
		copy: (text, button) => say(button, copy(text).then(ok => (ok ? `“${text}” 복사함` : text))),
		box: key => keep({box: [...new Set([...mine.box, key])]}),
		out: key => keep({box: mine.box.filter(k => k !== key)}),
		dare: (_, button) => say(button, sendDare(S.first || S.r, S.floor)),
		card: (_, button) => say(button, sendCard(S, mine, now.week))
	}
	document.onclick = ({target}) => {
		const button = target.closest('button')
		for (const [name, value] of Object.entries(button?.dataset ?? {})) PRESS[name]?.(value, button)
	}
	document.addEventListener('change', ({target}) => {
		if (target.id === 'chew') keep({chew: target.value})
		if (!target.matches('input[name^=floor]')) return
		S.floor = target.value
		throwToy?.(S.r.t.id, S.r.c.id)
		keep({floor: S.floor})
	})
	document.addEventListener('input', ({target}) => {
		if (target.id === 'kg') {
			const bad = target.value !== '' && !W.kgOk(+target.value)
			put('#kg-note', bad ? T.kgBad : '')
			mine.kg = bad ? '' : target.value
		} else if (target.matches('[data-name]')) {
			mine.name = target.value.trim().slice(0, 12)
			for (const i of $$('[data-name]')) if (i !== target) i.value = mine.name
		} else if (target.id !== 'find') return
		if (target.id !== 'find') W.save(mine, now.week)
		list()
	})
	for (const i of $$('[data-name]')) i.value = mine.name
	for (const id of ['chew', 'kg']) if ($(`#${id}`)) $(`#${id}`).value = mine[id]
	const known = toyOf(dare.id)
	const [id, color] = known ? [dare.id, dare.color] : [boot.toy, boot.color]
	throwToy?.(id, color, {at: dare.at, friend: known ? dare.friend : 0})
	refresh()
	if ($('#ring')) W.openRing(toyOf('goughnuts-ring'))
	if ($('#lens')) W.openCamera({mine, toyOf, demo, notice})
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
