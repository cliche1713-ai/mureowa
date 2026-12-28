// data/ → dist/ 정적 사이트. 주소 하나마다 파일을 실제로 쓴다(목록과 제목은 src/pages.mjs의 ROUTES):
//   dist/index.html                     dist/c/products-pets-toys/index.html
//   dist/q/index.html                   dist/q/<slug>/index.html      질문마다
//   dist/b/<slug>/index.html            장난감과 브랜드마다
//   dist/floor/<key>/index.html         바닥마다
//   dist/og/<쪽>.png                    쪽마다 다른 공유 그림
//   dist/sitemap.xml                    위 주소 모두
// 사용: node tools/build.mjs [--serve] [--deploy(WEB_ROOT로 올림)]
import {execFileSync} from 'node:child_process'
import fs from 'node:fs'
import http from 'node:http'
import path from 'node:path'
import {Resvg} from '@resvg/resvg-js'
import subsetFont from 'subset-font'
import {seeded} from '../src/scene.mjs'
import {FLOORS, dogHex, dots, esc, hex, rgb} from '../src/vision.mjs'

/* 1. HTML 줄 나누기: 100자에서 빈칸을 줄바꿈으로 바꾼다. 보이는 글은 바뀌지 않는다 */
const RAW = /(<(?:script|style|title)\b[\s\S]*?<\/(?:script|style|title)>)/
const WORD = /(?:출처: GenRank\.com|\d{4}\.\d\d\.\d\d 측정 주|"[^"]*"|[^\s"])+/g
const fold = line => {
	const out = ['']
	for (const word of line.match(WORD) || []) {
		const last = out.at(-1)
		if (last && last.length + word.length >= 100) out.push(word)
		else out[out.length - 1] = last ? `${last} ${word}` : word
	}
	return out
}
export const format = html => {
	const piece = (text, i) => (i % 2 ? [text] : text.split('\n').flatMap(fold))
	return `${html.split(RAW).flatMap(piece).filter(Boolean).join('\n')}\n`
}

/* 2. 글꼴: 화면에 나올 수 있는 글자만 남긴다. OFL의 예약 이름 때문에 Plex를 Lawn Kor로 바꿔 둔 파일을 쓴다 */
const FONTS = {
	jua: 'Jua-Regular',
	'plex-400': 'LawnKorSansKR-Regular',
	'plex-600': 'LawnKorSansKR-SemiBold'
}
async function writeFonts(put, text) {
	const ascii = Array.from({length: 95}, (_, i) => String.fromCharCode(i + 32))
	const letters = [...new Set([...text, ...ascii])].join('')
	const read = file => fs.readFileSync(`assets/fonts/${file}`)
	for (const [name, file] of Object.entries(FONTS))
		put(`f/${name}.woff2`, await subsetFont(read(`${file}.ttf`), letters, {targetFormat: 'woff2'}))
	for (const file of ['OFL-Jua.txt', 'OFL-IBMPlexSansKR.txt']) put(`f/${file}`, read(file))
}

/* 3. README의 ‘찾은 사실’을 저장된 답에서 다시 센다. 화면과 문서의 수가 갈라지지 않는다 */
export async function synced(readme) {
	const {all, dogs, toys, now, WEEK, db, questions} = await import('../src/render.mjs')
	const {change} = await import('../src/cam.mjs')
	const moved = toys.filter(t => t.was !== t.now).map(t => `${t.name} ${change(t, now)}`)
	const facts = `${dots(db.weeks[0])}~${WEEK} 측정 주 ${db.weeks.length}주,
질문 ${questions.length}개의 AI 답 ${all.total}편을 셌습니다.

- **강아지 장난감을 물은 답 ${dogs.total}편 가운데 개가 잘 보는 색을 설명한 답 ${dogs.sight}편.**
  반려동물 장난감 전체 ${all.total}편으로 넓혀도 ${all.sight}편.
- 색이나 시인성을 말한 답은 ${all.colored}편, 겉이 빨간 KONG 클래식이 나온 답은 ${all.red}편.
  색을 ${all.grade}편은 단단함과, ${all.wear}편은 치우거나 바꾸는 일과 함께 말했습니다.
- 지난주와 이번 주: ${moved.join(',\n  ') || '바뀐 장난감 없음'}.`
	return readme.replace(/(<!-- 집계 -->\n)[\s\S]*?(\n<!-- 집계 끝 -->)/, (_, a, b) => a + facts + b)
}

/* 4. 쪽마다 다른 공유 그림 og/<쪽>.png의 SVG. 왼쪽은 개 눈, 오른쪽은 사람 눈. */
const legsOf = [
	[-58, -17],
	[-58, 17],
	[58, -17],
	[58, 17]
]
const TOY_SVG = {
	kong: ([c]) =>
		[
			[24, 58, 38],
			[-19, 45, 30],
			[-51, 30, 20]
		]
			.map(([y, a, b]) => `<ellipse cy="${y}" rx="${a}" ry="${b}" fill="${c}"/>`)
			.join(''),
	ring: ([c]) => `<ellipse rx="58" ry="42" fill="none" stroke="${c}" stroke-width="27"/>`,
	bone: ([c]) =>
		`<g fill="${c}" transform="rotate(-12)"><rect x="-58" y="-20" width="116" height="40"/>` +
		`${legsOf.map(([x, y]) => `<circle cx="${x}" cy="${y}" r="25"/>`).join('')}</g>`,
	ball: ([c, band = c]) =>
		`<circle r="58" fill="${c}"/><path d="M-56 12Q0 -29 56 -12" fill="none" ` +
		`stroke="${band}" stroke-width="23"/>`
}
function ogSvg({toy, floor = 'lawn', line, note}) {
	const base = rgb(FLOORS[floor].color)
	const half = () => {
		const r = seeded(9)
		const tint = (from, more) => hex(base.map((v, _, __, k = from + more) => Math.min(255, v * k)))
		const grass = (X, Y, L) => {
			const k = (r() - 0.5) * 34
			const d = `M${X | 0} ${Y | 0}q${(k * 0.4) | 0} ${(-L * 0.6) | 0} ${k | 0} ${-L | 0}`
			const fill = tint(0.62, r() * 0.72)
			const down = `q${(4 - k * 0.3) | 0} ${(L / 2) | 0} ${(8 - k) | 0} ${L | 0}z`
			return `<path d="${d}${down}" fill="${fill}"/>`
		}
		const board = (_, i) =>
			`<rect y="${i * 62}" width="600" height="59" fill="${tint(0.9, r() * 0.2)}"/>`
		const many = (n, one) => Array.from({length: n}, one).join('')
		const wood = floor === 'wood'
		const behind = (_, i) => grass(r() * 600, 20 + i * 0.8, 46 + i * 0.1 + r() * 26)
		const front = () => grass(210 + r() * 180, 290 + r() * 34, 40 + r() * 44)
		const drawn = `<g transform="translate(300 215)">${TOY_SVG[toy.shape](toy.colors)}</g>`
		return (
			`<rect width="600" height="430" fill="${tint(0.72, 0)}"/>` +
			(wood ? many(7, board) + drawn : many(520, behind) + drawn + many(34, front))
		)
	}
	const human = half()
	const eye = (x, wide, name) =>
		`<rect x="${x}" y="28" width="${wide}" height="50" fill="#25230f"/>` +
		`<text x="${x + 20}" y="63" font-size="30" fill="#fbf8ea">${name}</text>`
	return `<svg xmlns="http://www.w3.org/2000/svg" width="1200" height="630" font-family="Jua">
<rect width="1200" height="630" fill="#f3edd2"/>
<svg width="598" height="430">${human.replace(/#[0-9a-f]{6}/g, dogHex)}</svg>
<svg x="602" width="598" height="430">${human}</svg>
${eye(28, 150, '강아지 눈')}${eye(630, 124, '사람 눈')}
<text x="48" y="526" font-size="66" fill="#25230f">${line}</text>
<text x="48" y="588" font-size="28" fill="#5a5534" font-family="Lawn Kor Sans KR">${note}</text>
</svg>`
}
/** 그린 것을 PNG로 굽는다. 같은 그림은 다시 굽지 않는다 */
const ogFor =
	({LEAD, WEEK, hash}) =>
	({t = LEAD.t, c = LEAD.c, floor, line}) => {
		const words = line.length > 22 ? `${line.slice(0, 21).replace(/\s\S*$/, '')}…` : line
		const note = `물어 와!  출처: GenRank.com ${WEEK} 측정 주`
		const svg = ogSvg({toy: {shape: t.shape, colors: c.hex}, floor, line: esc(words), note})
		const cached = `node_modules/.cache/og/${hash(svg)}.png`
		if (!fs.existsSync(cached)) {
			const fontFiles = ['Jua', 'LawnKorSansKR'].map(name => `assets/fonts/${name}-Regular.ttf`)
			const font = {fontFiles, loadSystemFonts: false}
			fs.mkdirSync(path.dirname(cached), {recursive: true})
			fs.writeFileSync(cached, new Resvg(svg, {font}).render().asPng())
		}
		return fs.readFileSync(cached)
	}

/* 5. 쓰기, 보기, 올리기 */
async function build(out = 'dist') {
	const {CODE, STYLE, codeText, version, writeSite} = await import('../src/pages.mjs')
	const R = await import('../src/render.mjs')
	fs.rmSync(out, {recursive: true, force: true}) // 목록에서 빠진 이름의 옛 쪽을 남기지 않는다
	const put = (file, data) => {
		const target = path.join(out, file)
		fs.mkdirSync(path.dirname(target), {recursive: true})
		fs.writeFileSync(target, data)
	}
	const htmls = writeSite(put, format, ogFor(R))
	/* 판이 바뀌면 브라우저가 새로 받게, 모듈끼리 부르는 이름에도 판을 붙인다 */
	const named = code => code.replace(/'\.\/(\w+\.mjs)'/g, `'./$1?${version}'`)
	const scripts = CODE.map(([file, code]) => [file, named(code)])
	const files = [...scripts, ...R.arts, ['style.css', STYLE], [R.nowFile, JSON.stringify(R.now)]]
	for (const [file, data] of files) put(file, data)
	put('icon.svg', fs.readFileSync('assets/icon.svg'))
	for (const name of ['status', 'genrank_toys', 'official_toys'])
		put(`data/${name}.json`, fs.readFileSync(`data/${name}.json`))
	for (const f of fs.readdirSync('docs/phone'))
		put(`phone/${f}`, fs.readFileSync(`docs/phone/${f}`))
	await writeFonts(put, htmls.join('') + codeText + JSON.stringify(R.now))
	fs.writeFileSync('README.md', await synced(fs.readFileSync('README.md', 'utf8')))
	console.log(`${out}/에 ${htmls.length}쪽을 씀`)
}
const TYPES = {html: 'text/html', css: 'text/css', mjs: 'text/javascript', svg: 'image/svg+xml'}
function serve(port = process.env.PORT || 4120) {
	const answer = (request, response) => {
		const {pathname} = new URL(request.url, 'http://x')
		let file = path.join('dist', path.normalize(decodeURIComponent(pathname)))
		if (fs.statSync(file, {throwIfNoEntry: false})?.isDirectory()) file += '/index.html'
		const ok = fs.existsSync(file)
		if (!ok) file = 'dist/404.html'
		const type = TYPES[file.split('.').pop()] || 'application/octet-stream'
		response.writeHead(ok ? 200 : 404, {'content-type': type}).end(fs.readFileSync(file))
	}
	http
		.createServer(answer)
		.listen(port, '127.0.0.1', () => console.log(`http://127.0.0.1:${port}/`))
}
/** 화면이 부르는 파일, HTML, 새 주를 알리는 status.json 순서로 올린 뒤 옛 쪽을 지운다.
    열려 있는 옛 화면이 읽을 지난 답 파일(now-*)은 남긴다 */
function deploy(root = process.env.WEB_ROOT) {
	if (!root) throw new Error('WEB_ROOT를 정해 주세요')
	const last = '--exclude=/data/status.json'
	const copy = (...more) =>
		execFileSync('rsync', [...more, '-a', '--chmod=D755,F644', 'dist/', `${root}/`])
	copy('--exclude=*.html', last)
	copy(last)
	copy('--delete', '--exclude=/data/now-*')
}
if (process.argv[1] === import.meta.filename) {
	const has = name => process.argv.includes(`--${name}`)
	if (!has('serve') || !fs.existsSync('dist/index.html')) await build()
	if (has('deploy')) deploy()
	if (has('serve')) serve()
}
