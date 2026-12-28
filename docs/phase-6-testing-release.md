# فاز ۶ — تست و انتشار

هدف فاز: سناریوهای تست (فارسی خالص، فارسی+انگلیسی، فارسی+عدد، چندخطی شکسته، کد)، تست‌های خودکار در CI و انتشار نهایی.

## چه چیزی اضافه شد

- `package.json` با اسکریپت‌های `test`، `test:e2e` و `test:all` (بدون وابستگی خارجی).
- `tests/browser/e2e-phase5.mjs` — تست E2E فاز ۵: تم، متن نمونه، گزینه‌ها، فرمت خودکار، ذخیره در localStorage (۱۲ بررسی).
- `tests/browser/e2e-phase6.mjs` — تست سناریوهای پذیرش فاز ۶ (۵ سناریو با خروجی مورد انتظار).
- `.github/workflows/ci.yml` — CI روی ubuntu: نصب Google Chrome، اجرای تست‌های واحد و E2E.
- اسکریپت‌های E2E به `CHROME_BIN`/`CHROME_PATH` احترام می‌گذارند تا در CI قابل اجرا باشند.
- `README.md` به‌روز شد (فازهای ۰ تا ۶، دستورهای تست، لینک CI).

## تست‌های موجود

- `node --test 'tests/*.test.mjs'` — ۲۱ تست واحد (normalize, segments, unwrap, direction).
- `node tests/browser/e2e-index.mjs` — ۱۱ سناریوی دود (smoke).
- `node tests/browser/e2e-phase4.mjs` — ۱۰ بررسی فاز ۴.
- `node tests/browser/e2e-phase5.mjs` — ۱۲ بررسی فاز ۵.
- `node tests/browser/e2e-phase6.mjs` — ۵ سناریوی پذیرش.

همه با `npm run test:all` اجرا می‌شوند.

## انتشار

- GitHub Pages از شاخه‌ی `main` ریشه با build_type `legacy` فعال است.
- آدرس زنده: `https://amlakejamshidi1-code.github.io/RTL-Formatter/`
- هر push به `main` سایت را به‌روز می‌کند؛ CI روی push و pull request اجرا می‌شود.

## محدودیت‌ها

- E2E به مرورگر Chromium/Chrome نیاز دارد (`google-chrome` یا `CHROME_BIN`).
- تست E2E روی `file://` اجرا می‌شود؛ رفتار کلیپ‌بورد با استاب بررسی می‌شود (مثل فاز ۴).
