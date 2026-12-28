// 잔디밭: 던지고, 10초 안에 찾고, 같은 거리에 다른 색을 던져 견준다.
import * as A from './after.mjs'
import {$, colorOf, fitAsk} from './box.mjs'
import {HORIZON, Yard, still, toyR} from './scene.mjs'
import {chomp, rustle, thud} from './toys.mjs'
import * as V from './view.mjs'
import {FLOORS, gap, loudest} from './vision.mjs'

const {dots, josa} = V
const LIMIT = 10000
const calm = matchMedia('(prefers-reduced-motion: reduce)').matches
export const behavior = calm ? 'auto' : 'smooth'
const hint = text => ($('.hint').textContent = text)

/** S.r은 이번 기록, S.first는 견줄 앞 기록. S.phase는 fly, look(찾는 중), done */
export function openYard({now, S, box}) {
	const yard = $('#yard')
	const hero = $('.hero')
	const {saved: mine, toyOf} = box
	const view = yard && new Yard(yard)
	const start = {x: 0.2 + Math.random() * 0.42, y: 0.5 + Math.random() * 0.2}
	Object.assign(S, {view: 'dog', phase: 'fly', marks: [], first: null, turn: 0, r: start})
	let [raf, late] = [0, 0]
	const ask = () => (raf ||= requestAnimationFrame(paint))

	/* 1. 그리기 */
	function paint(t) {
		raf = 0
		const {r} = S
		const fly = S.phase === 'fly' ? Math.min(1, Math.max(0, t - S.thrown) / (calm ? 1 : 720)) : 1
		S.marks = S.marks.filter(m => (m.a = 1 - (t - m.t) / 2600) > 0)
		const toy = {shape: r.t.shape, colors: r.c.hex, x: r.x, y: r.y, seed: S.turn + 3}
		view.draw(S.view, toy, {fly, marks: S.marks})
		if (S.phase === 'fly' && fly >= 1) land(t)
		if (S.nose && S.phase === 'look') view.nose(S.nose)
		if (S.phase === 'fly' || S.marks.length) ask()
	}
	function land(t) {
		S.phase = 'look'
		S.landed = t
		thud()
		if (S.view === 'human') return done(false)
		late = setTimeout(() => S.phase === 'look' && hint('10초가 지났습니다. 사람 눈을 빌려 보세요'), LIMIT)
		if (S.friend) hint(`친구의 기록은 ${S.friend.s}초`)
		else hint(`${S.floor === 'wood' ? '바닥을' : '잔디를'} 톡톡 쳐서 찾아보세요`)
	}
	function fit() {
		const {width, height} = yard.parentElement.getBoundingClientRect()
		if (!width) return
		view.size(width, height)
		view.floor(S.floor)
		ask()
	}
	/** 새 자리. near면 가로만 옮겨, 앞에 던진 것과 같은 거리, 같은 크기로 둔다 */
	const spot = near => {
		const x = 0.12 + Math.random() * 0.56
		const y = near ? S.r.y : 0.44 + Math.random() * 0.28
		return Math.hypot(x - S.r.x, (y - S.r.y) * 1.2) > 0.2 ? {x, y} : spot(near)
	}

	/* 2. 던지기. 잔디밭이 없으면 첫 화면으로 */
	function throwToy(id, colorId, {at = null, first = null, said = null, friend = null} = {}) {
		const t = toyOf(id) || now.toys[0]
		const c = colorOf(t, colorId)
		if (!yard) return location.assign(`/?t=${t.id}.${c.id}&floor=${S.floor}`)
		const toy = `${t.name} ${c.name}`
		const one = $('.one')
		one.dataset.first ||= one.textContent
		const same = `친구의 기록은 ${friend?.s}초. 같은 자리에 던졌습니다`
		one.textContent = friend ? same : one.dataset.first
		yard.setAttribute(
			'aria-label',
			`개 눈높이의 ${FLOORS[S.floor].name}. ${josa(toy, '가', '이')} 떨어져 있습니다. ` +
				'톡톡 치거나, 화살표로 코를 옮기고 Enter로 뭅니다.'
		)
		clearTimeout(late)
		const r = {t, c, ...(at || spot(!!first)), taps: 0, ms: 0}
		Object.assign(S, {r, said, friend, first, phase: 'fly', marks: [], turn: S.turn + 1})
		S.thrown = performance.now()
		look('dog')
		hint('던졌습니다')
		view.floor(S.floor)
		$('#say').innerHTML = V.part('thrown', {
			...{toy, count: t.count, day: dots(now.week), total: now.total},
			...{source: V.toySource(t, now.week), said: !!said, color: said?.color || ''},
			told: said?.told ? josa(said.told, '를', '을') : ''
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

	/* 3. 찾기 */
	function paw(x, y) {
		$('#paw')?.remove()
		if (S.phase === 'fly' || y < HORIZON) return
		const {r} = S
		const b = yard.getBoundingClientRect()
		S.marks.push({x, y, a: 1, t: performance.now(), r: (Math.random() - 0.5) * 0.9})
		rustle()
		ask()
		if (S.phase === 'done') return
		r.taps++
		const reach = Math.max(30, (toyR(view.w, view.h, r.y) / view.w) * b.width * 1.5)
		const dx = (x - r.x) * b.width
		const dy = (y - r.y) * b.height
		if (Math.hypot(dx, dy) <= reach) return done(true)
		const side = Math.abs(dx) > Math.abs(dy)
		const way = side ? (dx > 0 ? '왼쪽' : '오른쪽') : dy > 0 ? '위쪽' : '아래쪽'
		if (r.taps === 1) hint(`거기는 ${S.floor === 'wood' ? '마루' : '풀'}뿐입니다`)
		else if (r.taps === 2) hint('킁킁, 다른 곳입니다')
		else if (r.taps < 6) hint(`킁킁, 냄새는 ${way}에서 납니다`)
		else hint('아래 단추로 사람 눈을 빌려 보세요')
	}
	function done(found) {
		const {r, floor, friend, first} = S
		clearTimeout(late)
		r.ms = found ? performance.now() - S.landed : 0
		S.phase = 'done'
		$('#paw')?.remove()
		// 결과가 잔디밭에 붙고 바닥 고르기는 그 아래로 간다
		if (!('found' in hero.dataset)) hero.append($('.walk'))
		hero.dataset.found = ''
		hint(found ? `찾았습니다, ${A.secs(r.ms)}` : '여기 있었습니다')
		if (found) chomp()
		const next = !first && gap(r.c.hex, floor).dog < 45 && loudest(now.toys, r.t, floor, mine.chew)
		const other = next && next.t !== r.t && next.t.chew.length === 1
		const both = first ? [first, r] : [r]
		const label = o => (first ? `${o.c.name} ${A.score(o)}` : '')
		$('#say').innerHTML = V.part('result', {
			...A.verdict(r, floor, first),
			duo: both.map(o => A.duoHtml(o.t, o.c, floor, label(o))),
			versus: friend && found ? A.versus(r.ms, friend) : '',
			next: next && {key: `${next.t.id}.${next.c.id}`, color: next.c.name},
			...{dare: A.dareLabel(floor), name: mine.name, style: next ? 'line' : ''},
			fact: next ? '' : V.factHtml(now) + fitAsk(),
			other: other && {name: next.t.name, bite: V.CHEW[next.t.chew[0]]},
			quote: V.quoteHtml(r.t, S.said || r.t.quote)
		})
		$('#say .go').scrollIntoView({behavior, block: 'nearest'})
	}

	/* 4. 카드와 친구: 먼저 찾은 쪽(덜 튀는 색)을 문제로 낸다 */
	const quiz = () => S.first || S.r
	const dare = () => A.dare(quiz(), S.floor)
	const card = () => {
		const r = quiz()
		const {t, c} = r
		const records = [S.first, S.r].filter(Boolean).map(o => `${o.c.name} ${A.score(o)}`)
		return A.shareCard({
			image: still(720, S.floor, {shape: t.shape, colors: c.hex}),
			gap: gap(c.hex, S.floor),
			title: `${box.dogName()} 눈으로 본 ${t.name} ${c.name}`,
			lines: [
				`내 기록: ${records.join(', ')}`,
				`AI 답 ${t.count}편에 나온 장난감. 색 차이는 대표 색으로 계산했습니다.`,
				A.source(now.week)
			],
			...{text: A.dareText(r, S.floor), url: A.dareUrl(r, S.floor)}
		})
	}
	if (yard) listen({yard, S, paw, ask, look, done})
	return {throwToy, dare, card, fit, floor: name => view?.floor(name)}
}

/* 5. 손과 키보드 */
const STEP = {ArrowLeft: [-1, 0], ArrowRight: [1, 0], ArrowUp: [0, -1], ArrowDown: [0, 1]}
function listen({yard, S, paw, ask, look, done}) {
	yard.addEventListener('pointerdown', e => {
		const b = yard.getBoundingClientRect()
		S.nose = null
		paw((e.clientX - b.left) / b.width, (e.clientY - b.top) / b.height)
	})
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
	$('#eye').addEventListener('click', () => {
		if (S.view === 'human') return look('dog')
		look('human')
		if (S.phase === 'look') done(false)
	})
}
