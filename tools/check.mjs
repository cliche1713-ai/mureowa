// 만든 쪽을 하나씩 열어 본다: 제목·설명·주소·공유 그림이 쪽마다 있고 서로 다른지, 안쪽 링크가 모두 열리는지.
// 빌드 끝에 늘 돌고, 걸리면 올리지 않는다. 혼자 돌리기: npm run check
import crypto from 'node:crypto'
import fs from 'node:fs'
import path from 'node:path'

const META = {
	제목: /<title>([^<]+)<\/title>/,
	설명: /<meta name="description" content="([^"]+)">/,
	대표주소: /<link rel="canonical" href="([^"]+)">/,
	'공유 제목': /<meta property="og:title" content="([^"]+)">/,
	'공유 설명': /<meta property="og:description" content="([^"]+)">/,
	'공유 주소': /<meta property="og:url" content="([^"]+)">/,
	'공유 그림': /<meta property="og:image" content="([^"]+)">/
}
export function check(out = 'dist') {
	const bad = []
	const seen = {}
	/** 같은 값을 먼저 쓴 쪽이 있으면 적는다 */
	const once = (kind, value, url) => {
		const was = (seen[kind] ||= new Map()).get(value)
		if (was) bad.push(`${url}: ${kind}이 ${was}와 같음`)
		seen[kind].set(value, url)
	}
	const files = fs.readdirSync(out, {recursive: true}).filter(f => f.endsWith('.html')).sort()
	const urlOf = f => `/${f.split(path.sep).join('/')}`.replace(/index\.html$/, '')
	const html = new Map(files.map(f => [urlOf(f), fs.readFileSync(path.join(out, f), 'utf8')]))
	const ids = new Map([...html].map(([url, text]) =>
		[url, new Set([...text.matchAll(/ id="([^"]+)"/g)].map(m => m[1]))]))
	let links = 0
	for (const [url, text] of html) {
		const head = Object.fromEntries(Object.entries(META).map(([kind, rule]) => {
			const value = text.match(rule)?.[1].trim()
			if (value) once(kind, value, url)
			else bad.push(`${url}: ${kind} 없음`)
			return [kind, value || '']
		}))
		for (const kind of ['대표주소', '공유 주소'])
			if (head[kind] && decodeURIComponent(new URL(head[kind]).pathname) !== url)
				bad.push(`${url}: ${kind}가 다른 쪽을 가리킴 ${head[kind]}`)
		if (head['공유 그림']) {
			const file = path.join(out, new URL(head['공유 그림']).pathname)
			const png = fs.existsSync(file) && fs.readFileSync(file)
			if (!png || png.toString('latin1', 1, 4) !== 'PNG') bad.push(`${url}: 공유 그림 파일이 없음`)
			else {
				if (png.readUInt32BE(16) !== 1200 || png.readUInt32BE(20) !== 630)
					bad.push(`${url}: 공유 그림이 1200 × 630이 아님`)
				once('공유 그림의 내용', crypto.createHash('sha256').update(png).digest('hex'), url)
			}
		}
		/* 안쪽 링크와 그림. #자리까지 본다 */
		for (const [, to] of text.matchAll(/ (?:href|src)="([/#][^"]*)"/g)) {
			links++
			const [, where, hash] = to.match(/^([^?#]*)(?:\?[^#]*)?(?:#(.*))?$/)
			const at = decodeURIComponent(where) || url
			if (ids.has(at) ? hash && at !== '/404.html' && !ids.get(at).has(hash)
				: !fs.existsSync(path.join(out, at))) bad.push(`${url}: 열리지 않는 링크 ${to}`)
		}
	}
	const map = fs.readFileSync(path.join(out, 'sitemap.xml'), 'utf8')
	const listed = [...map.matchAll(/<loc>([^<]+)/g)]
		.map(m => decodeURIComponent(new URL(m[1]).pathname))
	for (const url of html.keys())
		if (listed.includes(url) === (url === '/404.html')) bad.push(`${url}: sitemap.xml과 어긋남`)
	for (const url of listed) if (!html.has(url)) bad.push(`${url}: sitemap.xml에만 있음`)
	return {bad, pages: html.size, links,
		told: `${html.size}쪽: 제목, 설명, 주소, 공유 그림을 견주고 안쪽 링크 ${links}개를 열어 봄. 걸린 것 ${bad.length}건`}
}
if (process.argv[1] === import.meta.filename) {
	const {told, bad} = check()
	console.log([told, ...bad].join('\n'))
	process.exitCode = bad.length ? 1 : 0
}
