// 화면의 글과 틀. 서버와 브라우저가 같은 함수를 쓴다
import {rival, score, secs, wild} from './card.mjs'
import {CHEW, FLOORS, dogHex, dots, esc, josa, look, ranked, segment} from './vision.mjs'

/* 1. 되풀이해 쓰는 조각 */
export const genrank = (kind, slug, text) =>
	`<a href="https://www.genrank.com/ko-kr/${kind}/${segment(slug)}">${esc(text)}</a>`

export const source = (week, ...links) => {
	const list = [...links, genrank('c', 'products-pets-toys', '반려동물 장난감')].join(', ')
	return `<p class="src">출처: GenRank.com ${list} <span class="nb">${dots(week)} 측정 주</span></p>`
}
const tile = (shape, floor, hex, see = h => h) => {
	const [a, b] = [hex[0], hex.at(-1)].map(see)
	const style = `background:${see(FLOORS[floor].color)};color:${a};--b:${b}`
	return `<svg class="tile" viewBox="-32 -26 64 52" style="${style}"><use href="#t-${shape}"/></svg>`
}
/** 왼쪽 개 눈, 오른쪽 사람 눈 */
export const pair = ({t, c, floor}) => `<span class="pair" role="img"
aria-label="왼쪽은 개 눈 화면, 오른쪽은 사람 눈">${tile(t.shape, floor, c.hex, dogHex)}${tile(t.shape, floor, c.hex)}</span>`
export const quoted = q => `<blockquote>“${esc(q.text)}”</blockquote>
<p class="src">${q.label ? `${q.label}. ` : ''}${esc(q.by)}, ${dots(q.week)} 측정 주.
출처: GenRank.com ${genrank('q', q.q, `질문 “${q.qText}”`)}</p>`
/** 질문 끝 한 글자가 혼자 다음 줄로 떨어지지 않게 묶는다 */
export const tidy = text => esc(text).replace(/ (\S+) (\S{1,4})$/, ' $1\u00a0$2')
export const floorChips = (floor, group) => `<div class="chips floors" role="radiogroup" aria-label="바닥">
${Object.entries(FLOORS)
	.map(([key, {name}]) => `<label><input type="radio" name="${group}" value="${key}"${
		key === floor ? ' checked' : ''}><span>${name}</span></label>`)
	.join('\n')}</div>`

/* 2. 첫 화면. #say는 찾기 전에는 근거를, 찾으면 결과를 보인다 */
export function heroHtml({o, floor, h1, one, now, today}) {
	const {t, c} = o
	const top = t.count === Math.max(...now.toys.map(x => x.count))
	const why = top && c.id === 'red'
		? `반려동물 장난감 AI 답변 ${now.all.total}편에서 색을 확인한 ${now.toys.length}종 중 가장 자주 등장한
빨간 ${t.name}입니다(${t.count}편, 강아지 질문 ${t.dogs}편).`
		: `${t.name} ${c.name}입니다. 반려동물 장난감 AI 답변 ${now.all.total}편 가운데 ${t.count}편에 나왔습니다.`
	return `<div class="wrap" id="hero">
<div class="head"><h1>${h1}</h1><p class="one">${one}</p></div>
<div class="yard"><canvas id="yard" role="application" tabindex="0"
aria-label="개 눈높이의 ${o.at}. ${josa(t.name, '가', '이')} 떨어져 있습니다."></canvas>
<span class="eyes">강아지 눈</span><p class="hint" role="status">잔디를 톡톡 두드려 찾아보세요</p>
<button type="button" class="cap" id="give" hidden>정답 보기</button>
<button type="button" class="cap" id="eye" aria-pressed="false">꾹 눌러 사람 눈 엿보기</button></div>
<div class="walk"><p>오늘 갈 바닥</p>${floorChips(floor, 'floor0')}
<div id="today-one" hidden>${today}</div></div>
<a class="btn line tocam" href="#cam">내 집 장난감 카메라로 바로 비춰 보기</a>
<div class="say" id="say" aria-live="polite"><p class="live"><b class="badge">찾는 중</b> <span id="live">아직 두드리지 않았습니다</span></p>
${factHtml(now)}
<p>지금 숨어 있는 것은 ${why}</p>
${t.quote ? quoted(t.quote) : source(now.week, genrank('e', t.genrank, t.maker))}</div>
<div id="state"></div></div>`
}
const factHtml = ({dogs}) => `<p class="big">강아지 장난감 AI 답변 <span class="nb">${dogs.total}편 중</span></p>
<ul class="fact"><li><strong>${dogs.colored}편</strong>색을 말한 답</li>
<li class="key"><strong>${dogs.sight}편</strong>개가 잘 보는 색 설명</li></ul>`

/* 3. 찾은 뒤: 숫자 둘, 바로 아래 발견 한 문장, 그다음이 누를 것 */
function duo(o, head) {
	const eye = (mine, name, n, word) => `<li${mine ? ' class="key"' : ''}>${
		tile(o.t.shape, o.floor, o.c.hex, mine ? dogHex : undefined)}
<p>${name} <span class="nb">색차</span><strong>ΔE ${n}</strong>${word}</p></li>`
	const parts = o.parts.map(p => `${p.name} 개 ${p.dog}, 사람 ${p.human}`).join(' / ')
	return `${head ? `<h3>${head}</h3>` : ''}<ul class="duo">${eye(1, '개 눈 근사', o.dog, o.word)}
${eye(0, '사람 눈', o.human, o.humanWord)}</ul>${parts && `<p class="src">색마다 ΔE: ${parts}. 큰 숫자는 넓이로 섞은 값</p>`}`
}
export const punch = (r, floor, {dogs}) => {
	const how = look(r, floor).n ? '찾은' : floor === 'wood' ? '마루에 묻힌' : '풀에 묻힌'
	return `<p class="punch">방금 ${how} ${r.c.name} — 강아지 장난감 AI 답변 ${dogs.total}편 중 색을 말한
답은 ${dogs.colored}편이었지만, 개가 잘 보는 색을 설명한 답은 <strong>${dogs.sight}편</strong>이었습니다.</p>`
}
export function resultHtml({r, first, floor, friend}, now, mine) {
	const two = first ? [first, r] : [r]
	const own = [...two].sort((a, b) => look(a, floor).dog - look(b, floor).dog)[0]
	const beat = friend && r.ms && !first
		? `<p>친구 기록은 ${friend}초. ${r.ms / 1000 < friend ? '친구보다 빨랐습니다' : '친구가 더 빨랐습니다'}.</p>` : ''
	const duos = two.map(o => duo(look(o, floor), first && `${o.c.name} <span class="nb">${score(o)}</span>`))
	const {ground} = FLOORS[floor]
	return `<p class="big">${first ? '같은 모양, 두 색의 기록' : r.ms ? score(r) : `${josa(r.c.name, '가', '이')} 여기 있었습니다`}</p>
${duos.join('\n')}
${punch(own, floor, now)}${beat}
${first ? `<p class="note">같은 모양 색상 비교입니다. 두 번째는 요령이 생기니 순서를 바꿔서도 해 보세요.${
	two.some(wild) ? ' 연타한 기록은 시간이 짧아도 견주지 마세요.' : ''}
실제 KONG 파랑 계열은 퍼피 등 별도 제품이니, 우리 개 무는 힘에 맞는 파랑·노랑 실물은
<a class="nb" href="#colors">아래 목록</a>에서 고르세요.</p>` : ''}
<div class="go"><button type="button" class="btn${first ? ' line' : ''}" data-again>${first
	? `${r.c.name}부터 순서 바꿔 다시` : `같은 모양 ${rival(r, floor).name} 던져 비교하기`}</button>
<button type="button" class="btn line" data-dare>친구에게 같은 ${ground} 도전장 보내기</button></div>
<div class="card"><input data-name maxlength="12" autocomplete="off" placeholder="강아지 이름(선택)"
aria-label="카드에 넣을 강아지 이름" value="${esc(mine.name)}">
<button type="button" class="btn line" data-card>비교 카드 보내기</button></div>
<p class="src">개 눈 색차는 사람의 적록 색각 변환식과 대표 색으로 계산한 근사입니다. 30과 50은 화면 색차를
나눈 기준일 뿐입니다. <a href="/found/">세어 본 문장</a></p>
${source(now.week, genrank('e', r.t.genrank, r.t.maker))}`
}

/* 4. 장난감 목록: 바닥, 무는 힘, 몸무게, 이름에 따라 바뀐다. 첫 HTML은 open만큼만 펼친다 */
export const kgOk = kg => kg >= 1 && kg <= 90
export const sizeFor = (t, kg) =>
	(kgOk(kg) && t.sizes?.filter(([min, max]) => kg >= min && kg <= max).at(-1)?.[2]) || ''
const badges = o => `<p class="badges"><b class="lv${o.n}">개 눈 ΔE ${o.dog}</b> <span>사람 눈 ${o.human}</span></p>`
function row(o, {kg, box}) {
	const {t, c, key} = o
	const [size, on] = [sizeFor(t, kg), box.includes(key)]
	const facts = [
		o.word, t.chew.map(k => CHEW[k]).join(', '), t.use === '던지기' && '던지기용',
		size ? `이 몸무게는 ${size} 크기` : kg > 0 && t.sizes && '이 몸무게는 크기표에 없음', `AI 답 ${t.count}편`]
	return `<li class="opt">${pair(o)}<div><h3><a href="/b/${t.id}/">${t.name}</a> ${c.name}</h3>${badges(o)}
<p class="src facts">${facts.filter(Boolean).map(s => `<span>${s}</span>`).join(' ')}</p></div>
<div class="opt-b"><button type="button" class="btn sm line" data-throw="${key}">던져 보기</button>
<button type="button" class="btn sm line" data-box="${key}">${on ? '상자에 있음' : '상자에 넣기'}</button>
<details><summary>살 때 보기</summary><p class="src"><button type="button" class="link"
data-copy="${esc([c.search, size].filter(Boolean).join(' '))}">검색어 복사</button>
<a href="${t.src}">${t.srcKind} 색 안내</a> ${genrank('e', t.genrank, `GenRank.com ${t.maker}`)}</p></details></div></li>`
}
export function rows(toys, {floor, chew = '', kg = 0, find = '', box = [], open = 0}) {
	const named = find.trim()
	const words = find.toLowerCase().replace(/[^0-9a-z가-힣]+/g, ' ').trim().split(' ')
	const told = ({t, c}) => [t.name, t.maker, t.also, c.name, c.why, c.also].join(' ').toLowerCase()
	const hit = o => !named || (words[0] && words.every(w => told(o).includes(w)))
	const list = ranked(toys.filter(t => !chew || t.chew.includes(chew)), floor).filter(hit)
	if (!list.length) return `<div class="note" data-state="empty"><strong>${named
		? `“${esc(named)}”에 맞는` : `${CHEW[chew]}에게 맞는`} 장난감이 없습니다</strong>
<p>가진 장난감이라면 <a href="/#cam">카메라로 비춰 보세요</a>.</p></div>`
	const cut = open || (named || list.length < 8 ? list.length : 5)
	const rest = list.slice(cut)
	const full = part => part.map(o => row(o, {kg, box})).join('\n')
	const brief = o => `<li><a href="/b/${o.t.id}/">${o.t.name}</a> ${o.c.name} 개 눈 ΔE ${o.dog}</li>`
	const more = open ? `<ul class="brief">${rest.map(brief).join('')}</ul>`
		: `<details><summary>덜 튀는 색 ${rest.length}개 더 보기</summary><ul class="opts">${full(rest)}</ul></details>`
	return `<ul class="opts">${full(list.slice(0, cut))}</ul>${rest.length ? more : ''}`
}
export const colorsHtml = (toys, week, floor = 'lawn') => `<section class="wrap" id="colors">
<h2><span data-floor-name>${FLOORS[floor].name}에서</span> 튀는 색 고르기</h2>
<p class="lead">그림 왼쪽이 개 눈, 오른쪽이 사람 눈. ΔE(바닥과의 색 차이)가 클수록 튑니다.</p>
${floorChips(floor, 'floor1')}
<div class="ask"><select id="chew" aria-label="무는 힘"><option value="">무는 힘 모두</option>
${Object.entries(CHEW).map(([key, name]) => `<option value="${key}">${name}</option>`).join('')}</select>
<input id="kg" type="number" inputmode="decimal" min="1" max="90" step="0.1" placeholder="몸무게 kg"
aria-label="몸무게(kg)"><input id="find" type="search" placeholder="이름, 색" aria-label="장난감 이름이나 색"></div>
<p class="src" id="kg-note" role="status"></p>
<div id="list">${rows(toys, {floor, open: 2})}</div>
${source(week)}</section>`

/* 5. 질문표: 막대는 답 전체, 짙은 칸은 색을 말한 답, 파랑은 개 눈을 설명한 답 */
export const askTable = (list, {from, week}) => `<table class="ask-table" role="table">
<caption class="src">${dots(from)}~${dots(week)} 측정 주. 막대는 전체 답 가운데 <b>색을 말한 답</b>입니다.
단단함·교체는 색과 함께 말한 답이고, 한 답이 여러 칸에 들 수 있습니다.</caption>
<thead role="rowgroup"><tr role="row">${['질문', 'AI 답', '색 언급', '개 눈 설명', '단단함', '교체']
	.map(name => `<th role="columnheader">${name}</th>`).join('')}</tr></thead>
<tbody role="rowgroup">${list.map(q => `<tr role="row"${q.sum ? ' class="sum"' : ''}>
<th role="rowheader" scope="row">${q.sum || `<a href="/q/${q.slug}/">${tidy(q.text)}</a>`}</th>
<td role="cell" data-label="AI 답" class="bar"><i><b style="width:${(q.colored / q.total) * 100}%"></b><b
class="blue" style="width:${(q.sight / q.total) * 100}%"></b></i>${q.total}편</td>
<td role="cell" data-label="색 언급">${q.colored}편</td>
<td role="cell" data-label="개 눈 설명"><b class="badge">${q.sight}편</b></td>
<td role="cell" data-label="단단함">${q.grade}편</td><td role="cell" data-label="교체">${q.wear}편</td></tr>`)
	.join('\n')}</tbody></table>`
