// 모든 주소와 쪽마다 다른 제목, 설명, 공유 그림. 주소 하나가 dist/의 index.html 하나와 og/<쪽>.png 하나가 된다.
import {Resvg} from '@resvg/resvg-js'
import fs from 'node:fs'
import path from 'node:path'
import {esc, genrank, josa} from './app.mjs'
import * as R from './render.mjs'
import {FLOORS, gap, ogSvg, ranked} from './vision.mjs'

export const SITE = 'https://mureowa.kms.hertalab.com'
export const ROUTES = [
	home(), //                          /
	category(), //                      /c/products-pets-toys/
	questionList(), //                  /q/
	...R.questions.map(question), //    /q/durable-toys-dogs-chew-lot-ko/ … 질문 6개
	...R.toys.map(toy), //              /b/kong-classic/, /b/chuckit-ultra-ball/ … 장난감 6종
	...R.brands.map(brand), //          /b/kong/ … AI 답에 자주 나온 브랜드와 제품
	...Object.keys(FLOORS).map(floor), // /floor/lawn/, /floor/dry/, /floor/wood/, /floor/dusk/
	...[found(), how(), lost()] //      /found/, /how/, /404.html
]

/** 쪽마다 다른 <head>. url, title, desc, og는 아래 home(), question(q), toy(t) …가 저마다 정한다 */
export function seoTags({url, title, desc, og, hidden}) {
	return `<title>${esc(title)}</title>
<meta name="description" content="${esc(desc)}">
<link rel="canonical" href="${SITE}${url}">
${hidden ? '<meta name="robots" content="noindex">' : ''}
<meta property="og:title" content="${esc(title)}">
<meta property="og:description" content="${esc(desc)}">
<meta property="og:image" content="${SITE}/og/${og.file}.png">
<meta property="og:url" content="${SITE}${url}">
<meta property="og:type" content="website">
<meta name="twitter:card" content="summary_large_image">
<link rel="sitemap" type="application/xml" href="/sitemap.xml">`
}
/** 색인할 주소 모두를 sitemap.xml로 낸다 */
export const sitemap = (day = R.status.checked.slice(0, 10)) => {
	const url = r => `<url><loc>${SITE}${encodeURI(r.url)}</loc><lastmod>${day}</lastmod></url>`
	return `<?xml version="1.0" encoding="UTF-8"?>
<urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9">
${ROUTES.filter(r => !r.hidden)
	.map(url)
	.join('\n')}
</urlset>
`
}
/** put(파일, 내용)으로 주소마다 HTML과 공유 그림을, 끝에 sitemap.xml과 브라우저가 부르는 파일을 쓴다 */
export function writeSite(put, format) {
	const htmls = ROUTES.map(route => {
		const html = format(page(route))
		put(route.url.endsWith('/') ? `${route.url}index.html` : route.url, html)
		put(`og/${route.og.file}.png`, drawOg(route.og))
		return html
	})
	put('sitemap.xml', sitemap())
	put('robots.txt', `User-agent: *\nAllow: /\nSitemap: ${SITE}/sitemap.xml\n`)
	for (const [file, data] of assets()) put(file, data)
	return htmls
}

/* 1. 쪽마다 다른 값: 주소, 제목, 설명, 공유 그림, 처음 던질 장난감(boot), 본문 */
function home() {
	const {t, c} = R.LEAD
	return {
		url: '/',
		title: '물어 와! AI가 고른 강아지 장난감을 개의 눈으로 찾기',
		desc:
			`잔디를 톡 쳐서 ${t.name} ${josa(c.name, '를', '을')} 개 눈에 가까운 색으로 찾아보세요. 강아지 장난감 AI 답 ` +
			`${R.dogs.total}편 가운데 개가 잘 보는 색을 설명한 답은 ${R.dogs.sight}편이었습니다.`,
		og: {file: 'home', t, c, line: `${t.name} ${josa(c.name, '는', '은')} 어디 있을까요`},
		boot: {toy: t.id, color: c.id},
		body: R.homeBody
	}
}
function category() {
	const [n, names] = [R.toys.length, R.brands.length]
	const {t, c} = ranked(R.toys, 'lawn')[0]
	return {
		url: '/c/products-pets-toys/',
		name: '반려동물 장난감',
		title: `반려동물 장난감 ${n}종의 개 눈 색, AI가 부른 이름 ${names}개`,
		desc: `장난감 ${n}종은 개 눈에 튀는 순서로, AI 답 ${R.all.total}편에 자주 나온 이름 ${names}개는 편수 순서로 적었습니다.`,
		og: {file: 'toys', t, c, line: '개 눈에 튀는 색부터'},
		boot: {},
		body: R.categoryBody
	}
}
function questionList() {
	const {total, colored, sight} = R.all
	const n = R.questions.length
	return {
		url: '/q/',
		name: '질문',
		title: `AI에게 물은 장난감 질문 ${n}개, 색 이야기는 몇 편`,
		desc: `AI 답 ${total}편 중 색을 말한 답 ${colored}편, 개 눈 색을 설명한 답 ${sight}편. 질문마다 나눠 셌습니다.`,
		og: {file: 'questions', floor: 'dry', line: `질문 ${n}개의 색 이야기`},
		body: R.questionListBody
	}
}
function question(q) {
	const tail = q.colored ? `, 색을 말한 답 ${q.colored}편` : '에는 색 이야기가 없습니다'
	return {
		url: `/q/${q.slug}/`,
		name: q.text,
		title: `“${q.text}” AI 답 ${q.total}편${tail}`,
		desc:
			`“${q.text}”에 AI가 한 답 ${q.total}편 가운데 색을 말한 답은 ${q.colored}편, ` +
			`개가 잘 보는 색을 설명한 답은 ${q.sight}편입니다.`,
		og: {file: `q-${R.hash(q.slug)}`, line: q.text.replace(/ 추천해 줘$|\?$/, '')},
		body: () => R.questionBody(q)
	}
}
function toy(t) {
	const colors = ranked([t], 'lawn')
	const [{c: best}, {c: dull}] = [colors[0], colors.at(-1)]
	const {dog, human} = gap(best.hex, 'lawn')
	return {
		url: `/b/${t.id}/`,
		name: t.name,
		title: `${t.name} 색, 개 눈에는 ${josa(best.name, '가', '이')} ${colors[1] ? '가장 튑니다' : '어떻게 보일까'}`,
		desc:
			`${t.name} ${best.name}의 색 차이는 잔디 위에서 개 눈 화면 ${dog}, 사람 눈 ${human}입니다. ` +
			`AI 답 ${t.count}편에 나왔고, 색은 ${t.srcKind}에서 확인했습니다.`,
		og: {file: t.id, t, c: dull, line: `${t.name}, 개 눈에는`},
		boot: {toy: t.id, color: dull.id, only: t.id},
		body: () => R.toyBody(t, dull)
	}
}
function brand(e) {
	const [n, t] = [e.L.length, R.toysOf(e.name)[0] || R.toys.at(-1)]
	return {
		url: R.brandUrl(e.slug),
		name: e.name,
		title: `${e.name}: AI 답 ${n}편에 나온 이름`,
		desc: `GenRank.com이 AI 답 ${R.all.total}편 중 ${n}편에서 ${e.name} 이름을 뽑았습니다. 주마다 어떤 AI가 말했는지 적었습니다.`,
		og: {file: `n-${R.hash(e.slug)}`, t, c: t.colors[0], line: e.name},
		boot: {},
		body: () => R.brandBody(e)
	}
}
function floor(key) {
	const {name} = FLOORS[key]
	const list = ranked(R.toys, key)
	const [best, dull] = [list[0], list.at(-1)]
	const say = ({t, c, d}) => `${t.name} ${josa(c.name, '가', '이')} ${d}`
	return {
		url: `/floor/${key}/`,
		name,
		title: `${name}에서 개 눈에 튀는 장난감 색`,
		desc: `개 눈 화면에서 잰 ${name} 위 색 차이는 ${say(best)}로 가장 크고, ${say(dull)}로 가장 작습니다.`,
		og: {file: `f-${key}`, ...dull, floor: key, line: `${name}에서 튀는 색`},
		boot: {toy: dull.t.id, color: dull.c.id, floor: key},
		body: () => R.floorBody(key, dull)
	}
}
function found() {
	const {total, sight} = R.dogs
	return {
		url: '/found/',
		name: '발견',
		title: `강아지 장난감 AI 답 ${total}편, 개가 잘 보는 색 설명은 ${sight}편`,
		desc:
			`색을 말한 답 ${R.all.colored}편 가운데 ${R.all.grade}편은 단단함과, ${R.all.wear}편은 치우거나 바꾸는 일과 함께 말했습니다. ` +
			'문장마다 AI와 측정 주를 적었습니다.',
		og: {file: 'found', floor: 'dry', line: `${total}편 중 ${sight}편`},
		body: R.foundBody
	}
}
function how() {
	return {
		url: '/how/',
		name: '방법',
		title: '개 눈에 가까운 색으로 바꾼 방법과 한계',
		desc: '개는 빨강과 초록을 가르기 어렵다고 알려져 있습니다. 사람의 적록 색각 변환식을 빌린 근사입니다.',
		og: {file: 'how', line: '개 눈에 가까운 색'},
		body: R.howBody
	}
}
function lost() {
	const t = R.toys.find(t => t.core)
	return {
		url: '/404.html',
		hidden: true,
		name: '없는 쪽',
		title: '물고 올 것이 없습니다',
		desc: '없는 쪽입니다. 잔디밭에서 장난감을 찾아보세요.',
		og: {file: 'lost', t, c: t.colors[0], line: '여기는 풀뿐입니다'},
		body: R.lostBody
	}
}

/* 2. 쪽의 틀. style.css를 통째로 <style>에 넣어, 첫 HTML 하나로 화면이 다 그려진다 */
const text = file => fs.readFileSync(file, 'utf8')
const CODE = ['app.mjs', 'vision.mjs'].map(file => [file, text(`src/${file}`)])
export const codeText = CODE.map(([, code]) => code).join('')
const version = R.hash(codeText)
/** 주석만 뺀다. 선택자, 폭마다 바뀌는 규칙, 색, 여백, 글꼴은 모두 남는다 */
export const STYLE = text('src/style.css')
	.replace(/\/\*[\s\S]*?\*\/\n?/g, '')
	.replaceAll('?v', `?${R.hash(codeText + R.nowFile)}`)
	.trim()
const json = data => JSON.stringify(data, null, 1).replace(/\n +/g, '\n').replace(/</g, '\\u003c')
function page(route) {
	const {url, name, boot} = route
	const up = /^\/(b|q)\/./.test(url) ? [['반려동물 장난감', '/c/products-pets-toys/']] : []
	const trail = [['물어 와!', '/'], ...up, ...(name ? [[name, url]] : [])]
	const item = ([name, url], i) => ({'@type': 'ListItem', position: i + 1, name, item: SITE + url})
	const app = {
		'@type': 'WebApplication',
		name: '물어 와!',
		url: SITE,
		applicationCategory: 'Lifestyle'
	}
	const crumbs = {'@type': 'BreadcrumbList', itemListElement: trail.map(item)}
	const crumb = trail.slice(0, -1).map(([name, url]) => `<a href="${url}">${name}</a> / `)
	const body = route.body()
	return `<!doctype html>
<html lang="ko">
<head>
<meta charset="utf-8">
<meta name="viewport" content="width=device-width,initial-scale=1,viewport-fit=cover">
${seoTags(route)}
<meta name="theme-color" content="#f3edd2">
<link rel="icon" href="/icon.svg" type="image/svg+xml">
<style>
${STYLE}
</style>
</head>
<body>
<a class="skip" href="#main">본문으로</a>
<header class="wrap top"><a class="mark" href="/">물어 와!</a>
<nav aria-label="메뉴"><a href="/c/products-pets-toys/">장난감</a> <a href="/q/">질문</a>
<a href="/found/">발견</a> <a href="/how/">방법</a></nav></header>
<main id="main">
${name ? `<div class="wrap crumb src">${crumb.join('')}${esc(name)}</div>` : ''}
${boot && !body.includes('id="state"') ? '<div class="wrap" id="state"></div>' : ''}
${body}
</main>
<footer><div class="wrap">
<p><strong>출처: GenRank.com</strong> ${R.WEEK} 측정 주까지, 한국어 질문 ${R.questions.length}개의 AI 답
${R.all.total}편. 장난감 색은 제조사와 판매처 페이지에서 확인했습니다.</p>
<p>개의 눈에 가깝다고 알려진 색으로 바꾼 근사이고, 개는 냄새와 움직임으로도 찾습니다. AI가 부른 횟수는 품질이나 판매 순위가 아닙니다.</p>
<p><a href="${genrank('c', 'products-pets-toys')}">GenRank.com 반려동물 장난감</a> <a href="/how/">방법과
한계</a> <a href="${R.REPO}">코드</a></p>
</div></footer>
${
	boot
		? `<script type="application/json" id="boot">
${json({week: R.week, data: R.nowFile, ...boot})}</script>
<script type="module" src="/app.mjs?${version}"></script>`
		: ''
}
<script type="application/ld+json">
${json({'@context': 'https://schema.org', ...(name ? crumbs : app)})}</script>
</body>
</html>`
}

/* 3. 공유 그림과 딸린 파일 */
function drawOg({t = R.LEAD.t, c = R.LEAD.c, floor, line}) {
	const words = line.length > 22 ? `${line.slice(0, 21).replace(/\s\S*$/, '')}…` : line
	const note = `물어 와!  출처: GenRank.com ${R.WEEK} 측정 주`
	const svg = ogSvg({toy: {shape: t.shape, colors: c.hex}, floor, line: esc(words), note})
	const cached = `node_modules/.cache/og/${R.hash(svg)}.png`
	if (!fs.existsSync(cached)) {
		const fontFiles = ['Jua', 'LawnKorSansKR'].map(name => `assets/fonts/${name}-Regular.ttf`)
		const font = {fontFiles, loadSystemFonts: false}
		fs.mkdirSync(path.dirname(cached), {recursive: true})
		fs.writeFileSync(cached, new Resvg(svg, {font}).render().asPng())
	}
	return fs.readFileSync(cached)
}
const assets = () => [
	...CODE.map(([file, code]) => [
		file,
		code.replaceAll("'./vision.mjs'", `'./vision.mjs?${version}'`)
	]),
	['style.css', STYLE],
	['icon.svg', text('assets/icon.svg')],
	[R.nowFile, JSON.stringify(R.now)],
	...['status', 'genrank_toys', 'official_toys'].map(f => [
		`data/${f}.json`,
		text(`data/${f}.json`)
	]),
	...R.arts,
	...fs.readdirSync('docs/phone').map(f => [`phone/${f}`, fs.readFileSync(`docs/phone/${f}`)])
]
