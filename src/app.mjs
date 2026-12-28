// 첫 화면을 움직인다: 안 될 때의 안내, 열자마자 던지는 잔디밭 찾기, 고른 대로 바뀌는 목록.
// 카드와 도전장은 card.mjs, 카메라와 상자는 cam.mjs, 그림은 scene.mjs, 색은 vision.mjs.
import {boxHtml, load, openCamera, save, todayOne, weeklyHtml} from './cam.mjs'
import {chomp, copy, noise, readDare, resultHtml, say, secs} from './card.mjs'
import {sendCard, sendDare, thrown} from './card.mjs'
import {$, $$, HORIZON, Yard, openRing, toyR} from './scene.mjs'
import {FLOORS, dots, josa, kgOk, ranked, rows} from './vision.mjs'

/* 1. 안 될 때 화면에 뜨는 안내. 직접 보는 주소는 /?demo=empty, /?demo=slow, /?demo=api, /?demo=nocam */
export const NOTICE = {
	// 빈 결과: 목록에 없는 이름
	empty: () => [
		'찾는 장난감이 없습니다',
		'색을 확인한 목록에 없는 이름입니다. 카메라로 비춰 보세요.'
	],
	// 느린 응답: 3초를 넘기면 뜨고, 오면 사라진다
	slow: () => [
		'연결이 느립니다',
		'지금 보이는 답은 쓸 수 있고, 새 측정이 나왔는지 확인하는 중입니다.'
	],
	// API 오류: 서버가 GenRank.com의 새 답을 받지 못했다. 마지막 주를 그대로 보인다
	api: day => [
		'GenRank.com의 새 답을 받지 못했습니다',
		`${day} 측정 주에 저장한 답을 보여 드립니다.`
	],
	// 카메라 권한이 꺼졌거나 없다: 사진으로
	nocam: () => [
		'카메라를 켤 수 없습니다',
		'권한이 꺼져 있거나 카메라가 없습니다. 사진을 골라도 됩니다.'
	],
	offline: day => ['새 측정을 확인하지 못했습니다', `지금은 ${day} 측정 주의 저장된 답입니다.`],
	lost: () => ['장난감 자료를 읽지 못했습니다', '<a href="">다시 읽기</a>']
}
function notice(kind, day = '', where = $('#state')) {
	const [title, text] = NOTICE[kind](day)
	if (where)
		where.innerHTML = `<div class="note" data-state="${kind}" role="status">
<strong>${title}</strong><p>${text}</p></div>`
}
/** 3초가 지나도 응답이 없으면 느리다고 알리고, 끝나면 거둔다 */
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
/** 서버가 새 답을 받았는지 본다. 못 받았으면 지금 보이는 측정 주를 알린다 */
async function checkNew(boot, demo) {
	const day = dots(boot.week)
	const late = demo === 'slow' ? new Promise(done => setTimeout(done, 6000)) : null
	try {
		const {week, ok} = await patient(
			Promise.resolve(late).then(() => json('/data/status.json', 20000, 'no-cache'))
		)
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
		$('#say').innerHTML = thrown(r, now, S.floor, said)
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
		const {r} = S
		clearTimeout(late)
		if (found) r.ms = performance.now() - S.start
		S.phase = 'done'
		$('#paw')?.remove()
		$('#hero').append($('.walk')) // 결과가 잔디밭에 붙는다
		hint(found ? `찾았습니다, ${secs(r.ms)}` : '여기 있었습니다')
		if (found) chomp()
		$('#say').innerHTML = resultHtml(S, found, now, mine)
		$('#say .go').scrollIntoView({behavior, block: 'nearest'})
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
	return {throwToy}
}

/* 3. 시작: 자료를 읽고, 친구가 보낸 자리나 지난번 바닥에 바로 던진다 */
async function start(boot) {
	const demo = new URLSearchParams(location.search).get('demo')
	const read = cache => json(boot.data, 12000, cache)
	const now = await patient(read().catch(() => read('reload')))
	const mine = load(now.toys)
	const isNew = !!mine.week && mine.week < now.week
	const toyOf = id => now.toys.find(t => t.id === id)
	const dare = readDare(location.search)
	const S = {floor: dare.floor || boot.floor || ($('#yard') && mine.floor) || 'lawn', marks: []}
	const play = $('#yard') && openYard({now, S, mine, toyOf})
	const fill = (at, html) => $(at) && ($(at).innerHTML = html)
	function list() {
		if (!$('#list')) return
		const find = $('#find').value
		const toys = boot.only && !find.trim() ? [toyOf(boot.only)] : now.toys
		const {chew, kg, box} = mine
		fill('#list', rows(toys, {floor: S.floor, week: now.week, chew, kg: +kg, box, find}))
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
	const keep = box => {
		mine.box = box
		save(mine, now.week)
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
		dare: (_, button) => say(button, sendDare(S.first || S.r, S.floor)),
		card: (_, button) => say(button, sendCard(S, mine, now.week))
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
		save(mine, now.week)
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
		if (target.id !== 'find') save(mine, now.week)
		list()
	})
	for (const i of $$('[data-name]')) i.value = mine.name
	for (const id of ['chew', 'kg']) if ($(`#${id}`)) $(`#${id}`).value = mine[id]
	const known = toyOf(dare.id)
	const [id, color] = known ? [dare.id, dare.color] : [boot.toy, boot.color]
	play?.throwToy(id, color, {at: dare.at, friend: known ? dare.friend : 0})
	refresh()
	if ($('#ring')) openRing(toyOf('goughnuts-ring'), noise)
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
