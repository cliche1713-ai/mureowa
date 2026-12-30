// 공개 주소 전부(첫 쪽, 질문, 장난감, 브랜드, 바닥, 방법)와 쪽마다 다른 제목, 설명, 공유 그림. 주소 하나가 dist/<주소>/index.html 하나와
// dist/og/<쪽>.png 하나가 된다. 본문은 src/story.mjs
import fs from 'node:fs'
import path from 'node:path'
import {drawOg} from '../tools/raster.mjs'
import {FLOORS, ranked} from './cam.mjs'
import {dots, esc, genrank, josa} from './links.mjs'
import {LEAD, STYLE, all, brands, dogs, hash, nowFile, questions, status, toys, toysOf, version,
	week} from './site.mjs'
import * as B from './story.mjs'

export const SITE = 'https://mureowa.kms.hertalab.com'
export const ROUTES = [
	home(), //                      /
	category(), //                  /c/products-pets-toys/
	questionList(), //              /q/
	...questions.map(question), //  /q/durable-toys-dogs-chew-lot-ko/ … 질문마다 한 쪽
	...toys.map(toy), //            /b/kong-classic/, /b/chuckit-ultra-ball/ … 장난감마다 한 쪽
	...brands.map(brand), //        /b/kong/ … AI 답에 나온 브랜드와 제품마다 한 쪽
	...Object.keys(FLOORS).map(floor), // /floor/lawn/, /floor/dry/, /floor/wood/, /floor/dusk/
	...[found(), how(), lost()] //  /found/, /how/, /404.html
]

/* 1. 쪽마다 다른 <head>. url, title, desc, og는 아래 3의 home(), question(q), toy(t) …가 저마다 정한다 */
export function seoTags({url, title, desc, og, hidden}) {
	return `<title>${esc(title)}</title>
<meta name="description" content="${esc(desc)}">
<link rel="canonical" href="${SITE}${url}">
<link rel="sitemap" type="application/xml" href="/sitemap.xml">
${hidden ? '<meta name="robots" content="noindex">' : ''}
<meta property="og:title" content="${esc(title)}">
<meta property="og:description" content="${esc(desc)}">
<meta property="og:image" content="${SITE}/og/${og.file}.png">
<meta property="og:url" content="${SITE}${url}">
<meta property="og:type" content="website">
<meta name="twitter:card" content="summary_large_image">`
}

/* 2. 파일 쓰기: 주소마다 HTML과 공유 그림 하나씩, 끝에 sitemap.xml과 robots.txt */
export function writeSite(outDir) {
	const write = (file, data) => {
		const target = path.join(outDir, file)
		fs.mkdirSync(path.dirname(target), {recursive: true})
		fs.writeFileSync(target, data)
	}
	const htmls = ROUTES.map(route => {
		const {url, og} = route
		const html = pageHtml(route)
		write(url.endsWith('/') ? `${url}index.html` : url, html)
		write(`og/${og.file}.png`, drawOg(og))
		return html
	})
	write('sitemap.xml', sitemap())
	write('robots.txt', `User-agent: *\nAllow: /\nSitemap: ${SITE}/sitemap.xml\n`)
	return {htmls, write}
}
export const sitemap = (day = status.checked.slice(0, 10)) => {
	const url = r => `<url><loc>${SITE}${encodeURI(r.url)}</loc><lastmod>${day}</lastmod></url>`
	return `<?xml version="1.0" encoding="UTF-8"?>
<urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9">
${ROUTES.filter(r => !r.hidden).map(url).join('\n')}
</urlset>
`
}

/* 3. 쪽마다 다른 제목, 설명, 공유 그림(og). boot는 처음 던질 장난감 */
export function home(lead = LEAD) {
	const {t, c, n} = lead // n이 0이면 개 눈에 바닥과 섞이는 색
	return {
		url: '/',
		title: '물어 와! AI가 고른 강아지 장난감을 개의 눈으로 찾기',
		desc: `${n ? '풀숲에 숨은' : '풀에 묻힌'} ${t.name} ${josa(c.name, '를', '을')} 개 눈에 가까운 색으로 찾아보세요.
강아지 장난감 AI 답변 ${dogs.total}편 중 색을 말한 답 ${dogs.colored}편, 개가 잘 보는 색을 설명한 답 ${dogs.sight}편.`,
		og: {file: 'home', t, c, line: n ? `같은 ${c.name}, 두 눈에는 얼마나 다를까요?`
			: `같은 ${c.name}인데, 왜 왼쪽에서는 풀에 묻힐까요?`},
		boot: {toy: t.id, color: c.id},
		body: () => B.homeBody(lead) + B.index()
	}
}
function category() {
	const [best] = ranked(toys, 'lawn')
	return {
		url: '/c/products-pets-toys/',
		name: '반려동물 장난감',
		title: `반려동물 장난감 ${toys.length}종, 개 눈에 잘 보이는 색과 바닥별 색 차이`,
		desc: `초록 잔디, 마른 풀, 나무 마루, 저녁 공원에서 개 눈에 튀는 색 순서. AI 답 ${all.total}편에 나온
장난감 ${toys.length}종과 이름 ${brands.length}개입니다.`,
		og: {...best, file: 'toys', line: '개 눈에 튀는 색부터'},
		boot: {},
		body: () => B.categoryBody() + B.index()
	}
}
function question(q) {
	const tail = q.colored ? `, 색을 말한 답 ${q.colored}편` : '에는 색 이야기가 없습니다'
	return {
		url: `/q/${q.slug}/`,
		name: q.text,
		title: `“${q.text}” AI 답 ${q.total}편${tail}`,
		desc: `“${q.text}”에 AI가 한 답 ${q.total}편 가운데 색을 말한 답은 ${q.colored}편, 개가 잘 보는 색을
설명한 답은 ${q.sight}편입니다.`,
		og: {file: `q-${hash(q.slug)}`, line: q.text.replace(/ 추천해 줘$|\?$/, '')},
		body: () => B.questionBody(q)
	}
}
function toy(t) {
	const colors = ranked([t], 'lawn')
	const [best, dull] = [colors[0], colors.at(-1)]
	return {
		url: `/b/${t.id}/`,
		name: t.name,
		title: `${t.name} 색, 개 눈에는 ${josa(best.c.name, '가', '이')} ${
			colors[1] ? '가장 튑니다' : '어떻게 보일까'}`,
		desc: `${t.name} ${best.c.name}의 색 차이는 잔디 위에서 개 눈 화면 ${best.dog}, 사람 눈 ${best.human}입니다.
AI 답 ${t.count}편에 나왔고, 색은 ${t.srcKind}에서 확인했습니다.`,
		og: {...dull, file: t.id, line: `${t.name}, 개 눈에는`},
		boot: {toy: t.id, color: dull.c.id, only: t.id},
		body: () => B.toyBody(t, dull)
	}
}
export function questionList() {
	const n = questions.length
	return {
		url: '/q/',
		name: '질문',
		title: `AI에게 물은 장난감 질문 ${n}개, 색 이야기는 몇 편`,
		desc: `강아지 질문의 AI 답 ${dogs.total}편 중 색을 말한 답 ${dogs.colored}편, 개 눈 색을 설명한 답
${dogs.sight}편. 질문마다 나눠 셌습니다.`,
		og: {file: 'questions', floor: 'dry', line: `질문 ${n}개의 색 이야기`},
		body: B.questionListBody
	}
}
export function brand(e) {
	const best = ranked(toysOf(e.name), 'lawn')[0]
	const said = best
		? `${best.t.name} ${josa(best.c.name, '는', '은')} 초록 잔디에서 개 눈 색 차이가 ${best.dog}입니다.`
		: '색을 아직 확인하지 못해, 우리 집 바닥에서 카메라로 비춰 보게 했습니다.'
	return {
		url: e.url,
		name: e.name,
		title: `${e.name}, 우리 개 바닥에서 개 눈에 튈까`,
		desc: `${e.name}. ${said} GenRank.com이 이 이름을 뽑은 AI 답은 ${all.total}편 중 ${e.n}편입니다.`,
		og: {
			...(best || {noColor: true, count: `AI 답 ${all.total}편 중 ${e.n}편`}),
			...{file: `n-${hash(e.slug)}`, line: e.name}
		},
		boot: {},
		body: () => B.brandBody(e)
	}
}
export function floor(key) {
	const {name} = FLOORS[key]
	const list = ranked(toys, key)
	const [best, dull] = [list[0], list.at(-1)]
	return {
		url: `/floor/${key}/`,
		name,
		title: `${name}에서 개 눈에 튀는 장난감 색`,
		desc: `개 눈 화면에서 잰 ${name} 위 색 차이는 ${best.t.name} ${josa(best.c.name, '가', '이')} ${best.dog}로
가장 크고, ${dull.t.name} ${josa(dull.c.name, '가', '이')} ${dull.dog}로 가장 작습니다.`,
		og: {...dull, file: `f-${key}`, floor: key, line: `${name}에서 튀는 색`},
		boot: {toy: dull.t.id, color: dull.c.id, floor: key},
		body: () => B.floorBody(key, dull)
	}
}
export function found() {
	return {
		url: '/found/',
		name: '발견',
		title: `강아지 장난감 AI 답 ${dogs.total}편, 개가 잘 보는 색 설명은 ${dogs.sight}편`,
		desc: `색을 말한 강아지 답 ${dogs.colored}편 가운데 ${dogs.grade}편은 단단함과, ${dogs.wear}편은 치우거나
바꾸는 일과 함께 말했습니다. 문장마다 AI와 측정 주를 적었습니다.`,
		og: {file: 'found', floor: 'dry', line: `${dogs.total}편 중 ${dogs.sight}편`},
		body: B.foundBody
	}
}
export function how() {
	return {
		url: '/how/',
		name: '방법',
		title: '개 눈에 가까운 색으로 바꾼 방법, 휴대폰 화면을 짠 까닭',
		desc: `휴대폰 폭 320px부터 한 화면에 담은 배치와 잰 값, 안 될 때의 안내. 개 눈 색은 사람의 적록 색각
변환식을 빌린 근사입니다.`,
		og: {file: 'how', line: '개 눈에 가까운 색'},
		body: B.howBody
	}
}
export function lost() {
	const t = toys.find(t => t.core)
	return {
		...{url: '/404.html', hidden: true, name: '없는 쪽', title: '물고 올 것이 없습니다'},
		desc: '없는 쪽입니다. 잔디밭에서 장난감을 찾아보세요.',
		og: {file: 'lost', t, c: t.colors[0], line: '여기는 풀뿐입니다'},
		body: B.lostBody
	}
}

/* 4. 쪽의 틀: seoTags와 스타일 전체, 본문이 첫 HTML에 들어 있다 */
const json = data => JSON.stringify(data).replace(/</g, '\\u003c')
/** 목록에 쓰는 작은 장난감 그림. 색은 쓰는 자리의 color를 따른다 */
const SYMBOLS = fs.readFileSync('web/assets/toys.svg', 'utf8').trim()
export function pageHtml(route, css = STYLE) {
	const {url, name, boot} = route
	const up = {name: '반려동물 장난감', url: '/c/products-pets-toys/'}
	const crumbs = [{name: '물어 와!', url: '/'}, ...(/^\/[bq]\/./.test(url) ? [up] : [])]
	const item = ({name, url}, i) => ({'@type': 'ListItem', position: i + 1, name, item: SITE + url})
	const ld = name
		? {'@type': 'BreadcrumbList', itemListElement: [...crumbs, {name, url}].map(item)}
		: {'@type': 'WebApplication', name: '물어 와!', url: SITE, applicationCategory: 'Lifestyle'}
	const body = route.body()
	const trail = crumbs.map(c => `<a href="${c.url}">${c.name}</a> / `).join('')
	return `<!doctype html>
<html lang="ko">
<head>
<meta charset="utf-8">
<meta name="viewport" content="width=device-width,initial-scale=1,viewport-fit=cover">
${seoTags(route)}
<meta name="theme-color" content="#f3edd2">
<link rel="icon" href="/icon.svg">
<style>
${css}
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
