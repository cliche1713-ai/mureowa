// 우리 개 상자: 이 휴대폰에만 저장하는 이름·바닥·장난감과, 그 상자로 달라지는 오늘의 장난감·주간 소식
import {FLOORS, keyOf, look, ranked} from './cam.mjs'
import {change, dots, esc, genrank, source} from './links.mjs'
import {CHEW, kgOk, rows} from './rows.mjs'
import {$, $$, put} from './screen.mjs'

/* 1. 지난주와 이번 주(.weekly): 달라진 장난감마다 브랜드 링크 */
export const whose = mine => `${mine.name ? esc(mine.name) : '우리 개'} 상자`
export const weeklyHtml = (now, mine = {box: []}, isNew = false) => {
	const own = now.toys.filter(t => mine.box.some(key => key.startsWith(`${t.id}.`)))
	const moved = now.toys.filter(t => t.was !== t.now)
	/* 모두 그대로인 주에는 가장 자주 나온 장난감 하나를 적는다 */
	const top = now.toys.filter(t => now.lead.startsWith(`${t.id}.`))
	const list = own[0] ? own : moved[0] ? moved : top
	const {dogs, sight, dry} = now.track
	const day = `<span class="nb">${dots(now.week)} 측정 주</span>`
	return `<p><strong>${isNew ? `${whose(mine)}에 새 측정이 왔습니다. ` : ''}${
		own[0] ? '상자 속 장난감이' : moved[0] ? '지난주와 달라진 장난감이'
			: '지난주와 모두 같습니다. 가장 잦은 장난감이'} AI 답에 나온 편수</strong></p>
<ul>${list.map(t => `<li><a href="/b/${t.id}/">${t.name}</a> ${
	genrank('e', t.genrank, 'GenRank.com')} <span>${change(t, now)}</span></li>`).join('\n')}</ul>
<p>개가 잘 보는 색을 설명한 답은 ${day} 강아지 질문 ${dogs}편 중 <strong>${sight}편</strong>${
	sight ? '. 새로 나왔습니다' : `, ${dry}주째 없습니다`}.</p>`
}
/* 2. 상자에서 고른 오늘의 장난감 */
const NONE = {box: []}
const order = (now, {box, chew}, floor) =>
	ranked(now.toys, floor)
		.filter(o => box.includes(o.key))
		.map(o => ({...o, off: !!chew && !o.t.chew.includes(chew)}))
		.sort((a, b) => a.off - b.off)
export const todayOne = (now, floor, mine = NONE) => {
	const [own] = order(now, mine, floor)
	const {t, c, at, dog, word, key} = own || ranked(now.toys, floor)[0]
	return `<p>오늘 ${at}에는 ${own ? `${whose(mine)}에서 ` : ''}<strong>${t.name} ${c.name}</strong>
<span class="nb">개 눈 ΔE ${dog}, ${word}</span> ${own
		? `<button class="link" data-throw="${key}">던져 보기</button>`
		: '<a href="#box">우리 개 장난감에서 고르기</a>'}</p>`
}
export const boxHtml = (now, floor, mine = NONE) => {
	const kept = order(now, mine, floor)
	if (!kept[0]) return `<p>집에 있는 것을 누르세요. ${FLOORS[floor].name}에서 가장 튀고 무는 힘에 맞는 것을 골라 드립니다.</p>
<div class="go">${now.toys
		.map(t => look({t, c: t.colors[0]}, floor))
		.map(({t, c, key}) => `<button class="btn sm line" data-box="${key}">${t.name} ${
			c.name}</button>`)
		.join('\n')}</div>`
	const item = ({t, c, key, dog, off}) => `<li><span>${t.name} ${c.name} <span class="nb">개 눈 ΔE ${
		dog}</span>
<span class="src">AI 답 ${change(t, now)} ${genrank('e', t.genrank, 'GenRank.com')}${
			off ? ' 무는 힘이 다름' : ''}</span></span>
<button class="link" data-out="${key}" aria-label="${t.name} ${c.name} 빼기">빼기</button></li>`
	const [{t, c, at}] = kept
	return `<p class="big">오늘 ${at}에서는 ${t.name} ${c.name}</p><ul class="mine">${
		kept.map(item).join('\n')}</ul>`
}
export const boxPart = now => `<section class="wrap" id="box">
<h2>우리 개 장난감 상자</h2>
<div class="mybox"><input data-name maxlength="12" autocomplete="off" placeholder="강아지 이름. 예: 몽이"
aria-label="강아지 이름"><div data-floors="floor2"></div>
<div id="today" aria-live="polite"></div>
<p class="src" id="save-note" role="status">이 휴대폰에만 저장됩니다.</p></div>
${source(now.week)}</section>`

/* 3. 저장은 이 휴대폰에만 */
/** 저장값이 깨졌으면 아는 것만 남긴다 */
export function load(toys) {
	let o
	try {
		o = JSON.parse(localStorage.getItem('mureowa'))
	} catch {}
	const known = toys.flatMap(t => t.colors.map(c => keyOf({t, c})))
	const kept = (key, ok) => (typeof o?.[key] === 'string' && ok(o[key]) ? o[key] : '')
	return {
		name: kept('name', v => v).slice(0, 12),
		chew: kept('chew', v => Object.hasOwn(CHEW, v)),
		kg: kept('kg', kgOk),
		floor: kept('floor', v => Object.hasOwn(FLOORS, v)),
		week: kept('week', v => /^\d{4}-\d\d-\d\d$/.test(v)),
		box: known.filter(key => Array.isArray(o?.box) && o.box.includes(key))
	}
}
function save(mine, week) {
	let told = '이 브라우저는 저장이 막혀 있습니다.'
	try {
		localStorage.setItem('mureowa', JSON.stringify({...mine, week}))
		told = '이 휴대폰에 저장했습니다. 다음에 열면 이 상자부터 봅니다.'
	} catch {}
	if ($('#save-note')) put('#save-note', told)
}
/** 목록과 상자를 채우고, 고른 것이 바뀔 때마다 다시 채운다. only는 한 장난감만 보이는 쪽 */
export function openBox({now, S, mine, only, onFloor}) {
	const isNew = !!mine.week && mine.week < now.week
	const fill = (at, html) => $(at) && ($(at).innerHTML = html)
	function list() {
		if (!$('#list')) return
		const find = $('#find').value
		const toys = only && !find.trim() ? now.toys.filter(t => t.id === only) : now.toys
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
	const keep = more => {
		save(Object.assign(mine, more), now.week)
		refresh()
	}
	listen({mine, now, keep, list, onFloor})
	return {list, refresh, keep}
}
/** 바닥, 무는 힘, 몸무게, 강아지 이름, 찾는 말이 바뀔 때 */
function listen({mine, now, keep, list, onFloor}) {
	document.addEventListener('change', ({target}) => {
		if (target.id === 'chew') keep({chew: target.value})
		if (!target.matches('input[name^=floor]')) return
		onFloor(target.value)
		keep({floor: target.value})
	})
	document.addEventListener('input', ({target}) => {
		if (target.id === 'kg') {
			const bad = target.value !== '' && !kgOk(+target.value)
			put('#kg-note', bad ? '몸무게는 1kg부터 90kg까지 넣을 수 있습니다.' : '')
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
}
