/*
 * unwrap — پیوستن خطوط شکسته‌ی ترمینال (unwrap) و بازچینش پاراگراف.
 * خطوطی که در ترمینال وسط جمله شکسته‌اند با فاصله به هم می‌چسبند؛
 * خطوط ساختاری (لیست، عنوان، نقل‌قول، جدول، خط افقی، فنس کد) جدا می‌مانند.
 */
(function (root, factory) {
  if (typeof module === 'object' && module.exports) {
    module.exports = factory();
  } else {
    root.RtlFormatter = root.RtlFormatter || {};
    root.RtlFormatter.unwrapParagraphs = factory();
  }
})(typeof self !== 'undefined' ? self : this, function () {
  'use strict';

  // خطوط ساختاری که نباید با خط قبلی/بعدی ادغام شوند
  var LIST_RE = /^\s*(?:[-*+•▪◦–—]|\d{1,3}[.)]|[A-Za-z][.)])\s+/;
  var HEADING_RE = /^\s{0,3}#{1,6}\s/;
  var QUOTE_RE = /^\s{0,3}>\s?/;
  var HR_RE = /^\s*(?:[-*_]\s*){3,}$/;
  var TABLE_RE = /^\s*\|.*\|\s*$/;
  var FENCE_RE = /^\s*(?:`{3,}|~{3,})/;

  // آیا خط با نقطه‌گذاری پایان جمله تمام می‌شود؟
  // اگر بله، خط بعدی شروع جمله‌ی تازه است و نباید به همین خط چسبانده شود.
  var END_PUNCT_RE = /[.!?؟…»”"')\]]\s*$/;

  var PERSIAN_RE = /[\u0600-\u06FF\u0750-\u077F\u08A0-\u08FF\uFB50-\uFDFF\uFE70-\uFEFF]/;

  function hasPersian(line) {
    return PERSIAN_RE.test(line);
  }

  function isStructural(line) {
    return (
      LIST_RE.test(line) ||
      HEADING_RE.test(line) ||
      QUOTE_RE.test(line) ||
      HR_RE.test(line) ||
      TABLE_RE.test(line) ||
      FENCE_RE.test(line)
    );
  }

  function isBlank(line) {
    return /^\s*$/.test(line);
  }

  /**
   * یک بلوک متنی (آرایه‌ی خطوط عادی) را به پاراگراف(ها) تبدیل می‌کند:
   * خطوط شکسته‌ی فارسی‌دار را با فاصله می‌چسباند؛ مگر وقتی خط قبلی با نقطه‌گذاری پایان
   * جمله تمام شده باشد (شروع جمله‌ی تازه). خطوطی که هیچ‌کدام فارسی ندارند دست‌نخورده
   * با خط‌پایان خودشان می‌مانند.
   */
  function unwrapBlock(lines, options) {
    if (!lines.length) return '';
    var joinAfterPunct = options && options.joinAfterPunctuation;
    var out = lines[0].trim();
    for (var j = 1; j < lines.length; j++) {
      var prev = lines[j - 1].trim();
      var cur = lines[j].trim();
      var bothLatin = !hasPersian(prev) && !hasPersian(cur);
      var prevEnded = END_PUNCT_RE.test(prev);
      if (bothLatin || (prevEnded && !joinAfterPunct)) {
        out += '\n' + cur;
      } else {
        out += ' ' + cur;
      }
    }
    return out;
  }

  /**
   * متن را پردازش می‌کند. خطوط خالی (پاراگراف‌بندی) حفظ می‌شوند و چند خط خالی پشت‌سرهم
   * به یک خط خالی کاهش می‌یابد. خطوط ساختاری (لیست/عنوان/نقل‌قول/جدول/خط افقی)
   * دست‌نخورده می‌مانند؛ خطوط ادامه‌ی غیرساختاریِ بلافاصله بعدشان، اگر خط قبلی پایان
   * جمله نباشد و فارسی‌دار باشد، به همان خط می‌چسبند (رفتار ترمینال).
   */
  function unwrapParagraphs(text, options) {
    if (typeof text !== 'string' || !text) return '';
    options = options || {};
    var lines = text.split('\n');
    var blocks = [];
    var i = 0;

    while (i < lines.length) {
      var line = lines[i];

      if (isBlank(line)) {
        blocks.push('');
        i++;
        continue;
      }

      if (isStructural(line)) {
        var structural = line.replace(/\s+$/, '');
        i++;
        while (
          i < lines.length &&
          !isBlank(lines[i]) &&
          !isStructural(lines[i]) &&
          !END_PUNCT_RE.test(structural) &&
          (hasPersian(structural) || hasPersian(lines[i]))
        ) {
          structural += ' ' + lines[i].trim();
          i++;
        }
        blocks.push(structural);
        continue;
      }

      // خطوط عادی: تا خط خالی یا ساختاری بعدی جمع کن
      var run = [line];
      i++;
      while (i < lines.length && !isBlank(lines[i]) && !isStructural(lines[i])) {
        run.push(lines[i]);
        i++;
      }
      blocks.push(unwrapBlock(run, options));
    }

    // خطوط خالی متوالی -> یک خط خالی
    var result = [];
    for (var k = 0; k < blocks.length; k++) {
      if (blocks[k] === '' && result.length && result[result.length - 1] === '') continue;
      result.push(blocks[k]);
    }
    return result.join('\n');
  }

  return unwrapParagraphs;
});
