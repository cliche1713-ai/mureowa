// web/data/ → dist/ 정적 사이트. 주소와 제목은 src/pages.mjs의 ROUTES에 있고, 주소 하나마다 파일을 쓴다.
// 사용: node tools/build.mjs [--serve] [--deploy(WEB_ROOT로 올림)]
import {execFileSync} from 'node:child_process'
import fs from 'node:fs'
import path from 'node:path'
import subsetFont from 'subset-font'
import {change, dots, josa, tint} from '../src/links.mjs'
import {ROUTES, writeSite} from '../src/pages.mjs'
import {CODE, STYLE, codeText, version} from '../src/shell.mjs'
import * as T from '../src/site.mjs'
import {check} from './check.mjs'
import {serve} from './serve.mjs'

/* 1. README의 ‘한 질문을 따라가면’과 ‘찾은 사실’을 저장된 답에서 다시 센다. 화면과 문서의 수가 갈라지지 않는다 */
export function synced(readme, {all, dogs, db, week, now, toys, LEAD} = T) {
	const plain = html => html.replace(/<[^>]+>/g, '').replace(/\s+/g, ' ')
	const moved = toys.filter(t => t.was !== t.now).map(t => `${t.name} ${plain(change(t, now))}`)
	const facts = `${dots(db.weeks[0])}~${dots(week)} 측정 주 ${db.weeks.length}주, 강아지 질문 5개의 답을 셌습니다.

- **강아지 장난감 AI 답변 ${dogs.total}편 중 색이나 시인성을 말한 답은 ${dogs.colored}편, 개가 잘 보는 색을
  설명한 답은 ${dogs.sight}편.** 색을 ${dogs.grade}편은 단단함과, ${dogs.wear}편은 교체·회수와 함께 말했습니다.
- 반려동물 장난감 전체(질문 6개, ${all.total}편)로 넓혀도 개 눈 설명은 ${all.sight}편입니다.
- 처음 떨어지는 장난감은 전체 ${all.total}편에서 색을 확인한 ${toys.length}종 중 가장 자주 등장한 ${tint(LEAD.c)}
  ${LEAD.t.name}(${LEAD.t.count}편, 강아지 질문만 보면 ${LEAD.t.dogs}편)입니다.
- 지난주와 이번 주: ${moved.join(',\n  ') || '바뀐 장난감 없음'}.`
	const fill = (text, mark, body) => text.replace(
		new RegExp(`(<!-- ${mark} -->\\n)[^]*?(\\n<!-- ${mark} 끝 -->)`), (_, a, b) => a + body + b)
	return fill(fill(readme, '집계', facts), '예시', trail(LEAD))
}
/** 가장 자주 나온 장난감으로, 질문에서 개 눈 실험까지 실제 주소와 그 쪽의 제목 */
function trail({t}) {
	const {ask} = T.toys.find(x => x.id === t.id)
	const steps = [
		[`/q/${ask.slug}/`, `AI에게 물은 질문. 답 ${ask.total}편 중 ${ask.n}편이 ${josa(t.name, '를', '을')} 말함`],
		[`/b/${t.id}/`, '그 장난감. 열면 풀숲에 떨어지고, 개 눈으로 찾음'],
		['/floor/wood/', '같은 장난감들을 마루에서 보면'],
		['/b/kong/', '브랜드가 나온 답과 측정 주']
	]
	const site = 'https://mureowa.kms.hertalab.com'
	const row = ([url, what]) => `| [\`${url}\`](${site}${url}) | ${what} | ${
		ROUTES.find(r => r.url === url).title} |`
	return `| 주소 | 하는 일 | 그 쪽의 제목 |\n|---|---|---|\n${steps.map(row).join('\n')}`
}

/* 2. 쓰기 */
/** 화면에 나올 수 있는 글자만 남긴다. OFL의 예약 이름 때문에 Plex를 Lawn Kor로 바꿔 둔 파일을 쓴다 */
const PLEX = 'LawnKorSansKR'
const FONTS = {jua: 'Jua-Regular', 'plex-400': `${PLEX}-Regular`, 'plex-600': `${PLEX}-SemiBold`}
async function build(out = 'dist') {
	fs.rmSync(out, {recursive: true, force: true}) // 목록에서 빠진 이름의 옛 쪽을 남기지 않는다
	const {htmls, write} = writeSite(out)
	for (const [file, code] of CODE) write(`js/${version}/${file}`, code) // 판마다 다른 폴더
	const now = JSON.stringify(T.now)
	for (const [file, data] of [...T.arts, ['style.css', STYLE], [T.nowFile, now]]) write(file, data)
	const copy = (from, to) => fs.cpSync(from, path.join(out, to), {recursive: true})
	for (const f of ['icon.svg', 'knob.svg', 'toys.svg']) copy(`web/assets/${f}`, f)
	copy('web/assets/sound', 'sound')
	copy('web/phone', 'phone')
	for (const f of ['status', 'genrank_toys', 'official_toys', 'color_rules'])
		copy(`web/data/${f}.json`, `data/${f}.json`)
	for (const f of ['OFL-Jua.txt', 'OFL-IBMPlexSansKR.txt']) copy(`web/assets/fonts/${f}`, `f/${f}`)
	const ascii = String.fromCharCode(...Array.from({length: 95}, (_, i) => i + 32))
	const letters = [...new Set(htmls.join('') + codeText + now + ascii)].join('')
	for (const [name, file] of Object.entries(FONTS)) {
		const font = fs.readFileSync(`web/assets/fonts/${file}.ttf`)
		write(`f/${name}.woff2`, await subsetFont(font, letters, {targetFormat: 'woff2'}))
	}
	fs.writeFileSync('README.md', synced(fs.readFileSync('README.md', 'utf8')))
	const {told, bad} = check(out)
	console.log(told)
	if (bad.length) throw new Error(`쪽 검사에서 걸림:\n${bad.join('\n')}`) // 올리기 전에 멈춘다
}

/* 3. 올리기 */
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
