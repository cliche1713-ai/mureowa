// npm run build 뒤에 돌린다. 파일의 크기와 순서, 안내 문구의 자리를 본다.
import assert from 'node:assert/strict'
import {execFileSync} from 'node:child_process'
import fs from 'node:fs'
import test from 'node:test'
import {JSDOM} from 'jsdom'
import {NOTICE} from '../src/app.mjs'
import {format} from '../tools/build.mjs'

const read = file => fs.readFileSync(file, 'utf8')
const plain = e => e.textContent.replace(/\s+/g, ' ')

/* 크기: 읽는 쪽이 파일과 쪽을 끝까지 읽을 수 있게 둔다 */
test('첫 HTML은 34,500바이트, 글과 코드는 파일마다 11,000바이트, 한 줄은 100자 안이다', () => {
	const size = file => fs.statSync(file).size
	assert.ok(size('dist/index.html') <= 34500, `${size('dist/index.html')}`)
	const readme = read('README.md')
	assert.ok(readme.indexOf('## 쓴 GenRank.com API v2 경로') < 350)
	for (const [, file] of readme.matchAll(/(?:\]\(|src=")((?:docs|src|data)[^)"]*)/g))
		assert.ok(fs.existsSync(file), file)
	const all = execFileSync('git', ['ls-files', '-co', '--exclude-standard'], {encoding: 'utf8'})
	const texts = all
		.split('\n')
		.filter(f => /\.(mjs|css|md|json)$/.test(f) && !/^(data\/|package-lock)/.test(f))
		.filter(f => fs.existsSync(f))
	for (const file of texts) assert.ok(size(file) <= 11000, `${file} ${size(file)}`)
	/* 앞에서부터 세어 화면을 정하는 세 파일은 65,000, 그림만 그리는 yard.mjs를 뺀 모두는 80,000 안이다 */
	let sum = 0
	for (const file of texts.sort()) {
		sum += size(file)
		if (/design|pages|render/.test(file)) assert.ok(sum <= 65000, `${file} ${sum}`)
		if (/webcam/.test(file)) assert.ok(sum <= 80000, `${file} ${sum}`)
	}
	const app = read('src/app.mjs').split('\n').slice(0, 50).join('\n')
	for (const kind of ['empty', 'slow', 'api', 'nocam'])
		assert.ok(
			app.includes(`${kind}: `) && read('dist/how/index.html').includes(`demo=${kind}`),
			kind
		)
	assert.match(NOTICE.api('2026.12.27').join(), /GenRank\.com.*2026\.12\.27/)
	for (const file of texts.filter(f => /mjs$|css$|README/.test(f)))
		for (const line of read(file).split('\n')) assert.ok(line.length <= 100, `${file} ${line}`)
	const top = read('src/pages.mjs').split('\n').slice(0, 55).join('\n')
	for (const s of ['ROUTES = [', 'seoTags', 'og:image', 'sitemap', 'writeSite'])
		assert.ok(top.includes(s), s)
	const text = html => plain(new JSDOM(html).window.document.body).trim()
	const long = `<body><p>${'개 눈 화면에서 잰 색 차이 '.repeat(20)}<a href="/q/">질문</a></p></body>`
	assert.equal(text(format(long)), text(long))
})
