// تست faz 4: دکمه «پاک کردن خروجی»، دکمه کپی + کلیپ‌بورد، میان‌برهای Ctrl+Enter و Ctrl+Shift+C.
// اجرا: node tests/browser/e2e-phase4.mjs
import { readFileSync, writeFileSync, unlinkSync, existsSync } from 'node:fs';
import { execFileSync } from 'node:child_process';
import { dirname, resolve } from 'node:path';
import { fileURLToPath } from 'node:url';

const __dirname = dirname(fileURLToPath(import.meta.url));
const root = resolve(__dirname, '..', '..');
const tmpPath = resolve(root, '.tmp-e2e-phase4.html');

const driver = `
<script>
(async function(){
  // استاب کلیپ‌بورد برای Chrome headless (همیشه جایگزین می‌شود چون در headless
  // navigator.clipboard وجود دارد ولی writeText رد می‌شود)
  const copied = { value: null, error: null };
  Object.defineProperty(navigator, 'clipboard', {
    value: { writeText: function (t) { copied.value = t; copied.error = null; return Promise.resolve(); } },
    configurable: true,
  });

  const failures = [];
  function check(name, cond, detail) {
    if (!cond) failures.push(name + ': ' + detail);
  }
  const tick = function () { return new Promise(function (r) { setTimeout(r, 0); }); };

  const input = document.getElementById('inputText');
  const output = document.getElementById('outputText');
  const formatBtn = document.getElementById('formatBtn');
  const copyBtn = document.getElementById('copyBtn');
  const clearOutputBtn = document.getElementById('clearOutputBtn');

  // سناریو 1: ورودی خالی -> دکمه کپی غیرفعال
  input.value = '';
  input.dispatchEvent(new Event('input', { bubbles: true }));
  check('copy disabled when output empty', copyBtn.disabled === true, 'disabled=' + copyBtn.disabled);
  check('clearOutputBtn exists', !!clearOutputBtn, null);

  // سناریو 2: فرمت‌سازی خودکار با تایپ و کلیپ‌بورد
  input.value = 'كتاب من   خوب است';
  input.dispatchEvent(new Event('input', { bubbles: true }));
  check('rtl normalize on input', output.textContent === 'کتاب من خوب است', 'got=' + JSON.stringify(output.textContent));
  check('copy enabled when output present', copyBtn.disabled === false, null);
  copyBtn.click();
  await tick();
  check('clipboard captured', copied.value === 'کتاب من خوب است', 'got=' + JSON.stringify(copied.value));

  // سناریو 3: دکمه پاک کردن خروجی (ورودی دست نمی‌خورد)
  clearOutputBtn.click();
  check('output cleared', output.textContent === '', 'got=' + JSON.stringify(output.textContent));
  check('copy disabled after clearing output', copyBtn.disabled === true, null);
  check('input untouched by clearing output', input.value === 'كتاب من   خوب است', null);

  // سناریو 4: میان‌بر Ctrl+Enter در ورودی (بدون زدن دکمه و بدون رویداد input)
  input.value = 'اين يك\\nمتن شکسته است';
  const ke = new KeyboardEvent('keydown', { key: 'Enter', keyCode: 13, ctrlKey: true, bubbles: true });
  input.dispatchEvent(ke);
  check('ctrl+enter formats', output.textContent === 'این یک متن شکسته است', 'got=' + JSON.stringify(output.textContent));
  check('copy enabled after ctrl+enter', copyBtn.disabled === false, null);

  // سناریو 5: میان‌بر Ctrl+Shift+C روی سند
  copied.value = null;
  const kc = new KeyboardEvent('keydown', { key: 'C', keyCode: 67, ctrlKey: true, shiftKey: true, bubbles: true });
  document.dispatchEvent(kc);
  await tick();
  check('ctrl+shift+c copies', copied.value === output.textContent, 'got=' + JSON.stringify(copied.value));
  check('copy success tooltip', copyBtn.textContent.includes('کپی شد'), 'got=' + copyBtn.textContent);

  // سناریو 6: کپی فعال نباشد وقتی خروجی خالی (کلید در حالت خالی)
  input.value = '';
  input.dispatchEvent(new Event('input', { bubbles: true }));
  check('copy disabled on empty input', copyBtn.disabled === true, null);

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
  console.error('E2E phase4: no result element found');
  process.exit(1);
}
const unescape = (s) => s
  .replace(/&amp;/g, '&').replace(/&lt;/g, '<').replace(/&gt;/g, '>')
  .replace(/&quot;/g, '"').replace(/&#39;/g, "'");
const data = JSON.parse(unescape(m[1]));
console.log(JSON.stringify(data.failures, null, 1));
process.exit(data.failures.length ? 1 : 0);
