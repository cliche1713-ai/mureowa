# 물어 와!

AI가 고른 강아지 장난감을 개의 눈에 가까운 색으로 찾아보고, 우리 집 바닥에서 튀는 색을 고르는 휴대폰 웹입니다. 강아지 장난감을 결제하기 직전 색 앞에서, 또는 산책
나가며 어떤 공을 챙길지 고를 때 엽니다.

- 써 보기: https://mureowa.kms.hertalab.com/
- 출처: [GenRank.com](https://www.genrank.com/ko-kr/c/products-pets-toys) API v2, 2026.12.20 측정 주까지
  9주, 질문 6개의 AI 답 395편

## 실행

```
npm ci
npm run build     # data/ → dist/ (키 없이 됩니다)
npm start         # http://127.0.0.1:4120/
npm test
GENRANK_API_KEY=... npm run refresh   # 새 측정 주가 있을 때만 받습니다

# 실제 브라우저로: 모든 쪽과 안내 네 가지 확인, 폭마다 배치 재고 화면 찍기
export PLAYWRIGHT=... CHROMIUM=...
node tests/browser.cjs
node tools/phone-check.cjs https://mureowa.kms.hertalab.com
```

## 찾은 것

- 강아지 장난감을 물은 AI 답 329편 가운데 규칙으로 찾은, 개가 잘 보는 색을 설명한 답은 0편. 반려동물 장난감 일반 질문까지 넓힌 395편에서는 1편.
- 전체 395편 가운데 규칙으로 찾은, 색이나 시인성을 말한 답은 64편. 그중 31편은 한 문장 안에서 색을 단단함이나 세게 무는 개와 함께 말한 것(판매처 상품명을 그대로
  옮긴 줄은 빼고 셈), 11편은 색을, 장난감을 치우거나 바꾸는 일과 함께 말한 것이었습니다. 한 답이 두 갈래에 함께 들 수 있고, 규칙이 놓친 문장이 있을 수 있습니다.
- KONG은 제조사가 “each color represents a different chewing ability”라고 적었고, Goughnuts의 빨간 속은 “a
  mechanism for the dog owner to see”입니다.
- 초록 잔디 위 빨강의 색 차이는 사람 눈 86, 개 눈 화면 15. 하늘색은 77과 73. 잔디에서 장난감을 찾는 순간 이 두 숫자가 나란히 나오고, 같은 바닥과 같은
  자리를 친구에게 그대로 던질 수 있습니다.

개의 눈을 그대로 옮긴 것이 아니라 사람의 적록 색각 변환식(Machado 외, 2009)을 빌린 근사입니다. 개는 냄새와 움직임으로도 찾습니다. 한계는
[/how/](https://mureowa.kms.hertalab.com/how/)에 있습니다.

## 휴대폰 화면

<p>
<img src="docs/phone/home-390.png" width="250" alt="폭 390px 첫 화면">
<img src="docs/phone/result-390.png" width="250" alt="찾은 순간, 두 눈을 견준 두 칸">
<img src="docs/phone/colors-390.png" width="250" alt="바닥마다 튀는 색 고르기">
</p>

- 순서: 한 줄 설명, 잔디밭, ‘사람 눈으로 보기’가 밀지 않아도 보이는 첫 화면에 듭니다. 찾고 나면 두 눈을 견준 두 칸과 다음에 누를 단추가 잔디밭에 붙습니다.
  근거표와 색 고르기는 그 아래입니다.
- 여백: 휴대폰에서 옆은 20px(폭 320에서는 16px), 구역 사이는 44px입니다. 단추와 입력 칸은 높이 44px 이상입니다.
- 글꼴: 제목은 부르는 말이라 Jua, 영문 제품 이름과 숫자가 많은 본문은 IBM Plex Sans KR입니다. 본문 17px, 출처 15px이고 그보다 작은 글자는
  없습니다.
- 색: 마른 풀 종이 `#f3edd2`, 먹 `#25230f`, 파랑 `#174a96`, 잔디 올리브 `#6d632d`. 개 눈 화면에 남는 색만 꾸밈에 쓰고, 빨강은 사람
  눈으로 본 장난감에서만 나옵니다.

| 폭 × 높이 | 가로 넘침 | 44px 미만 단추 | 15px 미만 글자 | ‘사람 눈’ 단추 아래 끝 |
|---|---:|---:|---:|---:|
| 320 × 640 | 0 | 0 | 0 | 464px |
| 360 × 800 | 0 | 0 | 0 | 589px |
| 390 × 844 | 0 | 0 | 0 | 633px |
| 414 × 896 | 0 | 0 | 0 | 679px |
| 768 × 1024 | 0 | 0 | 0 | 751px |
| 1280 × 800 | 0 | 0 | 0 | 571px |

정한 까닭과 화면은 [/how/#phone](https://mureowa.kms.hertalab.com/how/#phone)에, 종류마다 골라 연 11쪽을 잰 값과 폭별 사진은
[docs/phone-check.md](docs/phone-check.md)에 있습니다. 규칙은 [src/style.css:9](src/style.css#L9)부터, 재는
도구는 [tools/phone-check.cjs:32](tools/phone-check.cjs#L32)입니다.

## 따로 열리는 주소

주소, 제목, 설명, 공유 그림은 모두 [tools/build.mjs:197](tools/build.mjs#L197)의 표에서 정합니다. 아래는 배포된 쪽에서 그대로 옮긴
값입니다.

**`/`** <https://mureowa.kms.hertalab.com/>
- title: 물어 와! AI가 고른 강아지 장난감을 개 눈으로 찾기
- description: KONG 클래식 빨강을 잔디에서 개 눈에 가까운 색으로 찾아보고, 우리 집 바닥에서 튀는 색을 고르세요. 강아지 장난감 AI 답 329편으로
  만들었습니다.
- og:image: <https://mureowa.kms.hertalab.com/og/home.png>

**`/c/products-pets-toys/`** <https://mureowa.kms.hertalab.com/c/products-pets-toys/>
- title: 반려동물 장난감 6종의 개 눈 색, AI가 부른 이름 40개
- description: 장난감 6종의 색은 잔디에서 개 눈에 튀는 순서로, AI 답 395편에 자주 나온 이름 40개는 많이 나온 순서로 적었습니다.
- og:image: <https://mureowa.kms.hertalab.com/og/toys.png>

**`/q/durable-toys-dogs-chew-lot-ko/`**
<https://mureowa.kms.hertalab.com/q/durable-toys-dogs-chew-lot-ko/>
- title: “잘 물어뜯는 강아지에게 좋은 튼튼한 장난감은?” AI 답 66편, 색을 말한 답 33편
- description: 잘 물어뜯는 강아지에게 좋은 튼튼한 장난감은: AI 답 66편 중 색을 말한 답 33편, 규칙으로 찾은 개 눈 색 설명 0편. 문장마다 측정 주를
  적었습니다.
- og:image: <https://mureowa.kms.hertalab.com/og/q-d68b1847.png>

**`/b/kong/`** <https://mureowa.kms.hertalab.com/b/kong/>
- title: KONG: GenRank.com이 AI 답 79편에서 뽑은 이름
- description: GenRank.com이 AI 답 395편 중 79편에서 KONG 이름을 뽑았습니다. 어느 주에 어떤 AI가 말했는지 볼 수 있습니다.
- og:image: <https://mureowa.kms.hertalab.com/og/n-28877ae8.png>

**`/b/kong-classic/`** <https://mureowa.kms.hertalab.com/b/kong-classic/>
- title: KONG 클래식 색, 개 눈에는 빨강이 어떻게 보일까
- description: KONG 클래식 빨강의 색 차이는 잔디 위에서 개 눈 화면 15, 사람 눈 86입니다. AI 답 54편에 나왔고, 색은 제조사에서 확인했습니다.
- og:image: <https://mureowa.kms.hertalab.com/og/kong-classic.png>

**`/floor/lawn/`** <https://mureowa.kms.hertalab.com/floor/lawn/>
- title: 초록 잔디에서 개 눈에 튀는 장난감 색
- description: 개 눈 화면에서 잰 초록 잔디 위 색 차이는 척잇 울트라볼 주황에 파란 줄이 94로 가장 크고, Goughnuts 링 초록이 8로 가장 작습니다.
- og:image: <https://mureowa.kms.hertalab.com/og/f-lawn.png>

나머지 주소

- 질문
  - 질문 목록: <https://mureowa.kms.hertalab.com/q/>
  - 가장 좋은 반려동물 장난감 브랜드는?: <https://mureowa.kms.hertalab.com/q/pet-toy-brands-ko/>
  - 분리불안 있는 강아지한테 좋은 노즈워크 장난감 추천해 줘: <https://mureowa.kms.hertalab.com/q/pets-toys-best-nosework/>
  - 강아지 혼자 놀기 좋은 자동 장난감 추천해 줘:
    <https://mureowa.kms.hertalab.com/q/pets-toys-best-interactive-electric/>
  - 이갈이 강아지한테 좋은 밧줄 장난감 추천해 줘: <https://mureowa.kms.hertalab.com/q/pets-toys-best-rope-dental/>
  - 강아지 삑삑이 인형 튼튼한 거 추천해 줘: <https://mureowa.kms.hertalab.com/q/pets-toys-best-squeaky-plush/>
- 브랜드와 제품
  - KONG 퍼피: <https://mureowa.kms.hertalab.com/b/kong-puppy/>
  - KONG 익스트림: <https://mureowa.kms.hertalab.com/b/kong-extreme/>
  - Goughnuts 링: <https://mureowa.kms.hertalab.com/b/goughnuts-ring/>
  - West Paw 헐리: <https://mureowa.kms.hertalab.com/b/west-paw-hurley/>
  - 척잇 울트라볼: <https://mureowa.kms.hertalab.com/b/chuckit-ultra-ball/>
  - West Paw: <https://mureowa.kms.hertalab.com/b/west-paw-2/>
  - Chuckit!: <https://mureowa.kms.hertalab.com/b/chuckit/>
  - Nylabone: <https://mureowa.kms.hertalab.com/b/nylabone/>
  - Benebone: <https://mureowa.kms.hertalab.com/b/benebone/>
- 바닥
  - 마른 풀: <https://mureowa.kms.hertalab.com/floor/dry/>
  - 나무 마루: <https://mureowa.kms.hertalab.com/floor/wood/>
  - 저녁 공원: <https://mureowa.kms.hertalab.com/floor/dusk/>
- 전체: <https://mureowa.kms.hertalab.com/sitemap.xml>

## 코드 구조

- `tools/build.mjs`: 모든 주소의 표. 쪽마다 다른 제목, 설명, 공유 그림
- `tools/pages/*.mjs`: 첫 화면, 질문, 브랜드, 제품, 카테고리, 바닥 쪽의 본문
- `tools/site/data.mjs`: GenRank.com 답에서 편수와 문장을 셈
- `tools/site/finding.mjs`: 질문별 근거표와 두 눈으로 잰 색
- `tools/site/layout.mjs`, `format.mjs`: HTML 틀과, 만든 HTML을 짧은 줄로 나누는 곳
- `tools/site/output.mjs`, `og.mjs`: `dist/`에 쓰기, 쪽마다 다른 `/og/<쪽>.png` 그리기
- `src/style.css`: 꾸밈 규칙. 앞부분은 색, 글꼴, 여백과 폭별 값
- `src/app.mjs`, `src/scene.mjs`: 화면 동작과 잔디밭 그림
- `src/vision.mjs`, `src/extract.mjs`: 색각 변환과 색 차이, 색 문장 분류

## 쓴 GenRank.com API v2 경로

- `GET /runs`: 새 측정 주가 끝났는지 매일 한 번 확인
- `GET /questions/results`: 질문 6개의 이번 주 답. 장난감 이름(`entities`), 색을 말한 문장(`response_text`)
- `GET /questions/{slug}/results?week=`: 지난 8주의 답
- `GET /categories/{key}/questions`: 질문 고르기

첫 화면에 떨어지는 장난감(가장 많이 나온 것), 골라 던지는 이번 주 AI 문장, 언급 편수, 인용 문장, 주마다 센 기록이 모두 이 답에서 나옵니다. 답을 빼면 어떤
장난감을 던질지 고를 근거도, 편수와 인용도, 골라 던질 문장도 없습니다.

## 심사 조건 24개마다 볼 곳

1. 많이 나온 형식이 아님: 던지고 찾는 잔디밭 [src/app.mjs:271](src/app.mjs#L271). 화면
   [/](https://mureowa.kms.hertalab.com/)
2. 다른 작품과 다른 결과: 바닥마다 튀는 색 [src/view.mjs:106](src/view.mjs#L106). 화면
   [/#colors](https://mureowa.kms.hertalab.com/#colors)
3. 알리고 싶은 새로움: 누르면 사람 눈 [src/app.mjs:326](src/app.mjs#L326), 찾는 순간 두 눈을 견준 두 칸
   [src/view.mjs:213](src/view.mjs#L213), 같은 자리를 친구에게 던지기 [src/app.mjs:745](src/app.mjs#L745). 화면
   [/](https://mureowa.kms.hertalab.com/)
4. 다른 자료·기기 기능과 엮음: 색각 변환식 [src/vision.mjs:4](src/vision.mjs#L4), 카메라
   [src/app.mjs:977](src/app.mjs#L977), 제조사 색
   [data/official_toys.json:30](data/official_toys.json#L30). 화면
   [/#cam](https://mureowa.kms.hertalab.com/#cam)
5. 핵심 결과가 API 응답: 받기 [tools/refresh.mjs:57](tools/refresh.mjs#L57), 쌓기
   [src/ingest.mjs:44](src/ingest.mjs#L44), 이번 주 AI 문장
   [tools/site/data.mjs:138](tools/site/data.mjs#L138), 고른 문장의 장난감을 던짐
   [src/app.mjs:673](src/app.mjs#L673), 화면이 읽기 [src/app.mjs:59](src/app.mjs#L59). 화면
   [/#week](https://mureowa.kms.hertalab.com/#week), 자료
   [/data/now.json](https://mureowa.kms.hertalab.com/data/now.json)
6. 고유 발견과 근거: 질문별 근거표 [tools/site/finding.mjs:57](tools/site/finding.mjs#L57), 두 눈으로 잰 색
   [tools/site/finding.mjs:89](tools/site/finding.mjs#L89), 색 문장 분류
   [src/extract.mjs:16](src/extract.mjs#L16). 화면
   [/#found](https://mureowa.kms.hertalab.com/#found),
   [/found/](https://mureowa.kms.hertalab.com/found/)
7. 사람과 순간: 결제 직전 색 고르기, 산책 전 장난감 챙기기. 화면 [/#box](https://mureowa.kms.hertalab.com/#box)
8. 첫 화면 한 줄: [tools/pages/home.mjs:8](tools/pages/home.mjs#L8). 화면
   [/](https://mureowa.kms.hertalab.com/)
9. 바로 쓰고 다시 옴: 칠 곳을 보여 주는 앞발 [tools/site/sections.mjs:42](tools/site/sections.mjs#L42), 오늘 갈 바닥
   [tools/site/sections.mjs:56](tools/site/sections.mjs#L56), 상자에 담은 장난감의 주간 변화
   [src/app.mjs:1136](src/app.mjs#L1136), 오늘 챙길 장난감 [src/app.mjs:1092](src/app.mjs#L1092). 화면
   [/#box](https://mureowa.kms.hertalab.com/#box)
10. 실제 자료로 의미 있는 결과: 제품 쪽 [tools/pages/toy.mjs:38](tools/pages/toy.mjs#L38), 살지 말지의 답
    [src/view.mjs:295](src/view.mjs#L295). 화면
    [/b/kong-classic/](https://mureowa.kms.hertalab.com/b/kong-classic/)
11. 고른 것에 따라 달라짐: 바닥·무는 힘·몸무게·검색어를 읽음 [src/app.mjs:565](src/app.mjs#L565), 바닥 바꾸기
    [src/app.mjs:588](src/app.mjs#L588), 목록 순서 [src/view.mjs:106](src/view.mjs#L106). 화면
    [/#colors](https://mureowa.kms.hertalab.com/#colors)
12. 결과 뒤 할 일: 살 이름 복사 [src/app.mjs:692](src/app.mjs#L692), 친구에게 던지기
    [src/app.mjs:745](src/app.mjs#L745), 카드 [src/card.mjs:4](src/card.mjs#L4). 화면
    [/#colors](https://mureowa.kms.hertalab.com/#colors)
13. 흔한 AI 디자인 회피: 두 색과 먹색만 [src/style.css:9](src/style.css#L9), 까닭
    [DESIGN_RATIONALE.md](DESIGN_RATIONALE.md)
14. 구체적인 문구: [src/view.mjs:245](src/view.mjs#L245), [src/view.mjs:295](src/view.mjs#L295)
15. 휴대폰 완성도: 폭별 값 [src/style.css:21](src/style.css#L21), 첫 HTML에 넣는 곳
    [tools/site/layout.mjs:39](tools/site/layout.mjs#L39), 화면과 까닭
    [tools/pages/phone.mjs:81](tools/pages/phone.mjs#L81). 화면
    [/how/#phone](https://mureowa.kms.hertalab.com/how/#phone)
16. 색인과 첫 HTML 본문: 정적 생성 [tools/site/layout.mjs:125](tools/site/layout.mjs#L125), robots.txt
    [tools/site/output.mjs:93](tools/site/output.mjs#L93), 사이트맵
    [tools/site/output.mjs:13](tools/site/output.mjs#L13). 화면
    [/robots.txt](https://mureowa.kms.hertalab.com/robots.txt)
17. 쪽마다 제목·설명·공유 그림: 값 [tools/build.mjs:78](tools/build.mjs#L78), 태그
    [tools/site/layout.mjs:47](tools/site/layout.mjs#L47), 그림
    [tools/site/og.mjs:87](tools/site/og.mjs#L87)
18. 브랜드·카테고리·질문별 주소: 질문 [tools/build.mjs:201](tools/build.mjs#L201), 제품
    [tools/build.mjs:202](tools/build.mjs#L202), 브랜드 [tools/build.mjs:203](tools/build.mjs#L203),
    카테고리 [tools/build.mjs:43](tools/build.mjs#L43)
19. GenRank.com 링크: 정식 주소 세 가지 [src/view.mjs:14](src/view.mjs#L14), 자료 옆 링크
    [src/view.mjs:18](src/view.mjs#L18), 구역마다 붙는 출처 줄 [src/view.mjs:22](src/view.mjs#L22), 인용문 옆
    질문과 브랜드 [tools/site/data.mjs:51](tools/site/data.mjs#L51)
20. 측정 주: [src/view.mjs:376](src/view.mjs#L376), 출처 줄과 인용문마다
21. 저장과 갱신: 새 주만 받음 [tools/refresh.mjs:50](tools/refresh.mjs#L50), 쌓기
    [tools/refresh.mjs:74](tools/refresh.mjs#L74), 저장
    [tools/refresh.mjs:80](tools/refresh.mjs#L80), 설명 [docs/refresh.md](docs/refresh.md)
22. 키 비노출: 환경 변수에서만 [tools/refresh.mjs:6](tools/refresh.mjs#L6)
23. 빈 결과·느림·오류 안내: 네 가지 문구 [src/app.mjs:80](src/app.mjs#L80), 판단
    [src/app.mjs:148](src/app.mjs#L148)
24. README: 이 문서

## 안 될 때

- 찾는 장난감이 없음: ‘찾는 장난감이 없습니다’와 카메라로 가는 길
  [/?demo=empty](https://mureowa.kms.hertalab.com/?demo=empty)
- 3초가 넘게 느림: ‘연결이 느립니다’. 잔디밭은 그대로 씀 [/?demo=slow](https://mureowa.kms.hertalab.com/?demo=slow)
- 새 답을 못 받음: 서버가 GenRank.com에서 못 받았으면 ‘GenRank.com의 새 답을 받지 못했습니다’, 연결이 끊겼으면 ‘이번 주 자료를 읽지 못했습니다’.
  저장된 답과 그 측정 주를 알림 [/?demo=api](https://mureowa.kms.hertalab.com/?demo=api)
- 처음 열 때 답 파일까지 못 받음: ‘장난감 자료를 읽지 못했습니다’와 다시 읽기 링크
- 카메라가 꺼짐: ‘카메라를 켤 수 없습니다’. 사진과 보기 그림으로 이어짐
  [/?demo=nocam](https://mureowa.kms.hertalab.com/?demo=nocam#cam)

## 자료와 글꼴

- AI 답: GenRank.com API v2. 답 전문은 저장소에 두지 않고, 색을 말한 문장과 장난감을 말한 한 문장, API가 뽑은 이름만
  `data/genrank_toys.json`에 둡니다.
- 장난감 색: 제조사와 판매처 페이지. 주소와 원문은 `data/official_toys.json`에 있습니다. 화면의 색은 우리가 정한 대표 색입니다.
- 개의 색각: Neitz, Geist, Jacobs, Color vision in the dog, 1989.
- 글꼴: Jua, IBM Plex Sans KR (SIL OFL 1.1, `assets/fonts/`). 화면에 쓰는 글자만 추렸습니다.
- 만든 도구: Claude(기획, 코드, 문구, 시험), OpenAI Codex(코드와 사실 검수).
