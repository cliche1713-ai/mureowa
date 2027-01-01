// 첫 화면: 안 될 때의 안내, 풀밭 찾기, 목록과 상자
import {HORIZON} from './canvas.mjs'
import {dots, floorChips, introHtml, weeklyHtml} from './links.mjs'
import {aimOf, boxHtml, hintOf, oneOf, resultHtml, rows, secondHtml, todayOne} from './render.mjs'
import {$, $$, PAINTS, copy, listen, load, nextThrow, put, readDare, save, say, score, sendCard,
	sendDare, sound} from './share.mjs'
import {FLOORS, openCamera, ranked} from './vision.mjs'
import {Yard, calm, openRing, place} from './yard.mjs'

/* 1. 안 될 때 화면에 뜨는 안내. /?demo=empty, slow, api, nocam으로 직접 본다 */
export const NOTICE = {
	// 빈 결과
	empty: () => ['찾는 장난감이 없습니다', '색을 확인한 목록에 없는 이름입니다. 카메라로 비춰 보세요.'],
	// 느린 응답(3초)
	slow: () => ['연결이 느립니다', '지금 보이는 답은 쓸 수 있고, 새 측정이 나왔는지 확인하는 중입니다.'],
	// API 오류
	api: day => ['GenRank.com의 새 답을 받지 못했습니다', `${day} 측정 주에 저장한 답을 보여 드립니다.`],
	// 카메라 거부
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
		sessionStorage.setItem(week, '1')
		location.reload()
	} catch {
		notice('offline', day)
	}
}

/* 2. 풀밭 찾기. S.phase는 fly(날아옴), look(찾는 중), done. 그리기는 src/yard.mjs */
const behavior = calm ? 'auto' : 'smooth'
const hint = text => put('.hint', text)
function openYard({now, S, mine, toyOf}) {
	const [yard, give] = [$('#yard'), $('#give')]
	const view = new Yard(S, {land, tap})
	let late = 0
	/** next는 친구가 견준 둘째 색과 자리, theirs는 친구의 두 기록(초) */
	function throwToy(id, color, how = {}) {
		const {at, first = null, pair = null, friend = 0, dare, keep, next, theirs = null} = how
		const t = toyOf(id) || now.toys[0]
		const paint = id => t.colors.find(c => c.id === id) || (Object.hasOwn(PAINTS, id) && PAINTS[id])
		const [c, other] = [paint(color), next && paint(next.color)]
		clearTimeout(late)
		const r = {t, c: c || t.colors[0], ...(at || place(first)), taps: 0, hits: [], peeks: 0, ms: 0}
		const then = other && other !== r.c ? {...next, c: other} : null
		Object.assign(S, {r, first, friend, theirs, next: then, pair: then ? [r.c, other] : pair},
			{phase: 'fly', marks: [], start: performance.now()})
		yard.ariaLabel = aimOf(r, S.floor)
		if (!keep) put('.one', oneOf(r, {dare, friend, lead: now.lead, next: then}))
		$('#say').innerHTML = first ? secondHtml(r, first) : introHtml(r, now)
		$('#hero').classList.remove('done')
		give.hidden = true
		view.turn('dog')
		hint('던졌습니다')
	}
	function land() {
		Object.assign(S, {phase: 'look', start: performance.now()})
		sound('drop')
		late = setTimeout(() => {
			give.hidden = S.phase !== 'look'
			if (S.phase === 'look') hint('못 찾겠으면 정답을 봐도 됩니다')
		}, 8000)
		hint(S.friend ? `친구의 기록은 ${S.friend}초` : hintOf(S.floor))
	}
	function tap(x, y) {
		if (S.phase === 'fly' || y < HORIZON) return
		const {r} = S
		S.marks.push({x, y, t: performance.now(), turn: (Math.random() - 0.5) * 0.9})
		sound('rustle', 0.8 + Math.random() * 0.4)
		navigator.vibrate?.(9)
		view.ask()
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
		view.turn('human', true) // 찾은 자리에서 사람 눈의 색이 퍼진다
		hint(found ? score(r) : '여기 있었습니다')
		if (found) navigator.vibrate?.([14, 40, 22]), sound('found')
		$('#hero').classList.add('done')
		$('#today-one').hidden = false
		$('#say').innerHTML = resultHtml(S, now, mine)
		if (S.first) return $('#say .duo').scrollIntoView({behavior, block: 'nearest'})
		/* 누를 것까지 보이게 내리되, 제목이 반만 걸리지 않게 적어도 풀밭 머리까지 */
		const low = $('#say .next').getBoundingClientRect().bottom + 16 - innerHeight
		const head = yard.parentElement.getBoundingClientRect().top
		if (low > 0) scrollBy({top: Math.max(low, head), behavior})
	}
	give.onclick = () => S.phase === 'look' && done(false)
	return throwToy
}

/* 3. 시작: 친구가 보낸 자리나 지난번 바닥에 던진다 */
async function start(boot) {
	const demo = new URLSearchParams(location.search).get('demo')
	const read = cache => json(boot.data, 12000, cache)
	const now = await patient(read().catch(() => read('reload')))
	const mine = load(now.toys)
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
		fill('#weekly', weeklyHtml(now, mine, isNew))
		for (const i of $$('input[name^=floor]')) i.checked = i.value === S.floor
	}
	function fetchToy(key, how) {
		if (!throwToy) return location.assign(`/?c=${key}.${S.floor}`)
		$('#hero').scrollIntoView({behavior})
		$('#yard').focus({preventScroll: true})
		throwToy(...key.split('.'), how)
	}
	const keep = more => {
		save(Object.assign(mine, more), now.week)
		refresh()
	}
	const PRESS = {
		again() {
			const {c, ...how} = nextThrow(S, S.floor)
			const {next, friend} = S
			if (next) Object.assign(how, {at: next.at, friend: next.friend, theirs: [friend, next.friend]})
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
		dare: (_, button) => say(button, sendDare(S)),
		card: (_, button) => say(button, sendCard(S, mine.name, now))
	}
	document.onclick = ({target}) => {
		const button = target.closest('button')
		for (const [name, value] of Object.entries(button?.dataset ?? {})) PRESS[name]?.(value, button)
	}
	const onFloor = floor => {
		S.floor = floor
		if (!throwToy) return
		/* 비교하던 중이면 파는 색으로 새로 던진다 */
		const {t, c} = S.r
		throwToy(t.id, ((S.pair || [c]).find(one => !(one.id in PAINTS)) || c).id)
	}
	listen({mine, now, keep, list, onFloor})
	const known = toyOf(dare.id)
	const [id, color] = known ? [dare.id, dare.color] : [boot.toy, boot.color]
	/* 자리까지 적힌 주소만 친구의 도전장이다 */
	const {at, friend, next} = known ? dare : {}
	throwToy?.(id, color, {at, friend, next, dare: !!at, keep: !known})
	for (const at of $$('[data-floors]')) at.outerHTML = floorChips(S.floor, at.dataset.floors)
	refresh()
	if ($('#chew-test')) openRing(toyOf('goughnuts-ring'))
	if ($('#cam')) openCamera({mine, toyOf, demo, notice})
	document.getElementById(location.hash.slice(1))?.scrollIntoView()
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
