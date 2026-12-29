// data/ → dist/ 정적 사이트. 주소와 제목은 src/pages.mjs의 ROUTES에 있고, 주소 하나마다 파일을 쓴다.
// 사용: node tools/build.mjs [--serve] [--deploy(WEB_ROOT로 올림)]
import {execFileSync} from 'node:child_process'
import fs from 'node:fs'
import http from 'node:http'
import path from 'node:path'
import {Resvg} from '@resvg/resvg-js'
import subsetFont from 'subset-font'
import {CODE, STYLE, codeText, version, writeSite} from '../src/pages.mjs'
import * as R from '../src/render.mjs'
import {FLOORS, dogHex, dots, esc, hex, rgb, tell} from '../src/vision.mjs'
import {change} from '../src/webcam.mjs'

/* 1. HTML 줄 나누기: 100자에서 빈칸을 줄바꿈으로 바꾼다. 보이는 글은 바뀌지 않는다 */
const RAW = /(<(?:script|style|title)\b[^]*?<\/(?:script|style|title)>)/
const WORD = /(?:출처: GenRank\.com|\d{4}\.\d\d\.\d\d 측정 주|"[^"]*"|[^\s"])+/g
const fold = line =>
	(line.match(WORD) || []).reduce((out, word) => {
		const last = out.at(-1)
		if (!last || last.length + word.length >= 100) return [...out, word]
		return [...out.slice(0, -1), `${last} ${word}`]
	}, [])
export const format = html =>
	html
		.split(RAW)
		.flatMap((text, i) => (i % 2 ? [text] : text.split('\n').flatMap(fold)))
		.filter(Boolean)
		.join('\n') + '\n'

/* 2. README의 ‘찾은 사실’을 저장된 답에서 다시 센다. 화면과 문서의 수가 갈라지지 않는다 */
export function synced(readme) {
	const moved = R.toys.filter(t => t.was !== t.now).map(t => `${t.name} ${change(t, R.now)}`)
	const facts = tell('readme', {
		...{from: R.db.weeks[0], week: R.week, weeks: R.db.weeks.length, n: R.questions.length},
		...{all: R.all, dogs: R.dogs, moved: moved.join(',\n  ') || '바뀐 장난감 없음'}
	})
	return readme.replace(/(<!-- 집계 -->\n)[^]*?(\n<!-- 집계 끝 -->)/, (_, a, b) => a + facts + b)
}

/* 3. 쪽마다 다른 공유 그림 og/<쪽>.png. 왼쪽은 개 눈, 오른쪽은 사람 눈. 풀은 assets/og의 그림이다 */
function drawOg({t = R.LEAD.t, c = R.LEAD.c, floor = 'lawn', line}) {
	const base = rgb(FLOORS[floor].color)
	const tint = k => hex(base.map(v => Math.min(255, v * k)))
	const ground = fs.readFileSync(`assets/og/${floor === 'wood' ? 'wood' : 'grass'}.svg`, 'utf8')
	const toy = tell(`og_${t.shape}`, {a: c.hex[0], b: c.hex.at(-1)})
	const human = ground.replace('<!--toy-->', toy).replace(/k(\d\.\d+)/g, (_, k) => tint(+k))
	const words = line.length > 22 ? `${line.slice(0, 21).replace(/\s\S*$/, '')}…` : line
	const dog = human.replace(/#[0-9a-f]{6}/g, dogHex)
	const svg = tell('og', {human, dog, line: esc(words), week: R.week})
	const cached = `node_modules/.cache/og/${R.hash(svg)}.png`
	if (!fs.existsSync(cached)) {
		const fontFiles = ['Jua', 'LawnKorSansKR'].map(name => `assets/fonts/${name}-Regular.ttf`)
		const image = new Resvg(svg, {font: {fontFiles, loadSystemFonts: false}}).render().asPng()
		fs.mkdirSync(path.dirname(cached), {recursive: true})
		fs.writeFileSync(cached, image)
	}
	return fs.readFileSync(cached)
}

/* 4. 쓰기, 보기, 올리기 */
/** 화면에 나올 수 있는 글자만 남긴다. OFL의 예약 이름 때문에 Plex를 Lawn Kor로 바꿔 둔 파일을 쓴다 */
const PLEX = 'LawnKorSansKR'
const FONTS = {jua: 'Jua-Regular', 'plex-400': `${PLEX}-Regular`, 'plex-600': `${PLEX}-SemiBold`}
async function build(out = 'dist') {
	fs.rmSync(out, {recursive: true, force: true}) // 목록에서 빠진 이름의 옛 쪽을 남기지 않는다
	const put = (file, data) => {
		const target = path.join(out, file)
		fs.mkdirSync(path.dirname(target), {recursive: true})
		fs.writeFileSync(target, data)
	}
	const htmls = writeSite(put, format, drawOg)
	for (const [file, code] of CODE) put(`js/${version}/${file}`, code) // 판마다 다른 폴더
	const now = JSON.stringify(R.now)
	for (const [file, data] of [...R.arts, ['style.css', STYLE], [R.nowFile, now]]) put(file, data)
	const copy = (from, to) => fs.cpSync(from, path.join(out, to), {recursive: true})
	copy('assets/icon.svg', 'icon.svg')
	copy('assets/sound', 'sound')
	copy('docs/phone', 'phone')
	for (const f of ['status', 'genrank_toys', 'official_toys'])
		copy(`data/${f}.json`, `data/${f}.json`)
	for (const f of ['OFL-Jua.txt', 'OFL-IBMPlexSansKR.txt']) copy(`assets/fonts/${f}`, `f/${f}`)
	const ascii = String.fromCharCode(...Array.from({length: 95}, (_, i) => i + 32))
	const letters = [...new Set(htmls.join('') + codeText + now + ascii)].join('')
	for (const [name, file] of Object.entries(FONTS)) {
		const font = fs.readFileSync(`assets/fonts/${file}.ttf`)
		put(`f/${name}.woff2`, await subsetFont(font, letters, {targetFormat: 'woff2'}))
	}
	fs.writeFileSync('README.md', synced(fs.readFileSync('README.md', 'utf8')))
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
	const told = () => console.log(`http://127.0.0.1:${port}/`)
	http.createServer(answer).listen(port, '127.0.0.1', told)
}
/** 화면이 부르는 파일, HTML, 새 주를 알리는 status.json 순서로 올린 뒤 옛 쪽을 지운다.
    옛 화면이 읽을 지난 판의 모듈과 답 파일(now-*)은 남긴다 */
function deploy(root = process.env.WEB_ROOT) {
	if (!root) throw new Error('WEB_ROOT를 정해 주세요')
	const last = '--exclude=/data/status.json'
	const copy = (...more) =>
		execFileSync('rsync', [...more, '-a', '--chmod=D755,F644', 'dist/', `${root}/`])
	copy('--exclude=*.html', last)
	copy(last)
	copy('--delete', '--exclude=/data/now-*', '--exclude=/js/*', '--exclude=/*.mjs')
}
if (process.argv[1] === import.meta.filename) {
	const has = name => process.argv.includes(`--${name}`)
	if (!has('serve') || !fs.existsSync('dist/index.html')) await build()
	if (has('deploy')) deploy()
	if (has('serve')) serve()
}
