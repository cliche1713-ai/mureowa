// 물어 와! 화면의 시작: 자료 읽기와 안 될 때 안내, 고르기와 단추, 친구가 보낸 주소
import {copy} from './after.mjs'
import {$, $$, betterHtml, fitAsk, openBox} from './box.mjs'
import {startCam} from './cam.mjs'
import {behavior, openYard} from './play.mjs'
import {HORIZON} from './scene.mjs'
import {audio, startRing} from './toys.mjs'
import * as V from './view.mjs'
import {FLOORS, ranked} from './vision.mjs'

const boot = JSON.parse($('#boot').textContent)
const params = new URLSearchParams(location.search)

/* 1. 안 될 때 화면에 알린다: 빈 결과, 느린 응답, API 오류(서버가 새 답을 못 받음), 끊긴 연결, 꺼진 카메라.
   글은 templates/parts.html의 notice에 있다. 시험 주소: /?demo=empty, slow, api, nocam */
const KINDS = ['empty', 'slow', 'api', 'offline', 'nocam']
const demo = params.get('demo')
function notice(kind, about, where = $('#state')) {
	if (!where) return
	const is = Object.fromEntries(KINDS.map(k => [k, k === kind]))
	where.innerHTML = V.part('notice', {...is, state: kind === 'offline' ? 'api' : kind, about})
}
const clearNotice = (kind, where = $('#state')) => {
	if (where?.querySelector(`[data-state=${kind}]`)) where.innerHTML = ''
}

/* 2. 자료 읽기: 이 HTML과 같은 판의 답만 쓴다. 새 주가 나왔으면 한 번만 새로 읽는다 */
async function json(file, ms, cache) {
	const response = await fetch(file, {signal: AbortSignal.timeout(ms), cache})
	if (!response.ok) throw new Error(`응답 ${response.status}`)
	return response.json()
}
async function firstData() {
	const hint = $('.hint') || {}
	const slow = setTimeout(() => (hint.textContent = '장난감을 받아 오는 중입니다'), 2000)
	try {
		const now = await json(boot.data, 8000).catch(() => json(boot.data, 12000, 'reload'))
		if (now.version !== boot.version) throw new Error('이 쪽과 맞는 자료가 아님')
		return now
	} catch (e) {
		const text = '장난감 자료를 읽지 못했습니다. <a href="">다시 읽기</a>'
		hint.innerHTML = text
		const note = `<p class="note" data-state="api" role="alert">${text}</p>`
		if ($('#state')) $('#state').innerHTML = note
		throw e
	} finally {
		clearTimeout(slow)
	}
}
/** 3초를 넘기면 느리다고, 20초를 넘기거나 끊기면 확인하지 못했다고 알린다 */
async function checkNew() {
	const slow = setTimeout(() => $('#state')?.innerHTML.trim() || notice('slow'), 3000)
	const day = V.dots(boot.week)
	try {
		if (demo === 'slow') await new Promise(done => setTimeout(done, 6000))
		const {week, ok} = await json('/data/status.json', 20000, 'no-cache')
		clearNotice('slow')
		if (demo === 'api' || !ok) notice('api', day)
		const seen = `mureowa-${week}`
		if (!(week > boot.week) || sessionStorage.getItem(seen)) return
		sessionStorage.setItem(seen, '1')
		location.reload()
	} catch {
		notice('offline', day)
	} finally {
		clearTimeout(slow)
	}
}
const now = await firstData()
Object.assign(V.parts, now.parts)
const S = {floor: boot.floor || 'lawn'}
const box = openBox({now, S, only: boot.only})
const yard = $('#yard')
const play = openYard({now, S, box})
const {saved: mine, toyOf} = box

/* 3. 고르기: 바닥, 무는 힘, 몸무게, 개 이름 */
function answer(chew = mine.chew) {
	const html = () => betterHtml(now.toys, chew, S.floor, +mine.kg, now.week, mine.box)
	$('#say').innerHTML = chew ? html() : fitAsk()
}
const refit = () => $('[data-answer]') && answer()
const FLOOR_INPUTS = 'input[name^=floor]'
function setFloor(floor) {
	S.floor = floor
	mine.floor = floor
	for (const i of $$(FLOOR_INPUTS)) i.checked = i.value === floor
	play.floor(floor)
	box.list()
	box.today()
}
function setChew(chew) {
	mine.chew = chew
	box.list()
	box.today()
}
document.addEventListener('change', ({target}) => {
	if (target.matches(FLOOR_INPUTS)) {
		const chosen = $('[data-answer]') && mine.chew
		setFloor(target.value)
		if (yard) play.throwToy(S.r.t.id, S.r.c.id)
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
	if (target.matches('[data-name]')) {
		mine.name = target.value.trim().slice(0, 12)
		for (const i of $$('[data-name]')) if (i !== target) i.value = mine.name
		box.save()
	}
	if (['kg', 'find'].includes(target.id)) box.list()
})

/* 4. 단추: data-<이름>="값"이 붙은 단추는 모두 여기로 온다 */
const say = async (button, work) => {
	const was = (button.dataset.was ||= button.textContent)
	button.textContent = (await work) || was
	setTimeout(() => (button.textContent = was), 3000)
}
function fetchToy(key, how) {
	audio()
	yard?.focus({preventScroll: true})
	$('.hero')?.scrollIntoView({behavior, block: 'start'})
	play.throwToy(...key.split('.'), how)
}
const PRESS = {
	again: key => fetchToy(key, {first: S.r}),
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
	copy: (text, button) => say(button, copy(text).then(ok => (ok ? `“${text}” 복사함` : text))),
	box: box.put,
	out: box.drop,
	dare: (_, button) => say(button, play.dare()),
	card: (_, button) => say(button, play.card())
}
document.addEventListener('click', ({target}) => {
	const button = target.closest('button')
	for (const [name, value] of Object.entries(button?.dataset ?? {})) PRESS[name]?.(value, button)
})

/* 5. 시작: 친구가 보낸 주소(?t=장난감.색&at=바닥.x.y&s=초)면 같은 자리에 던진다 */
{
	const [, id, color] = (params.get('t') || '').match(/^([a-z-]+)\.([a-z-]+)$/) || []
	const spot = (params.get('at') || '').match(/^(lawn|dry|wood|dusk)\.(\d{1,2})\.(\d{1,2})$/)
	const seconds = /^\d{1,3}(\.\d)?$/.test(params.get('s')) ? Number(params.get('s')) : 0
	const known = toyOf(id)?.colors.some(c => c.id === color)
	const asked = params.get('floor')
	const clamp = (n, min, max) => Math.min(max, Math.max(min, n / 100))
	const at = spot && {x: clamp(spot[2], 0.08, 0.9), y: clamp(spot[3], 0.36, 0.88)}
	if (at) S.floor = spot[1]
	else if (asked in FLOORS) S.floor = asked
	else if (!boot.floor && mine.floor && yard) S.floor = mine.floor
	if (yard) {
		const friend = seconds && at && known ? {s: seconds, by: '친구'} : null
		play.fit()
		play.throwToy(toyOf(id) ? id : boot.toy, color || boot.color, {at, friend})
		new ResizeObserver(play.fit).observe(yard.parentElement)
	}
	setFloor(S.floor)
	box.weekly()
	for (const i of $$('[data-name]')) i.value = mine.name
}
startRing(toyOf('goughnuts-ring'))
startCam({toyOf, dogName: box.dogName, week: now.week, notice, clearNotice, demo})
if (demo === 'empty' && $('#find')) {
	$('#find').value = '없는 장난감'
	box.list()
	notice('empty', '없는 장난감')
}
await checkNew()
document.documentElement.dataset.ready = '1'
