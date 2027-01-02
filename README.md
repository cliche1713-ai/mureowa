# 물어 와!

AI가 고른 강아지 장난감을 개 눈에 가까운 색으로 풀밭에서 찾아보는 휴대폰 웹입니다: <https://mureowa.kms.hertalab.com/>

## 쓴 GenRank.com API v2 경로

`https://www.genrank.com/api/v2`를 [src/api.mjs](src/api.mjs)가 부릅니다. 키는 환경 변수 `GENRANK_API_KEY`에서만 읽습니다.

| 경로 | 쓰는 곳 |
|---|---|
| `GET /runs?language=ko&weeks=2` | 새 측정 주를 매일 확인 |
| `GET /questions/results?language=ko&slugs=...` | 질문 6개의 이번 주 답 |
| `GET /questions/{slug}/results?week=...` | 지난 주들의 답(`--seed`) |

화면의 장난감, 편수, AI 문장이 모두 여기서 옵니다. 실패하면 지난 답을 씁니다. [타이머](docs/mureowa-refresh.timer)가 매일
06:35에 새 주를 확인합니다. 서버 없이 쓸 때는 [워크플로 예시](docs/weekly-refresh.yml)를 `.github/workflows/`로 옮기고
키를 넣으면 월·수에 갱신합니다.

## 한 질문을 따라가면

<!-- 예시 -->
| 주소 | 무엇 | 그 쪽의 제목 |
|---|---|---|
| [`/q/pets-toys-best-nosework/`](https://mureowa.kms.hertalab.com/q/pets-toys-best-nosework/) | 질문. 답 72편 중 17편이 KONG 클래식을 말함 | “분리불안 있는 강아지한테 좋은 노즈워크 장난감 추천해 줘” AI 답 72편, 색을 말한 답 0편 |
| [`/b/kong-classic/`](https://mureowa.kms.hertalab.com/b/kong-classic/) | 장난감. 개 눈으로 찾기 | KONG 클래식 색, 개 눈에는 빨강이 어떻게 보일까 |
| [`/floor/wood/`](https://mureowa.kms.hertalab.com/floor/wood/) | 바닥을 바꾸면 | 나무 마루에서 개 눈에 튀는 장난감 색 |
| [`/b/kong/`](https://mureowa.kms.hertalab.com/b/kong/) | 브랜드가 나온 답 | KONG, 우리 개 바닥에서 개 눈에 튈까 |
<!-- 예시 끝 -->

주소마다의 제목·설명·공유 그림은 [src/pages.mjs](src/pages.mjs)가 정하고, 겹치거나 끊긴 링크가 있으면
[tools/check.mjs](tools/check.mjs)가 배포를 멈춥니다.

## 찾은 사실

<!-- 집계 -->
2026.10.25~2026.12.27 측정 주 10주의 답을 셌습니다.

- **강아지 장난감 AI 답변 359편 중 색이나 시인성을 말한 답은 52편, 개가 잘 보는 색을
  설명한 답은 0편.** 색은 31편이 단단함, 7편이 교체의 뜻으로 말했습니다.
- 반려동물 장난감 전체 431편으로 넓혀도 개 눈 설명은 1편입니다.
- 처음 떨어지는 장난감은 색을 확인한 6종 중 가장 자주 등장한 빨간
  KONG 클래식(57편)입니다.
<!-- 집계 끝 -->

문장은 [규칙](web/data/color_rules.json)으로 갈라 놓친 것이 있을 수 있습니다. 개 눈 색은 사람의 적록 색각
변환식(Machado 외, 2009)을 빌린 근사이고, 개는 냄새와 움직임으로도 찾습니다.

## 코드

놀이와 안내는 [app](src/app.mjs), 색각 변환·ΔE·반반 카메라는 [cam](src/cam.mjs), 풀밭과 고무 장난감은
[canvas](src/canvas.mjs), 원문 링크와 측정 주는 [links](src/links.mjs)에 있습니다.

## 화면

| 1. 개 눈으로 찾기 | 2. 사람 눈의 색 | 3. 색만 바꿔 한 번 더 | 4. 친구도 같은 실험 |
|---|---|---|---|
| <img src="web/phone/home-390.png" width="190" alt="첫 화면"> | <img src="web/phone/result-390.png" width="190" alt="찾은 순간"> | <img src="web/phone/both-390.png" width="190" alt="두 색의 기록"> | <img src="web/phone/friend-390.png" width="190" alt="친구와 견준 결과"> |

폭 390px입니다. 4번의 친구 시간은 찍으려고 정한 예입니다. [폭마다 잰 값](docs/phone-check.md),
[디자인 의도](DESIGN_RATIONALE.md).

## 실행

```sh
npm install && npm run build && npm start  # 키 없이 http://127.0.0.1:4120/
npm run check && npm test
GENRANK_API_KEY=... npm run refresh
```

안내 화면: `/?demo=empty`, `slow`, `api`, `nocam`.

출처: [GenRank.com](https://www.genrank.com/ko-kr/c/products-pets-toys), 장난감 색은 [제조사·판매처](web/data/official_toys.json), 글꼴은 Jua와 IBM Plex Sans KR(SIL OFL).
