// 발견 구역(강아지 질문 359편을 센 결과)과, 모든 쪽이 함께 쓰는 틀
import fs from 'node:fs'
import {seeded} from './scenery.mjs'
import * as R from './render.mjs'
import * as T from './site.mjs'
import {dots, esc} from './util.mjs'

const {all, dogs, week, questions, nowFile} = T
const {genrank, source} = R
const first = T.db.weeks[0]

/** AI의 말 한 문장. brief면 질문을 다시 적지 않고 원문 링크만 단다 */
export const quoted = (q, brief) => `<blockquote>“${esc(q.text)}”</blockquote>
<p class="src">${q.label ? `${q.label}. ` : ''}${esc(q.by)}, ${dots(q.week)} 측정 주.
${brief ? genrank('q', q.q, 'GenRank.com 원문') : `출처: GenRank.com ${genrank('q', q.q, `질문 “${q.qText}”`)}`}</p>`
/** 질문 끝 한 글자가 혼자 다음 줄로 떨어지지 않게 묶는다 */
export const tidy = text => esc(text).replace(/ (\S+) (\S{1,4})$/, ' $1\u00a0$2')

/* 1. 발견: 강아지 장난감 질문의 답 359편만 센다. 답 한 편이 풀 한 포기 */
export const arts = []
export function field(answers, file, alt) {
	const [r, w] = [seeded(3), 442]
	const h = Math.ceil(answers.length / 34) * 13 + 6
	const tuft = (a, i) => {
		const kind = a.colors.some(c => c.kind === 'dogsight') ? 2 : a.colors.length ? 1 : 0
		const [x, y, lean] = [(i % 34) * 13 + 4, Math.floor(i / 34) * 13 + 15, (r() * 6 - 3).toFixed(1)]
		return `<path d="M${x} ${y}q0 -6 ${lean} -11q3 5 3 11z" fill="${['#c3b77e', '#6d632d', '#174a96'][kind]}"/>`
	}
	const art = `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 ${w} ${h}">\n${answers.map(tuft).join('\n')}\n</svg>\n`
	arts.push([`art/${file}.svg`, art])
	const src = `/art/${file}.svg?${T.hash(art)}`
	return `<img class="field" src="${src}" width="${w}" height="${h}" loading="lazy" alt="${alt}">`
}
/** 질문표: 막대는 답 전체, 짙은 칸은 색을 말한 답, 파랑은 개 눈을 설명한 답 */
const askTable = (list, {from, week}) => `<table class="ask-table" role="table">
<caption class="src">${dots(from)}~${dots(week)} 측정 주. <b>진한 막대는 색을 말한 답, 파란 배지는
개 눈 색을 설명한 답</b>입니다. 단단함·교체도 색을 말한 답 안에서 셌습니다.</caption>
<thead><tr role="row">${['질문', 'AI 답', '색 언급', '개 눈 설명', '단단함', '교체']
	.map(name => `<th role="columnheader">${name}</th>`).join('')}</tr></thead>
<tbody>${list.map(q => `<tr role="row"${q.sum ? ' class="sum"' : ''}>
<th role="rowheader">${q.sum || `<a href="/q/${q.slug}/">${tidy(q.text)}</a>`}</th>
<td role="cell" class="bar"><i>${mark(q.colored, q)}${mark(q.sight, q, ' class="blue"')}</i>
<span>${q.total}편${q.sum ? '' : ` · ${genrank('q', q.slug, 'GenRank.com 원문')}`}</span></td>
<td role="cell">${q.colored}편</td>
<td role="cell"><b class="badge">${q.sight}편</b></td>
<td role="cell">${q.grade}편</td><td role="cell">${q.wear}편</td></tr>`)
	.join('\n')}</tbody></table>`
const mark = (n, {total}, blue = '') => n ? `<b${blue} style="width:${Math.round((n / total) * 100) || 1}%"></b>` : ''
export const asked = () => {
	const rows = [...questions, {sum: '반려동물 장난감 전체', ...all}]
	rows.splice(questions.filter(q => q.dogOnly).length, 0, {sum: '강아지 질문 합계', ...dogs})
	return askTable(rows, {from: first, week})
}
/** AI의 말 한 문장과, 같은 색을 제조사가 설명한 원문 */
const against = (kind, name, {maker, quote, ko, url}) =>
	`<div>${quoted({...T.quotes(kind).find(c => new RegExp(name, 'i').test(c.text)), label: ''}, 1)}
<blockquote lang="en">“${esc(quote)}”</blockquote>
<p class="src">${maker} 제조사. ${ko} <a href="${url}">원문</a></p></div>`
export const finding = () => `<section class="wrap" id="found">
<h2>강아지 장난감 AI 답변 ${dogs.total}편, 색은 ${dogs.colored}편이 말했고 개 눈은 ${dogs.sight}편</h2>
<p class="lead">색을 말한 <strong>${dogs.colored}편</strong> 가운데 ${dogs.grade}편은 단단함과, ${dogs.wear}편은
치우거나 바꾸는 일과 함께 말했습니다. 반려동물 전체 ${all.total}편으로 넓혀도 ${all.sight}편입니다.</p>
<figure>${field(T.DOGS, 'answers', `강아지 질문의 답 ${dogs.total}편`)}
<figcaption class="src">풀 한 포기가 답 한 편. 짙은 풀 ${dogs.colored - dogs.sight}포기는 색을 말한 답이고,
개가 보는 색을 설명한 파란 풀은 ${dogs.sight ? `${dogs.sight}포기입니다` : '한 포기도 없습니다'}.</figcaption></figure>
<div class="who">${against('grade', 'kong|콩', T.official.makerSays[0])}
${against('wear', 'goughnuts', T.official.makerSays[1])}</div>
${asked()}
${source(week)}</section>`

/* 2. 하위 쪽이 함께 쓰는 조각 */
export const list = (items, made) => items.map(made).join('\n')
export const table = (heads, rows, note = '') => `<table><thead><tr>${heads
	.map(h => `<th scope="col">${h}</th>`)
	.join('')}</tr></thead><tbody>${list(rows, r => `<tr>${r.map(c => `<td>${c}</td>`).join('')}</tr>`)}
</tbody></table>${note && `<p class="src gap">${note}</p>`}`
export const back = '<p class="gap"><a class="btn line" href="/">잔디에서 직접 찾아보기</a></p>'
export const part = (title, body, id = '') =>
	`<section class="wrap"${id && ` id="${id}"`}><h2>${title}</h2>${body}</section>`
export const log = (said, open = said.length) => {
	const ul = part => `<ul class="opts">${list(part, q => `<li>${quoted(q)}</li>`)}</ul>`
	const rest = said.slice(open)
	return ul(said.slice(0, open)) + (rest.length
		? `<details><summary>나머지 ${rest.length}문장 모두 보기</summary>${ul(rest)}</details>` : '')
}


/* 3. 쪽의 틀. design.css와 sections.css를 <style>에 넣는다 */
const text = file => fs.readFileSync(`src/${file}`, 'utf8')
const NAMES = ['app', 'box', 'cam', 'canvas', 'card', 'render', 'ring', 'scenery', 'shelf', 'snapshot', 'util']
export const CODE = NAMES.map(name => [`${name}.mjs`, text(`${name}.mjs`)])
export const codeText = CODE.join('')
export const version = T.hash(codeText)
export const STYLE = (text('design.css') + text('sections.css'))
	.replace(/\/\*[^]*?\*\/\n?/g, '')
	.replace(/\s*([{};,>]|: )\s*/g, (_, mark) => mark.trim())
	.replace(/;?}(?=[^}])/g, '}\n')
	.replaceAll('?v', `?${T.hash(codeText + nowFile)}`)
	.trim()
const json = data => JSON.stringify(data).replace(/</g, '\\u003c')
/** 목록에 쓰는 작은 장난감 그림. 색은 쓰는 자리의 color를 따른다 */
const SYMBOLS = `<svg hidden><symbol id="t-kong"><g transform="rotate(9)">
<path d="M-14-13H16V9H-14Z"/><ellipse cx="-13" rx="11" ry="18"/><ellipse cx="5" rx="9.5" ry="13.5"/>
<ellipse cx="19" rx="7.5" ry="9.5"/><path class="shade" d="M-24 2A11 18 0 0 0-3 8 9.5 13.5 0 0 0 13 7 7.5 9.5 0 0 0 26.5 2
Q0 7-24 2Z"/><ellipse cx="23.5" rx="1.8" ry="4" fill="#000" fill-opacity=".5"/>
<path class="shine" d="M-18-9q2-4 5-4M1-7q2-3 4-3M16-4q1-2 3-2"/></g></symbol>
<symbol id="t-ball"><circle r="19"/><path d="M-18-7Q0-1 18-8L19 3Q0 9-19 4Z" fill="var(--b,currentColor)"/>
<path class="shade" d="M-18 5A19 19 0 0 0 18 5Q0 14-18 5Z"/><path class="shine" d="M-10-12q3-3 8-3"/></symbol>
<symbol id="t-bone"><g transform="rotate(-12)"><path d="M-17-6H17V6H-17Z"/><circle cx="-18" cy="-6"
r="8"/><circle cx="-18" cy="6" r="8"/><circle cx="18" cy="-6" r="8"/><circle cx="18" cy="6" r="8"/>
<path class="shine" d="M-9-3H9"/></g></symbol>
<symbol id="t-ring"><path fill-rule="evenodd" d="M-25 0a25 18 0 1 0 50 0a25 18 0 1 0-50 0Z
M-13 0a13 8 0 1 0 26 0a13 8 0 1 0-26 0Z"/><path class="shine" d="M-18-6Q-12-12-2-13"/></symbol></svg>`
/** head는 src/pages.mjs의 seoTags가 쪽마다 다르게 만든 것 */
export function page(route, head, site) {
	const {url, name, boot} = route
	const up = {name: '반려동물 장난감', url: '/c/products-pets-toys/'}
	const crumbs = [{name: '물어 와!', url: '/'}, ...(/^\/[bq]\/./.test(url) ? [up] : [])]
	const item = ({name, url}, i) => ({'@type': 'ListItem', position: i + 1, name, item: site + url})
	const ld = name
		? {'@type': 'BreadcrumbList', itemListElement: [...crumbs, {name, url}].map(item)}
		: {'@type': 'WebApplication', name: '물어 와!', url: site, applicationCategory: 'Lifestyle'}
	const body = route.body()
	const trail = crumbs.map(c => `<a href="${c.url}">${c.name}</a> / `).join('')
	return `<!doctype html>
<html lang="ko">
<head>
<meta charset="utf-8">
<meta name="viewport" content="width=device-width,initial-scale=1,viewport-fit=cover">
${head}
<meta name="theme-color" content="#f3edd2">
<link rel="icon" href="/icon.svg">
<style>
${STYLE}
</style>
</head>
<body>
<a class="skip" href="#main">본문으로</a>
${SYMBOLS}
<header class="wrap top"><a class="mark" href="/">물어 와!</a>
<nav aria-label="메뉴"><a href="/c/products-pets-toys/">장난감</a> <a href="/q/">질문</a>
<a href="/found/">발견</a> <a href="/how/">방법</a></nav></header>
<main id="main">
${name ? `<div class="wrap crumb src">${trail}${esc(name)}</div>` : ''}
${boot && !body.includes('id="state"') ? '<div class="wrap" id="state"></div>' : ''}
${body}
</main>
<footer><div class="wrap">
<p><strong>출처: GenRank.com</strong> ${dots(week)} 측정 주까지, 한국어 질문 ${questions.length}개의 AI 답
${all.total}편. 장난감 색은 제조사와 판매처 페이지에서 확인했습니다.</p>
<p>개의 눈에 가깝다고 알려진 색으로 바꾼 근사이고, 개는 냄새와 움직임으로도 찾습니다.
AI가 부른 횟수는 품질이나 판매 순위가 아닙니다.</p>
<p>${genrank('c', 'products-pets-toys', 'GenRank.com 반려동물 장난감')} <a href="/how/">방법과 한계</a>
<a href="https://github.com/cliche1713-ai/mureowa">코드</a></p>
</div></footer>
${boot ? `<script type="application/json" id="boot">
${json({week, data: nowFile, ...boot})}</script>
<script type="module" src="/js/${version}/app.mjs"></script>` : ''}
<script type="application/ld+json">
${json({'@context': 'https://schema.org', ...ld})}</script>
</body>
</html>
`.replace(/\n{2,}/g, '\n')
}
