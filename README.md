# 물어 와!

AI가 고른 강아지 장난감을 개의 눈에 가까운 색으로 찾아보는 휴대폰 웹입니다.
결제 직전 색을 고를 때, 산책 나가며 어떤 공을 챙길지 정할 때 엽니다.

써 보기: <https://mureowa.kms.hertalab.com/>

## 실행

```sh
npm ci
npm run build   # data/ → dist/, 키 없이 됩니다
npm start       # http://127.0.0.1:4120/
npm test
GENRANK_API_KEY=... npm run refresh
```

## 쓴 GenRank.com API v2 경로

기본 주소는 `https://www.genrank.com/api/v2`, 부르는 코드는 [src/api.mjs](src/api.mjs)입니다.

| 경로 | 쓰는 곳 |
|---|---|
| `GET /runs?language=ko&weeks=2` | 새 측정 주가 끝났는지 확인 |
| `GET /questions/results?language=ko&slugs=...` | 질문 6개의 이번 주 답 |
| `GET /questions/{slug}/results?week=...` | 지난 주들의 답(`--seed`) |
| `GET /categories/{key}/questions` | 장난감 질문 고르기 |

1. 키는 환경 변수 `GENRANK_API_KEY`에서만 읽습니다.
2. 서버 타이머가 매일 06:35에 `/runs`를 먼저 보고, 새 주가 끝났을 때만 답을 받아
   [data/genrank_toys.json](data/genrank_toys.json)에 쌓습니다.
3. 장난감이 답에 나온 편수, 던지는 AI 문장, 인용은 모두 이 파일에서 셉니다.
   장난감의 색과 크기는 제조사와 판매처에서 옮긴 것입니다.
4. 받지 못하면 지난 자료를 그대로 두고 까닭을 [data/status.json](data/status.json)에 적습니다.
   화면은 그 사실을 알립니다. 자세한 순서는 [docs/refresh.md](docs/refresh.md)에 있습니다.

## 찾은 사실

2026.10.25부터 2026.12.20 측정 주까지, 9주 동안 질문 6개에 나온 답을 셌습니다.

- 강아지 장난감을 물은 답 329편 가운데 개가 잘 보는 색을 설명한 답은 0편.
  반려동물 장난감 전체 395편으로 넓혀도 1편.
- 395편 중 색을 말한 답은 64편. 31편은 단단함이나 세게 무는 개와,
  11편은 장난감을 치우거나 바꾸는 일과 함께 말했습니다. 한 답이 둘 다일 수 있습니다.
- KONG은 색이 씹는 힘의 표시라고 적었습니다.
  “each color represents a different chewing ability”
- Goughnuts의 빨간 속은 사람이 보라고 넣은 표시입니다.
  “a mechanism for the dog owner to see”
- 초록 잔디 위 빨강의 색 차이는 사람 눈 86→개 눈 화면 15, 하늘색은 77→73.

문장은 [data/color_rules.json](data/color_rules.json)의 규칙으로 나눠서 놓친 것이 있을 수 있습니다.
개 눈 화면은 사람의 적록 색각 변환식(Machado 외, 2009)을 빌린 근사입니다.
개의 눈을 그대로 옮긴 것이 아니고, 개는 냄새와 움직임으로도 찾습니다.

## 휴대폰 화면과 따로 열리는 주소

<p>
<img src="docs/phone/home-390.png" width="250" alt="첫 화면">
<img src="docs/phone/result-390.png" width="250" alt="두 눈을 견준 두 칸">
<img src="docs/phone/colors-390.png" width="250" alt="바닥마다 튀는 색">
</p>

- 배치: 한 줄 설명, 잔디밭, ‘사람 눈으로 보기’가 첫 화면에 듭니다. 결과는 바로 아래 붙습니다.
- 여백: 옆 20px(폭 320은 16px), 구역 사이 44px. 단추는 한 손으로 누르게 높이 44px 이상.
- 글꼴: 제목은 부르는 말이라 Jua, 숫자가 많은 본문은 IBM Plex Sans KR 17px.
- 색: 개 눈 화면에 남는 누런 색과 파랑만 씁니다. 빨강은 사람 눈으로 본 장난감에서만 나옵니다.

폭 320~1280px 여섯 가지로 잰 값은 [docs/phone-check.md](docs/phone-check.md)에 있습니다.

| 주소 | 내용 | 쪽마다 다른 `<title>`의 예 |
|---|---|---|
| `/` | 찾기, 근거, 색 고르기, 카메라 | 물어 와! AI가 고른 강아지 장난감을 개 눈으로 찾기 |
| `/c/products-pets-toys/` | 장난감과 자주 나온 이름 | 반려동물 장난감 6종의 개 눈 색 … |
| `/q/` | 질문별 편수 | AI에게 물은 장난감 질문 6개 … |
| `/q/<slug>/` | 질문 하나의 색 문장 | “잘 물어뜯는 강아지에게 좋은 튼튼한 장난감은?” … |
| `/b/<slug>/` | 브랜드와 제품 | KONG 클래식 색, 개 눈에는 빨강이 어떻게 보일까 |
| `/floor/<key>/` | 바닥 넷 | 초록 잔디에서 개 눈에 튀는 장난감 색 |
| `/found/` | 색 문장 전체 | 강아지 장난감 AI 답 329편 … |
| `/how/` | 바꾼 방법 | 개 눈에 가까운 색으로 바꾼 방법과 한계 |

주소마다 `index.html`, `<title>`, `meta description`, `/og/<file>.png`가 따로 있습니다.
모두 [src/pages.mjs](src/pages.mjs)의 표에서 정하고, 본문은 [src/render.mjs](src/render.mjs)가
[templates/](templates)에 답을 채워 만듭니다. 화면 동작은 [src/app.mjs](src/app.mjs),
색 계산은 [src/vision.mjs](src/vision.mjs)입니다.

## 오류 안내와 출처

없는 장난감, 느린 연결, API 오류, 꺼진 카메라를 저마다 다르게 알립니다.
`/?demo=empty`, `slow`, `api`, `nocam`으로 볼 수 있습니다.

- 답과 편수: [GenRank.com](https://www.genrank.com/ko-kr/c/products-pets-toys)
- 장난감 색과 크기: 제조사와 판매처([data/official_toys.json](data/official_toys.json))
- 글꼴: Jua, IBM Plex Sans KR(SIL OFL)
