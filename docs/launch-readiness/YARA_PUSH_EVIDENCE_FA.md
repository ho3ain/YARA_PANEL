# YARA — شواهد Commit / Push

| Repo | Branch | HEAD پیش از Push | HEAD نهایی | Remote |
|---|---|---|---|---|
| `YARA_BACKEND` | `main` | `a9b1f70` | `b5aae3b11ea12af020a96b12ff3292e083fa448b` | `https://github.com/ho3ain/YARA_BACKEND.git` |
| `YARA_APP` | `main` | `8e2065b` | `a74bf731547657a8e45e9c5425a053621363b333` | `https://github.com/ho3ain/YARA_APP.git` |
| `YARA_PANEL` | `main` | `375419f` | `cffb1d773b6f75d2a72f09bdf2d51a434b5570f2` | `https://github.com/ho3ain/YARA_PANEL.git` |
| `YARA_WEBSITE` | `main` | `1eee38b` | `1eee38b3cf42539bdf062cde8d3a1aca4b168762` | `https://github.com/ho3ain/YARA_WEBSITE.git` (بدون تغییر، Everything up-to-date) |

- Push بدون Merge/Deploy و بدون Migration روی Staging/Production انجام شد.
- پیام کامیتهای اصلی با `git commit --amend` اصلاح و با `--force-with-lease` امن بازنویسی شد؛ علت صرفاً اصلاح پیام بود، محتوای فایلها تغییر نکرد.
- توکن فقط بهصورت موقت در URL همان دستور استفاده شد؛ در `.git/config`، remote URL پایدار، فایلها، لاگها یا گزارشها ذخیره/چاپ نشد. `remote.origin.url` پاک و بدون توکن تنظیم شد.
- `.env`های Tracked در APP/PANEL فقط URL محلی داشتند، هیچ secret/توکن نداشتند و بنا به پاسخ مالک Untrack نشدند.
- تمام ۱۸ سند launch-readiness در `docs/launch-readiness/` هر سه ریپوی تغییرکرده کامیت و پوش شد.
- حکم نهایی همچنان `READY FOR STAGING VALIDATION` است؛ `READY FOR PRODUCTION RELEASE AUTHORIZATION` اعلام نشد.
- توکن کلاسیک ارائهشده اسکوپ بسیار گستردهای دارد و باید فوراً توسط مالک Revoke شود.
