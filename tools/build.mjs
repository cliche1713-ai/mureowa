// data/ → dist/ 정적 사이트. 주소와 제목은 src/pages.mjs의 ROUTES에 있고, 주소 하나마다 파일을 쓴다.
// 사용: node tools/build.mjs [--serve] [--deploy(WEB_ROOT로 올림)]
import {execFileSync} from 'node:child_process'
import fs from 'node:fs'
import http from 'node:http'
import path from 'node:path'
import subsetFont from 'subset-font'
import {writeSite} from '../src/pages.mjs'
import {CODE, STYLE, arts, codeText, version} from '../src/sections.mjs'
import * as T from '../src/tally.mjs'
import {change} from '../src/toybox.mjs'
import {dots} from '../src/vision.mjs'

/* 1. README의 ‘찾은 사실’을 저장된 답에서 다시 센다. 화면과 문서의 수가 갈라지지 않는다 */
export function synced(readme) {
	const {all, dogs, db, week, now, toys, LEAD} = T
	const plain = html => html.replace(/<[^>]+>/g, '').replace(/\s+/g, ' ')
	const moved = toys.filter(t => t.was !== t.now).map(t => `${t.name} ${plain(change(t, now))}`)
	const facts = `${dots(db.weeks[0])}~${dots(week)} 측정 주 ${db.weeks.length}주, 강아지 질문 5개의 답을 셌습니다.

- **강아지 장난감 AI 답변 ${dogs.total}편 중 색이나 시인성을 말한 답은 ${dogs.colored}편, 개가 잘 보는 색을
  설명한 답은 ${dogs.sight}편.** 색을 ${dogs.grade}편은 단단함과, ${dogs.wear}편은 교체·회수와 함께 말했습니다.
- 반려동물 장난감 전체(질문 6개, ${all.total}편)로 넓혀도 개 눈 설명은 ${all.sight}편입니다.
- 처음 떨어지는 장난감은 전체 ${all.total}편에서 색을 확인한 ${toys.length}종 중 가장 자주 등장한 빨간
  ${LEAD.t.name}(${LEAD.t.count}편, 강아지 질문만 보면 ${LEAD.t.dogs}편)입니다.
- 지난주와 이번 주: ${moved.join(',\n  ') || '바뀐 장난감 없음'}.`
	return readme.replace(/(<!-- 집계 -->\n)[^]*?(\n<!-- 집계 끝 -->)/, (_, a, b) => a + facts + b)
}

/* 2. 쓰기 */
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
	const htmls = writeSite(put)
	for (const [file, code] of CODE) put(`js/${version}/${file}`, code) // 판마다 다른 폴더
	const now = JSON.stringify(T.now)
	for (const [file, data] of [...arts, ['style.css', STYLE], [T.nowFile, now]]) put(file, data)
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

/* 3. 보기와 올리기 */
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
