// 저장한 답을 읽고, 화면이 열린 뒤 새 측정 주가 나왔는지 묻는다. 늦거나 안 되면 src/app.mjs의 안내를 띄운다
import {dots} from './links.mjs'

export async function json(file, ms, cache) {
	const response = await fetch(file, {signal: AbortSignal.timeout(ms), cache})
	if (!response.ok) throw new Error(`응답 ${response.status}`)
	return response.json()
}
export async function checkNew(boot, demo, {notice, patient}) {
	const day = dots(boot.week)
	const late = new Promise(done => setTimeout(done, demo === 'slow' ? 6000 : 0))
	const read = () => json('/data/status.json', 20000, 'no-cache')
	try {
		const {week, ok} = await patient(late.then(read))
		if (demo === 'api' || !ok) notice('api', day)
		if (week <= boot.week || sessionStorage.getItem(week)) return
		sessionStorage.setItem(week, '1')
		location.reload()
	} catch {
		notice('offline', day)
	}
}
