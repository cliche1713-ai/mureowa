// 이 사이트의 모든 주소. 한 줄이 쪽 하나이고, 쪽마다 제목(title), 설명(desc), 공유 그림(og)을 따로 정해
// dist/<주소>/index.html과 dist/og/<쪽>.png로 쓴다. 본문은 src/render.mjs가 만든다.
import fs from 'node:fs'
import path from 'node:path'
import {Resvg} from '@resvg/resvg-js'
import * as R from './render.mjs'
import {seeded} from './scene.mjs'
import * as D from './stats.mjs'
import {CATEGORY, esc, josa} from './view.mjs'
import {FLOORS, dogHex, gap, hex, ranked, rgb} from './vision.mjs'

const {LOUD, WEEK, allStats, classic, dogStats, hash, lead, now, toys, week} = D
const {SITE, fill} = R
const N = allStats.total
const DOGS = dogStats.total
const Q = D.questionStats.length
const TOYS = ['반려동물 장난감', `/c/${CATEGORY}/`]

/* 1. 주소마다 다른 제목, 설명, 공유 그림 */
const home = {
	url: '/',
	title: '물어 와! AI가 고른 강아지 장난감을 개 눈으로 찾기',
	desc:
		`${classic.name} ${josa(lead.name, '를', '을')} 잔디에서 개 눈에 가까운 색으로 찾아보고, ` +
		`우리 집 바닥에서 튀는 색을 고르세요. 강아지 장난감 AI 답 ${DOGS}편으로 만들었습니다.`,
	og: {file: 'home', line: `${classic.name} ${josa(lead.name, '는', '은')} 어디 있을까요`},
	boot: {toy: classic.id, color: lead.id},
	body: R.homeBody
}
const category = {
	url: TOYS[1],
	crumbs: [TOYS[0]],
	title: `반려동물 장난감 ${toys.length}종의 개 눈 색, AI가 부른 이름 ${D.brands.length}개`,
	desc:
		`장난감 ${toys.length}종의 색은 잔디에서 개 눈에 튀는 순서로, AI 답 ${N}편에 자주 나온 ` +
		`이름 ${D.brands.length}개는 많이 나온 순서로 적었습니다.`,
	og: {file: 'toys', t: toys.at(-1), c: toys.at(-1).colors[0], line: '개 눈에 튀는 색부터'},
	boot: {toy: 'chuckit-ultra-ball', color: 'orange-blue'},
	body: R.categoryBody
}
const questionList = {
	url: '/q/',
	crumbs: [TOYS, '질문'],
	title: `AI에게 물은 장난감 질문 ${Q}개, 색 이야기는 몇 편`,
	desc:
		`질문 ${Q}개의 AI 답 ${N}편 중 색을 말한 답 ${allStats.colored}편, 규칙으로 찾은 ` +
		`개 눈 색 설명 ${allStats.sight}편. 질문마다 나눠 셌습니다. ${WEEK} 측정 주까지.`,
	og: {file: 'questions', floor: 'dry', line: `질문 ${Q}개의 색 이야기`},
	body: R.questionListBody
}
const question = q => {
	const short = q.text.replace(/ 추천해 줘$/, '').replace(/\?$/, '')
	return {
		url: `/q/${q.slug}/`,
		crumbs: [TOYS, ['질문', '/q/'], q.text],
		title:
			`“${q.text}” AI 답 ${q.total}편` +
			(q.colored ? `, 색을 말한 답 ${q.colored}편` : '에는 색 이야기가 없습니다'),
		desc:
			`${short}: AI 답 ${q.total}편 중 색을 말한 답 ${q.colored}편, 규칙으로 찾은 개 눈 색 설명 ` +
			`${q.sight}편.${q.colored ? ' 문장마다 측정 주를 적었습니다.' : ' 자주 나온 이름을 적었습니다.'}`,
		og: {file: `q-${hash(q.slug)}`, line: short},
		body: () => R.questionBody(q)
	}
}
const toy = t => {
	const all = ranked([t], 'lawn').map(o => o.c)
	const [best, dull] = [all[0], all.at(-1)]
	const g = gap(best.hex, 'lawn')
	return {
		url: `/b/${t.id}/`,
		crumbs: [TOYS, t.name],
		title:
			`${t.name} 색, 개 눈에는 ${josa(best.name, '가', '이')} ` +
			(t.colors.length > 1 ? '가장 튑니다' : '어떻게 보일까'),
		desc:
			`${t.name} ${best.name}의 색 차이는 잔디 위에서 개 눈 화면 ${g.dog}, 사람 눈 ${g.human}입니다. ` +
			`AI 답 ${t.count}편에 나왔고, 색은 ${t.srcKind}에서 확인했습니다.`,
		og: {file: t.id, t, c: dull, line: `${t.name}, 개 눈에는`},
		boot: {toy: t.id, color: dull.id, only: [t.id]},
		body: () => R.toyBody(t, dull)
	}
}
const brand = e => ({
	url: D.brandUrl(e.slug),
	crumbs: [TOYS, e.name],
	title: `${e.name}: GenRank.com이 AI 답 ${e.L.length}편에서 뽑은 이름`,
	desc:
		`GenRank.com이 AI 답 ${N}편 중 ${e.L.length}편에서 ${e.name} 이름을 뽑았습니다. ` +
		'어느 주에 어떤 AI가 말했는지 볼 수 있습니다.',
	og: {file: `n-${hash(e.slug)}`, t: {shape: 'ball'}, c: {hex: ['#1f5fc4']}, line: e.name},
	boot: {toy: D.toysOf(e.name)[0]?.id || 'kong-classic', color: '', lite: true},
	body: () => R.brandBody(e)
})
const floor = ([key, f]) => {
	const all = ranked(toys, key)
	const [best, dull] = [all[0], all.at(-1)]
	return {
		url: `/floor/${key}/`,
		crumbs: [f.name],
		title: `${f.name}에서 개 눈에 튀는 장난감 색`,
		desc:
			`개 눈 화면에서 잰 ${f.name} 위 색 차이는 ${best.t.name} ${josa(best.c.name, '가', '이')} ` +
			`${best.d}로 가장 크고, ${dull.t.name} ${josa(dull.c.name, '가', '이')} ${dull.d}로 가장 작습니다.`,
		og: {file: `f-${key}`, ...dull, floor: key, line: `${f.name}에서 튀는 색`},
		boot: {toy: dull.t.id, color: dull.c.id, floor: key},
		body: () => R.floorBody(key, dull)
	}
}
const ring = toys.find(t => t.core)
const found = {
	url: '/found/',
	crumbs: ['알아낸 것'],
	title: `강아지 장난감 AI 답 ${DOGS}편, 규칙으로 찾은 개 눈 설명 ${dogStats.sight}편`,
	desc:
		`AI 답 ${N}편의 색 문장을 규칙으로 나눴습니다. 단단함과 함께 말한 답 ${allStats.grade}편, 치우거나 ` +
		`바꾸는 일과 함께 말한 답 ${allStats.wear}편, 개가 잘 보는 색 ${allStats.sight}편.`,
	og: {
		file: 'found',
		t: ring,
		c: ring.colors[0],
		floor: 'wood',
		line: `답 ${DOGS}편, 규칙으로 찾은 설명 ${dogStats.sight}편`
	},
	boot: {toy: 'kong-classic', color: 'red'},
	body: R.foundBody
}
const how = {
	url: '/how/',
	crumbs: ['바꾼 방법'],
	title: '개 눈에 가까운 색으로 바꾼 방법과 한계',
	desc:
		'개는 빨강과 초록을 가르기 어렵다고 알려져 있습니다. 사람의 적록 색각 변환식을 빌려 바꿨고, ' +
		'개의 눈을 그대로 옮긴 것은 아닙니다.',
	og: {file: 'how', line: '개 눈에 가까운 색'},
	body: R.howBody
}
const notFound = {
	url: '/404.html',
	hidden: true,
	title: '물고 올 것이 없습니다',
	desc: '주소가 바뀌었거나 없는 쪽입니다. 처음으로 돌아가 잔디밭에서 장난감을 찾아보세요.',
	og: {file: 'lost', t: ring, c: ring.colors[0], line: '여기는 풀뿐입니다'},
	body: () => fill('lost.html')
}
export const ROUTES = [
	home,
	category,
	questionList,
	...D.questionStats.map(question), // /q/durable-toys-dogs-chew-lot-ko/ …
	...toys.map(toy), // /b/kong-classic/ …
	...D.brands.map(brand), // /b/kong/ …
	...Object.entries(FLOORS).map(floor), // /floor/lawn/ …
	found,
	how,
	notFound
]

/* 2. 쪽의 머리말: 검색과 공유에 쓰는 태그에 위의 값이 그대로 들어간다 */
const seoTags = ({url, title, desc, og, hidden}) => `
	<title>${esc(title)}</title>
	<meta name="description" content="${esc(desc)}">
	<meta property="og:image" content="${SITE}/og/${og.file}.png">
	<${hidden ? 'meta name="robots" content="noindex"' : `link rel="canonical" href="${SITE + url}"`}>`
const json = data => JSON.stringify(data, null, 1).replace(/</g, '\\u003c')
const breadcrumb = crumbs => ({
	'@context': 'https://schema.org',
	'@type': 'BreadcrumbList',
	itemListElement: [{name: '물어 와!', url: '/'}, ...crumbs].map(({name, url}, i) => ({
		'@type': 'ListItem',
		position: i + 1,
		name,
		item: SITE + url
	}))
})

/* 3. 공유 그림 /og/<쪽>.png: 왼쪽 개 눈 화면, 오른쪽 사람 눈 */
const TOY_SVG = JSON.parse(fs.readFileSync('templates/og-toys.json', 'utf8'))
const scene = ({t = classic, c = lead, floor = 'lawn'}, x0) => {
	const r = seeded(9)
	const base = rgb(FLOORS[floor].color)
	const tint = (from, more) => hex(base.map(v => Math.min(255, v * (from + r() * more))))
	const f = n => n.toFixed(0)
	const blade = (X, Y, L, k) =>
		`<path d="M${f(X)} ${f(Y)}q${f(k * 0.4)} ${f(-L * 0.6)} ${f(k)} ${f(-L)}q${f(4 - k * 0.3)} ` +
		`${f(L * 0.5)} ${f(8 - k)} ${f(L)}z" fill="${tint(0.62, 0.72)}"/>`
	const wood = floor === 'wood'
	const ground = wood
		? Array.from({length: 7}, (_, i) => {
				const shade = tint(0.9, 0.2)
				return `<rect x="${x0}" y="${i * 62}" width="600" height="59" fill="${shade}"/>`
			})
		: Array.from({length: 520}, () => 20 + r() * 410)
				.sort((p, q) => p - q)
				.map(Y => blade(x0 + r() * 600, Y, 46 + Y * 0.12 + r() * 26, (r() - 0.5) * 34))
	const front = Array.from({length: wood ? 0 : 34}, () =>
		blade(x0 + 210 + r() * 180, 290 + r() * 34, 40 + r() * 44, (r() - 0.5) * 34)
	)
	const [color, band = 'none'] = c.hex
	const toy = TOY_SVG[t.shape].replaceAll('{{color}}', color).replaceAll('{{band}}', band)
	const back = `<rect x="${x0}" width="600" height="430" fill="${hex(base.map(v => v * 0.72))}"/>`
	const middle = `<g transform="translate(${x0 + 300} 215)">${toy}</g>`
	return [back, ...ground, middle, ...front].join('')
}
const oneRow = line => {
	const words = line.split(' ')
	while (words.length > 1 && words.join(' ').length > 23) words.pop()
	return words.join(' ') + (words.length < line.split(' ').length ? '…' : '')
}
function drawOg(og) {
	const dog = scene(og, 0).replace(/#[0-9a-f]{6}/g, dogHex)
	const svg = fill('og.svg', {dog, human: scene(og, 600), line: oneRow(og.line)})
	const cached = `node_modules/.cache/og/${hash(svg)}.png`
	if (!fs.existsSync(cached)) {
		const font = {
			fontFiles: ['Jua-Regular', 'LawnKorSansKR-Regular'].map(f => `assets/fonts/${f}.ttf`),
			loadSystemFonts: false,
			defaultFontFamily: 'Lawn Kor Sans KR'
		}
		fs.mkdirSync(path.dirname(cached), {recursive: true})
		fs.writeFileSync(cached, new Resvg(svg, {font}).render().asPng())
	}
	return fs.readFileSync(cached)
}

/* 4. dist/에 쓰기 */
const text = file => fs.readFileSync(file, 'utf8')
const BROWSER_FILES = ['app', 'box', 'cam', 'scene', 'view', 'vision'].map(name => [
	`${name}.mjs`,
	text(`src/${name}.mjs`)
])
const CODE_VERSION = hash(BROWSER_FILES.map(([, code]) => code).join('') + JSON.stringify(now))
const css = text('src/style.css')
const sources = ['src', 'templates', 'templates/parts'].flatMap(dir =>
	fs.readdirSync(dir).map(file => (file === 'parts' ? '' : text(`${dir}/${file}`)))
)
const version = hash(text('data/genrank_toys.json') + sources.join('') + CODE_VERSION)
/* style.css의 앞부분(색, 글자 크기, 여백, 첫 화면 틀)은 첫 HTML에도 둔다 */
const firstStyle = css
	.split('/* ↑')[0]
	.replace(/ *\/\*[\s\S]*?\*\//g, '')
	.trim()
const NOW_FILE = `now-${week}-${now.version}.mjs`
function render(route) {
	const {title, desc, url, crumbs = [], boot} = route
	const parents = crumbs.slice(0, -1).map(([name, url]) => ({name, url}))
	const crumb = crumbs.at(-1) || ''
	const body = route.body()
	const data = [
		route === home && fill('app.json'),
		crumb && json(breadcrumb([...parents, {name: crumb, url}]))
	]
	return fill('page.html', {
		...{seo: seoTags(route), title, desc, url, version, firstStyle, body},
		crumb,
		parents,
		needsState: !!boot && !body.includes('id="state"'),
		checked: D.official.checked.replaceAll('-', '.'),
		...{nowFile: NOW_FILE, code: CODE_VERSION},
		boot: boot ? json({week, version: now.version, data: `/${NOW_FILE}`, ...boot}) : '',
		data: data.filter(Boolean).map(text => ({json: text.trim()}))
	})
}
const sitemap = () => {
	const day = (D.status.checked || D.official.checked).slice(0, 10)
	const urls = ROUTES.filter(r => !r.hidden).map(r => ({loc: SITE + encodeURI(r.url)}))
	return fill('sitemap.xml', {day, urls})
}
/* 매주 월요일 아침 8시(한국 시간) 달력 알림. 일요일 측정을 월요일 06:35에 받은 뒤다 */
const reminder = () =>
	fill('remind.ics', {
		day: week.replaceAll('-', ''),
		nextDay: D.next.replaceAll('-', '')
	}).replaceAll('\n', '\r\n')
const versioned = code => code.replace(/(from '\.\/[a-z]+\.mjs)'/g, `$1?${CODE_VERSION}'`)

export async function writeSite(out, {format, webFonts}) {
	const put = (file, data) => {
		const target = path.join(out, file)
		fs.mkdirSync(path.dirname(target), {recursive: true})
		fs.writeFileSync(target, data)
	}
	const pages = ROUTES.map(route => [route, format(render(route))])
	for (const [{url, og}, html] of pages) {
		put(url.endsWith('/') ? `${url}index.html` : url, html) // dist/q/<slug>/index.html …
		put(`og/${og.file}.png`, drawOg(og))
	}
	for (const [file, code] of BROWSER_FILES) put(file, versioned(code))
	put('style.css', css.replaceAll('?FV', `?${version}`))
	put(NOW_FILE, `export default ${JSON.stringify(now, null, 1)};\n`)
	for (const [name, data] of Object.entries({now, genrank_toys: D.db, official_toys: D.official}))
		put(`data/${name}.json`, JSON.stringify(data, null, 1))
	put('sitemap.xml', sitemap())
	put('remind.ics', reminder())
	for (const file of ['robots.txt', 'llms.txt', 'icon.svg']) put(file, fill(file))
	for (const [file, svg] of R.arts) put(`art/${file}.svg`, svg)
	for (const f of fs.readdirSync('docs/phone'))
		put(`phone/${f}`, fs.readFileSync(`docs/phone/${f}`))
	const letters = [...pages.map(([, html]) => html), ...BROWSER_FILES.map(([, code]) => code)]
	for (const [file, data] of await webFonts(letters.join('') + JSON.stringify(now)))
		put(`f/${file}`, data)
	return pages.length
}
