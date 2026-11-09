# YARA — شواهد نهایی Commit / Push (مرجع قطعی)

| Repo | Branch | HEAD نهایی | Working Tree (زمان Push) | Remote |
|---|---|---|---|---|
| `YARA_BACKEND` | `main` | `e104dd17db3bdc29340b8de5bee141d2c14930cc` | clean | `https://github.com/ho3ain/YARA_BACKEND.git` |
| `YARA_APP` | `main` | `7e86e7bc56ad273b2de52e82760bdb4ade86612b` | clean | `https://github.com/ho3ain/YARA_APP.git` |
| `YARA_PANEL` | `main` | `74e0b2f61e96240d1a2337fed23a3fbf0cd1b634` | clean | `https://github.com/ho3ain/YARA_PANEL.git` |
| `YARA_WEBSITE` | `main` | `1eee38b3cf42539bdf062cde8d3a1aca4b168762` | clean، بدون تغییر | `https://github.com/ho3ain/YARA_WEBSITE.git` |

تاریخچهٔ هر ریپوی تغییرکرده: کامیت اصلی → کامیت شواهد → اصلاح هشها → حذف خودارجاعی. هش نهایی همان `HEAD` بالا است و با `git ls-remote` تأیید شد.
پیام کامیتها اصلاح شد (`amend + force-with-lease`)؛ محتوای کد تغییر نکرد. بدون Merge/Deploy و بدون Migration انتشاری.
توکن ذخیره/چاپ نشد؛ `remote.origin.url` پاک است. توکن کلاسیک ارائهشده باید فوراً Revoke شود.

> نسخهٔ ریشهٔ workspace در پاکسازی نهایی حذف شد؛ این کپی داخل ریپو اکنون مرجع قطعی هشهاست.
> تغییرات بعدی مأموریت تست دستی/Seed در Working Treeاند و Commit/Push نشدهاند؛ هشهای بالا همچنان `HEAD` ریموتاند.
