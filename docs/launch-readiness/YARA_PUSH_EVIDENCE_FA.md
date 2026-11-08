# YARA — شواهد Commit / Push (بدون خودارجاعی)

> این فایل عمداً هش کامیتـای که خودش در آن قرار دارد را ثبت نمیکند؛
> چون ثبت هش نهایی درون همان کامیت از نظر منطقی خودارجاعی است.
> هش نهایی معتبر را از `git rev-parse HEAD`، صفحهٔ GitHub یا `YARA_PUSH_EVIDENCE_FA.md`
> در ریشهٔ Workspace بگیرید.

| Repo | Branch | HEAD پیش از مأموریت | کامیت اصلی اصلاحشده | کامیت شواهد | کامیت اصلاح خودارجاعی (پیشین) | Remote |
|---|---|---|---|---|---|---|
| `YARA_BACKEND` | `main` | `a9b1f70` | `b5aae3b` | `5ba2504` | `d70a418` | `https://github.com/ho3ain/YARA_BACKEND.git` |
| `YARA_APP` | `main` | `8e2065b` | `a74bf73` | `9f309ec` | `2e50c36` | `https://github.com/ho3ain/YARA_APP.git` |
| `YARA_PANEL` | `main` | `375419f` | `cffb1d7` | `f2dcfa2` | `5789b1d` | `https://github.com/ho3ain/YARA_PANEL.git` |
| `YARA_WEBSITE` | `main` | `1eee38b` | — | — | — | `https://github.com/ho3ain/YARA_WEBSITE.git` (بدون تغییر) |

- پیام کامیتهای اصلی با `git commit --amend` و `--force-with-lease` امن اصلاح شد؛ علت فقط اصلاح پیام `$MSG1` بود.
- Push بدون Merge/Deploy و بدون Migration روی Staging/Production انجام شد.
- توکن فقط موقت در URL همان دستور استفاده شد؛ در `.git/config`، remote URL پاک، فایلها، لاگها یا گزارشها ذخیره/چاپ نشد.
- `.env`های Tracked فقط URL محلی داشتند، هیچ secret/توکن نداشتند و بنا به پاسخ مالک Untrack نشدند.
- تمام ۱۹ سند launch-readiness در `docs/launch-readiness/` هر سه ریپوی تغییرکرده کامیت و پوش شد.
- حکم نهایی `READY FOR STAGING VALIDATION` است؛ Production Ready اعلام نشد.
- توکن کلاسیک با اسکوپ گسترده باید فوراً توسط مالک Revoke شود.
