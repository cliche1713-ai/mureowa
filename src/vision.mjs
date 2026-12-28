// 개 눈에 가까운 색을 계산하고, 그 값을 적는 글 조각과 색 목록을 만든다. 서버와 브라우저가 함께 써서
// 첫 HTML과 고른 뒤의 화면이 같은 글을 보인다. 그림은 scene.mjs, 놀이는 app.mjs에 있다.
/* 1. 색 계산. 개는 원뿔세포가 두 가지다(약 429nm, 555nm. Neitz, Geist, Jacobs 1989).
   개의 눈을 그대로 옮긴 공개 변환식을 찾지 못해, 사람의 적록 색각 변환식을 빌린다
   (Machado, Oliveira, Fernandes 2009, 녹색형 1.0) */
const DOG = [
	[0.367322, 0.860646, -0.227968],
	[0.280085, 0.672501, 0.047413],
	[-0.01182, 0.04294, 0.968881]
]
const toLinear = v => (v <= 0.04045 ? v / 12.92 : ((v + 0.055) / 1.055) ** 2.4)
const toScreen = v => 255 * (v <= 0.0031308 ? 12.92 * v : 1.055 * v ** (1 / 2.4) - 0.055)
const LIN = Float32Array.from({length: 256}, (_, i) => toLinear(i / 255))
const GAM = Uint8ClampedArray.from({length: 4097}, (_, i) => Math.round(toScreen(i / 4096)))
const back = v => GAM[v <= 0 ? 0 : v >= 1 ? 4096 : (v * 4096 + 0.5) | 0]
const mix = ([a, b, c], x, y, z) => back(a * x + b * y + c * z)
export const rgb = hex => [1, 3, 5].map(i => parseInt(hex.slice(i, i + 2), 16))
export const hex = c => '#' + c.map(v => Math.round(v).toString(16).padStart(2, '0')).join('')
export const dogRgb = c => DOG.map(row => mix(row, ...c.map(v => LIN[Math.round(v)])))
export const dogHex = h => hex(dogRgb(rgb(h)))
/** 캔버스를 그 자리에서 개 눈 화면으로 바꾼다 */
export function toDog(x, w, h) {
	const image = x.getImageData(0, 0, w, h)
	const d = image.data
	for (let k = 0; k < d.length; k += 4) {
		const [r, g, b] = [LIN[d[k]], LIN[d[k + 1]], LIN[d[k + 2]]]
		for (let i = 0; i < 3; i++) d[k + i] = mix(DOG[i], r, g, b)
	}
	x.putImageData(image, 0, 0)
}
function lab(c) {
	const [r, g, b] = c.map(v => LIN[Math.round(v)])
	const f = t => (t > 0.008856 ? Math.cbrt(t) : 7.787 * t + 16 / 116)
	const x = f((0.4124 * r + 0.3576 * g + 0.1805 * b) / 0.95047)
	const y = f(0.2126 * r + 0.7152 * g + 0.0722 * b)
	const z = f((0.0193 * r + 0.1192 * g + 0.9505 * b) / 1.08883)
	return [116 * y - 16, 500 * (x - y), 200 * (y - z)]
}
/** CIELAB 색 차이 ΔE*ab(1976). 사람 눈 기준의 자라서 개가 느끼는 양은 아니다 */
export const deltaE = (a, b) => {
	const [p, q] = [lab(a), lab(b)]
	return Math.hypot(...p.map((v, i) => v - q[i]))
}
export const FLOORS = {
	lawn: {name: '초록 잔디', color: '#557832'},
	dry: {name: '마른 풀', color: '#967d50'},
	wood: {name: '나무 마루', color: '#aa784b'},
	dusk: {name: '저녁 공원', color: '#2f4030', dim: 0.5}
}
/** 장난감이 바닥과 얼마나 다른가. 색이 여럿이면 가장 튀는 색. 저녁에는 장난감도 어두워진다 */
export const gap = (colors, floor) => {
	const {color, dim = 1} = FLOORS[floor]
	const ground = rgb(color)
	const toy = colors.map(h => rgb(h).map(v => v * dim))
	const most = see => Math.round(Math.max(...toy.map(c => deltaE(see(c), see(ground)))))
	return {human: most(c => c), dog: most(dogRgb)}
}
/** 30 아래는 묻힘, 50 아래는 조금 튐, 그 위는 또렷하게 튐. 우리가 정한 구간이다 */
export const level = d =>
	d < 30 ? ['바닥에 묻힘', 0] : d < 50 ? ['조금 튐', 1] : ['또렷하게 튐', 2]
/** 장난감마다 색을 하나씩 펴서, 이 바닥에서 개 눈에 튀는 것부터 */
export const ranked = (toys, floor) =>
	toys.flatMap(t => t.colors.map(c => ({t, c, d: gap(c.hex, floor).dog}))).sort((a, b) => b.d - a.d)
/** 묻힌 장난감과 견줄, 모양이 같고 이 바닥에서 잘 튀는 것 */
export const loudest = (toys, like, floor) => {
	const alike = ranked(toys, floor).filter(o => o.t.shape === like.shape && o.d >= 45)
	return alike.find(o => o.c.id !== 'black') || alike[0]
}

/* 2. 함께 쓰는 글 조각: 조사, GenRank.com 주소와 출처 줄, 바닥 고르기, 두 눈의 색 견본 */
const SAFE = {'&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;'}
export const esc = s => String(s).replace(/[&<>"']/g, c => SAFE[c])
export const each = (list, one) => list.map(one).join('\n')
export const dots = week => week.replaceAll('-', '.')
/** 받침에 맞는 조사: josa('빨강', '가', '이') → 빨강이 */
export const josa = (word, open, closed) => {
	const c = word.charCodeAt(word.length - 1)
	const shut = c >= 0xac00 && c <= 0xd7a3 ? (c - 0xac00) % 28 : /(?:KONG|Chuckit!)$/.test(word)
	return word + (shut ? closed : open)
}
/** GenRank.com의 정식 주소 세 가지: 질문 q, 브랜드 e, 카테고리 c */
export const segment = s => (/^[\p{L}\p{N}._~-]+$/u.test(s) ? s : encodeURIComponent(s))
export const genrank = (kind, slug) => `https://www.genrank.com/ko-kr/${kind}/${segment(slug)}`
export const ALL_TOYS = [genrank('c', 'products-pets-toys'), '반려동물 장난감']
export const source = (week, ...links) =>
	`<p class="src">출처: GenRank.com ` +
	links.map(([url, name]) => `<a href="${url}">${esc(name)}</a>`).join(', ') +
	` <span class="nb">${dots(week)} 측정 주</span></p>`
export const toySource = (t, week) => source(week, [genrank('e', t.genrank), t.maker], ALL_TOYS)
export const quoteHtml = (t, q = t.quote) =>
	q
		? `<blockquote>“${esc(q.text)}”</blockquote>\n<p class="src">${q.by}, ${dots(q.week)} 측정 주. ` +
			`출처: GenRank.com <a href="${genrank('q', q.q)}">질문 “${esc(q.qText)}”</a>, ` +
			`<a href="${genrank('e', t.genrank)}">${esc(t.maker)}</a></p>`
		: ''
export const floorChips = (floor, group) =>
	`<div class="chips floors" role="radiogroup" aria-label="바닥">` +
	each(
		Object.entries(FLOORS),
		([key, {name}]) =>
			`<label><input type="radio" name="${group}" value="${key}"${key === floor ? ' checked' : ''}>` +
			`<span>${name}</span></label>`
	) +
	'</div>'

/** 바닥 위 장난감의 색 견본. see가 dogHex면 개 눈, 없으면 사람 눈 */
export const spot = (colors, floor, see = h => h) => {
	const {color, dim = 1} = FLOORS[floor]
	const [a, b] = colors.map(h => see(hex(rgb(h).map(v => v * dim))))
	const paint = b ? `linear-gradient(115deg,${a} 34%,${b} 34% 66%,${a} 66%)` : a
	return `<i style="background:${see(color)}"><b style="background:${paint}"></b></i>`
}
export const pair = (colors, floor) =>
	'<span class="pair" role="img" aria-label="왼쪽은 개 눈 화면, 오른쪽은 사람 눈">' +
	`${spot(colors, floor, dogHex)}${spot(colors, floor)}</span>`

/** 발견 구역의 풀밭 그림. tints의 값마다 한 포기: 0 옅은 풀, 1 짙은 풀, 2 파란 풀 */
export function grass(tints, random) {
	const [cols, step] = [34, 13]
	const blades = tints.map((tint, i) => {
		const [x, y] = [(i % cols) * step + 4, Math.floor(i / cols) * step + 15]
		const k = ((random() - 0.5) * 6).toFixed(1)
		const fill = ['#c3b77e', '#6d632d', '#174a96'][tint]
		return `<path d="M${x} ${y}q0 -6 ${k} -11q3 5 3 11z" fill="${fill}"/>`
	})
	const [w, h] = [cols * step, Math.ceil(tints.length / cols) * step + 6]
	const head = `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 ${w} ${h}">`
	return {art: `${head}\n${blades.join('\n')}\n</svg>\n`, w, h}
}

/* 3. 색 목록: 바닥, 무는 힘, 몸무게, 이름에 따라 바뀐다 */
/** 이 바닥에서 개 눈 화면의 색 차이가 큰 것부터. open이 있으면 그만큼만 펼친다(첫 HTML) */
export const CHEW = {puppy: '9개월이 안 된 강아지', mid: '보통으로 무는 개', hard: '세게 무는 개'}
export const kgOk = kg => kg >= 1 && kg <= 90
/** 제조사 크기표에서 맞는 크기. 둘에 걸치면 KONG 안내대로 큰 쪽 */
export const sizeFor = (t, kg) =>
	(kgOk(kg) && t.sizes?.filter(([min, max]) => kg >= min && kg <= max).at(-1)?.[2]) || ''
export const keyOf = ({t, c}) => `${t.id}.${c.id}`
const boxLabel = on => (on ? '상자에 있음' : '상자에 넣기')
const searchFor = ({t, c}, kg) => {
	const name = t.search.replace(/ (빨강|블루|검정|주황 파랑|Aqua Blue)$/, '')
	const own = c.id === 'orange-blue' ? '주황 파랑' : t.id === 'west-paw-hurley' ? c.why : c.name
	return [name, own, sizeFor(t, kg)].filter(Boolean).join(' ')
}
const row = (o, {floor, week, kg, box}) => {
	const {t, c} = o
	const {dog, human} = gap(c.hex, floor)
	const [word, n] = level(dog)
	const use = [t.chew.length === 1 && `${CHEW[t.chew[0]]}용`, t.use === '던지기' && '던지기용']
	const size = sizeFor(t, kg)
	const sized = size ? `이 몸무게는 ${size} 크기` : kg && t.sizes ? '이 몸무게는 크기표에 없음' : ''
	const facts = [...use, sized, `AI 답 ${t.count}편에 나옴`].filter(Boolean).join('. ')
	const button = (act, value, text, style) =>
		`<button type="button" class="${style}" data-${act}="${esc(value)}" ` +
		`aria-label="${t.name} ${c.name} ${text}">${text}</button>`
	return `<li class="opt lv${n}">${pair(c.hex, floor)}
<div><h3><a href="/b/${t.id}/">${t.name}</a> ${c.name}</h3>
<p><strong>${word}</strong> <span class="nb">개 눈 ${dog},</span> <span class="nb">사람 눈
${human}</span></p>
<p class="src">${facts}. <a class="nb" href="${genrank('e', t.genrank)}">GenRank.com ${t.maker}</a>
<span class="nb">${dots(week)} 측정 주까지.</span> <a class="nb" href="${t.src}">${t.srcKind} 색
안내</a></p></div>
<div class="opt-b">${button('throw', keyOf(o), '던져 보기', 'btn sm')}
${button('copy', searchFor(o, kg), '검색어 복사', 'link')}
${button('box', keyOf(o), boxLabel(box.includes(keyOf(o))), 'link')}</div></li>`
}
const brief = ({t, c, d}) =>
	`<li class="brief"><a href="/b/${t.id}/">${t.name}</a> ${c.name} 개 눈 ${d}</li>`
export function rows(toys, {floor, week, chew = '', kg = 0, find = '', box = [], open = 0}) {
	const words = find
		.toLowerCase()
		.replace(/[^0-9a-z가-힣]+/g, ' ')
		.trim()
		.split(' ')
	const told = ({t, c}) => [t.name, t.maker, t.also, c.name, c.why, c.also].join(' ').toLowerCase()
	const hit = o => !find.trim() || (words[0] && words.every(w => told(o).includes(w)))
	const list = ranked(
		toys.filter(t => !chew || t.chew.includes(chew)),
		floor
	).filter(hit)
	const title = find.trim() ? `“${esc(find)}”에 맞는` : `${CHEW[chew]}에게 맞는`
	if (!list.length)
		return `<div class="note" data-state="empty"><strong>${title} 장난감이 없습니다</strong>
<p>가진 장난감이라면 <a href="/#cam">카메라로 비춰 보세요</a>.</p></div>`
	const cut = open || (find.trim() || list.length < 8 ? list.length : 5)
	const full = part => each(part, o => row(o, {floor, week, kg, box}))
	const rest = list.slice(cut)
	/* 첫 HTML에는 나머지 장난감마다 한 색씩 짧게 적고, 화면이 켜지면 모두 펼친다 */
	const first = (o, i) => list.findIndex(other => other.t === o.t) === i + cut
	const more = open ? each(rest.filter(first), brief) : ''
	return `<ul class="opts">${full(list.slice(0, cut))}${more}</ul>${
		open || !rest.length
			? ''
			: `<details><summary>덜 튀는 색 ${rest.length}개 더 보기</summary>
<ul class="opts">${full(rest)}</ul></details>`
	}`
}

/** 색 고르는 구역. toys를 하나만 주면 그 장난감 쪽이 된다 */
export const colorsHtml = (toys, week, floor = 'lawn') => `<section class="wrap" id="colors">
<h2><span data-floor-name>${FLOORS[floor].name}에서</span> 튀는 색 고르기</h2>
<p class="lead">왼쪽 칸이 개 눈 화면, 오른쪽 칸이 사람 눈입니다. 숫자는 바닥과의 색 차이(ΔE)이고 클수록 튑니다.</p>
${floorChips(floor, 'floor1')}
<div class="ask">
<label>무는 힘 <select id="chew"><option value="">모두</option><option value="puppy">9개월이 안 된
강아지</option>
<option value="mid">보통으로 무는 개</option><option value="hard">세게 무는 개</option></select></label>
<label>몸무게(kg) <input id="kg" type="number" inputmode="decimal" min="1" max="90" step="0.1"
placeholder="예: 7"></label>
<label class="w">장난감 이름 <input id="find" type="search" placeholder="KONG, 링, 파랑"></label>
</div>
<p class="src" id="kg-note" role="status"></p>
<div id="list">
${rows(toys, {floor, week, open: 2})}</div>
${source(week, ALL_TOYS)}
</section>`
