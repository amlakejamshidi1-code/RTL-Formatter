/*
 * normalizer — فاز ۳ موتور فرمت‌سازی RTL Formatter
 * نرمال‌سازی نویسه‌های فارسی: ی/ک عربی، همزه، نیم‌فاصله، خط‌پایان‌ها و فاصله‌ها.
 * بدون هیچ وابستگی خارجی؛ هم در مرورگر (window.RtlFormatter) و هم در Node (require) کار می‌کند.
 */
(function (root, factory) {
  if (typeof module === 'object' && module.exports) {
    module.exports = factory();
  } else {
    root.RtlFormatter = root.RtlFormatter || {};
    root.RtlFormatter.normalizeText = factory();
  }
})(typeof self !== 'undefined' ? self : this, function () {
  'use strict';

  // نویسه‌های عربی که باید به معادل فارسی تبدیل شوند
  var CHAR_MAP = {
    '\u064A': '\u06CC', // ي -> ی
    '\u0649': '\u06CC', // ى -> ی
    '\u0643': '\u06A9', // ك -> ک
    '\u06AA': '\u06A9', // ڪ -> ک
    '\u0629': '\u0647', // ة -> ه
    '\u06C0': '\u0647', // ۀ -> ه
    '\u06C1': '\u0647', // ہ -> ه
    '\u06D5': '\u0647', // ە -> ه
    '\u06BE': '\u0647', // ھ -> ه
  };

  // همزه‌ها: أ إ -> ا، ؤ -> و. (ئ دست نمی‌خورد چون حرف رایج فارسی است: مسئله، رئیس)
  var HAMZA_MAP = {
    '\u0623': '\u0627', // أ -> ا
    '\u0625': '\u0627', // إ -> ا
    '\u0624': '\u0648', // ؤ -> و
  };

  // ارقام عربی-هندی (٠-٩) -> ارقام فارسی (۰-۹)
  var ARABIC_INDIC_RE = /[\u0660-\u0669]/g;

  // نویسه‌های نامرئی ناخواسته (به‌جز نیم‌فاصله که مدیریت می‌شود)
  var INVISIBLE_RE = /[\u200B\u200D\u2060\uFEFF\u00AD]/g;

  function normalizeCharacters(text) {
    // ۱) حذف نویسه‌های نامرئی
    text = text.replace(INVISIBLE_RE, '');

    // ۲) نیم‌فاصله: فاصله‌های دور آن حذف، و چند نیم‌فاصله‌ی پشت‌سرهم -> یکی
    text = text.replace(/[ \t\u00A0]*\u200C[ \t\u00A0]*/g, '\u200C');
    text = text.replace(/\u200C{2,}/g, '\u200C');

    // ۳) ی/ک عربی و همزه‌ها
    text = text.replace(/[\u064A\u0649\u0643\u06AA\u0629\u06C0\u06C1\u06D5\u06BE]/g, function (ch) {
      return CHAR_MAP[ch] || ch;
    });
    text = text.replace(/[\u0623\u0625\u0624]/g, function (ch) {
      return HAMZA_MAP[ch] || ch;
    });

    // ۴) ارقام عربی-هندی -> فارسی (ارقام فارسی ۰-۹ حفظ می‌شوند)
    text = text.replace(ARABIC_INDIC_RE, function (d) {
      return String.fromCharCode(d.charCodeAt(0) - 0x0660 + 0x06F0);
    });

    // ۵) فاصله‌های عجیب: NBSP و tab -> فاصله‌ی معمولی
    text = text.replace(/\u00A0/g, ' ');
    text = text.replace(/\t/g, ' ');

    return text;
  }

  // نقطه‌گذاری: یکسان‌سازی کاما/نقطه‌ویرگول عربی، گیومه‌ی فارسی، سه‌نقطه و فاصله‌ی اضافه
  function normalizePunctuation(text) {
    text = text.replace(/\u060C/g, '،');
    text = text.replace(/\u061B/g, '؛');

    // سه‌نقطه‌ی لاتین -> …
    text = text.replace(/\.{3,}/g, '…');

    // گیومه‌ی لاتین دور متن فارسی -> گیومه‌ی فارسی
    text = text.replace(/"([^"\n]*[\u0600-\u06FF][^"\n]*)"/g, '«$1»');
    text = text.replace(/'([^'\n]*[\u0600-\u06FF][^'\n]*)'/g, '«$1»');

    // حذف فاصله‌ی اضافه داخل پرانتز
    text = text.replace(/\(\s+/g, '(').replace(/\s+\)/g, ')');

    // فاصله‌ی قبل از نقطه‌گذاری در پایان خط یا قبل از فاصله
    text = text.replace(/ +([،؛؟!:.,;!?])(?=$|\s)/g, '$1');

    // فاصله‌های تکراری درون خط (فقط فاصله‌ی معمولی)
    text = text.replace(/ {2,}/g, ' ');

    return text;
  }

  function normalizeText(text) {
    if (typeof text !== 'string' || !text) return '';
    // یکسان‌سازی خط‌پایان‌ها
    text = text.replace(/\r\n?/g, '\n');
    text = normalizeCharacters(text);
    text = normalizePunctuation(text);
    return text;
  }

  return normalizeText;
});
