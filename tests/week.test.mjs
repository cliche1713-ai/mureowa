// 새 측정 주가 들어올 때: 갱신 일정, 남아야 하는 주소, 첫 화면이 따라가는지
import assert from 'node:assert/strict'
import {execFileSync} from 'node:child_process'
import fs from 'node:fs'
import os from 'node:os'
import path from 'node:path'
import test from 'node:test'
import {ROUTES} from '../src/pages.mjs'
import {brands, db} from '../src/site.mjs'

const read = file => fs.readFileSync(file, 'utf8')
test('정기 갱신: 타이머는 매일, 워크플로는 월·수에 돌고 올릴 때는 돌지 않으며, 키가 없으면 그냥 끝난다', () => {
	const timer = read('docs/mureowa-refresh.timer')
	assert.match(timer, /^OnCalendar=\*-\*-\* 06:35 Asia\/Seoul$/m)
	assert.match(timer, /^Persistent=true$/m)
	const flow = read('docs/weekly-refresh.yml')
	assert.deepEqual([...flow.matchAll(/cron: '(.+)'/g)].map(m => m[1]), ['20 21 * * 0', '20 21 * * 2'])
	assert.ok(/^ {2}workflow_dispatch:$/m.test(flow) && !/^ {2}(push|pull_request)/m.test(flow))
	const script = flow.split('run: |\n')[1].replace(/^ {10}/gm, '')
	const env = {PATH: '', GENRANK_API_KEY: ''}
	const out = execFileSync('/bin/bash', ['-e', '-c', script], {env, encoding: 'utf8'})
	assert.match(out, /키가 없어 쉽니다/)
	assert.ok(!/\/home\/\w|\/srv\//.test(timer + flow + read('README.md')))
})
/** 다음 주 답(made)이 들어온 저장소를 임시 폴더에 만들고, 거기서 주소와 첫 화면을 다시 뽑는다 */
const WEEK = new Date(Date.parse(db.weeks.at(-1)) + 7 * 864e5).toISOString().slice(0, 10)
function nextWeek(t, made) {
	const dir = fs.mkdtempSync(path.join(os.tmpdir(), 'mureowa-'))
	t.after(() => fs.rmSync(dir, {recursive: true}))
	for (const from of ['src', 'tools', 'web/data', 'web/assets/toys.svg', 'package.json'])
		fs.cpSync(from, path.join(dir, from), {recursive: true})
	fs.symlinkSync(path.resolve('node_modules'), path.join(dir, 'node_modules'))
	const next = {...db, weeks: [...db.weeks, WEEK], answers: [...db.answers, ...made]}
	fs.writeFileSync(path.join(dir, 'web/data/genrank_toys.json'), JSON.stringify(next))
	const script = `const {ROUTES, pageHtml} = await import('./src/pages.mjs')
const {LEAD, now, week} = await import('./src/site.mjs')
const [home] = ROUTES
console.log(JSON.stringify({week, urls: ROUTES.map(r => r.url), lead: LEAD.key, now,
	blank: ROUTES.filter(r => r.og.noColor).length, desc: home.desc, html: pageHtml(home)}))`
	const args = ['--input-type=module', '-e', script]
	return JSON.parse(execFileSync(process.execPath, args, {cwd: dir, encoding: 'utf8', maxBuffer: 1e8}))
}
test('새 측정 주가 들어와도 있던 주소가 모두 남고, 가장 잦은 장난감이 바뀌면 첫 화면이 따라간다', t => {
	const say = {
		'kong-classic': '일반 빨간 콩보다 단단한 검은색 고무 제품이 따로 있습니다.',
		'kong-extreme': '콩(KONG) 익스트림: 일반 빨간 콩보다 검은색 고무 배합이 더 단단합니다.'
	}
	const next = nextWeek(t, Array.from({length: 200}, (_, i) => ({
		q: 'durable-toys-dogs-chew-lot-ko', week: WEEK, ai: `test/${i}`, names: ['kong'],
		toys: i ? ['kong-extreme'] : Object.keys(say), brands: ['KONG'], say, colors: []
	})))
	assert.equal(next.week, WEEK)
	const urls = new Set(next.urls)
	for (const {url} of ROUTES) assert.ok(urls.has(url), url)
	assert.ok(brands.length >= 92 && next.blank === ROUTES.filter(r => r.og.noColor).length)
	assert.equal(next.lead, 'kong-extreme.black')
	assert.match(next.desc, /KONG 익스트림 검정을/)
	assert.match(next.html, /AI가 고른 검정 장난감이 숨었습니다/)
	assert.ok(next.html.includes(`${WEEK.replaceAll('-', '.')} 측정 주`))
	assert.deepEqual(next.now.picks.map(q => [q.toy, q.color]), [['kong-extreme', 'black']])
})
test('편수가 지난주와 모두 같은 주에도 첫 구역에 장난감 쪽 링크와 편수가 있다', t => {
	const last = db.answers.filter(a => a.week === db.weeks.at(-1))
	const {now: same, html} = nextWeek(t, last.map(a => ({...a, week: WEEK})))
	assert.ok(same.toys.every(t => t.was === t.now))
	const weekly = html.slice(html.indexOf('id="weekly"'), html.indexOf('id="found"'))
	assert.match(weekly, /지난주와 모두 같습니다/)
	const [id] = same.lead.split('.')
	assert.ok(weekly.includes(`<a href="/b/${id}/">`) && /genrank\.com\/ko-kr\/e\//.test(weekly))
	assert.match(weekly.replace(/\s/g, ' '), /\d+편 중 \d+편 → [\d.]+ \d+편 중 \d+편/)
})
