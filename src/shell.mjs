// 모든 쪽이 함께 쓰는 틀: 첫 HTML에 넣는 스타일, 브라우저 모듈, 머리와 끝, 주소 색인
import fs from 'node:fs'
import {FLOORS} from './cam.mjs'
import {dots, esc, introHtml, josa, source} from './links.mjs'
import {hintOf} from './render.mjs'
import {floorChips} from './rows.mjs'
import {all, brands, hash, nowFile, questions, toys, week} from './site.mjs'

/* 1. 첫 HTML에 넣는 스타일과, 판마다 다른 폴더(/js/<version>/)에 두는 브라우저 모듈 */
const text = file => fs.readFileSync(file, 'utf8')
const NAMES = ['app', 'cam', 'canvas', 'links', 'render', 'ring', 'rows', 'screen', 'share',
	'strokes', 'studio', 'toybox', 'week', 'yard']
export const CODE = NAMES.map(name => [`${name}.mjs`, text(`src/${name}.mjs`)])
export const codeText = CODE.join('')
export const version = hash(codeText)
/** 첫 HTML에 넣을 때만 빈칸을 줄인다. 따옴표와 calc() 안의 빈칸은 뜻이 있어 그대로 둔다 */
export const squeeze = css => css.replace(/\/\*[^]*?\*\//g, '')
	.split(/("[^"]*"|calc\((?:[^()]|\([^()]*\))*\))/)
	.map((s, i) => i % 2 ? s : s.replace(/\s+/g, ' ').replace(/ ?([{};,>+~/]) ?/g, '$1')
		.replace(/: /g, ':').replace(/;}/g, '}'))
	.join('').trim()
export const STYLE = squeeze(text('src/design.css') + text('src/sections.css'))
	.replaceAll('?v', `?${hash(codeText + nowFile)}`)

/* 2. 쪽의 머리와 끝. 카테고리와 브랜드 쪽은 풀밭이 없어 안내 자리(#state)를 따로 둔다 */
export const top = `<a class="skip" href="#main">본문으로</a>
<header class="wrap top"><a class="mark" href="/">물어 와!</a>
<nav aria-label="메뉴"><a href="/c/products-pets-toys/">장난감</a> <a href="/q/">질문</a>
<a href="/found/">발견</a> <a href="/how/">방법</a></nav></header>`
const trail = ({url}) => [{name: '물어 와!', url: '/'},
	...(/^\/[bq]\/./.test(url) ? [{name: '반려동물 장난감', url: '/c/products-pets-toys/'}] : [])]
export const crumb = route => {
	const up = trail(route).map(c => `<a href="${c.url}">${c.name}</a> / `).join('')
	return (route.name ? `<div class="wrap crumb src">${up}${esc(route.name)}</div>` : '') +
		(route.boot && !route.boot.toy ? '<div class="wrap" id="state"></div>' : '')
}
const json = (type, data) => `<script type="application/${type}>
${JSON.stringify(data).replace(/</g, '\\u003c')}</script>`
export const foot = ({url, name, boot}, site) => {
	const item = ({name, url}, i) => ({'@type': 'ListItem', position: i + 1, name, item: site + url})
	const ld = name
		? {'@type': 'BreadcrumbList', itemListElement: [...trail({url}), {name, url}].map(item)}
		: {'@type': 'WebApplication', name: '물어 와!', url: site, applicationCategory: 'Lifestyle'}
	return `<footer><div class="wrap">
<p><a href="https://www.genrank.com/ko-kr/c/products-pets-toys"><strong>출처: GenRank.com</strong></a>
${dots(week)} 측정 주까지, 한국어 질문 ${questions.length}개의 AI 답
${all.total}편. 장난감 색은 제조사·판매처에서 확인했습니다.</p>
<p>개 눈 색은 근사이고, 개는 냄새와 움직임으로도 찾습니다. 편수는 품질이나 판매 순위가 아닙니다.</p>
<p><a href="/how/">방법과 한계</a>
<a href="https://github.com/cliche1713-ai/mureowa">코드</a></p>
</div></footer>
${boot ? `${json('json" id="boot"', {week, data: nowFile, ...boot})}
<script type="module" src="/js/${version}/app.mjs"></script>` : ''}
${json('ld+json"', {'@context': 'https://schema.org', ...ld})}`
}
/* 3. 색인(#index): 장난감, 브랜드, 바닥, 질문의 주소 */
const links = list => `<ul>${list.map(([url, name]) => `<li><a href="${url}">${
	name}</a></li>`).join('')}</ul>`
export const index = () => `<section class="wrap" id="index"><h2>장난감과 바닥마다 보기</h2><div
class="idx">
<div><h3>장난감</h3>${links(toys.map(t => [`/b/${t.id}/`, t.name]))}</div>
<div><h3>브랜드</h3>${links(brands.slice(0, 5).map(e => [e.url, esc(e.name)]))}</div>
<div><h3>바닥과 질문</h3>${links([...Object.entries(FLOORS).map(([key, f]) => [`/floor/${
	key}/`, f.name]),
	['/q/', `질문 ${questions.length}개`]])}</div></div>${source(week)}</section>`
/* 4. 풀밭과 카메라 구역. 카메라의 누르고 미는 것은 브라우저가 채운다 */
export function heroHtml({o, floor, h1, one, now}) {
	return `<div class="wrap" id="hero">
<div class="head"><h1>${h1}</h1><p class="one">${one}</p></div>
<div class="yard"><canvas id="yard" role="application" tabindex="0"
aria-label="개 눈높이의 ${o.at}. ${josa(o.t.name, '가', '이')} 떨어져 있습니다."></canvas>
<span class="eyes">강아지 눈</span><p class="hint" role="status">${hintOf(floor)}</p>
<button class="cap" id="give" hidden>정답 보기</button>
<button class="cap" id="eye" aria-pressed="false">꾹 눌러 사람 눈 엿보기</button></div>
<div class="walk"><p>오늘 갈 바닥</p>${floorChips(floor, 'floor0')}
<div id="today-one" hidden></div></div>
<div class="say" id="say" aria-live="polite">${introHtml(o, now)}</div>
<a class="btn line tocam" href="#cam">집 장난감 카메라로 비춰 보기</a>
<div id="state"></div></div>`
}
export const cameraHtml = () => `<section class="wrap" id="cam">
<h2>우리 집 장난감 비춰 보기</h2>
<p class="lead">네모 안을 장난감으로 채우세요. 사진은 휴대폰 안에서만 바꾸고 보내지 않습니다.</p>
<div class="two"></div></section>`
/* 5. HTML 한 장. head는 src/pages.mjs의 seoTags()가 쪽마다 따로 적는다 */
export function frame(route, head, site) {
	return `<!doctype html>
<html lang="ko">
<head>
<meta charset="utf-8">
<meta name="viewport" content="width=device-width,initial-scale=1,viewport-fit=cover">
${head}
<meta name="theme-color" content="#f3edd2">
<link rel="icon" href="/icon.svg">
<style>${STYLE}</style>
</head>
<body>
${top}
<main id="main">${crumb(route)}${route.body()}</main>
${foot(route, site)}
</body>
</html>
`.replace(/\n{2,}/g, '\n')
}
