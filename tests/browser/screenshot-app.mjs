// اسکرین‌شات از index.html واقعی با چند سناریو (بدون تعامل کاربر، ورودی مستقیم)
import { readFileSync, writeFileSync, unlinkSync, existsSync } from 'node:fs';
import { execFileSync } from 'node:child_process';
import { dirname, resolve } from 'node:path';
import { fileURLToPath } from 'node:url';

const __dirname = dirname(fileURLToPath(import.meta.url));
const root = resolve(__dirname, '..', '..');
const tmpPath = resolve(root, '.tmp-shot-index.html');
const outPng = resolve(__dirname, 'app-shot.png');

const sample = [
  'كتاب من   خوب است و اين يك متن',
  'شكسته است كه بايد به هم بچسبد.',
  '',
  'سلام world. خوبی؟  دما -5 درجه است.',
  'به https://example.com/a-b مراجعه کن.',
  'زبان C++ خوب است — نسخه 2.0.1.',
].join('\n');

const driver = `
<script>
window.addEventListener('load', function () {
  const input = document.getElementById('inputText');
  input.value = ${JSON.stringify(sample)};
  input.dispatchEvent(new Event('input', { bubbles: true }));
  document.getElementById('formatBtn').click();
});
</script>`;

const html = readFileSync(resolve(root, 'index.html'), 'utf8');
writeFileSync(tmpPath, html.replace('</body>', driver + '\n</body>'));
try {
  execFileSync('google-chrome', [
    '--headless=new', '--disable-gpu', '--no-sandbox',
    '--force-device-scale-factor=2', '--window-size=1100,700',
    '--screenshot=' + outPng, 'file://' + tmpPath,
  ], { stdio: 'inherit' });
} finally {
  if (existsSync(tmpPath)) unlinkSync(tmpPath);
}
