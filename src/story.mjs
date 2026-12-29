// 발견(/found/), 방법(/how/), 없는 쪽(/404.html)의 주소와 본문. 긴 해설은 data/how.json에 있다
import {read} from './api.mjs'
import {NOTICE} from './app.mjs'
import {change} from './box.mjs'
import {ranked} from './cam.mjs'
import * as R from './render.mjs'
import {back, finding, list, log, part, table} from './sections.mjs'
import * as T from './site.mjs'
import {dots} from './util.mjs'

const {all, dogs, week, toys, now} = T
const {genrank, source} = R
const HOW = read('how')

/* 1. 주소, 제목, 설명 */
export function found() {
	return {
		url: '/found/',
		name: '발견',
		title: `강아지 장난감 AI 답 ${dogs.total}편, 개가 잘 보는 색 설명은 ${dogs.sight}편`,
		desc: `색을 말한 강아지 답 ${dogs.colored}편 가운데 ${dogs.grade}편은 단단함과, ${dogs.wear}편은 치우거나
바꾸는 일과 함께 말했습니다. 문장마다 AI와 측정 주를 적었습니다.`,
		og: {file: 'found', floor: 'dry', line: `${dogs.total}편 중 ${dogs.sight}편`},
		body: foundBody
	}
}
export function how() {
	return {
		url: '/how/',
		name: '방법',
		title: '개 눈에 가까운 색으로 바꾼 방법, 휴대폰 화면을 짠 까닭',
		desc: `휴대폰 폭 320px부터 한 화면에 담은 배치와 잰 값, 안 될 때의 안내. 개 눈 색은 사람의 적록 색각
변환식을 빌린 근사입니다.`,
		og: {file: 'how', line: '개 눈에 가까운 색'},
		body: howBody
	}
}
export function lost() {
	const t = toys.find(t => t.core)
	return {
		...{url: '/404.html', hidden: true, name: '없는 쪽', title: '물고 올 것이 없습니다'},
		desc: '없는 쪽입니다. 잔디밭에서 장난감을 찾아보세요.',
		og: {file: 'lost', t, c: t.colors[0], line: '여기는 풀뿐입니다'},
		body: lostBody
	}
}

/* 2. 본문 */
const foundBody = () => {
	const next = new Date(Date.parse(week) + 7 * 864e5).toISOString().slice(0, 10)
	const toy = t => `<a href="/b/${t.id}/">${t.name}</a> ${genrank('e', t.genrank, 'GenRank.com')}`
	const cite = source(week)
	return `<div class="wrap"><h1>AI의 색 이야기는 누구의 눈을 말했나</h1></div>
${finding()}
${part('지난주와 이번 주', table(['장난감', '나온 편수'], toys.map(t => [toy(t), change(t, now)]),
		'한 주의 답이 적어 한두 편은 우연일 수 있습니다.') + cite, 'change')}
${part('개 눈 설명은 언제 나올까, 주마다 센 기록', table(['측정 주', '강아지 질문', '색 언급', '개 눈 설명', '전체의 개 눈 설명'],
		[...T.byWeek].reverse().map(d =>
			[dots(d.w), `${d.total}편`, `${d.colored}편`, `${d.sight}편`, `${d.all}편 중 ${d.allSight}편`]),
		`주마다 물은 AI의 수가 달라 답의 수도 다릅니다(11월 말까지 48편 안팎, 12월 36편).
다음 측정 주는 ${dots(next)}입니다.`) + cite, 'log')}
${part('초록 잔디 위 색을 두 눈으로 재면', table(['장난감', '두 눈', '개 ΔE', '사람 ΔE'],
		ranked(toys, 'lawn').map(o => [`<a href="/b/${o.t.id}/">${o.t.name}</a> ${o.c.name}`, R.pair(o), o.dog, o.human])) + cite)}
${part(`색을 단단함과 함께 말한 강아지 답 ${dogs.grade}편`, log(T.quotes('grade'), 4))}
${part(`색을 치우거나 바꾸는 일과 함께 말한 강아지 답 ${dogs.wear}편`, log(T.quotes('wear'), 4))}
${part(`반려동물 전체에서 개 눈을 설명한 답 ${all.sight}편`, log(T.quotes('dogsight', T.ANSWERS)) +
		`<p class="lead">잘 보인다고만 하고 누구 눈인지 말하지 않은 문장은 따로 셌습니다.</p>${
			log(T.quotes('visible', T.ANSWERS))}`)}
${part('세는 방법', HOW.counting.map(p => `<p class="lead">${p}</p>`).join('') + cite)}`
}
const howBody = () => {
	const notices = HOW.demo.map(({kind, at = ''}) => {
		const [title, text] = NOTICE[kind](dots(week))
		return `<li><a href="/?demo=${kind}${at}">${title}</a>. ${text}</li>`
	})
	const {fit, widths, checks, bad} = HOW.phone
	const shot = ({file, title, why}) => `<figure><img src="/phone/${file}.png" loading="lazy" alt="${title}">
<figcaption><strong>${title}.</strong> ${why}</figcaption></figure>`
	return `<div class="wrap how"><h1>휴대폰에서 개 눈으로 찾게 만든 방법</h1>
<h2 id="phone">휴대폰 한 화면에 담은 것과 그 까닭</h2>
${HOW.why.map(p => `<p class="lead">${p}</p>`).join('\n')}
${table(['화면', '바닥 칸 끝'], fit.map(f => [`${f.w} × ${f.h}`, `${f.floors}px`]))}
<div class="picks">${list(HOW.shots, shot)}</div>
<p class="lead">폭 ${widths}px에서 ${checks}번 쟀습니다. 가로 넘침, 44px보다 낮은 단추, 15px보다 작은 글자, 잘린 글자가
있던 것은 ${bad}번입니다.</p>
<h2 id="trouble">안 될 때 화면에 뜨는 말</h2><ul class="opts">${notices.join('\n')}</ul>
<h2 id="color">개 눈에 가까운 색으로 바꾼 식</h2>${HOW.color.map(p => `<p class="lead">${p}</p>`).join('\n')}
<h2>한계</h2><ul class="opts">${HOW.limits.map(p => `<li>${p}</li>`).join('\n')}</ul>
<h2>자료를 새로 받는 때</h2>
<p class="lead">매일 아침 GenRank.com에 새 측정이 끝났는지 묻고, 끝났을 때만 답을 받아 저장한 기록에 더합니다.</p>
${source(week)}</div>`
}
const lostBody = () => `<div class="wrap"><h1>여기는 풀뿐입니다</h1>
<p class="lead">주소가 바뀌었거나 없는 쪽입니다.</p>${back}</div>`
