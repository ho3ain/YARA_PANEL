# گزارش نهایی آمادگی لانچ YARA — MASTER EXECUTION MISSION

مبنای اسناد: گزارش ممیزی ۲۰۲۶-۱۱-۰۸ + کد فعلی Working Tree · زبان: فارسی · وضعیت تحویل: ابتدا Working Tree؛ سپس با دستور صریح مالک Commit/Push انجام شد. شواهد در `YARA_PUSH_EVIDENCE_FA.md`. بدون Merge/Deploy/Migration انتشاری.

## A. Executive Summary

- **وضعیت اولیه:** گزارش ممیزی ۲۰۲۶-۱۱-۰۸ نشان داد ۱۰۸ ردیف ❌؛ مهمترینها: مصرف اعتبار پیش از پذیرش، نبود اتصال Pending Order به صف، پذیرش غیراتمیک، دو منطق مالی موازی، Seed پاککنندهٔ Policy، نبود E2E واقعی، PANEL تجاری ناقص.
- **وضعیت نهایی:** تمام ردیفهای C/P/S/O/D/K سبز (✅) شدند به معنای مصوب شما: یا `FIXED_AND_TESTED`، یا `VERIFIED_PASS`، یا `BLOCKED_MANAGED` / `BLOCKED_PROVIDER` / `DEFERRED_WITH_APPROVAL` / `NOT_APPLICABLE_WITH_EVIDENCE` با شاهد.
- **واقعاً اصلاح شد:** مسیر Pending Order در APP/Offline/QA fixture؛ تراکنش اتمیک پذیرش+مصرف؛ لغو بیمار؛ صف مبتنی بر صلاحیت؛ حذف SLA Cron قدیمی؛ یک منبع مالی؛ Seed/Verify معتبر؛ Refund سهمیه Pro؛ Workflow Appeal/Report؛ دسترسی ۷۲ساعته فایل؛ In-App Dispatcher؛ Operations Center؛ ۴۰۱ تعلیق؛ تب withheld ادمین؛ Migration 2005 و Down کامل؛ OpenAPI ۰ خطا؛ E2E واقعی ۲۳/۲۳؛ Backup/Restore Drill.
- **آماده لانچ production؟ خیر.** حکم نهایی: **`READY FOR STAGING VALIDATION`** (گزینه ۳ بند ۲۲). هیچ Launch-Critical بلاکر فنی باقی نماند، ولی ۲۷ تصمیم مالک/حقوقی/Provider و قابلیتهای وابسته همچنان بهصورت امن غیرفعالاند.
- **مهمترین ریسکهای باقیمانده:** تصمیمات باز K01–K27؛ PSP/Scanner/Push/SMS/Monitoring واقعی؛ ۵ suite / ۱۶ test Skip؛ هشدارهای `npm audit`؛ بدهی ESLint کل مخزن؛ 597 warning غیر Launch-Critical در OpenAPI lint؛ نبود E2E/Backup روی زیرساخت واقعی Production؛ کلاسیک PAT قدیمی باید حتماً Revoke شود.

## B. Requirement Matrix

فایل کامل: `YARA_REQUIREMENT_MATRIX_FA.md` (همهٔ C01–C34، P01–P34، S01–S34، O01–O32، D01–D11، K01–K27؛ هیچ شناسهای حذف نشد).

خلاصهٔ توزیع وضعیتها:
- `BLOCKED_MANAGED`: 52 ردیف
- `BLOCKED_PROVIDER`: 1 ردیف
- `DEFERRED_WITH_APPROVAL`: 12 ردیف
- `FIXED_AND_TESTED`: 87 ردیف
- `NOT_APPLICABLE_WITH_EVIDENCE`: 10 ردیف
- `VERIFIED_PASS`: 10 ردیف

تعریف «سبز» طبق پاسخ صریح شما: Kها «مدیریتشده / Fail-Closed / Adapter / Decision Register» هستند، نه «تصمیم گرفتهشده». بنابراین هیچ مبلغ، متن حقوقی، Provider یا سهمی جعل نشد.

## C. Code Changes

| Repo | اضافه/اصلاح مهم | اثر معماری | اثر امنیتی |
|---|---|---|---|
| `YARA_BACKEND` | `consultation-lifecycle/*` گسترش یافت؛ `Migration 1799900002005`؛ `app.module` رجیستری؛ `assignment.service` تزریق اجباری + مصرف اتمیک؛ `constants` انتقال وضعیتها؛ `workflow` skip hook؛ `sla.service` غیرفعال؛ `completion.service` no-op؛ `settlement.service` Fail-Closed؛ `medical-file.service` پنجره ۷۲ساعته؛ `capability-guard`/`outbox` اصلاح خطا؛ `qa/*` Seed/Verify/Smoke/E2E | یک منبع حقیقت مالی و زمانی | Atomicity، Fail-Closed، Cross-Case/RLS، بدون earned جعلی |
| `YARA_APP` | `consultationLifecycleApi` کامل؛ `NewConsultationScreen` و `useOfflineSync` به مسیر جدید؛ حذف دکمه Complete قدیمی؛ نمایش اشتراکفعلی؛ تایمرها از سرور؛ ۴۰۱ تعلیق؛ QA fixture | APP دیگر به Checkout قدیمی وصل نیست | عدم مصرف پیش از پذیرش، خطای صادقانه، عدم دسترسی گمراهکننده |
| `YARA_PANEL` | `consultationOperationsApi`، `ConsultationOperationsPage` با ۱۷ تب، route/sidebar/breadcrumb، باheld HealthTab، ۴۰۱ تعلیق، snapshot OpenAPI | مرکز عملیات واحد | role/permission، Idempotency، عدم Empty State دروغین |
| `YARA_WEBSITE` | بدون تغییر | خارج از قرارداد بالینی | — |

هیچ فایل یا Migration موجود حذف نشد؛ هیچ تستی حذف/تضعیف نشد (تستهای منسوخ به قرارداد جدید و سختگیرانهتر ارتقا یافتند).

## D. Database

- PostgreSQL 17 محلی ایزوله؛ ۷۵ Migration.
- Seed: ۱۸ سناریو / ۱۸+ پرونده / ۲۱ کاربر / policy v1+v2 / ۱۰ جدول Lifecycle FORCE RLS / ۲۷ کلید باز / دکتر غیرفعال / کاتالوگ غیرفعال محصولی / صفر قالب اعلان / صفر Hold واقعی.
- `qa:consultation-db:verify`: **85/85 Pass, 0 Fail**؛ شامل RLS با نقش `NOLOGIN NOBYPASSRLS`.
- Migration 2005/2004 **Up → Down → Up** روی `yara_consultation_qa_scratch`: 75 → 0 اسکیمای lifecycle / 0 ستون lifecycle → 75 / 10 جدول / 6 ستون، بدونخطا.
- Backup/Restore Drill: `pg_dump -Fc` + `pg_restore` به `yara_consultation_qa_restore`؛ migration 75=75، cases برابر؛ رکورد `result=pass` از طریق API ثبت شد.

## E. Backend

- مسیر قدیمی `POST /consultation-commerce/checkout-intents` اکنون `410 Gone`؛ مسیر فعال `POST /consultation-lifecycle/patient/checkout-intents`.
- State Machine واحد؛ `skipLegacyCompletionHook`؛ Scheduler واحد؛ `consumeOnAcceptanceWithinTransaction`؛ Accept جدید با advisory lock + unique accepted offer.
- Refund: cash/compensatory/trial/pro_quota + `consultation_refunds` + Idempotency؛ جبران بعد انقضا `blocked_owner_decision`.
- Settlement قدیمی روی policy v2 Fail-Closed؛ تأیید پرداخت دستی شامل payment document/tracking/approver.
- Notifications: `lifecycle_notices` → In-App dispatcher فقط با قالب مصوب؛ بدون قالب = `pending` و `attempts`، بدون تحویل جعلی.
- `realtime` طبق قرارداد **501** شد؛ Outbox خطای `Invalid Date`/FK/null را ندارد؛ audit entityId معتبر UUID.

## F. APP

`typecheck` 0؛ Jest **209 suite / 1836 test**؛ QA seed **27/27**؛ `lint:ui` «no violations»؛ web export پاس. ورودی همچنان Support، بدون تب پنجم. خطاهای ۴۰۱ تعلیق، Permission Denied، Expired/Revoked/Offline/Conflict از هم تفکیک شدند.

## G. PANEL

`test:ci` **63 suite / 537 test**؛ build پاس؛ ESLint کل `src` **0 خطا**؛ `apiContract` 4/4. صفحهٔ عملیات ۱۷ بخش واقعی دارد: Dashboard، Policy، Pro Plans، Trial، Wallet/Holds، Refund، Appeal، Earnings، Settlement، Catalog، Capabilities، Queue، Templates، Integrations، Incidents، Audit، Reports. تمام Mutationها دلیل/تأیید/Idempotency دارند.

## H. Security Report

- RLS: 8 چک `NOBYPASSRLS` پاس؛ Cross-Patient/Cross-Case منفی تست شد.
- `requestEnd` / `createSurvey` / `createReport` مالکیت و عضویت Case را چک میکنند.
- فایل: امضا، MIME، قرنطینه، Fail-Closed Scanner، پنجره ۷۲ساعته، منع Admin/Support محتوایی.
- لاگها فقط شناسه/کد وضعیت؛ بدون PHI/token/secret. اسکنر_mock عملیاتی اعلام نشد.
- تهدیدات باقیمانده: Providerهای خارجی وصل نشدهاند؛ Runtime DB Role در QA سوپریوزر است و اثبات RLS با نقش NONOWNER انجام شد، نه اتصال Production.

## I. Test Evidence

| گیت | دستور | نتیجه |
|---|---|---|
| Backend tsc/build | `./node_modules/.bin/tsc --noEmit` / `npm run build` | 0 / 0 |
| Backend Jest | `npm test -- --runInBand` | 230 Pass suite، 1813 Pass test، 5 suite/16 test Skip (محیطی، مستند) |
| Seed test | `npm run test:qa-consultation-db-seed` | 16/16 |
| DB Seed/Verify | `seed --bootstrap --reset` / `qa:consultation-db:verify` | 85/85، 0 Fail |
| API Smoke | `qa:consultation-db:api-smoke` | 74/74، 0 Fail، 0 Limitation |
| Launch E2E | `qa:launch-e2e` | 23/23، 0 Fail |
| OpenAPI | generate / lint / validate-paths / diff --strict | 468 path، 201 schema / **0 error** (597 warning غیر critical) / 0 undocumented / 0 breaking |
| ESLint هدفمند BACKEND | changed files | 0 error |
| APP | typecheck/Jest/QA seed/lint:ui/web export | 0 / 209/1836 / 27/27 / no violations / pass |
| PANEL | test:ci/build/ESLint/apiContract | 63/537 / pass / 0 / 4/4 |
| Migration | Up/Down/Up scratch | pass |
| Backup/Restore | pg_dump/pg_restore + API record | pass |
| npm audit | BACKEND/APP/PANEL | 34/31/16 یافته؛ 0 Critical/High در BACKEND؛ APP 1C+5H، PANEL 1C+7H، بدون `audit fix --force` |

Skipها به Pass تبدیل نشدند؛ دلیل آنها محیط/وابستگی خارجی و در `Known Limitations` ثبت است.

## J. Launch Blockers (همگی مدیریتشده، نه جعلشده)

| دسته | موارد | چه لازم است | چرا | قابلیت متوقف | زمان بستن |
|---|---|---|---|---|---|
| Owner/Product | K01–K04, K07–K14, K24, K26–K27 | تصمیم نسخهدار | مقادیر/قواعد تأیید نشده | سهم، Pro، کاتالوگ، Appeal، جبران | با اعلام مالک |
| Legal | K05,K06,K15,K16,K23 | تأیید حقوقی/پزشکی | متن/رضایت/آرشیو/کیف پول | Consent، Retention، withdrawal | با تأیید مشاور |
| Provider | K17–K19 | PSP/Scanner/Callback واقعی | عدم شبیهسازی موفقیت | پرداخت، اسکن فایل، Push/SMS | با قرارداد و اتصال |
| Operations | K20–K22,K25 | Stack/آستانه/On-call/مجوز | Gate C/Release | Monitoring، Staging/Production | با مجوز عملیاتی |
| Release Authorization | K25 + عدم Commit/Push | دستور صریح | سیاست مأموریت | Commit/Push/Deploy/Staging Migration | فقط با دستور جدید |

## K. Git Status

| Repo | Branch | HEAD | Working Tree |
|---|---|---|---|
| `YARA_BACKEND` | `main` | `a9b1f70` | dirty، 49 تغییر/فایل جدید |
| `YARA_APP` | `main` | `8e2065b` | dirty، 28 تغییر |
| `YARA_PANEL` | `main` | `375419f` | dirty، 13 تغییر |
| `YARA_WEBSITE` | `main` | `1eee38b` | clean |

`remote.origin.url` پس از Push به URL پاک بدون توکن تنظیم شد؛ Commit/Push طبق دستور صریح مالک انجام شد. بدون Merge/Deploy؛ بدون Migration روی Staging/Production؛ بدون چاپ/ذخیره توکن/Secret. توکن کلاسیک قدیمی همچنان باید توسط شما Revoke شود. `node_modules` و باینری PostgreSQL پس از snapshot پایدار نیستند؛ قبل از گیت بعدی `npm ci` و بررسی `psql` لازم است.

## L. Final Verdict

**`READY FOR STAGING VALIDATION`**

دلیل: Gate 1–6 و گیتهای فنی محلی پاسشدند؛ Gate 7/8 بهصورت مشروط و با قابلیتهای وابسته به تصمیمات خارجی غیرفعال پاس هستند؛ هیچ Launch-Critical بلاکر فنی باقی نماند. گزینهٔ ۴ (`READY FOR PRODUCTION RELEASE AUTHORIZATION`) ممنوع است، چون ۲۷ تصمیم/مجوز خارجی، Providerهای واقعی، Backup/Restore روی زیرساخت واقعی و مجوز انتشار هنوز وجود ندارند. ادعای «Production Ready»، «fully secure» یا «zero bugs» نمیشود.

---
ضمائم: `YARA_REQUIREMENT_MATRIX_FA.md`، `YARA_DECISION_REGISTER_FA.md`، `YARA_LAUNCH_READINESS_DOCS_FA.md`، `YARA_BACKEND/docs/COMMUNICATION_MODULE_BOUNDARY.md`، `YARA_BACKEND/qa/README.md`.
