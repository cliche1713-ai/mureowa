// data/ → dist/ 정적 사이트. 주소와 쪽마다 다른 제목, 설명, 공유 그림은 src/pages.mjs에 있고,
// 여기서는 HTML 줄 나누기, 글꼴 줄이기, npm start(--serve)를 맡는다.
import fs from 'node:fs'
import http from 'node:http'
import path from 'node:path'
import subsetFont from 'subset-font'

/* HTML 줄 나누기: 덩어리 태그마다 줄을 바꾸고 깊이만큼 들여 쓴다. 보이는 글은 바뀌지 않는다 */
const WIDTH = 100
const FLAT = '!doctype|html|head|body'
const VOID = 'meta|link|input|img|!doctype'
const NAMES =
	`${FLAT}|${VOID}|header|nav|main|footer|section|div|p|ul|li|h[1-3]|table|caption|thead|tbody|tr|` +
	't[hd]|blockquote|figure|figcaption|details|summary|canvas|button|label|select|option|svg|ellipse'
const RAW = /(<(script|style|title)\b.*?<\/\2>)/s
const BLOCK = new RegExp(`(</?(?:${NAMES})(?=[\\s>])(?:"[^"]*"|[^">])*>)`, 'i')
const is = (names, tag) => new RegExp(`^</?(${names})\\b`, 'i').test(tag)
/* 늘 붙어 다녀야 읽히는 말은 한 낱말로 센다 */
const WORD = /(?:출처: GenRank\.com|\d{4}\.\d\d\.\d\d 측정 주|"[^"]*"|[^\s"])+/g

export function format(html) {
	const lines = []
	let depth = 0
	const write = text => {
		const pad = '  '.repeat(depth)
		let line = ''
		for (const word of text.match(WORD) || []) {
			if (line && pad.length + line.length + 1 + word.length > WIDTH) {
				lines.push(pad + line)
				line = ''
			}
			line += line ? ` ${word}` : word
		}
		if (line) lines.push(pad + line)
	}
	const close = (tag, from) => {
		const one = lines.slice(from).map(line => line.trim())
		const joined = one.join('') + tag
		if (one.length > 2 || joined.length + depth * 2 > WIDTH) return write(tag)
		lines.splice(from, one.length, '  '.repeat(depth) + joined)
	}
	const opened = []
	html.split(RAW).forEach((part, i) => {
		if (i % 3 === 1) lines.push(part)
		if (i % 3) return
		part.split(BLOCK).forEach((piece, k) => {
			if (!(k % 2)) return write(piece)
			if (is(VOID, piece) || piece.endsWith('/>')) return write(piece)
			const step = is(FLAT, piece) ? 0 : 1
			if (piece.startsWith('</')) {
				depth -= step
				return close(piece, opened.pop())
			}
			opened.push(lines.length)
			write(piece)
			depth += step
		})
	})
	return `${lines.join('\n')}\n`
}

/* 글꼴: 화면에 나올 수 있는 글자만 남긴다. OFL의 예약 이름 때문에 Plex를 Lawn Kor로 바꿔 둔 파일을 쓴다 */
const FONTS = [
	['jua', 'Jua-Regular'],
	['plex-400', 'LawnKorSansKR-Regular'],
	['plex-600', 'LawnKorSansKR-SemiBold']
]
const ALWAYS =
	Array.from({length: 95}, (_, i) => String.fromCharCode(i + 32)).join('') +
	'가나다라마바사아자차카타파하'
async function webFonts(text) {
	const letters = [...new Set(text + ALWAYS)].join('')
	const read = file => fs.readFileSync(`assets/fonts/${file}`)
	const licenses = ['OFL-Jua.txt', 'OFL-IBMPlexSansKR.txt'].map(file => [file, read(file)])
	const fonts = FONTS.map(async ([name, file]) => [
		`${name}.woff2`,
		Buffer.from(await subsetFont(read(`${file}.ttf`), letters, {targetFormat: 'woff2'}))
	])
	return [...(await Promise.all(fonts)), ...licenses]
}

/* npm start: dist/를 127.0.0.1에서 연다 */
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

if (process.argv[1] === import.meta.filename) {
	const serving = process.argv.includes('--serve')
	if (!serving || !fs.existsSync('dist/index.html')) {
		const {writeSite} = await import('../src/pages.mjs')
		console.log(`dist/에 ${await writeSite('dist', {format, webFonts})}쪽을 씀`)
	}
	if (serving) serve()
}
