// 모든 주소와 쪽마다 다른 제목, 설명, 공유 그림. 주소 하나가 index.html 하나와 og/<쪽>.png 하나가 된다
import {drawOg} from '../tools/raster.mjs'
import {FLOORS, ranked} from './cam.mjs'
import {source} from './render.mjs'
import {page} from './sections.mjs'
import {found, how, lost} from './story.mjs'
import * as B from './subpages.mjs'
import {LEAD, all, brands, dogs, hash, questions, status, toys, toysOf, week} from './site.mjs'
import {esc, josa} from './util.mjs'

export const SITE = 'https://mureowa.kms.hertalab.com'
export const ROUTES = [
	home(), //                      /
	category(), //                  /c/products-pets-toys/
	B.questionList(), //            /q/
	...questions.map(question), //  /q/durable-toys-dogs-chew-lot-ko/ … 질문 6개
	...toys.map(toy), //            /b/kong-classic/, /b/chuckit-ultra-ball/ … 장난감 6종
	...brands.map(B.brand), //      /b/kong/ … AI 답에 나온 브랜드와 제품 40개
	...Object.keys(FLOORS).map(B.floor), // /floor/lawn/, /floor/dry/, /floor/wood/, /floor/dusk/
	...[found(), how(), lost()] //  /found/, /how/, /404.html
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
<meta name="twitter:card" content="summary_large_image">`
}
export const sitemap = (day = status.checked.slice(0, 10)) => {
	const url = r => `<url><loc>${SITE}${encodeURI(r.url)}</loc><lastmod>${day}</lastmod></url>`
	return `<?xml version="1.0" encoding="UTF-8"?>
<urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9">
${ROUTES.filter(r => !r.hidden).map(url).join('\n')}
</urlset>
`
}
/** 주소마다 HTML과 공유 그림을, 끝에 sitemap.xml을 쓴다. put은 tools/build.mjs의 파일 쓰기 */
export function writeSite(put) {
	const htmls = ROUTES.map(route => {
		const html = page(route, seoTags(route), SITE)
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
	const {t, c} = LEAD
	return {
		url: '/',
		title: '물어 와! AI가 고른 강아지 장난감을 개의 눈으로 찾기',
		desc: `풀에 묻힌 ${t.name} ${josa(c.name, '를', '을')} 개 눈에 가까운 색으로 찾아보세요.
강아지 장난감 AI 답변 ${dogs.total}편 중 색을 말한 답 ${dogs.colored}편, 개가 잘 보는 색을 설명한 답 ${dogs.sight}편.`,
		og: {file: 'home', t, c, line: `같은 ${c.name}인데, 왜 왼쪽에서는 풀에 묻힐까요?`},
		boot: {toy: t.id, color: c.id},
		body: () => B.homeBody() + B.index()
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
