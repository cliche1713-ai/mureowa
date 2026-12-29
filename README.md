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

키는 환경 변수 `GENRANK_API_KEY`에서만 읽습니다. 장난감, 편수, 주간 변화, AI 문장이 모두
[data/genrank_toys.json](data/genrank_toys.json)에서 나옵니다. 받지 못하면 화면이 알립니다
([docs/refresh.md](docs/refresh.md)).

## 열자마자 일어나는 일

결제 직전 빨강과 파랑 앞에서 망설일 때, 산책 나가며 어떤 공을 챙길지 고를 때 엽니다.

1. 빨간 장난감이 풀숲에 떨어집니다. 잔디를 톡톡 두드려 찾습니다. 꾹 누르는 동안만 사람 눈을 엿봅니다.
2. 찾은 자리에서 사람 눈의 색이 원으로 퍼지고, 개 눈 근사 색차 ΔE 15와 사람 눈 ΔE 86이 나란히 뜹니다.
3. 같은 모양에 색만 바꾼 파랑을 같은 거리, 같은 풀잎 뒤에 던져 시간과 헛짚은 횟수를 함께 견줍니다.
4. 강아지 이름을 넣은 비교 카드(PNG)와, 같은 자리로 열리는 도전장(`/?c=...`)을 친구에게 보냅니다.

카메라로 우리 집 장난감도 반반 비춰 봅니다. 집에 있는 것을 상자에 담으면 오늘 갈 바닥에서 튀는 것을 골라
주고, 일요일마다 새로 재는 AI 답에 몇 편 나왔는지 이어 적습니다.

## 찾은 사실

<!-- 집계 -->
2026.10.25~2026.12.27 측정 주 10주, 강아지 질문 5개의 답을 셌습니다.

- **강아지 장난감 AI 답변 359편 중 색이나 시인성을 말한 답은 52편, 개가 잘 보는 색을
  설명한 답은 0편.** 색을 31편은 단단함과, 7편은 교체·회수와 함께 말했습니다.
- 반려동물 장난감 전체(질문 6개, 431편)로 넓혀도 개 눈 설명은 1편입니다.
- 처음 떨어지는 장난감은 전체 431편에서 색을 확인한 6종 중 가장 자주 등장한 빨간
  KONG 클래식(57편, 강아지 질문만 보면 39편)입니다.
- 지난주와 이번 주: KONG 클래식 12.20 36편 중 1편 → 12.27 36편 중 3편,
  KONG 퍼피 12.20 36편 중 0편 → 12.27 36편 중 2편,
  Goughnuts 링 12.20 36편 중 1편 → 12.27 36편 중 0편,
  척잇 울트라볼 12.20 36편 중 1편 → 12.27 36편 중 0편.
<!-- 집계 끝 -->

2026.12.30에 원문 431편을 모두 다시 훑어 [분류 규칙](data/color_rules.json)과 맞췄습니다. 그래도 놓친 문장이
있을 수 있고, 이름이 나온 답을 셌으며 권했는지는 가리지 않았습니다. 개 눈 화면은 사람의 적록 색각
변환식(Machado 외, 2009)을 빌린 근사이고, 개는 냄새와 움직임으로도 찾습니다.

## 실행

```sh
npm ci && npm run build && npm start   # http://127.0.0.1:4120/ 키 없이 됩니다
npm test
GENRANK_API_KEY=... npm run refresh
```

## 코드

| 파일 | 하는 일 |
|---|---|
| [src/api.mjs](src/api.mjs) | API 호출, 색 문장 분류, 새 주만 더하기 |
| [src/app.mjs](src/app.mjs) | 빈 결과·느림·API 오류·카메라 안내, 풀밭 찾기 |
| [src/canvas.mjs](src/canvas.mjs) | 고무 장난감 조형, 두 눈이 바뀌는 순간 |
| [src/card.mjs](src/card.mjs) | 도전장, 비교 카드 |
| [src/design.css](src/design.css) | 320px부터 정한 화면. 모든 HTML의 `<style>`에 |
| [src/pages.mjs](src/pages.mjs) | 모든 주소와 쪽마다 다른 제목, 설명, 공유 그림 |
| [src/render.mjs](src/render.mjs) | 첫 화면, 결과, 장난감 목록, 질문표 |

그 밖에 풀밭 붓질 [scenery](src/scenery.mjs), 발견 구역과 틀 [sections](src/sections.mjs), 하위 쪽
[subpages](src/subpages.mjs), 세는 식 [tally](src/tally.mjs), 상자 [toybox](src/toybox.mjs), 색 변환
[vision](src/vision.mjs), 카메라 [webcam](src/webcam.mjs)이 있습니다.

<p>
<img src="docs/phone/home-390.png" width="240" alt="첫 화면">
<img src="docs/phone/result-390.png" width="240" alt="찾은 순간">
<img src="docs/phone/both-390.png" width="240" alt="두 색의 기록">
</p>

화면을 짠 까닭은 [DESIGN_RATIONALE.md](DESIGN_RATIONALE.md), 잰 값은
[docs/phone-check.md](docs/phone-check.md). 안내 화면은 `/?demo=empty`, `slow`, `api`, `nocam`.

출처: [GenRank.com](https://www.genrank.com/ko-kr/c/products-pets-toys). 장난감 색과 크기는 제조사와
판매처([data/official_toys.json](data/official_toys.json)). 글꼴은 Jua, IBM Plex Sans KR(SIL OFL).
