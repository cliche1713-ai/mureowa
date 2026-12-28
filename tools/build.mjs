// data/ → dist/ 정적 사이트. 주소와 쪽마다 다른 제목, 설명, 공유 그림은 src/pages.mjs에 있다.
// 여기서는 HTML 줄 나누기, 글꼴 줄이기, README의 수 맞추기, npm start(--serve), 올리기(--deploy)를 맡는다.
import {execFileSync} from 'node:child_process'
import fs from 'node:fs'
import http from 'node:http'
import path from 'node:path'
import subsetFont from 'subset-font'

/* 1. HTML 줄 나누기: 덩어리 태그마다 줄을 바꾸고 100자에서 접는다. 보이는 글은 바뀌지 않는다 */
const RAW = /(<(script|style|title)\b.*?<\/\2>)/s
const NAMES =
	'meta|link|header|nav|main|footer|section|div|p|ul|li|h[1-3]|table|caption|thead|tbody|tr|t[hd]|' +
	'blockquote|figure|figcaption|details|summary|canvas|label|select|option|svg|ellipse'
const OPEN = new RegExp(`\\s*(<(?:${NAMES})\\b)`, 'gi')
const CLOSE = new RegExp(`(</(?:section|div|ul|table|tbody|figure|details|main|footer)>)\\s*`, 'gi')
/* 늘 붙어 다녀야 읽히는 말은 한 낱말로 센다 */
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
	const pieces = html.split(RAW).filter((_, i) => i % 3 < 2)
	const lines = pieces.flatMap((piece, i) =>
		i % 2 ? [piece] : piece.replace(OPEN, '\n$1').replace(CLOSE, '$1\n').split('\n').flatMap(fold)
	)
	return `${lines.filter(Boolean).join('\n')}\n`
}

/* 2. 글꼴: 화면에 나올 수 있는 글자만 남긴다. OFL의 예약 이름 때문에 Plex를 Lawn Kor로 바꿔 둔 파일을 쓴다 */
const FONTS = {
	...{jua: 'Jua-Regular', 'plex-400': 'LawnKorSansKR-Regular', 'plex-600': 'LawnKorSansKR-SemiBold'}
}
const ASCII = Array.from({length: 95}, (_, i) => String.fromCharCode(i + 32)).join('')
async function webFonts(text) {
	const letters = [...new Set(text + ASCII + '가나다라마바사아자차카타파하')].join('')
	const read = file => fs.readFileSync(`assets/fonts/${file}`)
	const fonts = Object.entries(FONTS).map(async ([name, file]) => [
		`${name}.woff2`,
		Buffer.from(await subsetFont(read(`${file}.ttf`), letters, {targetFormat: 'woff2'}))
	])
	const licenses = ['OFL-Jua.txt', 'OFL-IBMPlexSansKR.txt'].map(file => [file, read(file)])
	return [...(await Promise.all(fonts)), ...licenses]
}

/* 3. README의 ‘찾은 사실’은 docs/facts.md의 틀에 최신 집계를 넣어 다시 쓴다. 화면과 문서의 수가 갈라지지 않는다 */
export const facts = async (file = 'docs/facts.md') => {
	const {COMMON, now} = await import('../src/render.mjs')
	const {byAi, toys, weekNow, weekWas, withCore} = await import('../src/stats.mjs')
	const {mustache, weekChange} = await import('../src/view.mjs')
	const byName = Object.fromEntries(byAi.map((a, i) => [`ai${i + 1}`, `${a.ai} ${a.red}편`]))
	const moves = toys.map(t => `${t.name} ${weekChange(t, now)}`).join(', ')
	const more = {...byName, moves, wide: withCore.red, wideSight: withCore.redSight}
	const weeks = {wasColored: weekWas.colored, nowColored: weekNow.colored}
	return mustache(fs.readFileSync(file, 'utf8').trim(), {...COMMON, ...more, ...weeks})
}
const MARK = /(<!-- 집계 -->\n)[\s\S]*?(\n<!-- 집계 끝 -->)/
export const synced = async text => {
	const latest = await facts()
	return text.replace(MARK, (_, start, end) => start + latest + end)
}

/* 4. npm start: dist/를 127.0.0.1에서 연다 */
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
	const ready = () => console.log(`http://127.0.0.1:${port}/`)
	http.createServer(answer).listen(port, '127.0.0.1', ready)
}
/** WEB_ROOT로 올린다. 화면이 부르는 파일, HTML, 새 주를 알리는 status.json 순서다.
    마지막에 옛 쪽을 지우되, 열려 있는 옛 화면이 읽을 지난 답 파일은 남긴다 */
function deploy(root = process.env.WEB_ROOT) {
	if (!root) throw new Error('WEB_ROOT를 정해 주세요')
	const last = '--exclude=/data/status.json'
	const always = ['-a', '--chmod=D755,F644', 'dist/', `${root}/`]
	const copy = (...more) => execFileSync('rsync', [...more, ...always])
	copy('--exclude=*.html', last)
	copy(last)
	copy('--delete', '--exclude=/data/now-*')
}
if (process.argv[1] === import.meta.filename) {
	const has = name => process.argv.includes(`--${name}`)
	if (!has('serve') || !fs.existsSync('dist/index.html')) {
		const {writeSite} = await import('../src/pages.mjs')
		fs.rmSync('dist', {recursive: true, force: true}) // 목록에서 빠진 이름의 옛 쪽을 남기지 않는다
		fs.writeFileSync('README.md', await synced(fs.readFileSync('README.md', 'utf8')))
		console.log(`dist/에 ${await writeSite('dist', {format, webFonts})}쪽을 씀`)
	}
	if (has('deploy')) deploy()
	if (has('serve')) serve()
}
