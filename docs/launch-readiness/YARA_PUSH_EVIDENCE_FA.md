# YARA — شواهد نهایی Commit / Push

| Repo | Branch | HEAD پیش از مأموریت | کامیت اصلی اصلاحشده | HEAD نهایی (شواهد) | Remote |
|---|---|---|---|---|---|
| `YARA_BACKEND` | `main` | `a9b1f70` | `b5aae3b` | `5ba2504dce37fcee32a4d979424166cb8e75c59e` | `https://github.com/ho3ain/YARA_BACKEND.git` |
| `YARA_APP` | `main` | `8e2065b` | `a74bf73` | `9f309ecce64f9022b2efffd2a88553fdb9179228` | `https://github.com/ho3ain/YARA_APP.git` |
| `YARA_PANEL` | `main` | `375419f` | `cffb1d7` | `f2dcfa29bbdea05de4882d580dc2a59e44755ca6` | `https://github.com/ho3ain/YARA_PANEL.git` |
| `YARA_WEBSITE` | `main` | `1eee38b` | — | `1eee38b3cf42539bdf062cde8d3a1aca4b168762` | `https://github.com/ho3ain/YARA_WEBSITE.git` (بدون تغییر، Everything up-to-date) |

- هر ریپوی تغییرکرده دو کامیت دارد: (۱) کد + مستندات، (۲) شواهد Push / هشها. سپس یک کامیت سوم صرفاً برای قطعیکردن هشهای نهایی در خود فایل شواهد اضافه شد.
- پیام کامیتهای اصلی با `git commit --amend` و `--force-with-lease` امن اصلاح شد؛ علت فقط اصلاح پیام `$MSG1` بود، محتوای فایلها تغییر نکرد.
- Push بدون Merge/Deploy، بدون Force برای کامیتهای شواهد، و بدون Migration روی Staging/Production انجام شد.
- توکن فقط موقت در URL همان دستور استفاده شد؛ در `.git/config`، remote URL پایدار، فایلها، لاگها یا گزارشها ذخیره/چاپ نشد. `remote.origin.url` پاک و بدون توکن است.
- `.env`های Tracked در APP/PANEL فقط URL محلی داشتند، هیچ secret/توکن نداشتند و بنا به پاسخ مالک Untrack نشدند.
- تمام ۱۹ سند launch-readiness (۱۶ سند ریشه +报告 نهایی + ماتریس + Decision Register + شواهد/مرز ارتباطات/QA README) در `docs/launch-readiness/` هر سه ریپوی تغییرکرده کامیت و پوش شد.
- حکم نهایی همچنان `READY FOR STAGING VALIDATION`؛ `READY FOR PRODUCTION RELEASE AUTHORIZATION` اعلام نشد.
- توکن کلاسیک ارائهشده اسکوپ بسیار گستردهای دارد (`repo, workflow, admin:org, ...`) و باید فوراً توسط مالک Revoke شود.
