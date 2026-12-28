// 모든 주소와, 쪽마다 다른 제목, 설명, 공유 그림. 본문은 render.mjs와 more.mjs가 만든다.
import fs from 'node:fs'
import path from 'node:path'
import * as M from './more.mjs'
import {CODE, assets, drawOg, page} from './og.mjs'
import * as R from './render.mjs'
import * as D from './stats.mjs'
import {CATEGORY, esc, josa} from './view.mjs'
import {FLOORS, gap, ranked} from './vision.mjs'

export const ROUTES = [
	home(), // /
	category(), // /c/products-pets-toys/
	questionList(), // /q/
	...D.questionStats.map(question), // /q/durable-toys-dogs-chew-lot-ko/ …
	...D.toys.map(toy), // /b/kong-classic/ …
	...D.brands.map(brand), // /b/kong/ …
	...Object.keys(FLOORS).map(floor), // /floor/lawn/ …
	...[found(), how(), lost()]
]

/** 쪽마다 다른 <head>. title, desc, og는 아래 home(), question(q), toy(t) …가 저마다 정한다 */
function seoTags({url, title, desc, og, hidden}) {
	const image = `${R.SITE}/og/${og.file}.png`
	const link = R.SITE + url
	return `
<title>${esc(title)}</title>
<meta name="description" content="${esc(desc)}">
<link rel="canonical" href="${link}">${hidden ? '\n<meta name="robots" content="noindex">' : ''}
<meta property="og:title" content="${esc(title)}">
<meta property="og:description" content="${esc(desc)}">
<meta property="og:image" content="${image}">
<meta property="og:url" content="${link}">
<meta property="og:type" content="website">
<meta name="twitter:card" content="summary_large_image">`
}
/** 주소마다 index.html과 공유 그림 og/<쪽>.png를 쓴다 */
export async function writeSite(out, {format, webFonts}) {
	const put = (file, data) => {
		const target = path.join(out, file)
		fs.mkdirSync(path.dirname(target), {recursive: true})
		fs.writeFileSync(target, data)
	}
	const htmls = ROUTES.map(route => {
		const html = format(page(route, seoTags(route)))
		put(route.url.endsWith('/') ? `${route.url}index.html` : route.url, html)
		put(`og/${route.og.file}.png`, drawOg(route.og))
		return html
	})
	for (const [file, data] of assets(ROUTES)) put(file, data)
	for (const [file, data] of await webFonts(htmls.join('') + CODE + JSON.stringify(R.now)))
		put(`f/${file}`, data)
	return htmls.length
}

/* 1. 쪽마다 다른 값 */
function home() {
	const {classic, lead, dogStats} = D
	return {
		url: '/',
		title: '물어 와! AI 답에 나온 강아지 장난감을 개 눈으로 찾기',
		desc:
			`${classic.name} ${josa(lead.name, '를', '을')} 잔디에서 개 눈에 가까운 색으로 찾아보고, ` +
			`우리 집 바닥에서 튀는 색을 고르세요. AI 답 ${dogStats.total}편으로 만들었습니다.`,
		og: {file: 'home', line: `${classic.name} ${josa(lead.name, '는', '은')} 어디 있을까요`},
		boot: {toy: classic.id, color: lead.id},
		body: R.homeBody
	}
}
function category() {
	const [toys, names, t] = [D.toys.length, D.brands.length, D.toys.at(-1)]
	return {
		url: `/c/${CATEGORY}/`,
		crumbs: ['반려동물 장난감'],
		title: `반려동물 장난감 ${toys}종의 개 눈 색, AI가 부른 이름 ${names}개`,
		desc:
			`장난감 ${toys}종은 개 눈에 튀는 순서로, AI 답 ${D.allStats.total}편에 자주 나온 이름 ` +
			`${names}개는 많이 나온 순서로 적었습니다.`,
		og: {file: 'toys', t, c: t.colors[0], line: '개 눈에 튀는 색부터'},
		boot: {toy: 'chuckit-ultra-ball', color: 'orange-blue'},
		body: M.categoryBody
	}
}
function toysPage() {
	return ['반려동물 장난감', `/c/${CATEGORY}/`]
}
function questionList() {
	const [{total, colored, sight}, n] = [D.allStats, D.questionStats.length]
	return {
		url: '/q/',
		crumbs: [toysPage(), '질문'],
		title: `AI에게 물은 장난감 질문 ${n}개, 색 이야기는 몇 편`,
		desc:
			`AI 답 ${total}편 중 색을 말한 답 ${colored}편, 규칙으로 찾은 개 눈 색 설명 ${sight}편. ` +
			`질문마다 나눠 셌습니다. ${D.WEEK} 측정 주까지.`,
		og: {file: 'questions', floor: 'dry', line: `질문 ${n}개의 색 이야기`},
		body: M.questionListBody
	}
}
function question(q) {
	const short = q.text.replace(/ 추천해 줘$/, '').replace(/\?$/, '')
	const tail = q.colored ? `, 색을 말한 답 ${q.colored}편` : '에는 색 이야기가 없습니다'
	return {
		url: `/q/${q.slug}/`,
		crumbs: [toysPage(), ['질문', '/q/'], q.text],
		title: `“${q.text}” AI 답 ${q.total}편${tail}`,
		desc:
			`${short}: AI 답 ${q.total}편 중 색을 말한 답 ${q.colored}편, 규칙으로 찾은 개 눈 색 설명 ` +
			`${q.sight}편.${q.colored ? ' 문장마다 측정 주를 적었습니다.' : ''}`,
		og: {file: `q-${D.hash(q.slug)}`, line: short},
		body: () => M.questionBody(q)
	}
}
function toy(t) {
	const all = ranked([t], 'lawn').map(o => o.c)
	const [best, dull] = [all[0], all.at(-1)]
	const g = gap(best.hex, 'lawn')
	const how = t.colors.length > 1 ? '가장 튑니다' : '어떻게 보일까'
	return {
		url: `/b/${t.id}/`,
		crumbs: [toysPage(), t.name],
		title: `${t.name} 색, 개 눈에는 ${josa(best.name, '가', '이')} ${how}`,
		desc:
			`${t.name} ${best.name}의 색 차이는 잔디 위에서 개 눈 화면 ${g.dog}, 사람 눈 ${g.human}입니다. ` +
			`AI 답 ${t.count}편에 나왔고, 색은 ${t.srcKind}에서 확인했습니다.`,
		og: {file: t.id, t, c: dull, line: `${t.name}, 개 눈에는`},
		boot: {toy: t.id, color: dull.id, only: [t.id]},
		body: () => M.toyBody(t, dull)
	}
}
function brand(e) {
	const n = e.L.length
	return {
		url: D.brandUrl(e.slug),
		crumbs: [toysPage(), e.name],
		title: `${e.name}: GenRank.com이 AI 답 ${n}편에서 뽑은 이름`,
		desc:
			`GenRank.com이 AI 답 ${D.allStats.total}편 중 ${n}편에서 ${e.name} 이름을 뽑았습니다. ` +
			'주마다 어떤 AI가 말했는지 적었습니다.',
		og: {file: `n-${D.hash(e.slug)}`, t: {shape: 'ball'}, c: {hex: ['#1f5fc4']}, line: e.name},
		boot: {toy: R.toysOf(e.name)[0]?.id || 'kong-classic', color: ''},
		body: () => M.brandBody(e)
	}
}
function floor(key) {
	const {name} = FLOORS[key]
	const all = ranked(D.toys, key)
	const [best, dull] = [all[0], all.at(-1)]
	return {
		url: `/floor/${key}/`,
		crumbs: [name],
		title: `${name}에서 개 눈에 튀는 장난감 색`,
		desc:
			`개 눈 화면에서 잰 ${name} 위 색 차이는 ${best.t.name} ${josa(best.c.name, '가', '이')} ` +
			`${best.d}로 가장 크고, ${dull.t.name} ${josa(dull.c.name, '가', '이')} ${dull.d}로 가장 작습니다.`,
		og: {file: `f-${key}`, ...dull, floor: key, line: `${name}에서 튀는 색`},
		boot: {toy: dull.t.id, color: dull.c.id, floor: key},
		body: () => M.floorBody(key, dull)
	}
}
function found() {
	const {red, allStats, dogStats} = D
	const line = `빨간 장난감 ${red.red}편, 개 눈 설명 ${red.redSight}편`
	return {
		url: '/found/',
		crumbs: ['발견'],
		title: `빨간 장난감이 나온 AI 답 ${red.red}편, 개 눈 설명은 ${red.redSight}편`,
		desc:
			`강아지 장난감을 물은 AI 답 ${dogStats.total}편에서 개가 보는 색 설명 ${dogStats.sight}편, 전체 ` +
			`${allStats.total}편에서 ${allStats.sight}편. AI마다 센 표와 지난주부터의 변화.`,
		og: {file: 'found', floor: 'dry', line},
		body: M.foundBody
	}
}
function how() {
	return {
		url: '/how/',
		crumbs: ['바꾼 방법'],
		title: '개 눈에 가까운 색으로 바꾼 방법과 한계',
		desc:
			'개는 빨강과 초록을 가르기 어렵다고 알려져 있습니다. 사람의 적록 색각 변환식을 빌린 근사입니다.',
		og: {file: 'how', line: '개 눈에 가까운 색'},
		body: M.howBody
	}
}
function lost() {
	const t = D.toys.find(t => t.core)
	return {
		url: '/404.html',
		hidden: true,
		title: '물고 올 것이 없습니다',
		desc: '없는 쪽입니다. 잔디밭에서 장난감을 찾아보세요.',
		og: {file: 'lost', t, c: t.colors[0], line: '여기는 풀뿐입니다'},
		body: M.lostBody
	}
}
