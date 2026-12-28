// تست فاز ۶: سناریوهای پذیرش (فارسی خالص، فارسی+انگلیسی، فارسی+عدد، چندخطی شکسته، کد).
// اجرا: node tests/browser/e2e-phase6.mjs
import { readFileSync, writeFileSync, unlinkSync, existsSync } from 'node:fs';
import { execFileSync } from 'node:child_process';
import { dirname, resolve } from 'node:path';
import { fileURLToPath } from 'node:url';

const __dirname = dirname(fileURLToPath(import.meta.url));
const root = resolve(__dirname, '..', '..');
const tmpPath = resolve(root, '.tmp-e2e-phase6.html');
const chromeBin = process.env.CHROME_BIN || process.env.CHROME_PATH || 'google-chrome';

const scenarios = [
  ['pure-persian', 'كتاب من   خوب است', 'کتاب من خوب است'],
  ['persian-english', 'سلام world. خوبی؟', 'سلام ‎world‎. خوبی؟'],
  ['persian-number', 'نسخه 2.0.1 و عدد ١٢٣', 'نسخه ‎2.0.1‎ و عدد ۱۲۳'],
  ['multiline-broken', 'اين يك متن\nشكسته است كه\nبايد به هم بچسبد.', 'این یک متن شکسته است که باید به هم بچسبد.'],
  ['code-block', 'سلام\n```js\nconst x = 1; // كتاب\n```\nخداحافظ', 'سلام\n```js\nconst x = 1; // كتاب\n```\nخداحافظ'],
];

const driver = `
<script>
(function () {
  const scenarios = ${JSON.stringify(scenarios)};
  const failures = [];
  function check(name, cond, detail) {
    if (!cond) failures.push(name + ': ' + (detail == null ? '' : detail));
  }
  const input = document.getElementById('inputText');
  const output = document.getElementById('outputText');
  const btn = document.getElementById('formatBtn');

  for (const [name, text, expected] of scenarios) {
    input.value = text;
    input.dispatchEvent(new Event('input', { bubbles: true }));
    btn.click();
    check(name, output.textContent === expected,
      'expected=' + JSON.stringify(expected) + ' got=' + JSON.stringify(output.textContent));
  }

  const pre = document.createElement('pre');
  pre.id = 'e2e-result';
  pre.textContent = JSON.stringify({ failures }, null, 1);
  document.body.appendChild(pre);
})();
</script>
`;

const html = readFileSync(resolve(root, 'index.html'), 'utf8');
const injected = html.replace('</body>', driver + '\n</body>');
writeFileSync(tmpPath, injected);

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
  console.error('E2E phase6: no result element found');
  process.exit(1);
}
const unescape = (s) => s
  .replace(/&amp;/g, '&').replace(/&lt;/g, '<').replace(/&gt;/g, '>')
  .replace(/&quot;/g, '"').replace(/&#39;/g, "'");
const data = JSON.parse(unescape(m[1]));
console.log(JSON.stringify(data.failures, null, 1));
process.exit(data.failures.length ? 1 : 0);
