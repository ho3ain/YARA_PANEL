# گزارش نهایی پیادهسازی سند جامع مشاوره — ۲۰۲۶-۱۱-۰۸

## ۱) نتیجه کلی

پیادهسازی سند جامع مالک در **Backend + APP + PANEL** انجام شد و تمام گیتهای قابل اجرا در محیط محلی اجرا شدند. نتیجه: **تکمیل / تأیید محلی / بدون Commit و Push / بدون ادعای Production Ready**.

- سند جامع `uploads/New Text Document (10).txt` بهعنوان **مرجع با اولویت بالاتر** پذیرفته شد؛ بخشهای قدیمی Freeze که تناقض نداشتند حفظ شدند.
- **کل بخش اول** یعنی شارژ اولیه ۲۰ هزار تومان، اعتبار هدیه ۱۰۰ هزار تومان و موجودی ۱۲۰ هزار تومان **پیادهسازی نشد**؛ مقادیر متناظر `null` و Fail-Closed باقی ماندند.
- پزشک **فقط ساختار** گرفت: `doctor_consultation` بهصورت `enabled=false`، `fee_minor=null`، `in_pro=false` و Fail-Closed؛ هیچ UI/جریان فعالی برای پزشک ساخته نشد.
- فرانتاند شامل **APP و PANEL** شد؛ ورودیAPP همچنان **Support** است و تب پنجم اضافه نشد.
- موارد باز بند ۱۶ همچنان `null` / قابل پیکربندی توسط ادمین / Fail-Closed هستند: سهم پلتفرم و متخصص، اولویت اعتبار هدیه، مدیریت رزرو پیش از پذیرش، فهرست نهایی موضوعات/تخصصها، قواعد اورژانس، سیاست آرشیو امن، سقف چت همزمان، ساختار صف پنل، معیارهای بررسی اعتراض و جزئیات گزارشهای مدیریتی.
- هیچ Commit / Push / Merge / Deploy و هیچ Migration روی Staging/Production انجام نشد. هیچ رمز، توکن، `MEDICAL_DATA_KEY` یا `DB_PASSWORD` در گزارش، فایلها، لاگها یا remote URL چاپ/ذخیره نشد.

---

## ۲) تغییرات Backend

### ۲-۱) سیاستها و ثابتهای مالک
- `src/modules/consultation-commerce/constants.ts`: نسخه v1 قدیمی بهصورت history نگهداری شد؛ `CONVERGED_POLICY_V2` بهعنوان سیاست فعال نسخه ۲ اضافه شد.
- مقادیر تصمیمگرفتهشده سند جامع: `30` دقیقه پذیرش، `15` دقیقه پاسخ، `24` ساعت چت، `60` دقیقه اعلان پیش از پایان، `72` ساعت دسترسی، `72` ساعت اعتراض، تقویم تسویه `[14, 28]`.
- `OPEN_DECISION_KEYS` از ۱۹ به **۲۷** کلید باز بهروز شد؛ `sla_numeric_values` و `medical_archive_retention` از لیست باز خارج و موارد باز بند ۱۶ اضافه شدند.
- سهم قدیمی `350000/150000` در سیاست v2 به `null/null` + `share_decision_pending=true` تغییر کرد؛ تسویه و آزادسازی درآمد تا تصمیم مالک مسدود است.

### ۲-۲) Migration و schema
- `src/migrations/1799900002004-ConsultationLifecycleConvergence.ts`:
  - ساخت `consultation_lifecycle` با ۶ جدول: `lifecycle_policies`, `end_requests`, `appeals`, `surveys`, `reports`, `lifecycle_notices`.
  - ۱۶ ستون افزوده به `service_case.service_cases` برای چت، پایان، اعتراض، دسترسی و چرخه پاسخ.
  - ستونهای افزوده به `provider_earnings` و `settlement_runs`.
  - سرویس `doctor_consultation` غیرفعال.
  - SLA catalog عددی، policyهای v2، RLS و policyهای سرویس `consultation-lifecycle-ops`.
  - اعلانها بهجای Outbox در `lifecycle_notices` با وضعیت `pending_template_approval` ذخیره میشوند؛ هیچ اعلان ارسالشده جعل نشد و خطای تاریخ Outbox تکرار نشد.
- تست **Down/Up** روی دیتابیس scratch محلی انجام شد: اجرا، برگرداندن و اجرای مجدد Migration 2004 موفق بود.

### ۲-۳) State Machine و Conversation
- تمام تغییرات وضعیت از **همان state machine موجود** `CaseWorkflowService` عبور میکنند؛ Transitionهای system/patient اضافه شدند، ولی سیستم موازی ساخته نشد.
- `CaseConversationService.appendMessage`: چرخه پاسخ ۱۵ دقیقه با ساعت سرور، شروع چت از پیام/اقدام متخصص، جلوگیری از ریست تایمر با پیامهای متوالی بیمار.
- `CaseAccessPolicyService`: پس از `access_expires_at` دسترسی خواندن/دانلود برای بیمار و متخصص قطع میشود.
- `CaseWorkflowService` و `ServiceCase` entity فیلدهای lifecycle را در همان تراکنش، همراه audit/timeline/outbox مینویسند.

### ۲-۴) ماژول جدید lifecycle
- `src/modules/consultation-lifecycle/` شامل DTO، سرویس، scheduler و سه controller:
  - Patient: `policy`, `checkout-intents`, `access`, `end-request`, `respond end`, `appeals`, `surveys`, `reports`.
  - Provider: `policy`, `queue`, `chat/start`, `end-request`, `reports`.
  - Admin: `policy`, `end-requests`, `reports/end-reasons`, `appeals`, `surveys`, `reports`, `reports/financial`, `settlements`, `settlements/confirm`, `sweep`.
- مصرف اعتبار/سهمیهدقیقاً **بعد از پذیرش متخصص** از طریق hook در `PharmacistAssignmentService.accept` انجام میشود؛ سفارش تا قبل از آن `pending_acceptance` و بدون کسر موجودی است.
- Scheduler فقط با ساعت سرور اجرا میشود: انقضای پذیرش، breach پاسخ، بستهشدن ۲۴ ساعته، اعلان یکساعته pending، بازگشت وجه معیاردار، نگهداشت ۷۲ ساعته درآمد.
- درآمد فقط وقتی `settleable` میشود که مبلغ مثبت و سهم پلتفرم/متخصص تصمیمگرفته شده باشد.

### ۲-۵) Seed / Verify / API Smoke واقعی DB
- `qa/consultation-commerce-db-state.mjs`: ۲۷ کلید باز، v2 policy، lifecycle defaults، ۱۸ سناریو.
- `qa/seed-consultation-commerce.mjs`: ۷۴ Migration، reset جداول lifecycle بهجز policy، Manifest.
- `qa/consultation-commerce-db-verify.mjs`: ۸۱ بررسی واقعی SQL/RLS شامل v1/v2 hash، ۱۹ جدول Commerce + ۶ جدول Lifecycle FORCE RLS، دکتر غیرفعال، ۱۶ ستون، صفر اعلان ساختگی، RLS با نقش `NOBYPASSRLS`.
- `qa/consultation-commerce-db-api-smoke.mjs`: ۶۵ بررسی HTTP واقعی شامل policy/access/end-request/queue/گزارشها/تسویه.
- راهنمای ریشه `YARA_BACKEND_CONSULTATION_DB_SEED_GUIDE_FA.md` و `qa/README.md` بکاند بهروز شدند.

---

## ۳) تغییرات APP

- `src/features/consultation/constants.ts`: ۲۷ کلید باز، برچسبهای فارسی کدهای structured، `LIFECYCLE_DEFAULTS`.
- `src/lib/api/endpoints/consultationLifecycle.ts`: کلاینت واقعی patient lifecycle؛ همه مقادیر زمانی از `/consultation-lifecycle/patient/policy` سرور خوانده میشوند، نه هاردکد UI.
- `src/features/consultation/components/ConsultationLifecyclePanel.tsx`:
  - نمایش وضعیت دسترسی ۷۲ ساعته و زمانهای سروری.
  - درخواست پایان متخصص، تأیید/اعتراض بیمار، فرم اعتراض، نظرسنجی ۴ محوره، گزارش رفتار نامناسب.
  - نمایش «پزشک ساختارآماده ولی غیرفعال» و «سهم پلتفرم/متخصص باز است».
  - بدون متن حقوقی/پزشکی، بدون موفقیت شبیهسازیشده، بدون تب پنجم.
- `ConsultationCaseDetailScreen` این پنل را بدون تغییر مسیر Support و بدون route جدید نمایش میدهد؛ تعداد routeهای consultation همچنان ۷ است.
- QA fixture حافظهای APP:
  - ۲۷ کلید باز، lifecycle defaults، endpointهای patient lifecycle، S02 دارای یک end-request واقعی fixture.
  - `qa/README.md` APP بهروز شد؛ همچنان «fixture حافظهای» است و «DB Seed» نامیده نشد.
- تست جدید `ConsultationLifecyclePanel.test.tsx` و اصلاح act-flush در screen tests؛ هشدار `act` صفر شد.

---

## ۴) تغییرات PANEL

- `openapi/openapi-v1.yaml` پنل از spec نهایی بکاند کپی شد.
- `src/api/endpoints.js`: رجیستری `consultationLifecycle` با تمام مسیرهای patient/provider/admin.
- `src/api/consultationLifecycleApi.js`: توابع real API بدون URL خام.
- `src/pages/ConsultationLifecycle/ConsultationLifecyclePage.jsx`:
  - pharmacy: صف واقعی متخصص، سیاست سرور، شروع چت، درخواست پایان ساختاریافته، گزارش رفتار.
  - admin: درخواستهای پایان، گزارش دلایل پایان، اعتراضها با ۴ نتیجه، نظرسنجی ۴ محوره، گزارشهای رفتار با ۴ نتیجه، گزارش مالی، تسویهها، تأیید پرداخت، پویش سرور.
  - ۴۰۳/خطا صادقانه نمایش داده میشود؛ ردیف خالی جعل نمیشود.
- `src/router/index.jsx`, `src/components/layout/Sidebar.jsx`, `src/layouts/OperationsShell.jsx`: دو route و دو منوی فارسی + برچسب breadcrumb فارسی اضافه شد؛ تست مسیر/ناوبری/ casing حفظ شد.

---

## ۵) گیتهای اجراشده

| حوزه | گیت | نتیجه |
|---|---|---|
| Backend | `npx tsc --noEmit` | Pass |
| Backend | `npm run build` | Pass |
| Backend | `npm test -- --runInBand` | **230 suite Pass / 5 skipped**، **1814 test Pass / 16 skipped** |
| Backend | `npm run test:qa-consultation-db-seed` | ۱۶/۱۶ Pass |
| Backend | `npm run openapi:generate` + baseline | ۴۵۳ path / ۱۹۷ schema |
| Backend | `openapi:validate-paths` | ۰ Undocumented / ۰ Method mismatch |
| Backend | `openapi:diff --strict` | ۰ Breaking / ۰ Ambiguous |
| Backend | `openapi:lint` | **۱۲ خطای ازپیشموجود** بهعنوان محدودیت ثبت شد |
| Backend | ESLint هدفمند فایلهای تغییرکرده | **۰ خطا** |
| Migration | اجرا + Revert + اجرای مجدد 2004 روی scratch | Pass |
| DB Seed | `seed --bootstrap --reset` | ۷۴ Migration، **۸۱/۸۱ Pass** |
| DB Verify | `qa:consultation-db:verify` | **۸۱/۸۱ Pass** |
| API Smoke | `qa:consultation-db:api-smoke` | **۶۵ بررسی: ۶۴ Pass / ۰ Fail / ۱ Limitation** |
| APP | `npm run typecheck` | Pass |
| APP | `npx jest --runInBand` | **209 suite / 1836 test / ۰ Fail** |
| APP | `npm run test:qa-seed` | ۲۷/۲۷ Pass |
| APP | `npm run lint:ui` | ۰ violation روی ۵۴۷ فایل |
| APP | `npx expo export --platform web` | Pass |
| APP | هشدار `act` در تستهای consultation | ۰ |
| PANEL | `npm run test:ci -- --runInBand` | **62 suite / 535 test / ۰ Fail** |
| PANEL | `npm run build` | Pass |
| PANEL | ESLint هدفمند فایلهای تغییرکرده | ۰ خطا |
| PANEL | ESLint کل `src` | ۰ خطا |

---

## ۶) محدودیتها و بدهیهای صادقانه

1. **OpenAPI Lint بکاند**: ۱۲ خطای ازپیشموجود عمدتاً مربوط به `/support/tickets/*` و پارامتر `health-records/{recordId}` باقی است؛ به Pass تبدیل نشد.
2. **API Smoke**: مسیر out-of-scope `realtime` بهجای ۵۰۱ مستند، ۵۰۰ میدهد؛ این همان محدودیت قبلی بکاند است و بهعنوان `LIMITATION` ثبت شد، نه Pass.
3. **ESLint کل مخزن**: بکاند ۵۵۲۴ خطا و APP ۵۸ خطای ازپیشموجود دارند؛ PANEL کل مخزن ۰ خطا دارد. خطاهای جدید فایلهای تغییرکرده با ESLint هدفمند به **۰** رسیدند، ولی بدهی کل مخزن حذف/تضعیف نشد.
4. **Skipped suites**: بکاند ۵ suite / ۱۶ test و APP/PANEL بدون skip در گیتهای اصلی؛ موارد skip به Pass تبدیل نشدند.
5. **npm audit**: هنگام `npm ci` هشدارهای آسیبپذیری وابستگیها در هر سه مخزن گزارش شد؛ بدون `audit fix --force` و بدون تغییر نسخههای مالک باقی ماند.
6. **عدم ادعا**: هیچ PSP، Scanner، متن حقوقی/اورژانس، قالب اعلان، مانیتورینگ، On-call، تأیید Staging/Production، E2E Production یا Backup Restore شبیهسازی/ادعا نشد. `PROVIDER_ACCEPTED ≠ DELIVERED`.
7. **وضعیت انتشار**: `NOT READY FOR PRODUCTION`؛ «fully secure»، «zero bugs» یا «Production Ready» اعلام نمیشود.

---

## ۷) وضعیت Git و فایلها

- `YARA_BACKEND@a9b1f70`: **Working Tree dirty**؛ بدون Commit/Push.
- `YARA_APP@8e2065b`: **Working Tree dirty**؛ بدون Commit/Push.
- `YARA_PANEL@375419f`: **Working Tree dirty**؛ بدون Commit/Push.
- `YARA_WEBSITE@1eee38b`: بدون تغییر.
- `remote.origin.url=NONE`؛ توکن کلاسیک قدیمی باید همچنان revoke شود.
- گزارش حاضر: `/home/user/YARA_CONSULTATION_CONSOLIDATED_IMPLEMENTATION_REPORT_2026-11-08_FA.md`
- ممیزی قبلی: `/home/user/YARA_CONSULTATION_RULES_GAP_AUDIT_2026-11-07_FA.md`
- راهنمای Seed واقعی: `/home/user/YARA_BACKEND_CONSULTATION_DB_SEED_GUIDE_FA.md`

---

## ۸) دستورهای تکرارپذیر

```bash
# Backend
cd /home/user/YARA_BACKEND
npm ci
npx tsc --noEmit -p tsconfig.json
npm run build
npm test -- --runInBand
npm run test:qa-consultation-db-seed
npm run seed:consultation-commerce -- --bootstrap --reset
npm run qa:consultation-db:verify
# backend روی DB سیدشده بالا باشد:
npm run qa:consultation-db:api-smoke

# APP
cd /home/user/YARA_APP
npm ci
npm run typecheck
npx jest --runInBand
npm run test:qa-seed
npm run lint:ui
npx expo export --platform web --output-dir /tmp/yara_app_web_export

# PANEL
cd /home/user/YARA_PANEL
npm ci
npm run test:ci -- --runInBand
VITE_API_URL=http://127.0.0.1:3100 ALLOW_LOCAL_API_URL=true npm run build
```

---

## ۹) جمع بندی نهایی

همه موارد خواستهشده از سند جامع، بهجز بخش مستثنی شده بخش اول، در بکاند و دو فرانتاند پیادهسازی شدند؛ دکتر فقط ساختار غیرفعال گرفت؛ گپها بسته شدند؛ گزینههای بهتر جایگزین تناقضها شدند؛ Seed/Verify/API Smoke واقعی و تستها/بیلدهای APP و PANEL بهروز و اجرا شدند. کار در **Working Tree** تحویل میشود و هیچ دستور Commit/Push/Deploy/Migration روی محیط انتشار دریافت یا اجرا نشده است.
