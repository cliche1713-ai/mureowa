// GenRank.com 답변 원문에서 색 문장을 뽑아, 그 색이 누구에게 하는 말인지 나눈다. 새로 짓는 문장은 없다.
/** 긴 규칙을 여러 줄로 적고 하나로 잇는다. 이어 붙인 결과가 정규식 하나다 */
const rule = (parts, flags = '') => new RegExp(parts.join(''), flags);
const COLOR = rule(
  [
    String.raw`빨간|빨강|붉은|(?<!스)레드(?!밀)|파란|파랑|하늘색|블루(?!투스|베리)|`,
    String.raw`노란|노랑|주황|(?<!기계 |놀이 |본, |\| |\*\*)오렌지(?! 자동 공)|`,
    String.raw`초록|연두|분홍|(?<!베이비)핑크|보라색|검은|검정|블랙|색상|색깔|색감|컬러|`,
    String.raw`시인성|형광색|야광|(?<![A-Za-z])(?:blue|yellow|red|black|`,
    String.raw`white|green|orange|pink|brown)(?![A-Za-z])|옐로우|`,
    String.raw`갈색|하얀(?! 솜)|흰색|회색|화이트(?!퍼)|발색|알록달록(?!댕댕샵)|야간 발광|`,
    String.raw`[2-9]색(?![가-힣])`,
  ],
  'i',
);
const RULES = [
  // 위에서부터 먼저 맞는 것 하나
  [
    'dogsight',
    rule(
      [
        String.raw`(?:개|강아지|반려견|견)(?:들)?(?:는|은|가|이|도|의|에게|한테)(?![^.]{0,50}(?:보호자|`,
        String.raw`사람|견주)(?:가|는|에게|이))[^.]{0,50}(?:색맹|색각|적록|(?:파란|`,
        String.raw`파랑|노란|노랑|빨간|빨강|초록|blue|yellow|red|색)[^.]{0,40}(?:인지|`,
        String.raw`인식|식별|구분|구별|잘 (?:보|봅|봐|띄)|눈에))`,
      ],
      'i',
    ),
  ],
  ['visible', /시인성|발색[^.\n]{0,20}잘 보/],
  [
    'wear',
    rule(
      [
        String.raw`(?=[^\n]*(?:교체|교환|바꾸|바꿔|치우|안전|신호|보증|파손))(?:[^\n]*)(?:빨간|`,
        String.raw`붉은)[^.\n]{0,30}(?:보이|표시|코어|층|레이어|드러)|파손[^\n]*색깔이 달라져`,
      ],
      '',
    ),
  ],
  // 검은색을 센 개용이나 단단한 쪽으로, 빨강보다 단단하다고, 또는 색마다 강도가 다르다고 말할 때만.
  // 색 이름과 내구성이 나란히 나온 것, 대괄호로 옮긴 판매처 상품명은 세지 않는다
  [
    'grade',
    rule(
      [
        String.raw`^(?!\[[^\]]*\]$)(?=[\s\S]*(?:단단|튼튼|강력|강한|강하게|`,
        String.raw`강도|내구|씹는 힘|턱 힘|물어뜯|파괴|질긴|세게|파워 츄어용|heavy-duty|`,
        String.raw`durab))(?=[\s\S]*(?:검은|검정|블랙|\bblack\b|(?:빨간|`,
        String.raw`빨강|레드)[^.\n]{0,24}보다|색(?:상|깔)?(?:별|에 따라|마다)))`,
      ],
      'i',
    ),
  ],
  ['look', /알록달록|귀여|색감|파스텔|색상이 다양/],
];
export const KINDS = {
  dogsight: '개가 잘 보는 색을 설명',
  visible: '눈에 잘 띈다고만 말함',
  wear: '색을, 장난감을 치우거나 바꾸는 일과 함께 말함',
  grade: '한 문장에서 색을 단단함이나 세게 무는 개와 함께 말함',
  look: '색감이나 알록달록함을 말함',
  name: '그 밖의 색 언급',
};
export const clean = (t) =>
  t
    .replace(/\(?https?:\/\/[^\s)\]]+\)?/g, '')
    .split(/\n\s*\[1\]\s*\[/)[0]
    .replace(/\\/g, '')
    .replace(/\*\*|^#+\s*|\[\d+(?:,\s*\d+)*\]/gm, '');
const tidy = (s) =>
  s
    .replace(/^[\s\-*•>|]+|[\s|]+$/g, '')
    .replace(/\s+/g, ' ')
    .replace(/\s*\(\[[^\]]*\]\)|\s\d(?=\s*(?:$|\.$))/g, '')
    .trim();
export function colorSentences(text) {
  const out = [];
  for (const raw of clean(text).split(/\n|(?<=[.!?])\s/)) {
    const s = tidy(raw);
    if (!COLOR.test(s) || s.length < 6) continue;
    const kind = (RULES.find(([, re]) => re.test(s)) || ['name'])[0];
    out.push({ kind, quote: s.length > 170 ? `${s.slice(0, 168)}…` : s });
  }
  if (!out.some((c) => c.kind === 'dogsight'))
    for (const s of clean(text)
      .replace(/\s*\n(?![\s]*[-*•|#\d])\s*/g, ' ')
      .split(/\n|(?<=[.!?])\s/)
      .map(tidy))
      if (s.length > 8 && RULES[0][1].test(s))
        out.push({ kind: 'dogsight', quote: s.slice(0, 170) }); // 줄이 바뀌어 갈라진 문장
  return out;
}
/** 그 답이 장난감을 권하며 한 말 한 문장 */
export function sayAbout(text, re) {
  const L = clean(text)
    .split(/\n|(?<=[.!?])\s/)
    .map(tidy)
    .filter((s) => s.length > 18 && s.length < 170);
  const i = L.findIndex((s) => re.test(s) && /[가-힣]{2,}(?:다|요|함|임)\.?$/.test(s));
  return i >= 0 ? L[i] : null;
}
