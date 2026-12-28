// تست فاز ۵: تم تاریک/روشن، متن نمونه، گزینه‌های قابل‌تنظیم و ذخیره در localStorage.
// اجرا: node tests/browser/e2e-phase5.mjs
import { readFileSync, writeFileSync, unlinkSync, existsSync } from 'node:fs';
import { execFileSync } from 'node:child_process';
import { dirname, resolve } from 'node:path';
import { fileURLToPath } from 'node:url';

const __dirname = dirname(fileURLToPath(import.meta.url));
const root = resolve(__dirname, '..', '..');
const tmpPath = resolve(root, '.tmp-e2e-phase5.html');
const chromeBin = process.env.CHROME_BIN || process.env.CHROME_PATH || 'google-chrome';

const driver = `
<script>
(function () {
  const failures = [];
  function check(name, cond, detail) {
    if (!cond) failures.push(name + ': ' + (detail == null ? '' : detail));
  }

  const input = document.getElementById('inputText');
  const output = document.getElementById('outputText');
  const themeToggle = document.getElementById('themeToggle');
  const sampleBtn = document.getElementById('sampleBtn');
  const optNormalize = document.getElementById('optNormalize');
  const optUnwrap = document.getElementById('optUnwrap');
  const optDirection = document.getElementById('optDirection');
  const optAutoFormat = document.getElementById('optAutoFormat');

  check('phase5 elements exist', !!themeToggle && !!sampleBtn && !!optNormalize && !!optUnwrap && !!optDirection && !!optAutoFormat, null);

  // تم: toggle و بازگشت
  const initialTheme = document.documentElement.dataset.theme;
  themeToggle.click();
  const toggledTheme = document.documentElement.dataset.theme;
  check('theme toggles', toggledTheme !== initialTheme, 'initial=' + initialTheme + ' toggled=' + toggledTheme);
  check('theme icon updates', themeToggle.textContent === (toggledTheme === 'dark' ? '☀️' : '🌙'), 'icon=' + themeToggle.textContent);
  themeToggle.click();
  check('theme restores', document.documentElement.dataset.theme === initialTheme, 'got=' + document.documentElement.dataset.theme);

  // متن نمونه
  sampleBtn.click();
  check('sample fills input', input.value.indexOf('كتاب') !== -1, 'len=' + input.value.length);
  check('sample formats output', output.textContent.indexOf('کتاب') !== -1, 'out=' + JSON.stringify(output.textContent));

  // گزینه‌ی نرمال‌سازی: خاموش -> روشن
  optNormalize.checked = false;
  optNormalize.dispatchEvent(new Event('change', { bubbles: true }));
  input.value = 'كتاب من   خوب است';
  input.dispatchEvent(new Event('input', { bubbles: true }));
  check('normalize off keeps raw text', output.textContent === 'كتاب من   خوب است', 'got=' + JSON.stringify(output.textContent));
  optNormalize.checked = true;
  optNormalize.dispatchEvent(new Event('change', { bubbles: true }));
  check('normalize on cleans text', output.textContent === 'کتاب من خوب است', 'got=' + JSON.stringify(output.textContent));

  // فرمت خودکار: خاموش نگه داشتن خروجی
  optAutoFormat.checked = false;
  optAutoFormat.dispatchEvent(new Event('change', { bubbles: true }));
  const before = output.textContent;
  input.value = 'متن جدید بدون فرمت';
  input.dispatchEvent(new Event('input', { bubbles: true }));
  check('auto format off keeps output', output.textContent === before, 'got=' + JSON.stringify(output.textContent));
  optAutoFormat.checked = true;
  optAutoFormat.dispatchEvent(new Event('change', { bubbles: true }));
  check('auto format on updates output', output.textContent === 'متن جدید بدون فرمت', 'got=' + JSON.stringify(output.textContent));

  // ذخیره در localStorage
  let stored = {};
  try { stored = JSON.parse(localStorage.getItem('rtl-formatter') || '{}') || {}; } catch (e) { stored = {}; }
  check('options persisted', !!stored.options && stored.options.normalize === true && stored.options.autoFormat === true,
    'stored=' + JSON.stringify(stored.options));
  check('input persisted', stored.input === 'متن جدید بدون فرمت', 'stored.input=' + JSON.stringify(stored.input));
  check('theme persisted', stored.theme === initialTheme, 'stored.theme=' + JSON.stringify(stored.theme));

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
  console.error('E2E phase5: no result element found');
  process.exit(1);
}
const unescape = (s) => s
  .replace(/&amp;/g, '&').replace(/&lt;/g, '<').replace(/&gt;/g, '>')
  .replace(/&quot;/g, '"').replace(/&#39;/g, "'");
const data = JSON.parse(unescape(m[1]));
console.log(JSON.stringify(data.failures, null, 1));
process.exit(data.failures.length ? 1 : 0);
