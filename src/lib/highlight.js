// A deliberately tiny syntax highlighter (≈1 KB) so the blog does not need a
// 100 KB+ highlighting library. It tokenises comments, strings, numbers and
// keywords — plenty for readable code samples.

const KEYWORDS = {
  js: 'const let var function return if else import from export default async await new throw try catch finally class extends type interface null undefined true false typeof as of in for while',
  csharp:
    'using var new public private protected static class return void string int bool if else async await null true false namespace readonly record this out in is as foreach while try catch finally throw',
  bash: 'sudo cd npm dotnet systemctl journalctl nginx certbot rsync export echo git mkdir chmod chown ln apt install ci run',
  nginx:
    'server listen server_name root index location proxy_pass proxy_http_version proxy_set_header try_files expires add_header return',
  ini: '',
  json: 'true false null',
};

const ALIAS = { ts: 'js', tsx: 'js', jsx: 'js', javascript: 'js', typescript: 'js', cs: 'csharp', sh: 'bash', shell: 'bash', conf: 'nginx' };

const COMMENT = {
  js: '\\/\\/.*|\\/\\*[\\s\\S]*?\\*\\/',
  csharp: '\\/\\/.*|\\/\\*[\\s\\S]*?\\*\\/',
  bash: '#.*',
  nginx: '#.*',
  ini: '#.*|;.*',
  json: '(?!)',
};

export function normalizeLang(lang = '') {
  const l = lang.toLowerCase();
  return ALIAS[l] || (KEYWORDS[l] !== undefined ? l : 'text');
}

/** Returns an array of {t: 'comment'|'string'|'number'|'keyword'|'section'|'plain', v: string}. */
export function highlight(code, langName) {
  const lang = normalizeLang(langName);
  if (lang === 'text') return [{ t: 'plain', v: code }];

  const kw = KEYWORDS[lang].split(' ').filter(Boolean).join('|');
  const parts = [
    `(?<comment>${COMMENT[lang]})`,
    '(?<string>"(?:[^"\\\\\\n]|\\\\.)*"|\'(?:[^\'\\\\\\n]|\\\\.)*\'|`(?:[^`\\\\]|\\\\.)*`)',
    lang === 'ini' ? '(?<section>^\\[[^\\]\\n]+\\])' : '(?<section>(?!))',
    '(?<number>\\b\\d+(?:\\.\\d+)?\\b)',
    kw ? `(?<keyword>\\b(?:${kw})\\b)` : '(?<keyword>(?!))',
  ];
  const re = new RegExp(parts.join('|'), 'gm');

  const out = [];
  let last = 0;
  for (const m of code.matchAll(re)) {
    if (m.index > last) out.push({ t: 'plain', v: code.slice(last, m.index) });
    const type = Object.keys(m.groups).find((k) => m.groups[k] !== undefined) || 'plain';
    out.push({ t: type, v: m[0] });
    last = m.index + m[0].length;
  }
  if (last < code.length) out.push({ t: 'plain', v: code.slice(last) });
  return out;
}
