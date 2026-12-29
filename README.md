# 물어 와!

AI가 고른 강아지 장난감을 개의 눈에 가까운 색으로 찾아보는 휴대폰 웹입니다.
써 보기: <https://mureowa.kms.hertalab.com/>

## 쓴 GenRank.com API v2 경로

기본 주소는 `https://www.genrank.com/api/v2`, 부르는 코드는 [src/api.mjs](src/api.mjs)입니다.

| 경로 | 쓰는 곳 |
|---|---|
| `GET /runs?language=ko&weeks=2` | 새 측정 주가 끝났는지 매일 확인 |
| `GET /questions/results?language=ko&slugs=...` | 질문 6개의 이번 주 답 |
| `GET /questions/{slug}/results?week=...` | 지난 주들의 답(`--seed`) |

키는 환경 변수 `GENRANK_API_KEY`에서만 읽습니다. 장난감, 편수, 주간 변화, AI 문장이 모두 받아서 쌓은
[data/genrank_toys.json](data/genrank_toys.json)에서 나옵니다. 받지 못하면 화면이 알립니다
([docs/refresh.md](docs/refresh.md)).

## 열자마자 일어나는 일

결제 직전 빨강과 파랑 앞에서 망설일 때, 산책 나가며 어떤 공을 챙길지 고를 때 엽니다.

- 빨간 장난감이 잔디에 떨어지고, 톡 치면 찾기입니다. 찾으면 강아지 눈 15, 사람 눈 86이 나란히 뜨고,
  같은 거리에 하늘색을 던져 걸린 시간과 친 횟수를 견줍니다.
- 강아지 이름을 넣은 두 눈 비교 카드(PNG)와, 같은 자리로 열리는 도전장(`/?c=...`)을 친구에게
  보냅니다. 카메라로 우리 집 장난감도 반반 비춰 봅니다.
- 집에 있는 장난감을 상자에 담으면 오늘 갈 바닥에서 튀는 것을 골라 주고, 일요일마다 새로 재는 AI 답에
  몇 편 나왔는지 이어 적습니다.

## 찾은 사실

<!-- 집계 -->
2026.10.25~2026.12.27 측정 주 10주,
질문 6개의 AI 답 431편을 셌습니다.

- **강아지 장난감을 물은 답 359편 가운데 개가 잘 보는 색을 설명한 답 0편.**
  반려동물 장난감 전체 431편으로 넓혀도 1편.
- 색이나 시인성을 말한 답은 67편, 겉이 빨간 KONG 클래식이 나온 답은 57편.
  색을 33편은 단단함과, 11편은 치우거나 바꾸는 일과 함께 말했습니다.
- 지난주와 이번 주: KONG 클래식 12.20 1편 → 12.27 3편,
  KONG 퍼피 12.20 0편 → 12.27 2편,
  Goughnuts 링 12.20 1편 → 12.27 0편,
  척잇 울트라볼 12.20 1편 → 12.27 0편.
<!-- 집계 끝 -->

초록 잔디 위 빨강의 색 차이(ΔE)는 사람 눈 86에서 개 눈 화면 15로 줄고, 하늘색은 77에서 73으로
남습니다. 그런데 KONG은 색을 “a different chewing ability”로, Goughnuts는 빨간 속을 “a mechanism
for the dog owner to see”로 설명합니다. 문장은 `/found/`에 모두 있습니다.

문장은 [규칙](data/color_rules.json)으로 찾아 놓친 것이 있을 수 있고, 이름이 나온 답을 셌으며 권했는지는
가리지 않았습니다. 개 눈 화면은 사람의 적록 색각 변환식(Machado 외, 2009)을 빌린 근사이고,
개는 냄새와 움직임으로도 찾습니다.

## 실행

```sh
npm ci && npm run build && npm start   # http://127.0.0.1:4120/ 키 없이 됩니다
npm test
GENRANK_API_KEY=... npm run refresh
```

## 코드와 주소

| 파일 | 하는 일 |
|---|---|
| [src/app.mjs](src/app.mjs) | 빈 결과·느림·API 오류·카메라 안내, 잔디밭 찾기 |
| [src/card.mjs](src/card.mjs) | 같은 자리 도전장, 두 눈 비교 카드 |
| [src/design.css](src/design.css) | 320px부터 정한 화면. 모든 HTML의 `<style>`에 통째로 |
| [src/pages.mjs](src/pages.mjs) | 모든 주소(`ROUTES`)와 쪽마다 다른 제목, 설명, 공유 그림 |
| [src/render.mjs](src/render.mjs) | 발견을 세는 식, 쪽마다의 본문 |
| [src/vision.mjs](src/vision.mjs) | 색각 변환과 색 차이 |
| [webcam](src/webcam.mjs), [yard](src/yard.mjs) | 반반 카메라·색 목록·상자, 잔디밭 그림 |

긴 글은 [data/copy.json](data/copy.json)에 있습니다. `/`, `/c/products-pets-toys/`, `/q/<slug>/`,
`/b/<slug>/`, `/floor/<key>/`, `/found/`, `/how/`가 저마다 정적 HTML입니다(`/sitemap.xml`).

<p>
<img src="docs/phone/home-390.png" width="240" alt="첫 화면">
<img src="docs/phone/both-390.png" width="240" alt="두 색의 기록">
<img src="docs/phone/cam-390.png" width="240" alt="반반 카메라">
</p>

화면을 짠 까닭은 [DESIGN_RATIONALE.md](DESIGN_RATIONALE.md), 잰 값은
[docs/phone-check.md](docs/phone-check.md). 안내 화면은 `/?demo=empty`, `slow`, `api`, `nocam`.

출처: [GenRank.com](https://www.genrank.com/ko-kr/c/products-pets-toys). 장난감 색과 크기는 제조사와
판매처([data/official_toys.json](data/official_toys.json)). 글꼴은 Jua, IBM Plex Sans KR(SIL OFL).
