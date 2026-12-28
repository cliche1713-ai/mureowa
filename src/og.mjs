// 공유 그림 /og/<쪽>.png와, 쪽마다 같은 틀, 브라우저가 부르는 파일, 사이트맵, 달력 알림
import fs from 'node:fs'
import path from 'node:path'
import {Resvg} from '@resvg/resvg-js'
import * as R from './render.mjs'
import * as D from './stats.mjs'
import {seeded} from './toys.mjs'
import {mustache} from './view.mjs'
import {FLOORS, dogHex, hex, rgb} from './vision.mjs'

const text = file => fs.readFileSync(file, 'utf8')

/* 1. 공유 그림: 왼쪽 개 눈 화면, 오른쪽 사람 눈 */
const TOY_SVG = JSON.parse(text('data/og_toys.json'))
const scene = ({t = D.classic, c = D.lead, floor = 'lawn'}, x0) => {
	const r = seeded(9)
	const base = rgb(FLOORS[floor].color)
	const tint = (from, more) => {
		const k = from + r() * more
		return hex(base.map(v => Math.min(255, v * k)))
	}
	const f = n => n.toFixed(0)
	const blade = (X, Y, L, k) =>
		`<path d="M${f(X)} ${f(Y)}q${f(k * 0.4)} ${f(-L * 0.6)} ${f(k)} ${f(-L)}q${f(4 - k * 0.3)} ` +
		`${f(L * 0.5)} ${f(8 - k)} ${f(L)}z" fill="${tint(0.62, 0.72)}"/>`
	const wood = floor === 'wood'
	const board = (_, i) =>
		`<rect x="${x0}" y="${i * 62}" width="600" height="59" fill="${tint(0.9, 0.2)}"/>`
	const ys = Array.from({length: wood ? 0 : 520}, () => 20 + r() * 410).sort((p, q) => p - q)
	const grass = Y => blade(x0 + r() * 600, Y, 46 + Y * 0.12 + r() * 26, (r() - 0.5) * 34)
	const ground = wood ? Array.from({length: 7}, board) : ys.map(grass)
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
export function drawOg(og) {
	const dog = scene(og, 0).replace(/#[0-9a-f]{6}/g, dogHex)
	const values = {week: D.WEEK, dog, human: scene(og, 600), line: oneRow(og.line)}
	const svg = mustache(text('assets/og.svg'), values)
	const cached = `node_modules/.cache/og/${D.hash(svg)}.png`
	if (!fs.existsSync(cached)) {
		const font = {
			fontFiles: ['Jua-Regular', 'LawnKorSansKR-Regular'].map(f => `assets/fonts/${f}.ttf`),
			...{loadSystemFonts: false, defaultFontFamily: 'Lawn Kor Sans KR'}
		}
		fs.mkdirSync(path.dirname(cached), {recursive: true})
		fs.writeFileSync(cached, new Resvg(svg, {font}).render().asPng())
	}
	return fs.readFileSync(cached)
}

/* 2. 쪽의 틀. style.css의 앞부분(색, 글자 크기, 여백, 첫 화면 틀)은 첫 HTML에도 둔다 */
const NAMES = ['after', 'app', 'box', 'cam', 'play', 'scene', 'toys', 'view', 'vision']
const MODULES = NAMES.map(name => `${name}.mjs`)
export const CODE = MODULES.map(name => text(`src/${name}`)).join('')
const codeVersion = D.hash(CODE)
const css = text('src/style.css')
const version = D.hash(css)
const [firstStyle] = css.replace(/ *\/\*(?! ↑)[\s\S]*?\*\/\n?/g, '').split('/* ↑')
const json = data => JSON.stringify(data, null, 1).replace(/</g, '\\u003c')
const breadcrumb = crumbs => ({
	...{'@context': 'https://schema.org', '@type': 'BreadcrumbList'},
	itemListElement: crumbs.map(({name, url}, i) => ({
		...{'@type': 'ListItem', position: i + 1, name, item: R.SITE + url}
	}))
})
const app = {
	...{'@context': 'https://schema.org', '@type': 'WebApplication', name: '물어 와!', url: R.SITE},
	...{applicationCategory: 'LifestyleApplication', operatingSystem: 'Web', inLanguage: 'ko'},
	offers: {'@type': 'Offer', price: 0, priceCurrency: 'KRW'}
}
export function page(route, seo) {
	const {url, crumbs = [], boot} = route
	const parents = crumbs.slice(0, -1).map(([name, url]) => ({name, url}))
	const crumb = crumbs.at(-1) || ''
	const body = route.body()
	const trail = [{name: '물어 와!', url: '/'}, ...parents, {name: crumb, url}]
	const data = `/data/now-${R.now.version}.json`
	return R.fill('page', {
		...{seo, version, firstStyle, body, crumb, parents, code: codeVersion},
		needsState: !!boot && !body.includes('id="state"'),
		checked: D.official.checked.replaceAll('-', '.'),
		boot: boot ? json({week: D.week, version: R.now.version, data, ...boot}) : '',
		data: [{json: json(crumb ? breadcrumb(trail) : app)}]
	})
}

/* 3. 딸린 파일 */
/** 월요일 아침 8시(한국 시간) 알림. 일요일 측정을 월요일 06:35에 받은 뒤다 */
const reminder = () => {
	const [day, next] = [D.week, D.next].map(d => d.replaceAll('-', ''))
	return `BEGIN:VCALENDAR\nVERSION:2.0\nPRODID:-//mureowa//ko\nBEGIN:VEVENT\nUID:weekly@mureowa
DTSTAMP:${day}T000000Z\nDTSTART:${next}T230000Z\nDURATION:PT10M\nRRULE:FREQ=WEEKLY;BYDAY=SU
SUMMARY:물어 와! 새 측정 보기\nURL:${R.SITE}/\nBEGIN:VALARM\nACTION:DISPLAY\nTRIGGER:PT0S
DESCRIPTION:물어 와! 새 측정 보기\nEND:VALARM\nEND:VEVENT\nEND:VCALENDAR\n`.replaceAll('\n', '\r\n')
}
const sitemap = routes => {
	const day = (D.status.checked || D.official.checked).slice(0, 10)
	const loc = r => `<loc>${R.SITE + encodeURI(r.url)}</loc>`
	const url = r => `<url>\n${loc(r)}\n<lastmod>${day}</lastmod>\n</url>\n`
	const urls = routes.filter(r => !r.hidden).map(url).join('')
	const head = '<?xml version="1.0" encoding="UTF-8"?>\n<urlset xmlns='
	return `${head}"http://www.sitemaps.org/schemas/sitemap/0.9">\n${urls}</urlset>\n`
}
const llms = `# 물어 와!
${R.SITE}/
빨간 장난감이 나온 AI 답 ${D.red.red}편, 그 가운데 개가 보는 색을 설명한 답 ${D.red.redSight}편.
${D.WEEK} 측정 주까지. 출처: GenRank.com ${R.COMMON.category}
`
const {now, db, official} = {...R, ...D}
const DATA = {status: now.status, genrank_toys: db, official_toys: official}
export const assets = routes => [
	...MODULES.map(name => {
		const code = text(`src/${name}`)
		return [name, code.replace(/(from '\.\/[a-z]+\.mjs)'/g, `$1?${codeVersion}'`)]
	}),
	['style.css', css.replaceAll('?FV', `?${D.hash(version + R.now.version)}`)],
	...Object.entries({...DATA, [`now-${now.version}`]: now}).map(([name, data]) => [
		`data/${name}.json`,
		JSON.stringify(data, null, 1)
	]),
	['sitemap.xml', sitemap(routes)],
	['robots.txt', `User-agent: *\nAllow: /\nSitemap: ${R.SITE}/sitemap.xml\n`],
	['llms.txt', llms],
	['remind.ics', reminder()],
	['icon.svg', text('assets/icon.svg')],
	...R.arts.map(([file, svg]) => [`art/${file}.svg`, svg]),
	...fs.readdirSync('docs/phone').map(f => [`phone/${f}`, fs.readFileSync(`docs/phone/${f}`)])
]
