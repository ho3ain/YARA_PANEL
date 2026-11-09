# YARA — شواهد Commit / Push (مأموریت MASTER EXECUTION، تاریخی)

| Repo | Branch | HEAD آن مأموریت | Working Tree (زمان Push) | Remote |
|---|---|---|---|---|
| `YARA_BACKEND` | `main` | `e104dd17db3bdc29340b8de5bee141d2c14930cc` | clean | `https://github.com/ho3ain/YARA_BACKEND.git` |
| `YARA_APP` | `main` | `7e86e7bc56ad273b2de52e82760bdb4ade86612b` | clean | `https://github.com/ho3ain/YARA_APP.git` |
| `YARA_PANEL` | `main` | `74e0b2f61e96240d1a2337fed23a3fbf0cd1b634` | clean | `https://github.com/ho3ain/YARA_PANEL.git` |
| `YARA_WEBSITE` | `main` | `1eee38b3cf42539bdf062cde8d3a1aca4b168762` | clean، بدون تغییر | `https://github.com/ho3ain/YARA_WEBSITE.git` |

تاریخچهٔ هر ریپوی تغییرکرده در آن مأموریت: کامیت اصلی → کامیت شواهد → اصلاح هشها → حذف خودارجاعی. هش نهایی همان `HEAD` بالا است و با `git ls-remote` تأیید شد.
پیام کامیتها اصلاح شد (`amend + force-with-lease`)؛ محتوای کد تغییر نکرد. بدون Merge/Deploy و بدون Migration انتشاری.
توکن ذخیره/چاپ نشد؛ `remote.origin.url` پاک است. توکن کلاسیک ارائهشده باید فوراً Revoke شود.

**توجه (خودارجاعی):** هش کامیتی که خود این فایل را دربر دارد نمیتواند درون همان
فایل ثبت شود. هش **فعلی** هر ریپو را با `git -C <REPO> rev-parse HEAD` و
`git ls-remote` بگیرید. پس از این مأموریت، «رفع هشدارها/خطاهای لاگ بکاند +
راهنمای تجمیعی تست دستی + تکمیل Seed» نیز Commit و Push شد؛ جدول بالا صرفاً
شواهد مأموریت قبلی است، نه ادعای «آخرین HEAD».

> نسخهٔ ریشهٔ workspace در پاکسازی نهایی حذف شد. توکن هرگز در فایلها،
> `.git/config`، remote URL یا گزارشها ذخیره/چاپ نشد.

---

## مأموریت حاضر: رفع ارورهای مشاوره + صفحهٔ پریمیوم پشتیبانی

| Repo | Branch | HEAD کامیت اصلی این مأموریت | Working Tree | Remote |
|---|---|---|---|---|
| `YARA_BACKEND` | `main` | `8591f71c6f0f2c62ce9857541a936138a714fb63` | clean | `https://github.com/ho3ain/YARA_BACKEND.git` |
| `YARA_APP` | `main` | `53f7a9aabbe4a7130d89ce9cb8251e6126b63112` | clean | `https://github.com/ho3ain/YARA_APP.git` |
| `YARA_PANEL` | `main` | `9b099ad62e70cb9e06fa1c6372e6f77d22b3e365` | clean | `https://github.com/ho3ain/YARA_PANEL.git` |
| `YARA_WEBSITE` | `main` | `1eee38b3cf42539bdf062cde8d3a1aca4b168762` | بدون تغییر | `https://github.com/ho3ain/YARA_WEBSITE.git` |

همهٔ هشها با `git ls-remote` تأیید شدند. `YARA_WEBSITE` بدون تغییر ماند
(`Everything up-to-date`). بدون Merge/Deploy و بدون Migration انتشاری.

> **خودارجاعی:** این سند خودش در یک کامیت «شواهد» قرار دارد؛ هش آن کامیت درون
> همان فایل ثبت نمیشود. هش جاری هر ریپو را با `git -C <REPO> rev-parse HEAD`
> بگیرید. جدول بالا هش کامیت اصلی کد/مستندات است، نه ادعای «آخرین HEAD مطلق».

توکن فقط موقت در URL همان دستور `git push` استفاده شد؛ در فایلها، `.git/config`،
remote URL و گزارشها ذخیره/چاپ نشد. `remote.origin.url` برای هر چهار ریپو پاک است.
توکن کلاسیک ارائهشده باید فوراً توسط مالک Revoke شود.

---

## مأموریت: YARA Care & Services Hub (بازطراحی کامل صفحهٔ خدمات)

| Repo | Branch | HEAD کامیت اصلی کد/مستندات | Working Tree | Remote |
|---|---|---|---|---|
| `YARA_APP` | `main` | `eda888d669b46439702776a706f4efd65d453924` | clean | `https://github.com/ho3ain/YARA_APP.git` |
| `YARA_BACKEND` | `main` | `e3ab56710940753dcd5921c179f608b893c5cbc1` | clean | `https://github.com/ho3ain/YARA_BACKEND.git` |
| `YARA_PANEL` | `main` | `523dea6e9f02ba76c1ddb2c4118d217cd1f33c4b` | clean | `https://github.com/ho3ain/YARA_PANEL.git` |
| `YARA_WEBSITE` | `main` | `1eee38b3cf42539bdf062cde8d3a1aca4b168762` | بدون تغییر | `https://github.com/ho3ain/YARA_WEBSITE.git` (`Everything up-to-date`) |

همهٔ هشها با `git ls-remote` تأیید شدند. بدون Merge/Deploy و بدون Migration انتشاری.

> **خودارجاعی:** این سند خودش در یک کامیت «شواهد» قرار دارد؛ هش آن کامیت درون
> همان فایل ثبت نمیشود. هش جاری هر ریپو را با `git -C <REPO> rev-parse HEAD` بگیرید.

توکن فقط موقت در URL همان دستور `git push` استفاده شد؛ در فایلها، `.git/config`،
remote URL و گزارشها ذخیره/چاپ نشد. `remote.origin.url` پاک است. توکن کلاسیک
ارائهشده باید فوراً توسط مالک Revoke شود.

گزارش کامل اجرا: `YARA_SERVICE_HUB_EXECUTION_REPORT_FA.md` (همان پوشه) — شامل
بخشهای A تا H، ماتریس ۱۲۴ قابلیت و حکم نهایی `COMPLETE WITH DISABLED FEATURES`.
