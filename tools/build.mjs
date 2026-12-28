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
import subsetFont from 'subset-font'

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
	const {change, dots} = await import('../src/app.mjs')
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

/* 4. 쓰기, 보기, 올리기 */
async function build(out = 'dist') {
	const {codeText, writeSite} = await import('../src/pages.mjs')
	const {now} = await import('../src/render.mjs')
	fs.rmSync(out, {recursive: true, force: true}) // 목록에서 빠진 이름의 옛 쪽을 남기지 않는다
	const put = (file, data) => {
		const target = path.join(out, file)
		fs.mkdirSync(path.dirname(target), {recursive: true})
		fs.writeFileSync(target, data)
	}
	const htmls = writeSite(put, format)
	await writeFonts(put, htmls.join('') + codeText + JSON.stringify(now))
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
