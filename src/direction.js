/*
 * direction — کنترل جهت ران‌های لاتین/عدد/URL در خطوط فارسی (فاز ۳).
 *
 * چرا: در خط فارسی، ران لاتینِ چسبیده به نقطه‌گذاری/نماد ضعیف (مثل -5، C++، #fa،
 * @ali، $5، ~/Projects) جهت‌اش با متن فارسی قاطی می‌شود و برعکس دیده می‌شود.
 * راه‌حل: هر توکن لاتین/عدد/URL را با LRM (U+200E) در دو طرف محصور می‌کنیم تا
 * به‌عنوان یک ران LTR مستقل چیده شود.
 *
 * موارد مرزی:
 * - خط‌هایی که هیچ نویسه‌ی فارسی/عربی ندارند دست‌نخورده می‌مانند (خط لاتین خالص باید LTR بماند).
 * - نقطه‌گذاری پایان جمله در انتهای توکن (مثل «.» در «world.») جزو توکن حساب نمی‌شود
 *   تا در جهت پاراگراف فارسی بماند.
 * - LRM نویسه‌ی نامرئی است و معنای متن را عوض نمی‌کند.
 * - تابع idempotent است: توکنی که از قبل LRM دارد دوباره محصور نمی‌شود.
 */
(function (root, factory) {
  if (typeof module === 'object' && module.exports) {
    module.exports = factory();
  } else {
    root.RtlFormatter = root.RtlFormatter || {};
    root.RtlFormatter.applyDirection = factory();
  }
})(typeof self !== 'undefined' ? self : this, function () {
  'use strict';

  var LRM = '\u200E';

  // خط فارسی‌دار: حداقل یک نویسه‌ی عربی/فارسی
  var RTL_CHAR_RE = /[\u0590-\u05FF\u0600-\u06FF\u0700-\u074F\u0750-\u077F\u08A0-\u08FF\uFB50-\uFDFF\uFE70-\uFEFF]/;

  // توکن لاتین/عدد/URL:
  // - پیشوندهای مسیر: ~/ ، ./ ، ../ ، /
  // - پیشوندهای نمادین: - + $ # @ ~
  // - بدنه: حروف/ارقام لاتین و نویسه‌های داخلی رایج (مسیر، URL، نسخه، اعشار، ضریب)
  // - آغاز با حداقل یک حرف/رقم/نقطه‌ی مسیر
  var PREFIX = '(?:(?:~|\\.{1,2})?\\/|[-+$#@~]|\\/\\/)?';
  var BODY = '[A-Za-z0-9][A-Za-z0-9_\\/:.\\\\~#@%+$&?=,%-]*';
  var TOKEN_SOURCE = PREFIX + BODY;

  // نقطه‌گذاری/نویسه‌ای که نباید در انتهای توکن بماند
  var TRAILING_TRIM_RE = /[.,;:!?]+$/;
  // اگر توکن URL است، «:» یا «/» انتهایی هم نباید بماند
  var TRAILING_URL_TRIM_RE = /[.,;:!?\/]+$/;

  function wrapRun(run) {
    return LRM + run + LRM;
  }

  function replaceLine(line) {
    var re = new RegExp(TOKEN_SOURCE, 'g');
    return line.replace(re, function (match, offset, whole) {
      var token = match;
      var trail = '';
      var isUrl = /:\/\//.test(token);
      var m = token.match(isUrl ? TRAILING_URL_TRIM_RE : TRAILING_TRIM_RE);
      if (m) {
        trail = m[0];
        token = token.slice(0, token.length - trail.length);
      }
      // فقط اگر چیزی با حرف/رقم باقی مانده باشد
      if (!token || !/[A-Za-z0-9]/.test(token)) return match;

      // idempotent: اگر از قبل با LRM محصور شده، دست نزن
      var before = offset > 0 ? whole.charAt(offset - 1) : '';
      var after = whole.charAt(offset + match.length);
      if (before === LRM && after === LRM) return match;

      // اگر LRM فقط یک طرف چسبیده (مثلاً LRM قبل، ولی بعدش نویسه‌ی دیگر)، درستش کن
      var prefix = before === LRM ? '' : LRM;
      var suffix = after === LRM ? '' : LRM;
      return prefix + token + suffix + trail;
    });
  }

  function processLine(line) {
    if (!line || !RTL_CHAR_RE.test(line)) return line;
    // LRMهای تکراری موجود را جمع کن، سپس پردازش
    return replaceLine(line.replace(/\u200E{2,}/g, LRM));
  }

  function applyDirection(text) {
    if (typeof text !== 'string' || !text) return '';
    return text.split('\n').map(processLine).join('\n');
  }

  return applyDirection;
});
