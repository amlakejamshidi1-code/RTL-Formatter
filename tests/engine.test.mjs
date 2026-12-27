// تست‌های موتور فرمت‌سازی فاز ۳ — اجرا: node --test 'tests/*.test.mjs'
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { createRequire } from 'node:module';

const require = createRequire(import.meta.url);
const normalizeText = require('../src/normalize.js');
const splitSegments = require('../src/segments.js');
const unwrapParagraphs = require('../src/unwrap.js');

test('normalize: ی/ک عربی و همزه‌ها', () => {
  assert.equal(normalizeText('كتاب علي'), 'کتاب علی');
  assert.equal(normalizeText('أحمد مؤمن'), 'احمد مومن');
  // «ئ» حرف رایج فارسی است و باید بماند
  assert.equal(normalizeText('مسئله رئیس'), 'مسئله رئیس');
});

test('normalize: ارقام عربی-هندی -> فارسی، ارقام فارسی حفظ می‌شوند', () => {
  assert.equal(normalizeText('١٢٣'), '۱۲۳');
  assert.equal(normalizeText('۱۲۳'), '۱۲۳');
  assert.equal(normalizeText('نسخه ۲.۰.۱'), 'نسخه ۲.۰.۱');
});

test('normalize: نیم‌فاصله‌ی اضافه', () => {
  assert.equal(normalizeText('می\u200C\u200Cروم'), 'می\u200Cروم');
  assert.equal(normalizeText('می \u200C روم'), 'می\u200Cروم');
  assert.equal(normalizeText('می\u200C روم'), 'می\u200Cروم');
});

test('normalize: فاصله‌ها و نویسه‌های نامرئی', () => {
  assert.equal(normalizeText('سلام   دنیا'), 'سلام دنیا');
  assert.equal(normalizeText('سلام\u200B دنیا'), 'سلام دنیا');
  assert.equal(normalizeText('سلام\u00A0دنیا'), 'سلام دنیا');
});

test('normalize: خط‌پایان‌ها', () => {
  assert.equal(normalizeText('a\r\nb\rc'), 'a\nb\nc');
});

test('normalize: گیومه‌ی لاتین دور متن فارسی و سه‌نقطه', () => {
  assert.equal(normalizeText('گفت "سلام" و رفت'), 'گفت «سلام» و رفت');
  assert.equal(normalizeText('صبر کن...'), 'صبر کن…');
});

test('normalize: فاصله‌ی قبل از نقطه‌گذاری پایان جمله', () => {
  assert.equal(normalizeText('سلام .'), 'سلام.');
  assert.equal(normalizeText('خوبی ؟'), 'خوبی؟');
});

test('segments: بلوک کد جدا می‌شود', () => {
  const segs = splitSegments('سلام\n```js\nconst x = 1;\n```\nخداحافظ');
  assert.equal(segs.length, 3);
  assert.equal(segs[0].type, 'text');
  assert.equal(segs[1].type, 'code');
  assert.equal(segs[1].lang, 'js');
  assert.ok(segs[1].content.includes('const x = 1;'));
  assert.equal(segs[2].type, 'text');
});

test('segments: متن بدون کد یک قطعه است', () => {
  const segs = splitSegments('سلام دنیا');
  assert.equal(segs.length, 1);
  assert.equal(segs[0].type, 'text');
});

test('unwrap: خطوط شکسته‌ی فارسی به هم می‌چسبند', () => {
  assert.equal(unwrapParagraphs('این یک متن\nشکسته است'), 'این یک متن شکسته است');
});

test('unwrap: بعد از پایان جمله، خط جدید شروع می‌شود', () => {
  assert.equal(unwrapParagraphs('جمله‌ی اول.\nجمله‌ی دوم'), 'جمله‌ی اول.\nجمله‌ی دوم');
});

test('unwrap: خط خالی و ساختار لیست حفظ می‌شود', () => {
  assert.equal(unwrapParagraphs('- یک\n- دو\n\nپاراگراف'), '- یک\n- دو\n\nپاراگراف');
  assert.equal(unwrapParagraphs('متن\n\n\n\nبعد'), 'متن\n\nبعد');
});

test('unwrap: متن لاتین خالص دست‌نخورده می‌ماند', () => {
  assert.equal(unwrapParagraphs('first line\nsecond line'), 'first line\nsecond line');
});
