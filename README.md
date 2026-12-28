# 물어 와!

AI 답에 나온 강아지 장난감을 개의 눈에 가까운 색으로 찾아보는 휴대폰 웹입니다.
써 보기: <https://mureowa.kms.hertalab.com/>

## 쓴 GenRank.com API v2 경로

기본 주소는 `https://www.genrank.com/api/v2`, 부르는 코드는 [src/api.mjs](src/api.mjs)입니다.

| 경로 | 쓰는 곳 |
|---|---|
| `GET /runs?language=ko&weeks=2` | 새 측정 주가 끝났는지 확인 |
| `GET /questions/results?language=ko&slugs=...` | 질문 6개의 이번 주 답 |
| `GET /questions/{slug}/results?week=...` | 지난 주들의 답(`--seed`) |

1. 키는 환경 변수 `GENRANK_API_KEY`에서만 읽습니다.
2. 서버 타이머가 매일 06:35에 `/runs`를 보고, 새 주가 끝났을 때만 답을 받아
   [data/genrank_toys.json](data/genrank_toys.json)에 쌓습니다.
3. 화면의 편수, AI별 표, 주간 변화, 던지는 문장은 모두 이 파일에서 셉니다.
4. 받지 못하면 지난 자료를 두고 까닭을 [data/status.json](data/status.json)에 적어
   화면이 알립니다. 자세한 순서는 [docs/refresh.md](docs/refresh.md)에 있습니다.

## 실행

```sh
npm ci
npm run build   # data/ → dist/, 키 없이 됩니다
npm start       # http://127.0.0.1:4120/
npm test
GENRANK_API_KEY=... npm run refresh
```

## 하는 일

결제 직전 빨강과 파랑 앞에서 망설이는 사람, 산책 나가며 공을 고르는 사람이 엽니다.

1. 잔디를 톡톡 쳐서 장난감을 찾습니다. 직접 찾으면 걸린 시간과 친 횟수가 남고, 10초가
   지나면 사람 눈을 빌려 보라고 권합니다.
2. 같은 거리에 잘 튀는 색을 던져 두 기록과 두 눈의 색 차이(ΔE)를 견줍니다.
3. 강아지 이름을 넣은 비교 카드(PNG)를 저장하거나 공유합니다. 같은 자리로 열리는 도전
   링크도 함께 보내거나 복사합니다. 휴대폰 카메라로 비춘 우리 집 장난감도 카드가 됩니다.
4. 무는 힘과 바닥에 맞는 색을 고르고, 상자에 담아 두면 지난주와 이번 주 편수를 알려 줍니다.

## 찾은 사실

아래는 빌드할 때 저장된 답에서 다시 세어 쓰는 구역입니다. 사이트는 매주 새 주를 더하므로
이 커밋보다 앞서 있을 수 있습니다.

<!-- 집계 -->
2026.10.25부터 2026.12.27 측정 주까지, 10주 동안 질문 6개에 나온 답을 셌습니다.

- 겉이 빨간 KONG 클래식이 나온 답 57편 가운데 개가 보는 색을 설명한 답은 0편.
  ChatGPT 16편, Gemini 12편, Google AI 모드 12편 순입니다. 이름이 나온 답이고, 권했는지는
  가리지 않았습니다. 빨간 속이 든 링이 있는 Goughnuts 링까지 더하면 65편 중 0편.
- 강아지 장난감을 물은 답 359편 가운데 개가 잘 보는 색을 설명한 답은 0편.
  반려동물 장난감 전체 431편으로 넓혀도 1편.
- 431편 중 색을 말한 답은 67편. 33편은 단단함이나 세게 무는 개와,
  11편은 장난감을 치우거나 바꾸는 일과 함께 말했습니다. 한 답이 둘 다일 수 있습니다.
- 지난주와 이번 주: KONG 클래식 12.20 1편 → 12.27 3편, KONG 퍼피 12.20 0편 → 12.27 2편, KONG 익스트림 12.20 5편 → 12.27 5편, Goughnuts 링 12.20 1편 → 12.27 0편, West Paw 헐리 12.20 1편 → 12.27 1편, 척잇 울트라볼 12.20 1편 → 12.27 0편.
<!-- 집계 끝 -->

문장은 [data/color_rules.json](data/color_rules.json)의 규칙으로 나눠서 놓친 것이 있을 수
있습니다. 개 눈 화면은 사람의 적록 색각 변환식(Machado 외, 2009)을 빌린 근사이고, 개는
냄새와 움직임으로도 찾습니다.

## 휴대폰 화면과 따로 열리는 주소

<p>
<img src="docs/phone/home-390.png" width="240" alt="첫 화면">
<img src="docs/phone/both-390.png" width="240" alt="두 색의 기록">
<img src="docs/phone/table-390.png" width="240" alt="AI별 근거표">
</p>

폭 320~1280px 여섯 가지로 잰 값은 [docs/phone-check.md](docs/phone-check.md), 화면을 정한
까닭은 [DESIGN_RATIONALE.md](DESIGN_RATIONALE.md)에 있습니다. 반응형 규칙은
[src/style.css](src/style.css) 맨 앞에 모았습니다.

| 주소 | 쪽마다 다른 `<title>`의 예 |
|---|---|
| `/` | 물어 와! AI 답에 나온 강아지 장난감을 개 눈으로 찾기 |
| `/c/products-pets-toys/` | 반려동물 장난감 6종의 개 눈 색 … |
| `/q/`, `/q/<slug>/` | “잘 물어뜯는 강아지에게 좋은 튼튼한 장난감은?” … |
| `/b/<slug>/` | KONG 클래식 색, 개 눈에는 빨강이 어떻게 보일까 |
| `/floor/<key>/` | 초록 잔디에서 개 눈에 튀는 장난감 색 |
| `/found/` | 빨간 장난감이 나온 AI 답 … |
| `/how/` | 개 눈에 가까운 색으로 바꾼 방법과 한계 |

주소마다 `<title>`, `meta description`, `og:image`가 다릅니다. 모두
[src/pages.mjs](src/pages.mjs) 맨 앞의 `ROUTES`와 `seoTags()`가 정합니다.

## 오류 안내와 출처

없는 장난감, 느린 연결, API 오류, 꺼진 카메라를 저마다 다르게 알립니다.
`/?demo=empty`, `slow`, `api`, `nocam`으로 볼 수 있습니다.

- 답과 편수: [GenRank.com](https://www.genrank.com/ko-kr/c/products-pets-toys)
- 장난감 색과 크기: 제조사와 판매처([data/official_toys.json](data/official_toys.json))
- 글꼴: Jua, IBM Plex Sans KR(SIL OFL)
