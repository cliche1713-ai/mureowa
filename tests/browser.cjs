// 실제 브라우저로 모든 쪽을 열고, tests/cases.json의 손동작과 끊긴 자료, 카메라를 확인한다.
// 사용: PLAYWRIGHT=<playwright-core> CHROMIUM=<실행 파일> node tests/browser.cjs [주소]
const {chromium} = require(process.env.PLAYWRIGHT || 'playwright-core')
const fs = require('fs')
const {flows, photos} = require('./cases.json')
const U = (process.argv[2] || 'http://127.0.0.1:4120').replace(/\/$/, '')
const NOW = JSON.parse(fs.readFileSync('dist/data/now.json', 'utf8'))
const bad = []
let checked = 0
const ok = (value, name) => {
	checked++
	if (!value) bad.push(name)
}
const ready = p => p.waitForFunction(() => document.documentElement.dataset.ready === '1')

/* 손동작 한 줄은 [동작, 어디, 값] */
const DO = {
	click: (p, at) => p.click(at),
	fill: (p, at, value) => p.fill(at, value),
	check: (p, at) => p.check(at, {force: true}),
	select: (p, at, value) => p.selectOption(at, value),
	focus: (p, at) => p.focus(at),
	key: (p, key) => p.keyboard.press(key),
	wait: (p, ms) => p.waitForTimeout(ms),
	show: (p, at) => p.locator(at).evaluate(e => e.scrollIntoView({behavior: 'instant'})),
	hold: (p, at, delay) => p.click(at, {delay}),
	url: (p, part) => p.waitForURL(url => url.href.includes(part)).then(() => ready(p)),
	tap: async (p, x, y) => {
		await p.evaluate(() => scrollTo({top: 0, behavior: 'instant'}))
		const box = await p.locator('#yard').boundingBox()
		await p.mouse.click(box.x + box.width * x, box.y + box.height * y)
	}
}
const SEE = {
	text: async (p, at, part) => (await p.textContent(at)).includes(part),
	not: async (p, at, part) => !(await p.textContent(at)).includes(part),
	has: (p, at) => p.$(at),
	gone: async (p, at) => !(await p.$(at)),
	hidden: async (p, at) => !(await p.isVisible(at)),
	count: async (p, at, n) => (await p.locator(at).count()) === n,
	attr: async (p, at, name, part) => (await p.getAttribute(at, name)).includes(part),
	sent: (p, part) => p.evaluate(s => window.sent.includes(s), part),
	kept: (p, key) => p.evaluate(k => sessionStorage[k] === '1', key),
	inside: async (p, at) => {
		const box = await p.locator(at).boundingBox()
		return box.y >= 0 && box.y + box.height <= 844
	},
	above: (p, ...pair) =>
		p.evaluate(all => {
			const [a, b] = all.map(s => document.querySelector(s))
			const top = e => e.getBoundingClientRect().top
			return a.compareDocumentPosition(b) & Node.DOCUMENT_POSITION_FOLLOWING && top(a) < top(b)
		}, pair)
}

;(async () => {
	const args = ['--use-fake-device-for-media-stream', '--use-fake-ui-for-media-stream']
	const browser = await chromium.launch({executablePath: process.env.CHROMIUM, args})
	/** store는 저장돼 있던 값, file: 'cut'은 끊긴 답 파일, now는 바꿔치기할 저장된 답(null이면 끊김) */
	const open = async ({open: path, store, file, now, early}) => {
		const viewport = {width: 390, height: 844}
		const p = await (await browser.newContext({viewport, locale: 'ko-KR'})).newPage()
		p.setDefaultTimeout(8000)
		if (now === undefined || !early) p.on('pageerror', e => bad.push(`${path}: ${e.message}`))
		await p.addInitScript(
			value => {
				if (value && !sessionStorage.once) localStorage.setItem('mureowa', value)
				sessionStorage.once = 1
				window.sent = ''
				const writeText = async text => (window.sent = text)
				Object.defineProperty(navigator, 'share', {value: undefined})
				Object.defineProperty(navigator, 'clipboard', {value: {writeText}})
			},
			store?.name ? JSON.stringify(store) : store
		)
		if (file) await p.route('**/now-*.mjs*', route => route.abort())
		if (now !== undefined)
			await p.route('**/data/now.json', route =>
				now ? route.fulfill({json: {...NOW, ...now}}) : route.abort()
			)
		await p.goto(U + path)
		if (!early) await ready(p)
		return p
	}
	const play = async flow => {
		const p = await open(flow)
		for (const [verb, ...rest] of flow.steps)
			if (DO[verb]) await DO[verb](p, ...rest)
			else ok(await SEE[verb](p, ...rest), `${flow.name}: ${verb} ${rest.join(' ')}`)
	}
	/** 모든 주소가 오류 없이 켜지고 가로로 넘치지 않는다 */
	const everyPage = async urls => {
		const p = await open({open: '/'})
		for (const url of urls) {
			await p.goto(U + url)
			if (await p.$('#boot')) await ready(p)
			const over = await p.evaluate(() => document.documentElement.scrollWidth - innerWidth)
			ok(over <= 0, `${url}: 가로 넘침`)
		}
	}
	const camera = async () => {
		const p = await open({open: '/'})
		const show = at => DO.show(p, at).then(() => p.waitForTimeout(400))
		const ended = () =>
			p.evaluate(() => tracks.length && tracks.every(t => t.readyState === 'ended'))
		const on = async () => {
			await show('#cam')
			await p.click('#cam-on')
			await p.waitForSelector('#cam-off', {state: 'visible'})
		}
		await p.evaluate(() => {
			const media = navigator.mediaDevices
			const real = media.getUserMedia.bind(media)
			Object.assign(window, {tracks: [], delay: 0})
			media.getUserMedia = async want => {
				await new Promise(done => setTimeout(done, window.delay))
				const stream = await real(want)
				window.tracks.push(...stream.getTracks())
				return stream
			}
		})
		await show('#cam')
		await p.focus('[data-pre=c]')
		await p.keyboard.press('Space')
		ok(await p.$('[data-pre=c][aria-pressed=true]'), '스페이스로 보기 그림 고르기')
		await p.click('[data-pre=b]')
		const gap = Number((await p.textContent('#lens-say')).match(/개 눈 화면 (\d+)/)[1])
		ok(gap > 50, `주황과 파랑 공 ${gap}`)
		await on()
		await show('h1')
		ok((await ended()) && !(await p.isVisible('#cam-off')), '지나치면 카메라 꺼짐')
		await on()
		await p.evaluate(() => dispatchEvent(new Event('pagehide')))
		ok(await ended(), '떠나면 카메라 꺼짐')
		await p.evaluate(() => (window.delay = 900))
		await p.click('#cam-on')
		await show('h1')
		await p.waitForTimeout(1200)
		ok((await p.evaluate(() => tracks.length)) === 3 && (await ended()), '늦게 허락된 카메라는 끔')
		for (const photo of Object.values(photos)) {
			const buffer = Buffer.from(photo, 'base64')
			await p.setInputFiles('#photo', {name: 'a.png', mimeType: 'image/png', buffer})
			await p.waitForTimeout(300)
		}
		const corner = () =>
			document.querySelector('#lens').getContext('2d').getImageData(440, 240, 1, 1).data
		const clear = Object.values(await p.evaluate(corner))
		ok(Math.min(...clear) > 250, '투명 사진에 앞 사진이 섞이지 않음')
		const [file] = await Promise.all([p.waitForEvent('download'), p.click('#card')])
		ok(file.suggestedFilename() === 'mureowa.png', '나란히 카드 내려받기')
	}

	const map = fs.readFileSync('dist/sitemap.xml', 'utf8')
	const urls = [...map.matchAll(/<loc>https:\/\/[^/]+([^<]*)/g)].map(m => m[1])
	const jobs = [0, 1, 2]
		.map(k => () => everyPage(urls.filter((_, i) => i % 3 === k)))
		.concat(
			camera,
			flows.map(flow => () => play(flow))
		)
	const worker = async () => {
		for (let job = jobs.shift(); job; job = jobs.shift())
			await job().catch(e => bad.push(`멈춤: ${e.stack.split('\n').slice(0, 9).join(' ')}`))
	}
	await Promise.all([worker(), worker(), worker(), worker()])
	await browser.close()
	console.log(`${checked}가지 확인, 어긋남 ${bad.length}`)
	for (const line of bad) console.log(' -', line)
	process.exitCode = bad.length ? 1 : 0
})()
