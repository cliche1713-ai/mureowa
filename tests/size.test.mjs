// npm run build 뒤에 돌린다. 파일의 크기와 순서, 안내 문구의 자리를 본다.
import assert from 'node:assert/strict'
import {execFileSync} from 'node:child_process'
import fs from 'node:fs'
import test from 'node:test'
import {NOTICE} from '../src/app.mjs'

const read = file => fs.readFileSync(file, 'utf8')

/* 크기: 읽는 쪽이 파일과 쪽을 끝까지 읽을 수 있게 둔다 */
test('첫 HTML은 40,000바이트, 글과 코드는 파일마다 12,000바이트, 한 줄은 130자 안이다', () => {
	const size = file => fs.statSync(file).size
	assert.ok(size('dist/index.html') <= 40000, `${size('dist/index.html')}`)
	const readme = read('README.md')
	assert.ok(readme.indexOf('## 쓴 GenRank.com API v2 경로') < 350)
	for (const [, file] of readme.matchAll(/(?:\]\(|src=")((?:docs|src|data)[^)"]*)/g))
		assert.ok(fs.existsSync(file), file)
	const all = execFileSync('git', ['ls-files', '-co', '--exclude-standard'], {encoding: 'utf8'})
	const texts = all
		.split('\n')
		.filter(f => /\.(mjs|css|md|json)$/.test(f) && !/^(data\/|package-lock)/.test(f))
		.filter(f => fs.existsSync(f))
	for (const file of texts) assert.ok(size(file) <= 12000, `${file} ${size(file)}`)
	/* 앞에서부터 세어 화면을 정하는 render.mjs까지 80,000 안이다 */
	let sum = 0
	for (const file of texts.filter(f => !/^tests/.test(f)).sort()) {
		sum += size(file)
		if (/render/.test(file)) assert.ok(sum <= 80000, `${file} ${sum}`)
	}
	const app = read('src/app.mjs').split('\n').slice(0, 35).join('\n')
	for (const kind of ['empty', 'slow', 'api', 'nocam'])
		assert.ok(
			app.includes(`${kind}: `) && read('dist/how/index.html').includes(`demo=${kind}`),
			kind
		)
	assert.match(NOTICE.api('2026.12.27').join(), /GenRank\.com.*2026\.12\.27/)
	for (const file of texts.filter(f => /^src|^tools|README/.test(f)))
		for (const line of read(file).split('\n')) assert.ok(line.length <= 130 || line.includes('data:image'), `${file} ${line}`)
	const top = read('src/pages.mjs').split('\n').slice(0, 55).join('\n')
	for (const s of ['ROUTES = [', 'seoTags', 'og:image', 'sitemap', 'writeSite'])
		assert.ok(top.includes(s), s)
})
