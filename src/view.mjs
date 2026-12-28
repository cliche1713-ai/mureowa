// 첫 HTML(src/render.mjs)과 화면(src/app.mjs)이 함께 쓰는 조각: 틀 채우기, GenRank.com 주소, 색 목록, 인용
import {FLOORS, dogHex, gap, hex, level, ranked, rgb} from './vision.mjs'

const SAFE = {'&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;'}
export const esc = s => String(s).replace(/[&<>"']/g, c => SAFE[c])
/** {{값}}, {{{HTML}}}, {{#있을 때, 목록}}…{{/}}, {{^없을 때}}…{{/}}. 모르는 이름이면 멈춘다 */
export const mustache = (text, scope) => {
	const look = name => {
		if (scope[name] === undefined) throw new Error(`틀에 넣을 ${name} 값이 없음`)
		return scope[name]
	}
	const many = value => [value].flat().filter(Boolean)
	return text
		.replace(/\{\{([#^])(\w+)\}\}([\s\S]*?)\{\{\/\2\}\}/g, (_, sign, name, inside) => {
			const items = many(look(name))
			if (sign === '^') return items.length ? '' : mustache(inside, scope)
			return items.map(item => mustache(inside, {...scope, ...item})).join('')
		})
		.replace(/\{\{\{(\w+)\}\}\}/g, (_, name) => many(look(name)).join(''))
		.replace(/\{\{(\w+)\}\}/g, (_, name) => esc(look(name)))
}
/** 서버는 templates/parts.html에서, 화면은 now 자료에서 채우는 틀 */
export const parts = {}
export const part = (name, values) => mustache(parts[name], values)

/* GenRank.com의 정식 주소 세 가지: 질문, 브랜드, 카테고리. 한글 이름은 그대로 둔다 */
const GENRANK = 'https://www.genrank.com/ko-kr'
export const CATEGORY = 'products-pets-toys'
export const segment = s => (/^[\p{L}\p{N}._~-]+$/u.test(s) ? s : encodeURIComponent(s))
export const genrankQuestion = slug => `${GENRANK}/q/${segment(slug)}`
export const genrankBrand = slug => `${GENRANK}/e/${segment(slug)}`
export const genrankCategory = `${GENRANK}/c/${CATEGORY}`
export const dots = w => w.replaceAll('-', '.')
export const sourceLine = (week, links) =>
	`<p class="src">출처: GenRank.com ` +
	links.map(([url, name]) => `<a href="${url}">${esc(name)}</a>`).join(', ') +
	` <span class="nb">${dots(week)} 측정 주</span></p>`
export const ALL_TOYS = [genrankCategory, '반려동물 장난감']
export const toySource = (t, week) =>
	sourceLine(week, [[genrankBrand(t.genrank), t.maker], ALL_TOYS])

/* 말 */
export const josa = (w, open, closed) => {
	const c = w.trim().charCodeAt(w.trim().length - 1)
	const shut = c >= 0xac00 && c <= 0xd7a3 && (c - 0xac00) % 28
	return w + (shut || /(?:KONG|Chuckit!)$/i.test(w.trim()) ? closed : open)
}
export const CHEW = {puppy: '9개월이 안 된 강아지', mid: '보통으로 무는 개', hard: '세게 무는 개'}
export const kgOk = kg => kg >= 1 && kg <= 90
/** 제조사 크기표에서 맞는 크기. 둘에 걸치면 KONG 안내대로 큰 쪽 */
export const sizeFor = (t, kg) =>
	(kgOk(kg) && t.sizes?.filter(([min, max]) => kg >= min && kg <= max).at(-1)?.[2]) || ''
export const buyText = (t, c, kg) => {
	const name = t.search.replace(/ (빨강|블루|검정|주황 파랑|Aqua Blue)$/, '')
	const own = c.id === 'orange-blue' ? '주황 파랑' : t.id === 'west-paw-hurley' ? c.why : c.name
	return [name, own, sizeFor(t, kg)].filter(Boolean).join(' ')
}
export const weekChange = (t, {before, week}) =>
	`${dots(before).slice(5)} ${t.was}편 → ${dots(week).slice(5)} ${t.now}편`

/* 색 견본: 왼쪽은 늘 개 눈, 오른쪽은 늘 사람 눈 */
const paint = (colors, F, see) => {
	const [a, b] = colors.map(h => see(hex(rgb(h).map(v => v * (F.dim || 1)))))
	return b ? `linear-gradient(115deg,${a} 34%,${b} 34% 66%,${a} 66%)` : a
}
export const plain = h => h
export const onFloor = (colors, floor, see) => {
	const F = FLOORS[floor]
	const toy = `<b style="background:${paint(colors, F, see)}"></b>`
	return `<i style="background:${see(F.color)}">${toy}</i>`
}
export const pair = (colors, floor) =>
	'<span class="pair" role="img" aria-label="왼쪽은 개 눈 화면, 오른쪽은 사람 눈">' +
	`${onFloor(colors, floor, dogHex)}${onFloor(colors, floor, plain)}</span>`
export const facts = (t, c, floor = 'lawn') => {
	const {dog, human} = gap(c.hex, floor)
	const [word, n] = level(dog)
	const {id, name, maker, count, src, srcKind} = t
	return {
		...{id, name, maker, count, color: c.name, dog, human, word, n, src, srcKind},
		base: c.hex.length > 1 && gap([c.hex[0]], floor).dog,
		...{brand: genrankBrand(t.genrank), pair: pair(c.hex, floor)}
	}
}

/* 색 목록: 이 바닥에서 개 눈 화면의 색 차이가 큰 것부터 */
const words = (t, c) => [t.name, t.maker, t.also, c.name, c.why, c.also].join(' ').toLowerCase()
export const boxLabel = inBox => (inBox ? '상자에 있음' : '상자에 넣기')
export const actions = (t, c, kg, box, order) => {
	const key = `${t.id}.${c.id}`
	const all = {
		throw: [key, '던져 보기'],
		copy: [buyText(t, c, kg), '검색어 복사'],
		box: [key, boxLabel(box.includes(key))]
	}
	const button = (act, i) => {
		const [value, text] = all[act]
		return {act, value, text, style: i ? 'link' : 'btn sm'}
	}
	return part('actions', {buttons: order.map(button), toy: `${t.name} ${c.name}`})
}
/** open이 있으면 그만큼만 펼친다(첫 HTML) */
export function rows(toys, opts) {
	const {floor, week, chew = '', kg = 0, find = '', box = [], total = toys.length, open} = opts
	const q = find.toLowerCase().replace(/[^0-9a-z가-힣]+/g, ' ').trim() // prettier-ignore
	const fits = toys.filter(t => !chew || t.chew.includes(chew))
	const hit = ({t, c}) => !find.trim() || (q && q.split(' ').every(w => words(t, c).includes(w)))
	const list = ranked(fits, floor).filter(hit)
	if (!list.length) {
		const none = total > toys.length ? `이 제품은 ${CHEW[chew]}용이 아닙니다` : ''
		const title = find.trim()
			? `“${find}”에 맞는 장난감이 없습니다`
			: none || `${CHEW[chew]}에게 맞는 장난감이 없습니다`
		return part('empty', {title, total})
	}
	const cut = open || (q || list.length < 8 ? list.length : 5)
	const item = ({t, c}) =>
		part('option', {
			...facts(t, c, floor),
			bite: t.chew.length === 1 && CHEW[t.chew[0]],
			fly: t.use === '던지기',
			size: sizeFor(t, kg),
			day: dots(week),
			question: t.quote ? genrankQuestion(t.quote.q) : '',
			actions: actions(t, c, kg, box, ['throw', 'copy', 'box'])
		})
	const rest = list.slice(cut)
	return part('options', {
		open: list.slice(0, cut).map(item),
		count: rest.length,
		more: rest.length > 0 && !open,
		closed: open ? '' : rest.map(item),
		brief: open ? rest.map(({t, c}) => facts(t, c, floor)) : []
	})
}
export const floorChips = (floor, group = 'floor') => {
	const chip = ([key, {name}]) => ({key, name, checked: key === floor ? ' checked' : ''})
	return part('floors', {group, floors: Object.entries(FLOORS).map(chip)})
}

/* AI가 한 말 */
export const quoteHtml = (t, q = t.quote) => {
	const brand = {brand: genrankBrand(t.genrank), maker: t.maker}
	return q ? part('quote', {...q, day: dots(q.week), question: genrankQuestion(q.q), ...brand}) : ''
}
export const pickHtml = (p, i, t) =>
	part('pick', {quote: quoteHtml(t, p), told: p.told, i, name: t.name})

export const factHtml = n => part('fact', {...n, source: sourceLine(n.week, [ALL_TOYS])})

/* 지난주와 이번 주: 첫 HTML에도 같은 글이 들어 있다 */
export const weeklyHtml = (now, toys, {isNew = false, who = '', mine = false} = {}) => {
	const move = t => ({...facts(t, t.colors[0]), change: weekChange(t, now), same: t.was === t.now})
	const moved = toys.map(move).filter(t => mine || !t.same)
	const days = {from: dots(now.before), day: dots(now.week)}
	return part('weekly', {isNew, who, mine, moved, still: !moved.length, ...days})
}
/** 빈 상자에 보여 주는 보기: 답에 가장 많이 나온 장난감을 담았을 때의 한 줄 */
export const sample = now => {
	const t = [...now.toys].sort((a, b) => b.count - a.count)[0]
	const link = {sampleBrand: genrankBrand(t.genrank), sampleKey: `${t.id}.${t.colors[0].id}`}
	return {sample: t.name, sampleChange: weekChange(t, now), ...link}
}
