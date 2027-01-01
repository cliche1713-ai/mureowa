// 공개 주소 전부와, 쪽마다 다른 제목·설명·공유 그림. 주소마다 HTML 하나와 og/<쪽>.png 하나를 쓴다.
// 겹치거나 빠진 것은 빌드가 끝날 때 tools/check.mjs가 찾는다
import fs from 'node:fs'
import path from 'node:path'
import {drawOg} from '../tools/raster.mjs'
import {esc, josa} from './links.mjs'
import {STYLE, crumb, foot, index, top} from './shell.mjs'
import {LEAD, all, brands, dogs, hash, questions, status, toys, toysOf} from './site.mjs'
import * as B from './story.mjs'
import {FLOORS, ranked} from './vision.mjs'

export const SITE = 'https://mureowa.kms.hertalab.com'
export const ROUTES = [
	home(), // /
	category(), // /c/products-pets-toys/
	questionList(), // /q/
	...questions.map(question), // /q/durable-toys-dogs-chew-lot-ko/ …
	...toys.map(toy), // /b/kong-classic/ … 장난감마다
	...brands.map(brand), // /b/kong/ … AI 답 5편 이상의 이름마다
	...Object.keys(FLOORS).map(floor), // /floor/lawn/, /floor/dry/, /floor/wood/, /floor/dusk/
	...[found(), how(), lost()] // /found/, /how/, /404.html
]

/* 1. 쪽마다 다른 <head>. 값은 아래 question(q), toy(t) …가 저마다 정한다 */
export function seoTags({url, title, desc, og, hidden}) {
	return `<title>${esc(title)}</title>
<meta name="description" content="${esc(desc)}">
<link rel="canonical" href="${SITE}${url}">
<link rel="sitemap" type="application/xml" href="/sitemap.xml">
${hidden ? '<meta name="robots" content="noindex">' : ''}
<meta property="og:title" content="${esc(title)}">
<meta property="og:description" content="${esc(desc)}">
<meta property="og:image" content="${SITE}/og/${og.file}.png">
<meta property="og:image:width" content="1200">
<meta property="og:image:height" content="630">
<meta property="og:image:alt" content="${esc(og.line)}">
<meta property="og:url" content="${SITE}${url}">
<meta property="og:type" content="website">
<meta name="twitter:card" content="summary_large_image">`
}

/* 2. 파일 쓰기 */
export function writeSite(outDir) {
	const write = (file, data) => {
		const target = path.join(outDir, file)
		fs.mkdirSync(path.dirname(target), {recursive: true})
		fs.writeFileSync(target, data)
	}
	const htmls = ROUTES.map(route => {
		const {url, og} = route
		const html = pageHtml(route)
		write(url.replace(/\/$/, '/index.html'), html)
		write(`og/${og.file}.png`, drawOg(og))
		return html
	})
	const urls = ROUTES.filter(r => !r.hidden).map(({url}) =>
		`<url><loc>${SITE + encodeURI(url)}</loc><lastmod>${status.checked.slice(0, 10)}</lastmod></url>`)
	write('sitemap.xml', `<?xml version="1.0" encoding="UTF-8"?>
<urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9">\n${urls.join('\n')}\n</urlset>\n`)
	write('robots.txt', `User-agent: *\nAllow: /\nSitemap: ${SITE}/sitemap.xml\n`)
	return {htmls, write}
}

/* 3. 쪽마다의 제목, 설명, 공유 그림. boot는 처음 던질 것 */
export function home(lead = LEAD) {
	const {t, c, n} = lead // n 0은 바닥에 묻힘
	return {
		url: '/',
		title: '물어 와! AI가 고른 강아지 장난감을 개의 눈으로 찾기',
		desc: `풀숲에 숨은 ${t.name} ${josa(c.name, '를', '을')} 개 눈에 가까운 색으로 찾아보세요.
강아지 장난감 AI 답변 ${dogs.total}편 중 개가 잘 보는 색을 설명한 답은 ${dogs.sight}편.`,
		og: {file: 'home', t, c, line: n ? `같은 ${c.name}, 두 눈에는 얼마나 다를까요?`
			: `같은 ${c.name}인데, 왜 왼쪽에서는 풀에 묻힐까요?`},
		boot: {toy: t.id, color: c.id},
		body: () => B.homeBody(lead) + index()
	}
}
function category() {
	return {
		url: '/c/products-pets-toys/',
		name: '반려동물 장난감',
		title: `반려동물 장난감 ${toys.length}종, 개 눈에 잘 보이는 색과 바닥별 색 차이`,
		desc: `개 눈에 튀는 색 순서와, AI 답 ${all.total}편에 나온 브랜드와 제품 ${brands.length}개.`,
		og: {...ranked(toys, 'lawn')[0], file: 'toys', line: '개 눈에 튀는 색부터'},
		boot: {},
		body: () => B.categoryBody() + index()
	}
}
function question(q) {
	return {
		url: `/q/${q.slug}/`,
		name: q.text,
		title: `“${q.text}” AI 답 ${q.total}편, 색을 말한 답 ${q.colored}편`,
		desc: `“${q.text}”의 AI 답 ${q.total}편 중 개가 잘 보는 색을 설명한 답은 ${q.sight}편.`,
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
		desc: `${t.name} ${best.c.name}의 색 차이는 잔디 위에서 개 눈 화면 ${best.dog}, 사람 눈 ${best.human}.
AI 답 ${t.count}편에 나왔습니다.`,
		og: {...dull, file: t.id, line: `${t.name}, 개 눈에는`},
		boot: {toy: t.id, color: dull.c.id, only: t.id},
		body: () => B.toyBody(t, dull)
	}
}
function questionList() {
	const n = questions.length
	return {
		url: '/q/',
		name: '질문',
		title: `AI에게 물은 장난감 질문 ${n}개, 색 이야기는 몇 편`,
		desc: `강아지 질문의 AI 답 ${dogs.total}편 중 색을 말한 답 ${dogs.colored}편. 질문마다 나눠 셌습니다.`,
		og: {file: 'questions', floor: 'dry', line: `질문 ${n}개의 색 이야기`},
		body: B.questionListBody
	}
}
export function brand(e) {
	const [best] = ranked(toysOf(e.name), 'lawn')
	const count = `AI 답 ${all.total}편 중 ${e.n}편`
	const twin = brands.some(b => b.name === e.name && b.slug !== e.slug)
	return {
		url: e.url,
		name: e.name,
		title: `${twin ? `${e.name}(${e.slug})` : e.name}, 우리 개 바닥에서 개 눈에 튈까`,
		desc: `${twin ? `${e.name}(${e.slug})` : e.name}: ${count}에 나왔습니다. ${best
			? `${best.t.name} ${best.c.name}의 색 차이는 잔디에서 개 눈 ${best.dog}.`
			: '색은 아직 몰라, 카메라로 비춰 봅니다.'}`,
		og: {...(best || {noColor: true, count}), file: `n-${hash(e.slug)}`, line: e.name},
		boot: {},
		body: () => B.brandBody(e)
	}
}
function floor(key) {
	const {name} = FLOORS[key]
	const list = ranked(toys, key)
	const [best, dull] = [list[0], list.at(-1)]
	return {
		url: `/floor/${key}/`,
		name,
		title: `${name}에서 개 눈에 튀는 장난감 색`,
		desc: `개 눈 화면에서 잰 ${name} 위 색 차이는 ${best.t.name} ${josa(best.c.name, '가', '이')} ${
			best.dog}로 가장 크고, ${dull.t.name} ${josa(dull.c.name, '가', '이')} ${dull.dog}로 가장 작습니다.`,
		og: {...dull, file: `f-${key}`, floor: key, line: `${name}에서 튀는 색`},
		boot: {toy: dull.t.id, color: dull.c.id, floor: key},
		body: () => B.floorBody(key, dull)
	}
}
function found() {
	return {
		url: '/found/',
		name: '발견',
		title: `강아지 장난감 AI 답 ${dogs.total}편, 개가 잘 보는 색 설명은 ${dogs.sight}편`,
		desc: `색을 말한 ${dogs.colored}편 가운데 ${dogs.grade}편은 단단함, ${dogs.wear}편은 교체 이야기입니다.`,
		og: {file: 'found', floor: 'dry', line: `${dogs.total}편 중 ${dogs.sight}편`},
		body: B.foundBody
	}
}
function how() {
	return {
		url: '/how/',
		name: '방법',
		title: '개 눈에 가까운 색으로 바꾼 방법과 화면을 짠 까닭',
		desc: '사람의 적록 색각 변환식을 빌린 근사와 그 한계, 휴대폰 폭마다 잰 배치.',
		og: {file: 'how', line: '개 눈에 가까운 색'},
		body: B.howBody
	}
}
function lost() {
	const t = toys.find(t => t.core)
	return {
		...{url: '/404.html', hidden: true, name: '없는 쪽', title: '물고 올 것이 없습니다'},
		desc: '없는 쪽입니다. 잔디밭에서 장난감을 찾아보세요.',
		og: {file: 'lost', t, c: t.colors[0], line: '여기는 풀뿐입니다'},
		body: B.lostBody
	}
}

/* 4. 쪽의 틀 */
export function pageHtml(route) {
	return `<!doctype html>
<html lang="ko">
<head>
<meta charset="utf-8">
<meta name="viewport" content="width=device-width,initial-scale=1,viewport-fit=cover">
${seoTags(route)}
<meta name="theme-color" content="#f3edd2">
<link rel="icon" href="/icon.svg">
<style>${STYLE}</style>
</head>
<body>
${top}
<main id="main">${crumb(route)}${route.body()}</main>
${foot(route, SITE)}
</body>
</html>
`.replace(/\n{2,}/g, '\n')
}
