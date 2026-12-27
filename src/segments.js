/*
 * segments — تشخیص بلوک‌های کد و قطعه‌بندی متن به بلوک‌های غیرکد/کد.
 * فاز ۳: بلوک‌های کد (```...```) باید دست‌نخورده بمانند.
 */
(function (root, factory) {
  if (typeof module === 'object' && module.exports) {
    module.exports = factory();
  } else {
    root.RtlFormatter = root.RtlFormatter || {};
    root.RtlFormatter.splitSegments = factory();
  }
})(typeof self !== 'undefined' ? self : this, function () {
  'use strict';

  // خطی که با ``` یا ~~~ شروع می‌شود (با فاصله‌ی ابتدایی مجاز) و فنس کد را باز/بسته می‌کند.
  var FENCE_RE = /^\s*(`{3,}|~{3,})(.*)$/;

  /**
   * متن را به قطعات { type: 'text' | 'code', content: string, lang?: string } تقسیم می‌کند.
   * خطوط داخل فنس کد عیناً حفظ می‌شوند (بدون نرمال‌سازی).
   * اگر فنس بسته نشود، تا پایان متن کد در نظر گرفته می‌شود.
   */
  function splitSegments(text) {
    var lines = text.split('\n');
    var segments = [];
    var buffer = [];
    var inCode = false;
    var fenceChar = '';
    var fenceLen = 0;
    var lang = '';

    function flushText() {
      if (buffer.length) {
        segments.push({ type: 'text', content: buffer.join('\n') });
        buffer = [];
      }
    }

    for (var i = 0; i < lines.length; i++) {
      var line = lines[i];
      var m = line.match(FENCE_RE);
      if (!inCode) {
        if (m) {
          flushText();
          inCode = true;
          fenceChar = m[1].charAt(0);
          fenceLen = m[1].length;
          lang = m[2].trim();
          buffer.push(line);
        } else {
          buffer.push(line);
        }
      } else {
        buffer.push(line);
        var close = line.match(FENCE_RE);
        if (close && close[1].charAt(0) === fenceChar && close[1].length >= fenceLen) {
          // قطعه‌ی کد کامل شد
          segments.push({ type: 'code', content: buffer.join('\n'), lang: lang });
          buffer = [];
          inCode = false;
        }
      }
    }

    if (inCode) {
      // فنس باز مانده: تا آخر متن کد
      segments.push({ type: 'code', content: buffer.join('\n'), lang: lang });
      buffer = [];
    }
    flushText();
    return segments;
  }

  return splitSegments;
});
