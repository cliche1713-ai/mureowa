# 물어 와!

AI가 고른 강아지 장난감을 개의 눈에 가까운 색으로 찾아보고, 우리 집 바닥에서 튀는 색을 고르는 휴대폰 웹입니다.
강아지 장난감을 결제하기 직전 색 앞에서, 또는 산책 나가며 어떤 공을 챙길지 고를 때 엽니다.

- 써 보기: https://mureowa.kms.hertalab.com/
- 출처: [GenRank.com](https://www.genrank.com/ko-kr/c/products-pets-toys) API v2, 2026.12.20 측정 주까지 9주, 질문 6개의 AI 답 395편

## 실행

```
npm ci
npm run build     # data/ → dist/ (키 없이 됩니다)
npm start         # http://127.0.0.1:4120/
npm test
PLAYWRIGHT=... CHROMIUM=... node tests/browser.cjs   # 실제 브라우저로 모든 쪽과 안내 네 가지 확인
GENRANK_API_KEY=... npm run refresh   # 새 측정 주가 있을 때만 받습니다
```

## 쓴 GenRank.com API v2 경로

| 경로 | 쓰는 곳 |
|---|---|
| `GET /runs` | 새 측정 주가 끝났는지 매일 한 번 확인 |
| `GET /questions/results` | 질문 6개의 이번 주 답. 장난감 이름(`entities`), 색을 말한 문장(`response_text`) |
| `GET /questions/{slug}/results?week=` | 지난 8주의 답 |
| `GET /categories/{key}/questions` | 질문 고르기 |

첫 화면에 떨어지는 장난감(가장 많이 나온 것), 골라 던지는 이번 주 AI 문장, 언급 편수, 인용 문장, 주마다 센 기록이 모두 이 답에서 나옵니다. 답을 빼면 던질 장난감도, 찾은 뒤의 문장도, 고를 목록도 없습니다.

## 심사 조건 24개마다 볼 곳

| 조건 | 코드 | 화면 |
|---|---|---|
| 1. 많이 나온 형식이 아님 | [src/app.mjs:58](src/app.mjs#L58) 던지고 찾는 잔디밭 | [/](https://mureowa.kms.hertalab.com/) |
| 2. 다른 작품과 다른 결과 | [src/view.mjs:23](src/view.mjs#L23) 바닥마다 튀는 색 | [/#colors](https://mureowa.kms.hertalab.com/#colors) |
| 3. 알리고 싶은 새로움 | [src/app.mjs:64](src/app.mjs#L64) 누르면 사람 눈 | [/](https://mureowa.kms.hertalab.com/) |
| 4. 다른 자료·기기 기능과 엮음 | [src/vision.mjs:4](src/vision.mjs#L4) 색각 변환식, [src/app.mjs:154](src/app.mjs#L154) 카메라, [data/official_toys.json:30](data/official_toys.json#L30) 제조사 색 | [/#cam](https://mureowa.kms.hertalab.com/#cam) |
| 5. 핵심 결과가 API 응답 | [tools/build.mjs:19](tools/build.mjs#L19) 이번 주 AI 문장, [src/app.mjs:116](src/app.mjs#L116) 고른 문장의 장난감을 던짐, [tools/refresh.mjs:23](tools/refresh.mjs#L23) 받기, [src/ingest.mjs:10](src/ingest.mjs#L10) 쌓기, [src/app.mjs:30](src/app.mjs#L30) 화면이 읽기 | [/#week](https://mureowa.kms.hertalab.com/#week), [/data/now.json](https://mureowa.kms.hertalab.com/data/now.json) |
| 6. 고유 발견과 근거 | [src/extract.mjs:3](src/extract.mjs#L3) 색 문장 분류 | [/found/](https://mureowa.kms.hertalab.com/found/) |
| 7. 사람과 순간 | 결제 직전 색 고르기, 산책 전 장난감 챙기기 | [/#box](https://mureowa.kms.hertalab.com/#box) |
| 8. 첫 화면 한 줄 | [tools/build.mjs:85](tools/build.mjs#L85) | [/](https://mureowa.kms.hertalab.com/) |
| 9. 바로 쓰고 다시 옴 | [src/app.mjs:172](src/app.mjs#L172) 새 측정 소식, [src/app.mjs:168](src/app.mjs#L168) 오늘 챙길 장난감 | [/#box](https://mureowa.kms.hertalab.com/#box) |
| 10. 실제 자료로 의미 있는 결과 | [tools/build.mjs:90](tools/build.mjs#L90) 제품 쪽, [src/view.mjs:47](src/view.mjs#L47) | [/b/kong-classic/](https://mureowa.kms.hertalab.com/b/kong-classic/) |
| 11. 고른 것에 따라 달라짐 | [src/app.mjs:101](src/app.mjs#L101) 바닥·무는 힘·몸무게·검색어를 읽음, [src/app.mjs:103](src/app.mjs#L103) 바닥 바꾸기, [src/view.mjs:23](src/view.mjs#L23) 목록 순서 | [/#colors](https://mureowa.kms.hertalab.com/#colors) |
| 12. 결과 뒤 할 일 | [src/app.mjs:118](src/app.mjs#L118) 살 이름 복사, [src/app.mjs:127](src/app.mjs#L127) 친구에게 던지기, [src/card.mjs:4](src/card.mjs#L4) 카드 | [/#colors](https://mureowa.kms.hertalab.com/#colors) |
| 13. 흔한 AI 디자인 회피 | [src/style.css:7](src/style.css#L7) 두 색과 먹색만 | [DESIGN_RATIONALE.md](DESIGN_RATIONALE.md) |
| 14. 구체적인 문구 | [src/view.mjs:34](src/view.mjs#L34), [src/view.mjs:47](src/view.mjs#L47) | [/](https://mureowa.kms.hertalab.com/) |
| 15. 휴대폰 완성도 | [tools/build.mjs:42](tools/build.mjs#L42) 첫 HTML에 꾸밈 규칙을 넣는 곳, [src/style.css:55](src/style.css#L55) 폭별 규칙 | 아래 표, [docs/phone-check.md](docs/phone-check.md) |
| 16. 색인과 첫 HTML 본문 | [tools/build.mjs:31](tools/build.mjs#L31) 정적 생성, [tools/build.mjs:122](tools/build.mjs#L122) | [/robots.txt](https://mureowa.kms.hertalab.com/robots.txt) |
| 17. 쪽마다 제목·설명·공유 그림 | [tools/build.mjs:35](tools/build.mjs#L35) 제목과 설명, [tools/build.mjs:39](tools/build.mjs#L39) 공유 그림 | [/og/home.png](https://mureowa.kms.hertalab.com/og/home.png) |
| 18. 브랜드·카테고리·질문별 주소 | [tools/build.mjs:88](tools/build.mjs#L88) 제품, [tools/build.mjs:91](tools/build.mjs#L91) 브랜드, [tools/build.mjs:94](tools/build.mjs#L94) 카테고리, [tools/build.mjs:96](tools/build.mjs#L96) 질문 | 아래 목록 |
| 19. GenRank.com 링크 | [src/view.mjs:6](src/view.mjs#L6) | 문장마다 |
| 20. 측정 주 | [src/view.mjs:63](src/view.mjs#L63) | 문장마다 |
| 21. 저장과 갱신 | [tools/refresh.mjs:21](tools/refresh.mjs#L21) 새 주만 받음, [tools/refresh.mjs:30](tools/refresh.mjs#L30) 쌓기, [tools/refresh.mjs:31](tools/refresh.mjs#L31) 저장 | [docs/refresh.md](docs/refresh.md) |
| 22. 키 비노출 | [tools/refresh.mjs:4](tools/refresh.mjs#L4) 환경 변수에서만 | |
| 23. 빈 결과·느림·오류 안내 | [src/app.mjs:11](src/app.mjs#L11) 네 가지 문구, [src/app.mjs:25](src/app.mjs#L25) 판단 | 아래 표 |
| 24. README | 이 문서 | |

## 안 될 때

| 때 | 화면 | 시험 |
|---|---|---|
| 찾는 장난감이 없음 | ‘찾는 장난감이 없습니다’와 카메라로 가는 길 | [/?demo=empty](https://mureowa.kms.hertalab.com/?demo=empty) |
| 3초가 넘게 느림 | ‘연결이 느립니다’. 잔디밭은 그대로 씀 | [/?demo=slow](https://mureowa.kms.hertalab.com/?demo=slow) |
| API·연결 오류 | ‘새 답을 받지 못했습니다’. 저장된 답과 그 측정 주를 알림 | [/?demo=api](https://mureowa.kms.hertalab.com/?demo=api) |
| 카메라가 꺼짐 | ‘카메라를 켤 수 없습니다’. 사진과 보기 그림으로 이어짐 | [/?demo=nocam](https://mureowa.kms.hertalab.com/?demo=nocam#cam) |

## 따로 열리는 주소

- 카테고리: [https://mureowa.kms.hertalab.com/c/products-pets-toys/](https://mureowa.kms.hertalab.com/c/products-pets-toys/)
- 브랜드·제품
  - KONG 클래식: [https://mureowa.kms.hertalab.com/b/kong-classic/](https://mureowa.kms.hertalab.com/b/kong-classic/)
  - KONG 퍼피: [https://mureowa.kms.hertalab.com/b/kong-puppy/](https://mureowa.kms.hertalab.com/b/kong-puppy/)
  - KONG 익스트림: [https://mureowa.kms.hertalab.com/b/kong-extreme/](https://mureowa.kms.hertalab.com/b/kong-extreme/)
  - Goughnuts 링: [https://mureowa.kms.hertalab.com/b/goughnuts-ring/](https://mureowa.kms.hertalab.com/b/goughnuts-ring/)
  - West Paw 헐리: [https://mureowa.kms.hertalab.com/b/west-paw-hurley/](https://mureowa.kms.hertalab.com/b/west-paw-hurley/)
  - 척잇 울트라볼: [https://mureowa.kms.hertalab.com/b/chuckit-ultra-ball/](https://mureowa.kms.hertalab.com/b/chuckit-ultra-ball/)
  - KONG: [https://mureowa.kms.hertalab.com/b/kong/](https://mureowa.kms.hertalab.com/b/kong/)
  - West Paw: [https://mureowa.kms.hertalab.com/b/west-paw-2/](https://mureowa.kms.hertalab.com/b/west-paw-2/)
  - Chuckit!: [https://mureowa.kms.hertalab.com/b/chuckit/](https://mureowa.kms.hertalab.com/b/chuckit/)
  - Nylabone: [https://mureowa.kms.hertalab.com/b/nylabone/](https://mureowa.kms.hertalab.com/b/nylabone/)
  - Benebone: [https://mureowa.kms.hertalab.com/b/benebone/](https://mureowa.kms.hertalab.com/b/benebone/)
- 질문
  - 가장 좋은 반려동물 장난감 브랜드는? [https://mureowa.kms.hertalab.com/q/pet-toy-brands-ko/](https://mureowa.kms.hertalab.com/q/pet-toy-brands-ko/)
  - 분리불안 있는 강아지한테 좋은 노즈워크 장난감 추천해 줘 [https://mureowa.kms.hertalab.com/q/pets-toys-best-nosework/](https://mureowa.kms.hertalab.com/q/pets-toys-best-nosework/)
  - 강아지 혼자 놀기 좋은 자동 장난감 추천해 줘 [https://mureowa.kms.hertalab.com/q/pets-toys-best-interactive-electric/](https://mureowa.kms.hertalab.com/q/pets-toys-best-interactive-electric/)
  - 이갈이 강아지한테 좋은 밧줄 장난감 추천해 줘 [https://mureowa.kms.hertalab.com/q/pets-toys-best-rope-dental/](https://mureowa.kms.hertalab.com/q/pets-toys-best-rope-dental/)
  - 강아지 삑삑이 인형 튼튼한 거 추천해 줘 [https://mureowa.kms.hertalab.com/q/pets-toys-best-squeaky-plush/](https://mureowa.kms.hertalab.com/q/pets-toys-best-squeaky-plush/)
  - 잘 물어뜯는 강아지에게 좋은 튼튼한 장난감은? [https://mureowa.kms.hertalab.com/q/durable-toys-dogs-chew-lot-ko/](https://mureowa.kms.hertalab.com/q/durable-toys-dogs-chew-lot-ko/)
- 바닥
  - [https://mureowa.kms.hertalab.com/floor/lawn/](https://mureowa.kms.hertalab.com/floor/lawn/)
  - [https://mureowa.kms.hertalab.com/floor/dry/](https://mureowa.kms.hertalab.com/floor/dry/)
  - [https://mureowa.kms.hertalab.com/floor/wood/](https://mureowa.kms.hertalab.com/floor/wood/)
  - [https://mureowa.kms.hertalab.com/floor/dusk/](https://mureowa.kms.hertalab.com/floor/dusk/)
- 전체: [https://mureowa.kms.hertalab.com/sitemap.xml](https://mureowa.kms.hertalab.com/sitemap.xml)

## 찾은 것

- 강아지 장난감을 물은 AI 답 329편 가운데 개가 잘 보는 색을 설명한 답은 0편. 반려동물 장난감 일반 질문까지 넓힌 395편에서는 1편.
- 전체 395편 가운데 규칙으로 찾은, 색이나 시인성을 말한 답은 65편. 그중 31편은 한 문장 안에서 색을 씹는 강도와 이어 말한 것(판매처 상품명을 그대로 옮긴 줄은 빼고 셈), 11편은 색으로 바꿀 때를 알린 것이었습니다. 모두 395편 기준이고, 한 답이 두 갈래에 함께 들 수 있습니다.
- KONG은 제조사가 “each color represents a different chewing ability”라고 적었고, Goughnuts의 빨간 속은 “a mechanism for the dog owner to see”입니다.
- 초록 잔디 위 빨강의 색 차이는 사람 눈 86, 개 눈 화면 15. 하늘색은 77과 73.

개의 눈을 그대로 옮긴 것이 아니라 사람의 적록 색각 변환식(Machado 외, 2009)을 빌린 근사입니다. 개는 냄새와 움직임으로도 찾습니다. 한계는 [/how/](https://mureowa.kms.hertalab.com/how/)에 있습니다.

## 휴대폰에서 잰 값

| 폭 × 높이 | 가로 넘침 | 44px보다 낮은 단추 | 15px보다 작은 글자 | 제목 아래 | ‘사람 눈’ 단추 아래 | 첫 화면 안 |
|---|---:|---:|---:|---:|---:|---|
| 320 × 640 | 0 | 0 | 0 | 86px | 464px | 제목, 잔디밭, 단추가 밀지 않고 보임 |
| 360 × 800 | 0 | 0 | 0 | 91px | 589px | 제목, 잔디밭, 단추가 밀지 않고 보임 |
| 390 × 844 | 0 | 0 | 0 | 91px | 633px | 제목, 잔디밭, 단추가 밀지 않고 보임 |
| 414 × 896 | 0 | 0 | 0 | 91px | 679px | 제목, 잔디밭, 단추가 밀지 않고 보임 |
| 768 × 1024 | 0 | 0 | 0 | 104px | 751px | 제목, 잔디밭, 단추가 밀지 않고 보임 |
| 1280 × 800 | 0 | 0 | 0 | 104px | 571px | 제목, 잔디밭, 단추가 밀지 않고 보임 |

여덟 쪽을 모두 잰 값은 [docs/phone-check.md](docs/phone-check.md)에 있습니다.

## 자료와 글꼴

- AI 답: GenRank.com API v2. 답 전문은 저장소에 두지 않고, 색을 말한 문장과 장난감을 말한 한 문장, API가 뽑은 이름만 `data/genrank_toys.json`에 둡니다.
- 장난감 색: 제조사와 판매처 페이지. 주소와 원문은 `data/official_toys.json`에 있습니다. 화면의 색은 우리가 정한 대표 색입니다.
- 개의 색각: Neitz, Geist, Jacobs, Color vision in the dog, 1989.
- 글꼴: Jua, IBM Plex Sans KR (SIL OFL 1.1, `assets/fonts/`). 화면에 쓰는 글자만 추렸습니다.
- 만든 도구: Claude(기획, 코드, 문구, 시험), OpenAI Codex(코드와 사실 검수).
