// 다시 여는 까닭: 우리 개 장난감 상자(이 휴대폰에만 저장)와 지난주에서 이번 주로의 변화
import {CHEW, FLOORS, keyOf} from './cam.mjs'
import {genrank} from './render.mjs'
import {$, dots, esc, put} from './util.mjs'

export const kgOk = kg => kg >= 1 && kg <= 90
export const whose = mine => `${mine.name ? esc(mine.name) : '우리 개'} 상자`
/** 주마다 물은 AI의 수가 다르니 그 주의 전체 답 수를 함께 적는다: 12.20 36편 중 1편 → 12.27 36편 중 3편 */
export const change = (t, {before, week, n}) => {
	const [a, b] = [before, week].map(w => dots(w).slice(5))
	return `${a} ${n.was}편 중 ${t.was}편 → ${b} ${n.now}편 중 ${t.now}편`.replace(/(?<!→) (?!→)/g, '\u00a0')
}
export const weeklyHtml = (now, mine = {box: []}, isNew = false) => {
	const own = now.toys.filter(t => mine.box.some(key => key.startsWith(`${t.id}.`)))
	const list = own[0] ? own : now.toys.filter(t => t.was !== t.now)
	const {dogs, sight, dry} = now.track
	return `<p><strong>${isNew ? `${whose(mine)}에 새 측정이 왔습니다. ` : ''}${
		own[0] ? '상자 속 장난감이' : '지난주와 달라진 장난감이'} AI 답에 나온 편수</strong></p>
${list[0] ? `<ul>${list.map(t => `<li>${genrank('e', t.genrank, t.name)} ${change(t, now)}</li>`).join('\n')}</ul>`
		: '<p>지난주와 모두 같습니다.</p>'}
<p>개가 잘 보는 색을 설명한 답은 이번 주 강아지 질문 ${dogs}편 중 <strong>${sight}편</strong>${
	sight ? '. 이번 주에 나왔습니다' : `, ${dry}주째 없습니다`}.</p>`
}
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
export function save(mine, week) {
	let told = '이 브라우저는 저장이 막혀 있습니다.'
	try {
		localStorage.setItem('mureowa', JSON.stringify({...mine, week}))
		told = '이 휴대폰에 저장했습니다. 다음에 열면 이 상자부터 봅니다.'
	} catch {}
	if ($('#save-note')) put('#save-note', told)
}
