// 화면에 쓰는 글자만 추린 웹 글꼴을 만든다. OFL의 예약 글꼴 이름(Plex) 때문에, 고친 글꼴에는 다른 이름을 적는다.
import subsetFont from 'subset-font';
import fontverter from 'fontverter';
const swap = (buf, from, to) => {
  for (const enc of ['latin1', 'utf16be']) {
    const e = (s) =>
      enc === 'latin1' ? Buffer.from(s, 'latin1') : Buffer.from(s, 'utf16le').swap16();
    const a = e(from);
    const b = e(to);
    for (let i = buf.indexOf(a); i >= 0; i = buf.indexOf(a, i + b.length)) b.copy(buf, i);
  }
};
export async function renamed(ttf, chars) {
  const sub = Buffer.from(await subsetFont(ttf, chars, { targetFormat: 'sfnt' }));
  const n = sub.readUInt16BE(4);
  for (let i = 0; i < n; i++) {
    const at = 12 + i * 16;
    if (sub.toString('latin1', at, at + 4) !== 'name') continue; // 이름 표 안에서 같은 길이로만 바꾼다
    const off = sub.readUInt32BE(at + 8);
    const t = sub.subarray(off, off + sub.readUInt32BE(at + 12));
    for (const [a, b] of [
      ['IBM Plex', 'Lawn Kor'],
      ['IBMPlex', 'LawnKor'],
    ]) {
      swap(t, a, b);
    }
  }
  return fontverter.convert(sub, 'woff2');
}
