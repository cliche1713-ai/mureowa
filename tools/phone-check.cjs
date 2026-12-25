// 폭 여섯에서 배치를 재고 화면을 찍어 docs/phone-check.json과 docs/phone/에 쓴다.
// 사용: PLAYWRIGHT=<playwright-core> CHROMIUM=<실행 파일> node tools/phone-check.cjs <주소>
const {chromium} = require(process.env.PLAYWRIGHT || 'playwright-core')
const fs = require('fs')
const base = (process.argv[2] || 'http://127.0.0.1:4120').replace(/\/$/, '')
const SIZES = {320: 640, 360: 800, 390: 844, 414: 896, 768: 1024, 1280: 800}
const {phonePages} = require('../tests/cases.json')

/** 쪽 안에서 센다: 가로로 넘친 것, 44px보다 낮은 단추, 15px보다 작은 글자, 잘린 글자, 갈라진 숫자 */
function measure() {
	const TAPS =
		'button, select, input:not([type=radio]):not([type=file]), .btn, .link, .chips label, ' +
		'summary, nav a, .idx a'
	const TIGHT = '.nb, .btn, h1, h2, .big, .chips span, .ask-table td'
	const width = document.documentElement.clientWidth
	const box = e => e.getBoundingClientRect()
	const px = e => parseFloat(getComputedStyle(e).fontSize)
	const seen = e =>
		box(e).width > 1 && box(e).height > 1 && getComputedStyle(e).visibility !== 'hidden'
	const text = e => [...e.childNodes].some(n => n.nodeType === 3 && n.textContent.trim())
	const all = [...document.querySelectorAll('body *')].filter(
		e => seen(e) && !e.closest('.skip, svg, .ask-table thead')
	)
	const bad = {
		over: all.filter(e => box(e).right > width + 0.5 || box(e).left < -0.5),
		tap: all.filter(e => e.matches(TAPS) && box(e).height < 44),
		small: all.filter(e => text(e) && px(e) < 15),
		cut: all.filter(e => e.matches(TIGHT) && e.clientWidth && e.scrollWidth > e.clientWidth + 1),
		wrap: all.filter(e => e.matches('span.nb') && e.getClientRects().length > 1)
	}
	const eye = document.querySelector('#eye')
	const name = e => `${e.tagName}.${e.className} ${e.textContent.trim().slice(0, 16)}`
	return {
		scroll: document.documentElement.scrollWidth,
		...Object.fromEntries(Object.entries(bad).map(([key, list]) => [key, list.length])),
		eye: eye && Math.round(box(eye).bottom + scrollY),
		worst: Object.values(bad).flat().slice(0, 5).map(name)
	}
}
/** 첫 화면, 근거표, 색 고르기, 카메라를 찍고, 장난감을 찾은 상태로 끝낸다 */
async function takePhotos(page, w) {
	const save = name => page.screenshot({path: `docs/phone/${name}-${w}.png`})
	await page.evaluate(() => (document.documentElement.style.scrollBehavior = 'auto'))
	await save('home')
	const parts = {table: '.ask-table', colors: '#colors', cam: '#cam'}
	for (const [name, at] of Object.entries(w < 700 ? parts : {})) {
		await page.locator(at).evaluate(e => {
			scrollTo(0, (e.previousElementSibling.closest('h3') || e).offsetTop - 12)
		})
		await page.waitForTimeout(700)
		await save(name)
	}
	await page.evaluate(() => scrollTo(0, 0))
	await page.click('#eye')
	await page.waitForSelector('.duo')
	await page.waitForTimeout(900)
	if (w < 700) await save('result')
}
async function check(browser, [size, height]) {
	const w = Number(size)
	const phone = {isMobile: w < 1000, hasTouch: w < 1000}
	const page = await browser.newPage({viewport: {width: w, height}, locale: 'ko-KR', ...phone})
	const rows = []
	const add = async p => rows.push({p, w, h: height, ...(await page.evaluate(measure))})
	for (const p of phonePages) {
		await page.goto(base + p)
		await page.evaluate(() => document.fonts.ready)
		await page.waitForTimeout(900)
		await add(p)
		if (p !== '/') continue
		await takePhotos(page, w)
		await add('/ 찾은 뒤')
	}
	return rows
}
;(async () => {
	const browser = await chromium.launch({executablePath: process.env.CHROMIUM})
	const all = await Promise.all(Object.entries(SIZES).map(size => check(browser, size)))
	await browser.close()
	const rows = all.flat()
	const bad = rows.filter(r => r.worst.length || r.scroll > r.w)
	for (const r of bad) console.log(r.w, r.p, r.worst)
	for (const r of rows) delete r.worst
	fs.writeFileSync('docs/phone-check.json', `${JSON.stringify(rows, null, 1)}\n`)
	console.log(`${rows.length}번 잼, 어긋난 쪽 ${bad.length}`)
	process.exitCode = bad.length ? 1 : 0
})()
