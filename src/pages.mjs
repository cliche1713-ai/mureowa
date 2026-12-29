// 모든 주소와 쪽마다 다른 제목, 설명, 공유 그림. 주소 하나가 index.html 하나와 og/<쪽>.png 하나가 된다
import fs from 'node:fs'
import * as R from './render.mjs'
import {FLOORS, esc, josa, ranked, tell} from './vision.mjs'

export const SITE = 'https://mureowa.kms.hertalab.com'
export const ROUTES = [
	home(), //                          /
	category(), //                      /c/products-pets-toys/
	questionList(), //                  /q/
	...R.questions.map(question), //    /q/durable-toys-dogs-chew-lot-ko/ … 질문 6개
	...R.toys.map(toy), //              /b/kong-classic/, /b/chuckit-ultra-ball/ … 장난감 6종
	...R.brands.map(brand), //          /b/kong/ … AI 답에 나온 브랜드와 제품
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
export const sitemap = (day = R.status.checked.slice(0, 10)) => {
	const url = r => `<url><loc>${SITE}${encodeURI(r.url)}</loc><lastmod>${day}</lastmod></url>`
	return `<?xml version="1.0" encoding="UTF-8"?>
<urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9">
${ROUTES.filter(r => !r.hidden).map(url).join('\n')}
</urlset>
`
}
/** 주소마다 HTML과 공유 그림을, 끝에 sitemap.xml을 쓴다. put과 drawOg는 tools/build.mjs에 있다 */
export function writeSite(put, format, drawOg) {
	const htmls = ROUTES.map(route => {
		const html = format(page(route))
		put(route.url.endsWith('/') ? `${route.url}index.html` : route.url, html)
		put(`og/${route.og.file}.png`, drawOg(route.og))
		return html
	})
	put('sitemap.xml', sitemap())
	put('robots.txt', `User-agent: *\nAllow: /\nSitemap: ${SITE}/sitemap.xml\n`)
	return htmls
}

/* 1. 쪽마다 다른 값. boot는 처음 던질 장난감 */
function home() {
	const {t, c} = R.LEAD
	return {
		url: '/',
		title: '물어 와! AI가 고른 강아지 장난감을 개의 눈으로 찾기',
		desc: tell('homeDesc', {t, c, dogs: R.dogs}),
		og: {file: 'home', t, c, line: `${t.name} ${josa(c.name, '는', '은')} 어디 있을까요`},
		boot: {toy: t.id, color: c.id},
		body: () => R.homeBody() + index() + tell('phoneLine')
	}
}
function category() {
	const [n, names] = [R.toys.length, R.brands.length]
	return {
		url: '/c/products-pets-toys/',
		name: '반려동물 장난감',
		title: `반려동물 장난감 ${n}종, 개 눈에 잘 보이는 색과 바닥별 색 차이`,
		desc: tell('categoryDesc', {total: R.all.total, n, names}),
		og: {...ranked(R.toys, 'lawn')[0], file: 'toys', line: '개 눈에 튀는 색부터'},
		boot: {},
		body: () => R.categoryBody() + index()
	}
}
function questionList() {
	const n = R.questions.length
	return {
		url: '/q/',
		name: '질문',
		title: `AI에게 물은 장난감 질문 ${n}개, 색 이야기는 몇 편`,
		desc: tell('questionListDesc', R.all),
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
		desc: tell('questionDesc', q),
		og: {file: `q-${R.hash(q.slug)}`, line: q.text.replace(/ 추천해 줘$|\?$/, '')},
		body: () => R.questionBody(q)
	}
}
function toy(t) {
	const colors = ranked([t], 'lawn')
	const [best, dull] = [colors[0], colors.at(-1)]
	const most = colors[1] ? '가장 튑니다' : '어떻게 보일까'
	return {
		url: `/b/${t.id}/`,
		name: t.name,
		title: `${t.name} 색, 개 눈에는 ${josa(best.c.name, '가', '이')} ${most}`,
		desc: tell('toyDesc', best),
		og: {...dull, file: t.id, line: `${t.name}, 개 눈에는`},
		boot: {toy: t.id, color: dull.c.id, only: t.id},
		body: () => R.toyBody(t, dull)
	}
}
function brand(e) {
	const best = ranked(R.toysOf(e.name), 'lawn')[0]
	const t = R.toys.at(-1)
	return {
		url: e.url,
		name: e.name,
		title: `${e.name}, 우리 개 바닥에서 개 눈에 튈까`,
		desc: tell('brandDesc', {e, best, total: R.all.total}),
		og: {t, c: t.colors[0], ...best, file: `n-${R.hash(e.slug)}`, line: e.name},
		boot: {},
		body: () => R.brandBody(e)
	}
}
function floor(key) {
	const {name} = FLOORS[key]
	const list = ranked(R.toys, key)
	const [best, dull] = [list[0], list.at(-1)]
	return {
		url: `/floor/${key}/`,
		name,
		title: `${name}에서 개 눈에 튀는 장난감 색`,
		desc: tell('floorDesc', {name, best, dull}),
		og: {...dull, file: `f-${key}`, floor: key, line: `${name}에서 튀는 색`},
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
		desc: tell('foundDesc', R.all),
		og: {file: 'found', floor: 'dry', line: `${total}편 중 ${sight}편`},
		body: R.foundBody
	}
}
function how() {
	return {
		url: '/how/',
		name: '방법',
		title: '개 눈에 가까운 색으로 바꾼 방법, 휴대폰 화면을 짠 까닭',
		desc: tell('howDesc'),
		og: {file: 'how', line: '개 눈에 가까운 색'},
		body: R.howBody
	}
}
function lost() {
	const t = R.toys.find(t => t.core)
	return {
		...{url: '/404.html', hidden: true, name: '없는 쪽', title: '물고 올 것이 없습니다'},
		desc: '없는 쪽입니다. 잔디밭에서 장난감을 찾아보세요.',
		og: {file: 'lost', t, c: t.colors[0], line: '여기는 풀뿐입니다'},
		body: R.lostBody
	}
}
const index = () => {
	const floors = Object.entries(FLOORS).map(([key, {name}]) => ({key, name}))
	const n = {names: R.brands.length, asked: R.questions.length, week: R.week}
	return tell('index', {toys: R.toys, brands: R.brands.slice(0, 5), floors, ...n})
}

/* 2. 쪽의 틀. design.css를 통째로 <style>에 넣는다 */
const text = file => fs.readFileSync(`src/${file}`, 'utf8')
const NAMES = ['app', 'card', 'vision', 'webcam', 'yard']
export const CODE = NAMES.map(name => [`${name}.mjs`, text(`${name}.mjs`)])
export const codeText = CODE.join('')
export const version = R.hash(codeText)
export const STYLE = text('design.css')
	.replace(/\/\*[^]*?\*\/\n?/g, '')
	.replace(/\n +/g, '\n')
	.replaceAll('?v', `?${R.hash(codeText + R.nowFile)}`)
	.trim()
const json = data => JSON.stringify(data, null, 1).replace(/\n +/g, '\n').replace(/</g, '\\u003c')
function page(route) {
	const {url, name, boot} = route
	const up = {name: '반려동물 장난감', url: '/c/products-pets-toys/'}
	const crumbs = [{name: '물어 와!', url: '/'}, ...(/^\/[bq]\/./.test(url) ? [up] : [])]
	const item = ({name, url}, i) => ({'@type': 'ListItem', position: i + 1, name, item: SITE + url})
	const ld = name
		? {'@type': 'BreadcrumbList', itemListElement: [...crumbs, {name, url}].map(item)}
		: {'@type': 'WebApplication', name: '물어 와!', url: SITE, applicationCategory: 'Lifestyle'}
	const body = route.body()
	return tell('page', {
		...{name, crumbs, body, head: seoTags(route), style: STYLE, version},
		state: boot && !body.includes('id="state"'),
		boot: boot && json({week: R.week, data: R.nowFile, ...boot}),
		ld: json({'@context': 'https://schema.org', ...ld}),
		...{week: R.week, n: R.questions.length, total: R.all.total}
	})
}
