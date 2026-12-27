// تست‌های جهت‌دهی ران‌های لاتین/عدد/URL — اجرا: node --test 'tests/*.test.mjs'
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { createRequire } from 'node:module';

const require = createRequire(import.meta.url);
const applyDirection = require('../src/direction.js');

const LRM = '\u200E';
const show = (s) => s.replace(/\u200E/g, '<LRM>').replace(/\u200F/g, '<RLM>');

function wrap(tok) {
  return LRM + tok + LRM;
}

test('direction: خط لاتین خالص دست‌نخورده می‌ماند', () => {
  assert.equal(applyDirection('This is an English sentence.'), 'This is an English sentence.');
  assert.equal(applyDirection('const x = 1;'), 'const x = 1;');
});

test('direction: خط خالی دست‌نخورده', () => {
  assert.equal(applyDirection('\n'), '\n');
});

test('direction: توکن لاتین در خط فارسی با LRM محصور می‌شود', () => {
  assert.equal(applyDirection('سلام world! خوبی؟'), 'سلام ' + wrap('world') + '! خوبی؟');
});

test('direction: نقطه‌گذاری پایان جمله بیرون از LRM می‌ماند', () => {
  assert.equal(applyDirection('سلام world. خوبی؟'), 'سلام ' + wrap('world') + '. خوبی؟');
  assert.equal(applyDirection('نامش world: فایل index.html است.'),
    'نامش ' + wrap('world') + ': فایل ' + wrap('index.html') + ' است.');
});

test('direction: نمادها/عدد/URL با LRM محصور می‌شوند', () => {
  assert.equal(applyDirection('دما -5 درجه است'), 'دما ' + wrap('-5') + ' درجه است');
  assert.equal(applyDirection('زبان C++ خوب است'), 'زبان ' + wrap('C++') + ' خوب است');
  assert.equal(applyDirection('تگ #fa خوب است'), 'تگ ' + wrap('#fa') + ' خوب است');
  assert.equal(applyDirection('کاربر @ali آمد'), 'کاربر ' + wrap('@ali') + ' آمد');
  assert.equal(applyDirection('قیمت $5 است'), 'قیمت ' + wrap('$5') + ' است');
  assert.equal(applyDirection('مسیر ~/Projects/foo را باز کن'),
    'مسیر ' + wrap('~/Projects/foo') + ' را باز کن');
  assert.equal(applyDirection('این یک world-test است.'),
    'این یک ' + wrap('world-test') + ' است.');
});

test('direction: URL تا انتها و بدون نقطه‌گذاری پایانی محصور می‌شود', () => {
  assert.equal(applyDirection('به https://example.com/a-b مراجعه کن.'),
    'به ' + wrap('https://example.com/a-b') + ' مراجعه کن.');
});

test('direction: نویسه‌ی قبلاً محصور دوباره LRM نمی‌گیرد', () => {
  const once = applyDirection('سلام world خوبی');
  const twice = applyDirection(once);
  assert.equal(twice, once);
  assert.equal(once, 'سلام ' + wrap('world') + ' خوبی');
});

test('direction: نمایش خوانا (debug helper)', () => {
  // صرفاً برای مستندسازی خروجی
  assert.equal(show(applyDirection('دما -5 درجه است')), 'دما <LRM>-5<LRM> درجه است');
});
