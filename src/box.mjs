// 고르고 챙기는 곳: 색 목록, 장난감 상자, 새 측정 주에 담은 장난감이 몇 편 나왔는지 알리는 소식, 친구에게 던지기.
import * as V from './view.mjs'
import {FLOORS, gap, level} from './vision.mjs'

export const $ = (s, r = document) => r.querySelector(s)
export const $$ = (s, r = document) => [...r.querySelectorAll(s)]
export const colorOf = (t, id) => t.colors.find(c => c.id === id) || t.colors[0]
const KEY = 'mureowa'
const isBlue = c => /blue|yellow/.test(c.id)

/** 저장값이 깨졌거나 옛것이어도 화면이 멈추지 않게 아는 것만 남긴다 */
function load(toys) {
	let o = null
	try {
		o = JSON.parse(localStorage.getItem(KEY))
	} catch {
		/* 저장이 막혔거나 깨진 값 */
	}
	const known = new Set(toys.flatMap(t => t.colors.map(c => `${t.id}.${c.id}`)))
	return {
		name: typeof o?.name === 'string' ? o.name.slice(0, 12) : '',
		chew: o?.chew in V.CHEW ? o.chew : '',
		kg: V.kgOk(+o?.kg) ? String(o.kg) : '',
		floor: o?.floor in FLOORS ? o.floor : '',
		week: /^\d{4}-\d\d-\d\d$/.test(o?.week) ? o.week : '',
		box: Array.isArray(o?.box) ? [...new Set(o.box.filter(k => known.has(k)))] : []
	}
}
export async function copy(text) {
	try {
		await navigator.clipboard.writeText(text)
		return true
	} catch {
		const area = Object.assign(document.createElement('textarea'), {value: text})
		area.style.cssText = 'position:fixed;opacity:0'
		document.body.append(area)
		area.select()
		const ok = document.execCommand('copy')
		area.remove()
		return ok
	}
}
const GROUND = {lawn: '이 잔디밭', dry: '이 풀밭', wood: '이 마루', dusk: '이 공원'}
export const dareLabel = floor => `친구에게 ${GROUND[floor]} 던지기`
/** 같은 바닥, 같은 장난감, 같은 자리로 열리는 주소와 두 눈의 색 차이를 보낸다 */
export async function dare(button, {t, c, floor, x, y, last}) {
	const ms = last?.how === 'find' ? last.ms : 0
	const url = new URL('/', location.origin)
	url.search = new URLSearchParams({
		t: `${t.id}.${c.id}`,
		at: `${floor}.${Math.round(x * 100)}.${Math.round(y * 100)}`,
		...(V.record(ms) ? {s: V.record(ms)} : {})
	})
	const text = V.dareText(t, c, floor, ms)
	try {
		if (navigator.share) return await navigator.share({title: '물어 와!', text, url: url.href})
	} catch (e) {
		if (e.name === 'AbortError') return
	}
	button.textContent = (await copy(`${text} ${url.href}`)) ? '링크를 복사했습니다' : url.href
	setTimeout(() => (button.textContent = dareLabel(floor)), 2600)
}

export function openBox({now, S, only}) {
	const saved = load(now.toys)
	const lastWeek = saved.week
	const toyOf = id => now.toys.find(t => t.id === id)
	const dogName = () => saved.name || '우리 개'
	const save = () => {
		try {
			localStorage.setItem(KEY, JSON.stringify({...saved, week: now.week}))
			return true
		} catch {
			return false
		}
	}
	const keep = () => (saved.box.length || saved.name) && save()

	/* 색 목록: 바닥, 무는 힘, 몸무게, 이름에 따라 순서와 답이 달라진다 */
	function list() {
		if (!$('#list')) return
		const find = $('#find').value
		$('#list').innerHTML = V.rows(
			only ? now.toys.filter(t => only.includes(t.id) || find.trim()) : now.toys,
			{
				floor: S.floor,
				week: now.week,
				chew: $('#chew').value,
				kg: +$('#kg').value,
				find,
				box: saved.box,
				total: now.toys.length
			}
		)
		$('[data-floor-name]').textContent = `${FLOORS[S.floor].name}에서`
	}

	/* 상자: 오늘 갈 바닥에서 가장 잘 튀는 것을 먼저 세운다 */
	const why = kept => {
		const n = kept.filter(o => !o.off).length
		if (!n) return '고른 무는 힘에 맞는 장난감이 상자에 없습니다. 색만 보고 골랐습니다.'
		if (kept.length < 2) return '하나 더 넣으면 어느 쪽이 튀는지 골라 드립니다.'
		if (n === 1) return '상자에서 무는 힘에 맞는 것은 이것 하나입니다.'
		const from = n === kept.length ? `상자에 든 ${n}개` : `무는 힘에 맞는 ${n}개`
		return `${from} 가운데 개 눈 화면에서 가장 잘 튑니다.`
	}
	function today() {
		const el = $('#today')
		if (!el) return
		const kept = saved.box
			.map(key => {
				const [id, color] = key.split('.')
				const t = toyOf(id)
				const c = colorOf(t, color)
				const {dog} = gap(c.hex, S.floor)
				const off = !!saved.chew && !t.chew.includes(saved.chew)
				const word = off ? '무는 힘이 다름' : `${level(dog)[0]} ${dog}`
				const from = {brand: V.genrankBrand(t.genrank), change: V.weekChange(t)}
				return {key, full: `${t.name} ${c.name}`, dog, off, word, ...from}
			})
			.sort((a, z) => a.off - z.off || z.dog - a.dog)
		el.innerHTML = V.part('today', {
			...{
				kept,
				day: V.dots(now.week),
				at: `${FLOORS[S.floor].name}에서`,
				hidden: kept.length ? '' : 'hidden'
			},
			...{top: kept[0]?.full || '', why: kept.length ? why(kept) : ''}
		})
	}
	function marks() {
		for (const b of $$('[data-box]')) {
			const [id, color] = b.dataset.box.split('.')
			const label = V.boxLabel(saved.box.includes(b.dataset.box))
			const t = toyOf(id)
			b.textContent = label
			b.setAttribute('aria-label', `${t.name} ${colorOf(t, color).name} ${label}`)
		}
	}
	function put(key, button) {
		if (!saved.box.includes(key)) saved.box.push(key)
		const ok = save()
		marks()
		today()
		if (ok) return
		button.textContent = '저장이 막혀 있습니다'
		button.setAttribute('aria-label', '저장이 막혀 있습니다')
	}
	function drop(key) {
		saved.box = saved.box.filter(x => x !== key)
		save()
		marks()
		today()
	}

	/* 새 측정 주 소식: 지난번에 본 주보다 새 주면, 담은 장난감의 지난주와 이번 주 편수를 견준다 */
	const boxNews = () =>
		[...new Set(saved.box.map(key => toyOf(key.split('.')[0])))]
			.map(
				t => `${V.esc(t.name)} ${V.weekChange(t)} ${V.origin(V.genrankBrand(t.genrank), t.maker)}`
			)
			.join('. ')
	function weekly() {
		const el = $('#weekly')
		if (!el) return
		const chew = $('#chew')?.value || saved.chew
		const isNew = !!lastWeek && lastWeek < now.week
		const news = isNew && boxNews()
		const fits = now.toys
			.filter(t => t.now && (!chew || t.chew.includes(chew)) && t.colors.some(isBlue))
			.map(t => `${t.name} ${t.colors.find(isBlue).name}`)
		el.innerHTML = V.part('weekly', {
			...{...now, isNew, news, day: V.dots(now.week), who: dogName()},
			sightNow: now.log.at(-1).dogsight,
			chew: chew ? `${V.CHEW[chew]}에게 맞고` : '',
			blue: news ? '' : fits.join(', ')
		})
	}
	$('#save')?.addEventListener('click', () => {
		const kg = $('#kg')?.value
		Object.assign(saved, {
			name: $('#name').value.trim().slice(0, 12),
			chew: $('#chew')?.value || '',
			kg: V.kgOk(+kg) ? kg : '',
			floor: S.floor
		})
		$('#save-note').textContent = save()
			? `저장했습니다. 다음에 열면 ${V.josa(dogName(), '', '이')}의 바닥과 새 측정 소식부터 보여 드립니다.`
			: '이 브라우저는 저장이 막혀 있습니다.'
		weekly()
	})
	for (const id of ['chew', 'kg', 'name'])
		if (saved[id] && $(`#${id}`)) $(`#${id}`).value = saved[id]
	return {saved, toyOf, dogName, keep, list, today, put, drop, weekly}
}
