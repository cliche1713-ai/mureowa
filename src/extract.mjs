// GenRank.com 답변 원문에서 색 문장을 뽑아, 그 색이 누구에게 하는 말인지 나눈다. 새로 짓는 문장은 없다.
const COLOR = /빨간|빨강|붉은|(?<!스)레드(?!밀)|파란|파랑|하늘색|블루(?!투스|베리)|노란|노랑|주황|(?<!기계 |놀이 |본, |\| |\*\*)오렌지|초록|연두|분홍|(?<!베이비)핑크|보라색|검은|검정|블랙|색상|색깔|색감|컬러|시인성|형광색|야광/;
const RULES = [ // 위에서부터 먼저 맞는 것 하나
  ['dogsight', /(?:개|강아지|반려견|견)(?:들)?(?:는|은|가|이|의|에게|한테)(?![^.]{0,50}(?:보호자|사람|견주)(?:가|는|에게|이))[^.]{0,50}(?:색맹|색각|적록|(?:파란|파랑|노란|노랑|빨간|빨강|초록|색)[^.]{0,40}(?:인지|인식|식별|구분|구별|잘 (?:보|봅|봐|띄)|눈에))/],
  ['visible', /시인성/],
  ['wear', /(?:빨간|붉은)[^.\n]{0,30}(?:보이|표시|코어|층|레이어|드러)|색깔이 달라져/],
  ['grade', /(?:검은|검정|블랙|빨간|빨강|레드|색깔)[^\n]{0,80}(?:단단|튼튼|강력|강한|내구|고강도|씹|파괴|익스트림|Extreme|EXTREME|라인|클래식|Classic|콩|KONG|Kong)|(?:Extreme|익스트림|KONG|콩)[^\n]{0,60}(?:검은|검정|블랙|레드|빨간)|단단[^\n]{0,30}(?:검은|검정|블랙)/],
  ['look', /귀여|색감|파스텔|색상이 다양/],
];
export const KINDS = { dogsight: '개가 잘 보는 색을 설명', visible: '눈에 잘 띈다고만 말함', wear: '속이 드러나면 바꾸라는 표시', grade: '단단함을 나누는 표시', look: '보기 좋다는 말', name: '상품 이름이나 색 이름만' };
export const clean = (t) => t.replace(/\(?https?:\/\/[^\s)\]]+\)?/g, '').split(/\n\s*\[1\]\s*\[/)[0].replace(/\\/g, '').replace(/\*\*|^#+\s*|\[\d+(?:,\s*\d+)*\]/gm, '');
const tidy = (s) => s.replace(/^[\s\-*•>|]+|[\s|]+$/g, '').replace(/\s+/g, ' ').replace(/\s*\(\[[^\]]*\]\)|\s\d(?=\s*(?:$|\.$))/g, '').trim();
export function colorSentences(text) {
  const out = [];
  for (const raw of clean(text).split(/\n|(?<=[.!?])\s/)) { const s = tidy(raw); if (!COLOR.test(s) || s.length < 6) continue;
    const kind = (RULES.find(([, re]) => re.test(s)) || ['name'])[0]; out.push({ kind, quote: s.length > 170 ? `${s.slice(0, 168)}…` : s }); }
  return out;
}
/** 그 답이 장난감을 권하며 한 말 한 문장 */
export function sayAbout(text, re) {
  const L = clean(text).split(/\n|(?<=[.!?])\s/).map(tidy).filter((s) => s.length > 18 && s.length < 170), i = L.findIndex((s) => re.test(s) && /[가-힣]{2,}(?:다|요|함|임)\.?$/.test(s));
  return i >= 0 ? L[i] : null;
}
