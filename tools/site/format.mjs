// 만든 HTML을 사람이 읽을 수 있는 짧은 줄로 나눈다. 보이는 글과 빈칸은 바뀌지 않는다.
// 줄을 바꾸는 곳은 셋뿐이다: 덩어리 태그의 앞뒤, 글 속에 이미 있던 빈칸, 태그 안 속성 사이.
export const WIDTH = 100;
const BLOCK = new Set(
  (
    'html head body title meta link script style header nav main footer section div p ul ol li ' +
    'h1 h2 h3 table caption thead tbody tr th td blockquote figure figcaption details summary ' +
    'canvas button label input select option svg path ellipse img'
  ).split(' '),
);
const FLAT = new Set(['html', 'head', 'body']); // 안쪽을 들여 쓰지 않는다
const VOID = new Set(['meta', 'link', 'input', 'img', 'br']);
const RAW = new Set(['script', 'style', 'title']);
const TOKEN =
  /<!doctype[^>]*>|<(script|style|title)\b.*?<\/\1>|<\/?[a-z](?:"[^"]*"|[^">])*>|[^<]+/gis;
const nameOf = (tag) => tag.match(/^<\/?([a-z][\w-]*)/i)?.[1].toLowerCase();

/* 늘 붙어 다녀야 읽히는 말. 안의 빈칸을 잠깐 다른 글자로 바꿔 둔다 */
const HOLD = '\u0001';
const KEEP = /출처: GenRank\.com|\d{4}\.\d\d\.\d\d 측정 주/g;
const hold = (s) => s.replace(KEEP, (m) => m.replaceAll(' ', HOLD));

function parse(html) {
  const root = { name: '', kids: [] };
  const stack = [root];
  for (const [text] of html.matchAll(TOKEN)) {
    const name = nameOf(text);
    const top = stack.at(-1);
    if (!text.startsWith('<')) top.kids.push({ text: hold(text) });
    else if (text.startsWith('</')) {
      if (top.name !== name) throw new Error(`닫는 태그가 맞지 않음: ${top.name} ${text}`);
      stack.pop();
    } else {
      const done = !name || VOID.has(name) || RAW.has(name) || text.endsWith('/>');
      const node = { name: name || '!doctype', open: text, kids: [], done };
      top.kids.push(node);
      if (!done) stack.push(node);
    }
  }
  if (stack.length > 1) throw new Error(`닫지 않은 태그: ${stack.at(-1).open}`);
  return root;
}
const flat = (n) =>
  n.text ?? (n.done ? n.open : `${n.open}${n.kids.map(flat).join('')}</${n.name}>`);
const isBlock = (n) => BLOCK.has(n.name) || n.name === '!doctype';
const hasBlock = (n) => n.kids?.some((k) => isBlock(k) || hasBlock(k));

/** 태그 하나를 속성 사이에서 나눈다. 따옴표 안은 style, d처럼 빈칸이 뜻이 없는 값만 나눈다 */
const splitTag = (tag) =>
  (tag.match(/(?:"[^"]*"|[^\s"])+/g) || [tag]).flatMap((part) =>
    /^(style|d)="/.test(part) ? part.split(/\s+/) : [part],
  );
/** 이어진 글을 낱말로 나눈다. 링크와 .nb는 한 낱말로 두고, 너무 길 때만 안에서 나눈다 */
function wordsOf(nodes) {
  const words = [['']];
  const add = (s) => (words.at(-1)[words.at(-1).length - 1] += s);
  const soft = (keep) => (keep ? words.at(-1).push('') : words.push(['']));
  const walk = (n, keep) => {
    if (n.text !== undefined)
      return n.text.split(/(\s+)/).forEach((s) => (/^\s+$/.test(s) ? soft(keep) : add(s)));
    splitTag(n.open).forEach((s, i) => (i && soft(true), add(s)));
    if (n.done) return;
    const whole = keep || n.name === 'a' || /class="[^"]*\bnb\b/.test(n.open);
    n.kids.forEach((k) => walk(k, whole));
    add(`</${n.name}>`);
  };
  nodes.forEach((n) => walk(n, false));
  return words;
}
/** 낱말을 폭에 맞춰 채운다 */
function fill(words, pad) {
  const lines = [''];
  const put = (s) => {
    const line = lines.at(-1);
    if (line && pad.length + line.length + 1 + s.length > WIDTH) lines.push(s);
    else lines[lines.length - 1] = line ? `${line} ${s}` : s;
  };
  for (const parts of words) {
    const word = parts.join(' ');
    if (pad.length + word.length <= WIDTH) put(word);
    else parts.forEach(put);
  }
  return lines.filter(Boolean).map((l) => pad + l);
}
function print(node, depth) {
  const pad = '  '.repeat(Math.min(depth, 8));
  const one = flat(node).trim();
  if (node.done && RAW.has(node.name)) return [one];
  if (pad.length + one.length <= WIDTH && (!hasBlock(node) || node.name === 'tr'))
    return [pad + one];
  const open = splitTag(node.open);
  const head = fill([open], pad).map((l, i) => (i ? `  ${l}` : l));
  if (node.done) return head;
  return [
    ...head,
    ...printAll(node.kids, FLAT.has(node.name) ? depth : depth + 1),
    `${pad}</${node.name}>`,
  ];
}
function printAll(nodes, depth) {
  const out = [];
  let run = [];
  const flush = () => {
    if (run.some((n) => flat(n).trim()))
      out.push(...fill(wordsOf(run), '  '.repeat(Math.min(depth, 8))));
    run = [];
  };
  for (const n of nodes)
    if (isBlock(n)) {
      flush();
      out.push(...print(n, depth));
    } else run.push(n);
  flush();
  return out;
}
export const format = (html) =>
  `${printAll(parse(html).kids, 0).join('\n')}\n`.replaceAll(HOLD, ' ');
