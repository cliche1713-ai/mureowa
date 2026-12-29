// 모든 주소와 쪽마다 다른 제목, 설명, 공유 그림. 주소 하나가 index.html 하나와 og/<쪽>.png 하나가 된다
import fs from 'node:fs'
import {image, png, render, strokes} from '../tools/raster.mjs'
import {cover, sculpt} from './canvas.mjs'
import {source} from './render.mjs'
import {meadow} from './scenery.mjs'
import {page} from './sections.mjs'
import * as B from './subpages.mjs'
import {LEAD, all, brands, dogs, hash, questions, status, toys, toysOf, week} from './tally.mjs'
import {FLOORS, dogPixels, dots, esc, gap, josa, ranked} from './vision.mjs'

export const SITE = 'https://mureowa.kms.hertalab.com'
export const ROUTES = [
	home(), //                      /
	category(), //                  /c/products-pets-toys/
	questionList(), //              /q/
	...questions.map(question), //  /q/durable-toys-dogs-chew-lot-ko/ … 질문 6개
	...toys.map(toy), //            /b/kong-classic/, /b/chuckit-ultra-ball/ … 장난감 6종
	...brands.map(brand), //        /b/kong/ … AI 답에 나온 브랜드와 제품 40개
	...Object.keys(FLOORS).map(floor), // /floor/lawn/, /floor/dry/, /floor/wood/, /floor/dusk/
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
<meta name="twitter:card" content="summary_large_image">
<link rel="sitemap" type="application/xml" href="/sitemap.xml">`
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
		og: {file: 'home', t, c, line: `${c.name} ${josa(t.name, '는', '은')} 어디 있을까요`},
		boot: {toy: t.id, color: c.id},
		body: () => B.homeBody() + index()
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
		body: () => B.categoryBody() + index()
	}
}
function questionList() {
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
function brand(e) {
	const best = ranked(toysOf(e.name), 'lawn')[0]
	const said = best
		? `${best.t.name} ${josa(best.c.name, '는', '은')} 초록 잔디에서 개 눈 색 차이가 ${best.dog}입니다.`
		: '색을 아직 확인하지 못해, 우리 집 바닥에서 카메라로 비춰 보게 했습니다.'
	return {
		url: e.url,
		name: e.name,
		title: `${e.name}, 우리 개 바닥에서 개 눈에 튈까`,
		desc: `${e.name}. ${said} GenRank.com이 이 이름을 뽑은 AI 답은 ${all.total}편 중 ${e.n}편입니다.`,
		og: {t: toys.at(-1), c: toys.at(-1).colors[0], ...best, file: `n-${hash(e.slug)}`, line: e.name},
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
		desc: `개 눈 화면에서 잰 ${name} 위 색 차이는 ${best.t.name} ${josa(best.c.name, '가', '이')} ${best.dog}로
가장 크고, ${dull.t.name} ${josa(dull.c.name, '가', '이')} ${dull.dog}로 가장 작습니다.`,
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
		desc: `색을 말한 강아지 답 ${dogs.colored}편 가운데 ${dogs.grade}편은 단단함과, ${dogs.wear}편은 치우거나
바꾸는 일과 함께 말했습니다. 문장마다 AI와 측정 주를 적었습니다.`,
		og: {file: 'found', floor: 'dry', line: `${dogs.total}편 중 ${dogs.sight}편`},
		body: B.foundBody
	}
}
function how() {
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
function lost() {
	const t = toys.find(t => t.core)
	return {
		...{url: '/404.html', hidden: true, name: '없는 쪽', title: '물고 올 것이 없습니다'},
		desc: '없는 쪽입니다. 잔디밭에서 장난감을 찾아보세요.',
		og: {file: 'lost', t, c: t.colors[0], line: '여기는 풀뿐입니다'},
		body: B.lostBody
	}
}
const links = list => `<ul>${list.map(([url, name]) => `<li><a href="${url}">${name}</a></li>`).join('')}</ul>`
const index = () => `<section class="wrap" id="index"><h2>장난감, 브랜드, 바닥마다 보기</h2><div class="idx">
<div><h3>장난감</h3>${links(toys.map(t => [`/b/${t.id}/`, t.name]))}</div>
<div><h3>브랜드</h3>${links([...brands.slice(0, 5).map(e => [e.url, esc(e.name)]),
	['/c/products-pets-toys/', `이름 ${brands.length}개, 튀는 색부터`]])}</div>
<div><h3>바닥과 질문</h3>${links([...Object.entries(FLOORS).map(([key, f]) => [`/floor/${key}/`, f.name]),
	['/q/', `질문 ${questions.length}개`]])}</div></div>${source(week)}</section>`

/* 2. 공유 그림: 잔디밭과 같은 붓으로, 왼쪽은 개 눈, 오른쪽은 사람 눈 */
const [W, H, grounds] = [598, 430, {}]
export function drawOg({t = LEAD.t, c = LEAD.c, floor = 'lawn', line}) {
	const {dog, human} = gap(c, floor)
	const cached = `node_modules/.cache/og/${hash([sculpt, meadow, cover, drawOg, t.shape, c.hex, floor, line, week].join())}.png`
	if (fs.existsSync(cached)) return fs.readFileSync(cached)
	const svg = body => `<svg xmlns="http://www.w3.org/2000/svg" width="${W}" height="${H}">${body}</svg>`
	const shot = body => {
		const {pixels} = render(svg(body))
		return new Uint8ClampedArray(pixels)
	}
	const ground = (grounds[floor] ||= png(W, H, shot(strokes(meadow(W, H, floor)))))
	const [r, x, y] = [104, 300, 268]
	const {size, data} = sculpt({shape: t.shape, colors: c.hex, core: t.core}, r)
	const dim = FLOORS[floor].dim || 1
	for (let k = 0; k < data.length; k++) if (k % 4 < 3) data[k] *= dim
	const scene = shot(image(ground, 0, 0, W, H) + image(png(size, size, data), x - size / 2, y - size / 2, size, size)
		+ strokes(cover(x, y + r * 0.72, r, floor)))
	const eyes = [png(W, H, dogPixels(scene.slice())), png(W, H, scene)]
	const label = (left, name, n) => `<rect x="${left}" y="26" width="${name.length > 4 ? 278 : 252}" height="58" fill="#25230f"/>
<text x="${left + 20}" y="67" font-size="34" fill="#fbf8ea">${name} 색차 ${n}</text>`
	const words = line.length > 22 ? `${line.slice(0, 21).replace(/\s\S*$/, '')}…` : line
	const out = render(`<svg xmlns="http://www.w3.org/2000/svg" width="1200" height="630" font-family="Jua">
<rect width="1200" height="630" fill="#f3edd2"/>${image(eyes[0], 0, 0, W, H)}${image(eyes[1], 602, 0, W, H)}
${label(26, '강아지 눈', dog)}${label(628, '사람 눈', human)}
<text x="48" y="526" font-size="66" fill="#25230f">${esc(words)}</text>
<text x="48" y="588" font-size="28" fill="#5a5534" font-family="Lawn Kor Sans KR">물어 와!  출처: GenRank.com
${dots(week)} 측정 주</text></svg>`).asPng()
	fs.mkdirSync('node_modules/.cache/og', {recursive: true})
	fs.writeFileSync(cached, out)
	return out
}
