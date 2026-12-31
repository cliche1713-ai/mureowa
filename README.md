# 물어 와!

우리 개가 빨간 공 앞을 그냥 지나친 까닭에는 내가 고른 색도 있을지 모릅니다. AI가 고른 강아지 장난감을 개의 눈에
가까운 색으로 찾아보는 휴대폰 웹입니다. 써 보기: <https://mureowa.kms.hertalab.com/>

## 쓴 GenRank.com API v2 경로

기본 주소는 `https://www.genrank.com/api/v2`, 부르는 코드는 [src/api.mjs](src/api.mjs)입니다.

| 경로 | 쓰는 곳 |
|---|---|
| `GET /runs?language=ko&weeks=2` | 새 측정 주를 매일 확인 |
| `GET /questions/results?language=ko&slugs=...` | 질문 6개의 이번 주 답 |
| `GET /questions/{slug}/results?week=...` | 지난 주들의 답(`--seed`) |

키는 환경 변수 `GENRANK_API_KEY`에서만 읽습니다. 장난감, 편수, AI 문장이 모두
[web/data/genrank_toys.json](web/data/genrank_toys.json)에서 나옵니다.
질문마다 AI가 4곳 이상일 때만 더하고, 실패하면 지난 답을 씁니다. 답 전문은 저장하지 않습니다.

매일 06:35(한국 시간) 서버 타이머([docs/mureowa-refresh.timer](docs/mureowa-refresh.timer))가 새 측정 주를 확인해
다시 배포합니다. [정기 워크플로](docs/weekly-refresh.yml)는 저장소에 키를 넣으면 월·수에 자료를 갱신합니다.

## 열자마자 일어나는 일

결제 직전 빨강과 파랑 앞에서 망설일 때, 산책에 챙길 공을 고를 때 엽니다.

1. AI 답에 가장 자주 나온 장난감이 풀숲에 떨어집니다. 잔디를 두드려 찾습니다.
2. 그 자리에서 사람 눈의 색이 원으로 퍼집니다. 잔디 위 빨강은 개 눈 근사로 ΔE 15, 사람 눈으로 86입니다.
3. 같은 모양에 색만 바꿔 던져, 몇 초 더 빨리 찾았는지 견줍니다.
4. 강아지 이름을 넣은 두 눈 비교 카드(PNG)와, 같은 자리로 열리는 도전장(`/?c=...`)을 다른 견주에게
   보냅니다. 카메라로 비춘 장난감도 카드가 됩니다.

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

2026.12.30에 원문 431편을 다시 훑어 [분류 규칙](web/data/color_rules.json)과 맞췄지만 놓친 문장이 있을 수
있습니다. 개 눈 화면은 사람의 적록 색각 변환식(Machado 외, 2009)을 빌린 근사이고, 개는 냄새와 움직임으로도 찾습니다.

## 실행

```sh
npm install && npm run build && npm start  # http://127.0.0.1:4120/ 키 없이 됩니다
npm test
GENRANK_API_KEY=... npm run refresh  # -- --force 이번 주 다시, -- --seed 첫 주부터
```

## 코드

- `api`: API 호출, 갱신, 색 문장 분류, 집계
- `app`: 오류 안내, 놀이. `canvas`: 풀밭, 고무 장난감, 색의 파동. `yard`: 그리기와 손길
- `links`: GenRank.com 링크와 측정 주. `render`: 결과, 목록, 상자
- `pages`: 주소마다의 제목·설명·공유 그림. `shell`, `site`, `story`: 틀, 집계, 본문
- `vision`: 개 눈 색 변환, ΔE, 반반 카메라. `share`: 도전장, 비교 카드, 저장. `*.css`: 스타일

<p>
<img src="web/phone/home-390.png" width="240" alt="첫 화면">
<img src="web/phone/result-390.png" width="240" alt="찾은 순간">
<img src="web/phone/both-390.png" width="240" alt="두 색의 기록">
</p>

까닭은 [DESIGN_RATIONALE.md](DESIGN_RATIONALE.md), 잰 값은 [docs/phone-check.md](docs/phone-check.md).
안내 화면은 `/?demo=empty`, `slow`, `api`, `nocam`.

출처: [GenRank.com](https://www.genrank.com/ko-kr/c/products-pets-toys). 장난감 색과 크기는 제조사·판매처([web/data/official_toys.json](web/data/official_toys.json)). 글꼴은 Jua, IBM Plex Sans KR(SIL OFL).
