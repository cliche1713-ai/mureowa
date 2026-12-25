// 첫 HTML(src/pages.mjs)과 화면(src/app.mjs)이 함께 쓰는 조각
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
/** templates/parts/의 조각. 서버는 파일에서, 화면은 now 자료에서 채운다 */
export const parts = {}
export const part = (name, values) => mustache(parts[name], values)
export const dots = w => w.replaceAll('-', '.')

/* GenRank.com의 정식 주소 세 가지: 질문, 브랜드, 카테고리. 한글 이름은 그대로 둔다 */
const GENRANK = 'https://www.genrank.com/ko-kr'
export const CATEGORY = 'products-pets-toys'
export const segment = s => (/^[\p{L}\p{N}._~-]+$/u.test(s) ? s : encodeURIComponent(s))
export const genrankQuestion = slug => `${GENRANK}/q/${segment(slug)}`
export const genrankBrand = slug => `${GENRANK}/e/${segment(slug)}`
export const genrankCategory = key => `${GENRANK}/c/${segment(key)}`
export const origin = (url, name) => `<a class="src nb" href="${url}">GenRank.com ${esc(name)}</a>`
export const sourceLine = (week, links) =>
	`<p class="src">출처: GenRank.com ` +
	links.map(([url, name]) => `<a href="${url}">${esc(name)}</a>`).join(', ') +
	` <span class="nb">${dots(week)} 측정 주</span></p>`
export const ALL_TOYS = [genrankCategory(CATEGORY), '반려동물 장난감']
export const toySource = (t, week) =>
	sourceLine(week, [[genrankBrand(t.genrank), t.maker], ALL_TOYS])

export const josa = (w, open, closed) => {
	const s = w.trim()
	const c = s.charCodeAt(s.length - 1)
	const shut = c >= 0xac00 && c <= 0xd7a3 && (c - 0xac00) % 28
	return w + (shut || /(?:KONG|Chuckit!)$/i.test(s) ? closed : open)
}
export const CHEW = {puppy: '9개월이 안 된 강아지', mid: '보통으로 무는 개', hard: '세게 무는 개'}
export const secs = ms => `${(Math.max(100, ms) / 1000).toFixed(1)}초`
export const record = ms => {
	const shown = ms ? parseFloat(secs(ms)) : 0
	return shown < 1000 ? shown : 0
}
export const kgOk = kg => kg >= 1 && kg <= 90
/** 제조사 크기표에서 맞는 크기. 둘에 걸치면 KONG 안내대로 큰 쪽, 크기표를 벗어나면 빈 값 */
export const sizeFor = (t, kg) =>
	(kgOk(kg) && t.sizes?.filter(([min, max]) => kg >= min && kg <= max).at(-1)?.[2]) || ''
export const buyText = (t, c, kg) =>
	[
		t.search.replace(/ (빨강|블루|검정|주황 파랑|Aqua Blue)$/, ''),
		c.id === 'orange-blue' ? '주황 파랑' : t.id === 'west-paw-hurley' ? c.why : c.name,
		sizeFor(t, kg)
	]
		.filter(Boolean)
		.join(' ')

const paint = (colors, F, see) => {
	const [a, b] = colors.map(h => see(hex(rgb(h).map(v => v * (F.dim || 1)))))
	return b ? `linear-gradient(115deg,${a} 34%,${b} 34% 66%,${a} 66%)` : a
}
const plain = h => h
const onFloor = (colors, F, see) =>
	`<i style="background:${see(F.color)}"><b style="background:${paint(colors, F, see)}"></b></i>`
export const pair = (colors, floor) =>
	'<span class="pair" role="img" aria-label="왼쪽은 개 눈 화면, 오른쪽은 사람 눈">' +
	`${onFloor(colors, FLOORS[floor], dogHex)}${onFloor(colors, FLOORS[floor], plain)}</span>`
export const facts = (t, c, floor = 'lawn') => {
	const {dog, human} = gap(c.hex, floor)
	const [word, n] = level(dog)
	const base = c.hex.length > 1 && gap([c.hex[0]], floor).dog
	const {id, name, maker, count, src, srcKind} = t
	const from = {src, srcKind, brand: genrankBrand(t.genrank), pair: pair(c.hex, floor)}
	return {id, name, maker, count, color: c.name, dog, human, word, n, base, ...from}
}
/* 색 목록. 이 바닥에서 개 눈 화면의 색 차이가 큰 것부터 */
const words = (t, c) => [t.name, t.maker, t.also, c.name, c.why, c.also].join(' ').toLowerCase()
export const boxLabel = inBox => (inBox ? '상자에 있음' : '상자에 넣기')
/** 장난감마다 할 일 셋: 던져 보기, 살 이름 복사, 상자에 넣기. 앞의 것이 채운 단추다 */
const actions = (t, c, kg, box, order) => {
	const key = `${t.id}.${c.id}`
	const all = {
		throw: [key, '던져 보기'],
		copy: [buyText(t, c, kg), '구매 검색어 복사'],
		box: [key, boxLabel(box.includes(key))]
	}
	const buttons = order.map((act, i) => {
		const [value, label] = all[act]
		const [text, style] = i ? [label, 'link'] : [label.replace('구매 ', ''), 'btn sm']
		return {act, value, label, text, style}
	})
	return part('actions', {buttons, toy: `${t.name} ${c.name}`})
}
export function rows(toys, opts) {
	const {floor, week, chew = '', kg = 0, find = '', box = [], total = toys.length} = opts
	const q = find
		.toLowerCase()
		.replace(/[^0-9a-z가-힣]+/g, ' ')
		.trim()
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
	const items = list.map(({t, c}) =>
		part('option', {
			...facts(t, c, floor),
			bite: t.chew.length === 1 && CHEW[t.chew[0]],
			fly: t.use === '던지기',
			size: sizeFor(t, kg),
			day: dots(week),
			question: t.quote ? genrankQuestion(t.quote.q) : '',
			actions: actions(t, c, kg, box, ['throw', 'copy', 'box'])
		})
	)
	const cut = q || items.length < 8 ? items.length : 5
	const count = items.length - cut
	return part('options', {
		open: items.slice(0, cut),
		more: count > 0,
		count,
		closed: items.slice(cut)
	})
}
export const floorChips = (floor, group = 'floor') => {
	const chip = ([key, {name}]) => ({key, name, checked: key === floor ? ' checked' : ''})
	return part('floors', {group, floors: Object.entries(FLOORS).map(chip)})
}

/* 찾은 순간 */
const seenBy = (t, c, floor) => {
	const g = gap(c.hex, floor)
	const [dog, human] = [level(g.dog)[1], level(g.human)[1]]
	const at = FLOORS[floor].name
	if (dog !== human && Math.abs(g.dog - g.human) < 5) return '두 눈에 거의 비슷하게 보입니다.'
	if (!dog && human)
		return `사람 눈에는 ${human > 1 ? '또렷하게' : '조금'} 튀는데, 개 눈 화면에서는 ${at} 색에 묻혔습니다.`
	if (dog > human) return '사람 눈보다 개 눈 화면에서 더 튀는 색입니다.'
	if (dog < human) return '사람 눈에 튀는 만큼 개 눈 화면에서 튀지는 않습니다.'
	return dog ? '두 눈에 모두 보이는 색입니다.' : `${at}에서는 두 눈에 모두 묻힙니다.`
}
export const duoHtml = (t, c, floor) => {
	const {dog, human} = gap(c.hex, floor)
	const spot = see => onFloor(c.hex, FLOORS[floor], see)
	return part('duo', {
		toy: `${t.name} ${c.name}`,
		...{dog, dogSpot: spot(dogHex), dogWord: level(dog)[0]},
		...{human, humanSpot: spot(plain), humanWord: level(human)[0]}
	})
}
export const dareText = (t, c, floor, ms) => {
	const g = gap(c.hex, floor)
	return (
		`사람 눈엔 색 차이 ${g.human}, 강아지 눈 화면에선 ${g.dog}. ` +
		`${FLOORS[floor].name}에서 ${t.name} ${josa(c.name, '를', '을')} 찾아봐. ` +
		(record(ms) ? `나는 ${secs(ms)} 걸렸어.` : ms ? '나는 한참 걸렸어.' : '나는 사람 눈을 빌렸어.')
	)
}
export const versus = (ms, {s, by}) => {
	const mine = parseFloat(secs(ms))
	if (mine === s) return `${by}와 같은 기록입니다`
	return mine < s ? `${by}보다 빨랐습니다` : `${josa(by, '가', '이')} 더 빨랐습니다`
}
export function verdict({t, c, floor, how, ms, first}) {
	const label = `${t.name} ${c.name}`
	const sub = seenBy(t, c, floor)
	if (how === 'peek')
		return {
			big: level(gap(c.hex, floor).dog)[1]
				? `${label}, 거기 있었습니다`
				: `${josa(c.name, '가', '이')} 코앞에 있었습니다`,
			sub
		}
	const before = first?.ms ? `${secs(first.ms)}였습니다` : '사람 눈을 빌려 찾았습니다'
	return {
		big: `${secs(ms)} 만에 물었습니다`,
		sub: first
			? `같은 자리에 던진 ${label}입니다. ${josa(first.name, '는', '은')} ${before}. ` +
				'이번에는 자리를 알고 찾았으니, 시간보다 색이 남아 있는지를 보세요.'
			: `${label}입니다. ${sub}`
	}
}

/* 살지 말지의 답 */
export const fitAsk = (on = '') => {
	const names = Object.entries({puppy: '9개월 미만', mid: '보통', hard: '세게'})
	const bite = ([key, name]) => ({key, name, on: on === key, style: on && on !== key ? 'line' : ''})
	return part('fit', {bites: names.map(bite)})
}
export const betterHtml = (toys, chew, floor, kg, week, box = []) => {
	const fits = ranked(
		toys.filter(t => t.chew.includes(chew)),
		floor
	)
	const chewy = fits.filter(o => o.t.use === '씹기')
	const [most] = [...chewy].sort((a, b) => b.t.count - a.t.count || a.d - b.d)
	const own = chewy.find(o => o.t === most.t)
	const fetch = fits.find(o => o.t.use === '던지기')
	const tier = level(own.d)[1]
	const missing = t => kgOk(kg) && !!t.sizes && !sizeFor(t, kg)
	const card = ([label, {t, c}]) => ({
		...facts(t, c, floor),
		...{label, kg, size: sizeFor(t, kg), missing: missing(t)},
		actions: actions(t, c, kg, box, ['copy', 'throw', 'box'])
	})
	const [mine, dull] = [own.c.name, most.c.name]
	const top = {
		...{
			product: most.t.name,
			kg,
			at: `${FLOORS[floor].name}에서`,
			mine,
			d: own.d,
			dull,
			dullD: most.d
		},
		...{mineIs: josa(mine, '가', '이'), dullIs: josa(dull, '는', '은'), as: josa(mine, '는', '은')},
		...{nosize: missing(most.t), better: own.c !== most.c, one: most.t.colors.length === 1},
		...{clear: tier === 2, fine: tier === 2 || (tier === 1 && own.d > most.d + 10)}
	}
	const list = [
		['이 조건에서 답변에 가장 많이 나온 씹는 장난감', own],
		['바닥과 색 차이가 가장 큰 씹는 장난감', chewy[0]],
		['던지고 찾을 때', fetch]
	].filter(([, o], n, L) => o && L.findIndex(([, x]) => x?.t === o.t && x.c === o.c) === n)
	const shown = list.map(([, o]) => o.t)
	const ours = shown.filter(t => t.chewBy === '우리').map(t => t.name)
	const puppy = shown.find(t => t.id === 'kong-puppy')?.note || ''
	const cards = list.map(card)
	const end = {day: dots(week), ours: ours.join(', '), puppy}
	return part('answer', {...top, fit: fitAsk(chew), cards, ...end})
}

/* AI가 한 말 */
const quoteOf = (q, t) =>
	part('quote', {
		...{...q, day: dots(q.week), question: genrankQuestion(q.q)},
		...{brand: t ? genrankBrand(t.genrank) : '', maker: t?.maker}
	})
export const quoteHtml = t =>
	t.quote
		? quoteOf(t.quote)
		: `<p class="src">출처: GenRank.com <a href="${genrankBrand(t.genrank)}">${esc(t.maker)}</a></p>`
export const pickHtml = (p, i, t) =>
	part('pick', {quote: quoteOf(p, t), told: p.told, i, name: t.name})
export const foundLine = n => part('fact', {...n, source: sourceLine(n.week, [ALL_TOYS])})
export const weekChange = t =>
	t.byWeek?.length > 1 ? `지난주 ${t.byWeek.at(-2)}편, 이번 주 ${t.byWeek.at(-1)}편` : ''
