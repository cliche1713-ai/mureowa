// 고르고 챙기는 곳: 무는 힘에 맞춘 답, 색 목록, 장난감 상자, 담아 둔 장난감의 주간 변화
import * as V from './view.mjs'
import {FLOORS, gap, level, ranked} from './vision.mjs'

export const $ = (s, r = document) => r.querySelector(s)
export const $$ = (s, r = document) => [...r.querySelectorAll(s)]
export const colorOf = (t, id) => t.colors.find(c => c.id === id) || t.colors[0]
const KEY = 'mureowa'
const {dots, facts, josa, kgOk, part, sizeFor} = V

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
		kg: kgOk(+o?.kg) ? String(o.kg) : '',
		floor: o?.floor in FLOORS ? o.floor : '',
		week: /^\d{4}-\d\d-\d\d$/.test(o?.week) ? o.week : '',
		box: Array.isArray(o?.box) ? [...new Set(o.box.filter(k => known.has(k)))] : []
	}
}

/* 1. 살지 말지의 답: 무는 힘을 먼저 보고, 그 안에서 색을 고른다 */
export const fitAsk = (on = '') => {
	const names = Object.entries({puppy: '9개월 미만', mid: '보통', hard: '세게'})
	const bite = ([key, name]) => ({key, name, on: on === key, style: on && on !== key ? 'line' : ''})
	return part('fit', {bites: names.map(bite)})
}
export const betterHtml = (toys, chew, floor, kg, week, box = []) => {
	const right = toys.filter(t => t.chew.includes(chew))
	const fits = ranked(right, floor)
	const chewy = fits.filter(o => o.t.use === '씹기')
	const [most] = [...chewy].sort((a, b) => b.t.count - a.t.count || a.d - b.d)
	const own = chewy.find(o => o.t === most.t)
	const fetch = fits.find(o => o.t.use === '던지기')
	const tier = level(own.d)[1]
	const missing = t => kgOk(kg) && !!t.sizes && !sizeFor(t, kg)
	const card = ([label, {t, c}]) => ({
		...{...facts(t, c, floor), label, kg, size: sizeFor(t, kg), missing: missing(t)},
		actions: V.actions(t, c, kg, box, ['copy', 'throw', 'box'])
	})
	const [mine, dull] = [own.c.name, most.c.name]
	const list = [
		['이 조건에서 답변에 가장 많이 나온 씹는 장난감', own],
		['바닥과 색 차이가 가장 큰 씹는 장난감', chewy[0]],
		['던지고 찾을 때', fetch]
	].filter(([, o], n, L) => o && L.findIndex(([, x]) => x?.t === o.t && x.c === o.c) === n)
	const shown = list.map(([, o]) => o.t)
	const ours = shown.filter(t => t.chewBy === '우리').map(t => t.name)
	return part('answer', {
		...{product: most.t.name, kg, at: `${FLOORS[floor].name}에서`, mine, d: own.d, dullD: most.d},
		...{mineIs: josa(mine, '가', '이'), dullIs: josa(dull, '는', '은'), as: josa(mine, '는', '은')},
		...{nosize: missing(most.t), better: own.c !== most.c, one: most.t.colors.length === 1},
		...{clear: tier === 2, fine: tier === 2 || (tier === 1 && own.d > most.d + 10)},
		...{fit: fitAsk(chew), cards: list.map(card), day: dots(week), ours: ours.join(', ')},
		puppy: shown.find(t => t.id === 'kong-puppy')?.note || ''
	})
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

	/* 2. 색 목록: 바닥, 무는 힘, 몸무게, 이름에 따라 순서와 답이 달라진다 */
	function list() {
		if (!$('#list')) return
		const find = $('#find').value
		const toys = only ? now.toys.filter(t => only.includes(t.id) || find.trim()) : now.toys
		$('#list').innerHTML = V.rows(toys, {
			...{floor: S.floor, week: now.week, chew: $('#chew').value, kg: +$('#kg').value},
			...{find, box: saved.box, total: now.toys.length}
		})
		$('[data-floor-name]').textContent = `${FLOORS[S.floor].name}에서`
	}

	/* 3. 상자: 오늘 갈 바닥에서 가장 잘 튀는 것을 먼저 세우고, 저마다 지난주와 이번 주 편수를 적는다 */
	const why = kept => {
		const n = kept.filter(o => !o.off).length
		if (!n) return '고른 무는 힘에 맞는 장난감이 상자에 없습니다. 색만 보고 골랐습니다.'
		if (kept.length < 2) return '하나 더 넣으면 어느 쪽이 튀는지 골라 드립니다.'
		if (n === 1) return '상자에서 무는 힘에 맞는 것은 이것 하나입니다.'
		const from = n === kept.length ? `상자에 든 ${n}개` : `무는 힘에 맞는 ${n}개`
		return `${from} 가운데 개 눈 화면에서 가장 잘 튑니다.`
	}
	function today() {
		if (!$('#today')) return
		const line = key => {
			const [id, color] = key.split('.')
			const t = toyOf(id)
			const c = colorOf(t, color)
			const {dog} = gap(c.hex, S.floor)
			const off = !!saved.chew && !t.chew.includes(saved.chew)
			const word = off ? '무는 힘이 다름' : `${level(dog)[0]} ${dog}`
			const from = {brand: V.genrankBrand(t.genrank), change: V.weekChange(t, now)}
			return {key, full: `${t.name} ${c.name}`, dog, off, word, ...from}
		}
		const kept = saved.box.map(line).sort((a, z) => a.off - z.off || z.dog - a.dog)
		const top = kept[0]?.full || ''
		const at = `${FLOORS[S.floor].name}에서`
		$('#today').innerHTML = part('today', {kept, at, top, why: top && why(kept), ...V.sample(now)})
	}
	const sync = () => {
		today()
		for (const b of $$('[data-box]')) {
			const [id, color] = b.dataset.box.split('.')
			const label = V.boxLabel(saved.box.includes(b.dataset.box))
			b.textContent = label
			b.setAttribute('aria-label', `${toyOf(id).name} ${colorOf(toyOf(id), color).name} ${label}`)
		}
		weekly()
	}
	function put(key, button) {
		if (!saved.box.includes(key)) saved.box.push(key)
		const ok = save()
		sync()
		if (ok) return
		button.textContent = '저장이 막혀 있습니다'
		button.setAttribute('aria-label', '저장이 막혀 있습니다')
	}
	function drop(key) {
		saved.box = saved.box.filter(x => x !== key)
		save()
		sync()
	}

	/* 4. 새 측정 주 소식: 상자가 비었으면 여섯 장난감의 변화를, 담아 두었으면 담은 것의 변화만 적는다 */
	function weekly() {
		if (!$('#weekly')) return
		const mine = [...new Set(saved.box.map(key => toyOf(key.split('.')[0])))]
		const isNew = !!lastWeek && lastWeek < now.week
		const opts = {isNew, who: dogName(), mine: mine.length > 0}
		$('#weekly').innerHTML = V.weeklyHtml(now, mine.length ? mine : now.toys, opts)
	}
	$('#save')?.addEventListener('click', () => {
		saved.floor = S.floor
		$('#save-note').textContent = save()
			? `저장했습니다. 다음에 열면 ${josa(dogName(), '', '이')}의 바닥과 새 측정 소식부터 보여 드립니다.`
			: '이 브라우저는 저장이 막혀 있습니다.'
		weekly()
	})
	for (const id of ['chew', 'kg']) if (saved[id] && $(`#${id}`)) $(`#${id}`).value = saved[id]
	return {saved, toyOf, dogName, keep, save, list, today, put, drop, weekly}
}
