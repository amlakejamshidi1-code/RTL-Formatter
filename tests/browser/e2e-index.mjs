// تست انتها-به-انتها روی index.html واقعی با Chrome headless.
// یک کپی موقت از index.html (در ریشه‌ی پروژه) می‌سازد، یک درایور تزریق می‌کند،
// دکمه‌ی فرمت را می‌زند و خروجی #outputText را برمی‌گرداند.
// اجرا: node tests/browser/e2e-index.mjs
import { readFileSync, writeFileSync, unlinkSync, existsSync } from 'node:fs';
import { execFileSync } from 'node:child_process';
import { dirname, resolve } from 'node:path';
import { fileURLToPath } from 'node:url';

const __dirname = dirname(fileURLToPath(import.meta.url));
const root = resolve(__dirname, '..', '..');
const tmpPath = resolve(root, '.tmp-e2e-index.html');

const scenarios = [
  ['ar-normalize', 'كتاب من   خوب است'],
  ['unwrap', 'اين يك متن\nشكسته است كه\nبايد به هم بچسبد.'],
  ['latin-in-persian', 'سلام world. خوبی؟'],
  ['cplus', 'زبان C++ خوب است'],
  ['minus', 'دما -5 درجه است'],
  ['url', 'به https://example.com/a-b مراجعه کن.'],
  ['code-block', 'سلام\n```js\nconst x = 1; // كتاب\n```\nخداحافظ'],
  ['list', '- یک\n- دو\n\nپاراگراف بعدی'],
  ['mixed-start', 'Git یک ابزار است.'],
  ['pure-latin', 'This is an English sentence.'],
  ['empty', ''],
];

const driver = `
<script>
(function(){
  const scenarios = ${JSON.stringify(scenarios)};
  const input = document.getElementById('inputText');
  const output = document.getElementById('outputText');
  const btn = document.getElementById('formatBtn');
  const results = [];
  for (const [name, text] of scenarios) {
    input.value = text;
    input.dispatchEvent(new Event('input', { bubbles: true }));
    btn.click();
    results.push({ name, input: text, output: output.textContent, copyDisabled: document.getElementById('copyBtn').disabled });
  }
  const pre = document.createElement('pre');
  pre.id = 'e2e-result';
  pre.textContent = JSON.stringify({ results }, null, 1);
  document.body.appendChild(pre);
})();
</script>
`;

const html = readFileSync(resolve(root, 'index.html'), 'utf8');
const injected = html.replace('</body>', driver + '\n</body>');
writeFileSync(tmpPath, injected);

const chromeBin = process.env.CHROME_BIN || process.env.CHROME_PATH || 'google-chrome';

let dom = '';
try {
  dom = execFileSync(chromeBin, [
    '--headless=new', '--disable-gpu', '--no-sandbox', '--dump-dom',
    'file://' + tmpPath,
  ], { encoding: 'utf8', stdio: ['ignore', 'pipe', 'ignore'] });
} finally {
  if (existsSync(tmpPath)) unlinkSync(tmpPath);
}

const m = dom.match(/<pre id="e2e-result">([\s\S]*?)<\/pre>/);
if (!m) {
  console.error('E2E: no result element found');
  process.exit(1);
}
const unescape = (s) => s
  .replace(/&amp;/g, '&').replace(/&lt;/g, '<').replace(/&gt;/g, '>')
  .replace(/&quot;/g, '"').replace(/&#39;/g, "'");
const data = JSON.parse(unescape(m[1]));
for (const r of data.results) {
  console.log('== ' + r.name + ' ==');
  console.log('  in : ' + JSON.stringify(r.input));
  console.log('  out: ' + JSON.stringify(r.output));
}
