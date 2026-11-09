> ℹ️ **این سند نسخهٔ فنی مربوط به نسخهٔ قبلی هاب (Premium Hub) است.**
> معماری نهایی فعلی در `YARA_SERVICE_HUB_EXECUTION_REPORT_FA.md` و رجیستری
> `src/features/service-hub/catalog/serviceHubCatalog.ts` (در ریپوی APP) آمده است.
> این فایل فقط برای ارجاع تاریخی نگهداری میشود.

---

> ⚙️ **این فایل مرجع فنی است، نه راهنمای اصلی تست دستی.**
> نسخهٔ قابل خواندن برای مدیر محصول و QA:
> `YARA_CONSULTATION_MANUAL_TEST_MASTER_FA.md` (همان پوشه).
> این سند نسخهٔ قبلی همان فایل است که عمداً نگهداری شده تا جزئیات مسیرها،
> شناسهها، کدهای خطا، حسابهای تست و اسکریپتها برای تیم مهندسی گم نشود.
> مبنای اجرا و امضای نهایی، فایل انسانی است؛ این فایل فقط پشتیبان فنی است.

---

# پروندهٔ نهایی تست دستی — ماژول «مشاوره / اتصال به داروساز و پزشک» YARA

**نسخه:** ۲٫۰ — جایگزین قطعی سه راهنمای قدیمی
**مبنای کد:** شاخهٔ `main` هر چهار ریپو. هش دقیق و بهروز هر ریپو را با
`git -C <REPO> rev-parse HEAD` بگیرید (این فایل خود درون همان کامیت قرار دارد،
پس هش کامیت حاوی خودش را ثبت نمیکند). هشهای مأموریت MASTER EXECUTION که مبنای
ممیزی اولیه بودند: `BACKEND@e104dd17` • `APP@7e86e7bc` • `PANEL@74e0b2f6` •
`WEBSITE@1eee38b3`؛ رفع خطاهای لاگ و تکمیل Seed پس از آن Push شد.

**مخاطب:** QA / مالک محصول / تیم امنیت
**هدف:** اجرای تست دستی کامل، دقیق و قابل بازتولید روی **APP** (با بکاند و Seed واقعی PostgreSQL)، و در صورت نیاز با Fixture حافظهای APP.
**وضعیت گیت این مأموریت:** تغییرات Seed/مستندات در **Working Tree**اند؛ **هیچ Commit / Push / Merge / Deploy / Migration انتشاری** در این مأموریت انجام نشده است. هشهای بالا همان `HEAD` ریموتاند.

> 🔴 **قاعدهٔ طلایی:** در بسیاری از تستها «خروجی correct» = **غیرفعال / تعییننشده / در انتظار تأیید / Fail-Closed** است، نه موفقیت. اگر «شارژ شد»، «پرداخت موفق»، «قیمت ۵۰۰٬۰۰۰ تومان» بهصورت hardcode، متن اورژانس ساختگی، «فایل اسکن شد»، اعلان جعلی «پاسخ داده شد» یا ادعای «آماده انتشار» دیدید ⇒ **Fail** است، حتی اگر صفحه زیبا باشد.

---

## ۰) پاسخ مستقیم به سؤال شما

### ۰-۱) «فایل راهنما کدومه؟»

| نقش | فایل قدیمی | وضعیت |
|---|---|---|
| **پروندهٔ تست دستی ماژول** (همان «راهنمای ماژول اتصال به داروساز و پزشک») | `YARA_APP_CONSULTATION_MANUAL_TEST_FA.md` | **منسوخ / نیازمند آپدیت** |
| راهنمای گامبهگام تست با Seed حالتهای APP | `YARA_APP_CONSULTATION_SEED_TEST_GUIDE_FA.md` | **منسوخ / نیازمند آپدیت** |
| راهنمای Seed واقعی دیتابیس | `YARA_BACKEND_CONSULTATION_DB_SEED_GUIDE_FA.md` | **منسوخ / نیازمند آپدیت** |
| **مرجع واحد و بهروزشده (این فایل)** | **`YARA_CONSULTATION_MANUAL_TEST_MASTER_FA.md`** | ✅ **قطعی برای اجرا** |

هر سه فایل قدیمی در `docs/launch-readiness/` سه ریپو با برچسب ⛔ **Superseded** علامتخوردهاند و فقط برای ارجاع تاریخی نگهداری میشوند. نسخههای ریشهٔ workspace آنها در پاکسازی نهایی حذف شدهاند.

### ۰-۲) «نهایی بود یا نیاز به آپدیت داشت؟»

**نهایی نبود؛ حتماً نیاز به آپدیت داشت.** دقیقاً به این دلیلها (همه از روی کد فعلی استخراج شدهاند):

| مورد | راهنماهای قدیمی (۷ نوامبر) | واقعیت فعلی پروژه |
|---|---|---|
| مبنای بکاند | `a9b1f70` / بدون Commit-Push | `e104dd17` پوششده |
| Migration | ۷۴ | **۷۶** (`1799900002005-LaunchReadiness`) |
| بررسی DB | ۸۱ / ۷۶ | **۹۲ / ۹۲** |
| بررسی HTTP | ۶۵ / ۱ Limitation | **۹۲ / ۹۲ / ۰ Limitation** |
| E2E واقعی | وجود نداشت | **۲۳ / ۲۳** (`qa/launch-readiness-e2e.mjs`) |
| تست خالص Seed | ۱۵ | **۱۷ / ۱۷** |
| کلیدهای باز مالک | ۱۹ | **۲۷** (`OPEN_DECISION_KEYS`) |
| مسیر ثبت سفارش | `POST /consultation-commerce/checkout-intents` | **`POST /consultation-lifecycle/patient/checkout-intents`**؛ مسیر قدیمی **410 Gone** |
| مصرف اعتبار | هنگام checkout | **فقط هنگام پذیرش متخصص، اتمیک** (`consumeOnAcceptanceWithinTransaction`) |
| اعداد SLA | «هنوز تعیین نشدهاند» | **تصمیم قطعی مالک:** ۳۰ / ۱۵ / ۲۴h / ۶۰m / ۷۲h / ۷۲h و تقویم ۱۴/۲۸ |
| پزشک | «غیرفعال» (ساختار نامشخص) | `doctor_consultation`: `enabled=false`, `fee_minor=null`, `in_pro=false`، **ساختار آماده ولی Fail-Closed** |
| `realtime` | ۵۰۰ بهجای ۵۰۱ (Limitation) | **501 `CAPABILITY_OUT_OF_SCOPE`** (رفع شد) |
| PANEL | «توسعه داده نشده» | **Operations Center با ۱۷ دامنه** + صفحهٔ Lifecycle + ۴۰۱ تعلیق |
| حسابها | ۲۱ کاربر | **۲۴ کاربر** (+ `lifecycle`, `provider2`, `doctor`) |
| پروندههای چرخهٔ عمر | وجود نداشت | **۲ پروندهٔ قطعی** + سفارش `pending_acceptance` + `end_request` معلق |
| جدولهای FORCE RLS | ۱۹ Commerce + ۶ Lifecycle | **۲۰ Commerce + ۱۰ Lifecycle** |
| ادغامها | توضیح پراکنده | **۱۱ Integration صریحاً `blocked`**، **۰ قالب اعلان**، **۰ اعلان چرخهٔ جعلی**، **۰ رزرو واقعی** |
| ادعای انتشار | «بدون Commit/Push» (قدیمی) | حکم محصول **`READY FOR STAGING VALIDATION`**، نه Production Ready |

### ۰-۳) «انجام شد؟»

بله:
1. سه راهنما در **یک پروندهٔ واحد** ادغام و از روی کد فعلی بازنویسی شد (این فایل).
2. **Seed واقعی دیتابیس بررسی و تکمیل شد**: ۲ حساب جدید + ۱ حساب پزشک + ۲ پروندهٔ چرخهٔ عمر + سفارش معلق + درخواست پایان معلق + دومین داروساز واجدشرایط؛ بدون جعل هیچ تصمیم مالک/حقوقی/Provider.
3. گیتها دوباره اجرا شدند: خالص **۱۷/۱۷**، DB **۹۲/۹۲**، API smoke **۹۲/۹۲**، E2E **۲۳/۲۳**.
4. `qa/README.md` و کپیهای `docs/launch-readiness/QA_README.md` بهروز شدند؛ راهنماهای قدیمی برچسب منسوخی گرفتند.
5. نسخههای اضافهٔ خارج از ریپوها پاکسازی شدند (گزارش جداگانه در پاسخ نهایی).

---

## ۱) مرزها، تصمیمات و حکم انتشار

| موضوع | مقدار / حکم |
|---|---|
| حکم کلی | **`READY FOR STAGING VALIDATION`** — نه `READY FOR PRODUCTION RELEASE AUTHORIZATION`، نه `Production Ready`، نه `fully secure`، نه «بدون باگ» |
| منبع رابطه | `Connection` تنها منبع حقیقت؛ `PatientCaregiver` فقط projection سازگاری |
| هویت | Actor همیشه از JWT سرور؛ کلاینت `patient_id` نسازد |
| فرانتاند | **APP + PANEL**؛ ورودی APP همچنان **تب پشتیبانی (Support)** است، **تب پنجم اضافه نشده** |
| پزشک | فقط ساختار: `enabled=false`, `fee_minor=null`, `in_pro=false`؛ هیچ UI/جریان فعال پزشک |
| بخش ۱ سند جامع | **کلّاً مستثنی**: شارژ ۲۰هزار، هدیه ۱۰۰هزار، موجودی ۱۲۰هزار پیادهمسازی نشدند؛ `null` / Fail-Closed |
| تصمیمات قطعی عددی | `acceptance_due_minutes=30`، `response_due_minutes=15`، `chat_duration_hours=24`، `chat_warning_minutes=60`، `record_access_hours=72`، `appeal_window_hours=72`، `settlement_calendar_days=[14,28]` |
| تصمیمات باز | **K01–K27** همچنان `null` / غیرفعال / ادمین-پیکربندی / Fail-Closed؛ فهرست کامل در `docs/launch-readiness/YARA_DECISION_REGISTER_FA.md` |
| امنیت | Fail-Closed؛ بدون دسترسی تأییدنشده به پروندهٔ سلامت؛ بدون ارجاع پزشکی تأییدنشده؛ بدون دانلود فایل قرنطینه/اسکننشده؛ بدون اعلان/پرداخت/اسکن شبیهسازیشده؛ بدون PHI/توکن/secret در لاگ/متریک/خطا/صف |
| لاگ | APP fixture فقط `METHOD pathname scenario`؛ بکاند مسیرها بهصورت `:id` قرمزشده |

---

## ۲) نقشهٔ معماری (از روی کد)

```
YARA_APP  src/features/consultation/       ← ۷ صفحه + ConsultationLifecyclePanel + صف آفلاین
          src/lib/api/endpoints/
            consultationCases.ts          → /service-cases, /service-cases/{id}/messages|subscription|...
            consultationCatalog.ts        → /service-catalog/*
            consultationCommerce.ts       → /consultation-commerce/entitlements|wallet|emergency-notice
            consultationLifecycle.ts      → /consultation-lifecycle/patient/*  ✅ تنها مسیر checkout
            consultationSubscriptions.ts  → /subscriptions/plans, /subscriptions
YARA_BACKEND
          src/modules/service-case/        ← CaseWorkflowService, Conversation, Catalog, Subscription boundary
          src/modules/consultation-commerce/ ← Policy v2, Wallet, Trial, Pro quota, Settlement, Refund
          src/modules/consultation-lifecycle/ ← LifecycleService, Scheduler, Patient/Provider/Admin controllers
          src/migrations/1799900002004 | 2005
          openapi/openapi-v1.yaml         ← ۴۶۸ مسیر / ۲۰۱ schema
YARA_PANEL src/api/consultationLifecycleApi.js | consultationOperationsApi.js
          src/pages/ConsultationLifecycle/ | ConsultationOperations/  ← ۱۷ دامنهٔ عملیات
PostgreSQL  yara_consultation_qa          ← ۷۶ Migration، ۲۰+۱۰ جدول FORCE RLS، نقش NOBYPASSRLS
```

**مسیرهای کلیدی:**

| عملیات | مسیر فعلی | نکته |
|---|---|---|
| ساخت پیشنویس | `POST /service-cases` | پرسش آزاد حتی بدون Topic/Intent، حداکثر ۸۰۰۰ نویسه |
| ثبت پرونده | `POST /service-cases/{id}/submit` | هنوز مصرفی انجام نمیشود |
| **سفارش معلق** | **`POST /consultation-lifecycle/patient/checkout-intents`** | `status=pending_acceptance`, `amount_minor=0`, پرونده → `awaiting_assignment` اتمیک |
| مسیر قدیمی | `POST /consultation-commerce/checkout-intents` | **410 `LEGACY_CHECKOUT_DISABLED`** |
| صف متخصص | `GET /consultation-lifecycle/provider/queue` | صلاحیت زنده + Availability + کاتالوگ تأییدشده |
| پذیرش | `POST /consultation-lifecycle/provider/cases/{id}/accept` | قفل تراکنشی؛ دقیقاً یک برنده؛ همانجا مصرف اعتبار |
| شروع چت | `POST /consultation-lifecycle/provider/cases/{id}/chat/start` | زمان از سرور |
| درخواست پایان | `POST /consultation-lifecycle/provider/cases/{id}/end-request` | ۷ کد دلیل ساختاریافته |
| لغو پیش از پذیرش | `POST /consultation-lifecycle/patient/cases/{id}/cancel` | `cancelled_no_charge`، بدون کسر اعتبار |
| تأیید/اعتراض بیمار | `PATCH /consultation-lifecycle/patient/end-requests/{id}` | `confirm` یا `appeal` |
| سیاست / دسترسی / اشتراک | `GET /consultation-lifecycle/patient/policy\|cases/{id}/access\|subscriptions/me` | همه سروری |
| اعتراض / نظرسنجی / گزارش | `POST /consultation-lifecycle/patient/cases/{id}/appeals\|surveys\|reports` | ۷ / ۴ محور / ۶ کد دلیل |
| رزرو پیش از پذیرش | `POST /consultation-lifecycle/patient/wallet-holds` | `blocked:true`, `amount_reserved_minor=0`, K03 |

---

## ۳) دو حالت اجرا — حتماً تفکیک کنید

| | **حالت A — مرجع اصلی** | **حالت B — کمکی** |
|---|---|---|
| بستر | بکاند واقعی + PostgreSQL واقعی + JWT واقعی | سرور HTTP در حافظهٔ `YARA_APP/qa/` |
| پورت | `3100` | `3099` |
| داده | جداول واقعی، RLS، تراکنش، Ledger | آبجکتهای جاوااسکریپتی |
| مناسب | تست کامل چرخهٔ عمر، پذیرش، اتمیک بودن، PANEL | تست سریع ۱۸ حالت UI، آفلاین، دیپلینک، خطاهای Transport |
| فایل | `YARA_BACKEND/qa/seed-consultation-commerce.mjs` | `YARA_APP/qa/consultation-seed.mjs` |

> ⚠️ `YARA_APP/qa/consultation-seed.mjs` **Seed دیتابیس نیست**؛ این بار واقعاً Seed دیتابیس در `YARA_BACKEND/qa/` ساخته و تکمیل شده است.

---

## ۴) راهاندازی حالت A (گامبهگام، دقیق)

### ۴-۱) پیشنیازها

| ابزار | نسخه | توضیح |
|---|---|---|
| Node.js | ۲۰+ (تستشده 20.20.2) | `npm ci` در `YARA_BACKEND` |
| PostgreSQL | **17** (تستشده 17.11) | لوکال `127.0.0.1:5432` |
| Redis | اختیاری در این اجرا | بکاند بدون آن بوت شد؛ برای worker اعلان محیط کامل، Redis ۶+ لازم است |
| `MEDICAL_DATA_KEY` | ۶۴ هگز | از همان `.env` بکاند؛ **بین Seed و بکاند یکسان** باشد، چاپ/ذخیره نشود |

### ۴-۲) دستورها

```bash
cd /home/user/YARA_BACKEND
npm ci

# متغیرهای لوکال دمو؛ هیچکدام Production Secret نیستند
export QA_DB_HOST=127.0.0.1
export QA_DB_PORT=5432
export QA_DB_USERNAME=postgres
export QA_DB_PASSWORD='<postgres-local-password>'
export QA_DB_NAME=yara_consultation_qa
export QA_PASSWORD='YaraConsultationQA!234'

npm run test:qa-consultation-db-seed                 # ۱۷ / ۱۷
npm run seed:consultation-commerce -- --bootstrap --reset
npm run qa:consultation-db:verify                    # ۹۲ / ۹۲
npm run seed:consultation-commerce -- --list
```

خروجی Seed نهایی:
`scenarios=18 cases=18 lifecycle_fixture_cases=2 users=24` و `verify total=92 pass=92 fail=0`.
Manifest در `qa/out/consultation-commerce-db-seed.json` (بدون پسورد/توکن) و چکلیست env در `qa/out/consultation-commerce-db.env` نوشته میشود.

### ۴-۳) بالا آوردن بکاند

```bash
cd /home/user/YARA_BACKEND
set -a; . ./.env; set +a
export DB_HOST=127.0.0.1 DB_PORT=5432 DB_USERNAME=postgres
export DB_PASSWORD='<postgres-local-password>'
export DB_NAME=yara_consultation_qa
export DB_SSL=false DB_SYNCHRONIZE=false
export NODE_ENV=development PORT=3100
export AUTH_OTP_CONSOLE=true CORS_ORIGINS='*'
npm run start:dev
```

صبر کنید تا لاگ `Application is listening on port 3100` بیاید. سپس:

```bash
export QA_BASE_URL=http://127.0.0.1:3100
export QA_PASSWORD='YaraConsultationQA!234'
npm run qa:consultation-db:api-smoke      # ۹۲ / ۹۲ / ۰ Limitation
npm run qa:launch-e2e                    # ۲۳ / ۲۳
```

> 🔁 **ترتیب حیاتی:** `api-smoke` (capability denial / metric) و `launch-e2e` (پروندهٔ جدید، مصرف Trial، Appeal/Survey/Report) روی DB مینویسند. برای تحویل DB **دستنخورده** به تست دستی، **آخرین دستور حتماً** `npm run seed:consultation-commerce -- --bootstrap --reset` باشد و بعد فقط `qa:consultation-db:verify` اجرا شود. DB نهایی دقیقاً همانوضعیت جدول §۶ است.

### ۴-۴) اتصال APP

```bash
cd /home/user/YARA_APP
EXPO_PUBLIC_API_BASE_URL=http://<IP-لن-لپتاپ>:3100 npx expo start --go -c
```

| بستر | آدرس |
|---|---|
| شبیهساز iOS / وب | `http://localhost:3100` |
| Emulator Android | `http://10.0.2.2:3100` |
| گوشی فیزیکی | `http://<LAN-IP>:3100` (نه `localhost`) |

> ⚠️ فایل tracked ِ `.env` در `YARA_APP` نشانگرهای حلنشدهٔ Git conflict با IPهای قدیمی دارد. روش بالا بدون دست زدن به `.env` override میکند. لاگ `__DEV__` باید `[API] baseURL = … (source: env)` بدهد، نه fallback و نه پورت ۳۰۹۹.

### ۴-۵) حالت B (فقط اگر خواستید بدون DB تست کنید)

```bash
cd /home/user/YARA_APP
node --test qa/consultation-seed.test.mjs qa/consultation-qa-server.test.mjs   # ۲۷ تست
npm run qa:consultation                     # پیشفرض 3099، bind 0.0.0.0
# مرورگر: http://localhost:3099/__qa  → انتخاب سناریو
EXPO_PUBLIC_API_BASE_URL=http://<LAN-IP>:3099 npx expo start --go -c
```

کنترلها: `/__qa/scenarios` · `/__qa/scenario?set=S02-full` · `/__qa/control?latency=3000` · `/__qa/control?drop=1` · `/__qa/control?reset=1` · `/__qa/health`.

---

## ۵) حسابها و سناریوها (همه با رمز محلی `YaraConsultationQA!234`)

### ۵-۱) حسابهای قطعی (۲۴ کاربر)

| نقش | ایمیل | کاربرد تست |
|---|---|---|
| **بیمار چرخهٔ عمر** | `lifecycle@yara-consultation-qa.local` | ۲ پروندهٔ قطعی §۶ |
| داروساز ۱ | `provider@yara-consultation-qa.local` | صف / پذیرش / شروع چت / درخواست پایان |
| داروساز ۲ | `provider2@yara-consultation-qa.local` | پذیرش همزمان، رقابت دو متخصص |
| پزشک (فقط ساختار) | `doctor@yara-consultation-qa.local` | اثبات غیرفعالبودن؛ هیچ جریان پزشک فعالی ندارد |
| ادمین | `admin@yara-consultation-qa.local` | `consultation.commerce.manage` + Operations Center |
| بیمار غیرمالک | `stranger@yara-consultation-qa.local` | ۴۰۳ واقعی ≠ Empty State |
| ۱۸ سناریو | `S01-empty@` … `S18-plans-invalid@` + `@yara-consultation-qa.local` | جدول زیر |

### ۵-۲) کاتالوگ ۱۸ سناریو ( state واقعی DB )

| ID | ورود | خروجی مورد انتظار | نشانهٔ خرابی |
|---|---|---|---|
| `S01-empty` | `S01-empty@…` | `total=0`، `free_trial=2`، پلنها `[]` | عدد ساختگی / لیست جعلی |
| `S02-full` | `S02-full@…` | ۱۲ وضعیت پرونده، `cash=1,500,000`، `compensatory=500,000`، `free_trial=1`، `pro_quota=0`، ۳ پیام decryptشده، فایلها `quarantined` | وضعیت جاافتاده / فایل `clean` |
| `S03-pro-active` | `S03-pro-active@…` | `pro_quota=8`, `free_trial=0`, `trial_wiped_by_pro=true`؛ `GET /subscriptions/plans` همچنان `[]`؛ `ends_at` صرفاً **sentinel محلی QA** `qa_only=true` | قیمت/مدت/نام برند / «اشتراک فعال» بهعنوان تصمیم محصول |
| `S04-no-funds` | `S04-no-funds@…` | هر ۴ موجودی صفر؛ `checkout-intents` با هر ۴_METHOD رد شود، بدون موفقیت جعلی | دکمهٔ پرداخت فعال |
| `S05-cash-rich` | `S05-cash-rich@…` | `cash_minor=5,000,000`؛ `POST /consultation-commerce/cash-top-ups` = ۵۰۳ Fail-Closed | «شارژ شد» / ردیف `gateway_payment` |
| `S06-compensatory` | `S06-compensatory@…` | `compensatory_minor=2,000,000`؛ بدون PSP و بدون برداشت | «درگاه پیکربندی شد» |
| `S07-terminal` | `S07-terminal@…` | پروندهٔ `completed` با `33333333-…`؛ `viewer-grants` = ۴۰۳ `VIEWER_TTL_NOT_CONFIGURED`؛ دسترسی ۷۲ساعته سروری | فرم پیام باز / Grant صادرشده |
| `S08-permission-denied` | `stranger@…` + `GET /service-cases/<foreign_case_id>` | ۴۰۳ `PERMISSION_DENIED` | Empty State / ۴۰۴ / نمایش پروندهٔ S02 |
| `S09-server-error` | PostgreSQL/بکاند را موقتاً قطع کنید | ۵۰۰ واقعی + ErrorState + «تلاش مجدد» | ۵۰۰ جعلی بهصورت ردیف DB |
| `S10-unauthorized` | Bearer نامعتبر | ۴۰۱؛ refresh تکپرواز، خروج به لاگین؛ `ACCOUNT_SUSPENDED` → صفحهٔ تعلیق | حلقهٔ بینهایت / تبدیل به Empty State |
| `S11-not-found` | `S11-not-found@…` + `GET /service-cases/00000000-0000-4000-8000-000000000404` | ۴۰۴ `CASE_NOT_FOUND` | صفحهٔ خالی / ۴۰۳ |
| `S12-conflict` | `S12-conflict@…` + `POST /consultation-lifecycle/patient/checkout-intents` روی `66666666-…` با کلید متفاوت | ۴۰۹ `ORDER_ALREADY_EXISTS_FOR_CASE` | سفارش دوم / ۲۰۰ |
| `S13-rate-limited` | درخواستهای پشتسرهم طبق Throttler | ۴۲۹ + `Retry-After` | ۴۲۹ شبیهسازیشده در DB |
| `S14-undecided` | `S14-undecided@…` | موجودیها صفر، پلنها `[]`، `notice_text_fa=null`، `legal_approval_pending=true`؛ **`service-info/pricing/sla/policies` اکنون ۲۰۰** با اعداد تصمیمگرفتهشده و متن فنی `ADMIN_APPROVAL_REQUIRED` | متن حقوقی/اورژانس ساختگی / دکمهٔ خرید |
| `S15-deep-link` | `salamat://consultation/case/11111111-1111-4111-8111-111111111111` | پرونده + ۳ پیام + فایلهای قرنطینهای؛ Grant نمایشگر Fail-Closed | دانلود موفق / فایل `clean` |
| `S16-case-draft` | `S16-case-draft@…` | `draft` با `22222222-…`، `cash_minor=1,000,000`؛ ویرایش/لغو/ثبت قابل تست | پروندهٔ `submitted` ازپیشساخته |
| `S17-profiles` | `S17-profiles@…` | `PRO_NOT_ENTITLED`؛ بنر ۲۷ تصمیم باز؛ بدون پلن فعال | «اشتراک Pro فعال» / قیمت ساختگی |
| `S18-plans-invalid` | **فقط** `yara_consultation_qa_invalid` | ۳ پلن `active=true` ولی `price_minor=null`, `duration_days=null` با `contractViolation=true` | جعل قیمت/مدت یا اتصال بکاند معمولی به این DB |

---

## ۶) فیکسچرهای قطعی چرخهٔ عمر (جدید؛ حاصل تکمیل Seed)

همه متعلق به `lifecycle@yara-consultation-qa.local`، علامت `qa_only=true`، بدون هیچ تصمیم محصول جعلشده.

| پرونده | شناسه | شماره | وضعیت | همراه | هدف تست |
|---|---|---|---|---|---|
| **صف / پذیرش** | `88888888-8888-4888-8888-888888888888` | `QA-LC-001` | `awaiting_assignment` | سفارش `pending_acceptance` (`free_trial`, `amount_minor=0`, `share_decision_pending=true`), `acceptance_due_at = now()+30min`, `topic_id/intent_id=NULL` | صف داروساز، پذیرش اتمیک، لغو پیش از پذیرش، عدم مصرف قبل از پذیرش |
| **درخواست پایان** | `99999999-9999-4999-8999-999999999999` | `QA-LC-002` | `in_consultation` | `assigned_provider_user_id=provider`، `end_requests` معلق با `reason_code=ANSWERED`، `chat_started_at=now()-1h`، `response_cycle_due_at=now()+15min`، `appeal_deadline_at=now()+72h` | پنل چرخه، تأیید/اعتراض، نظرسنجی، گزارش، دسترسی ۷۲ساعته |

**چیزهایی که عمداً ساخته نشدند (DB-053 = ۰):** `lifecycle_notices`، `notification_templates`، `wallet_holds` با مبلغ، `appeals`، `surveys`، `reports`، `payments`، `refunds`، `outbox_events`، `notifications`، فایل `clean`، Grant نمایشگر، پرداخت موفق، اعلان ارسالشده، ردیف Audit/Workflow جعلی.

**دومین داروساز:** `provider2@…` با `verification_status=verified`, `accepting_cases=true`, `free_form_enabled=true`، ۱ capability آزاد و ۷ ردیف Availability تمام هفته ⇒ هر دو داروساز `88888888-…` را در صف میبینند.

**پزشک:** `doctor@…` وجود دارد ولی `doctor_consultation` همچنان `active=false`, `approval_status=awaiting_product_approval`؛ `POST …/checkout-intents` با `serviceTypeKey:'doctor'` ⇒ ۵۰۳ `DOCTOR_SERVICE_NOT_ENABLED`.

---

## ۷) جدول سناریوهای تست دستی

ستون «نتیجه» توسط QA پر شود: `Pass` / `Fail` / `Blocked` + شمارهٔ باگ.

### الف) MT-01 … MT-45 (بازنویسیشده از پروندهٔ قدیمی)

| ID | عنوان | گامها | نتیجهٔ مورد انتظار | نتیجه |
|---|---|---|---|---|
| MT-01 | نقطهٔ شروع از پشتیبانی | اپ → تب «پشتیبانی» | کارت «مشاوره و خدمات» **اولین** بخش بعد از هدر/بنر آفلاین؛ دکمهٔ «ورود به مشاوره»؛ **۴ تب** (امروز، پشتیبانی، درمان، پروفایل)، هیچ تب پنجمی | ☐ |
| MT-02 | خلاصهٔ واقعی | همان، آنلاین، بیمار | «مشاورهٔ رایگان: ۲» و «سهمیهٔ Pro: …» از `GET /consultation-commerce/entitlements`؛ عدد hardcode نشده | ☐ |
| MT-03 | نقش غیربیمار | ورود با `doctor@…` یا مراقب | «این بخش با حساب بیمار در دسترس است.» + دکمه غیرفعال؛ **هیچ** درخواستی به `/entitlements` نرود | ☐ |
| MT-04 | آفلاین gateway | Airplane mode | «آفلاین هستید؛ مشاهدهٔ خدمات به اینترنت نیاز دارد.» + دکمه غیرفعال؛ بنر قدیمی Support سالم | ☐ |
| MT-05 | خطای entitlements | ۵۰۳ `/entitlements` | «وضعیت اعتبارها در دسترس نیست؛ همچنان میتوانید وارد شوید.» بدون عدد جعلی و بدون کرش | ☐ |
| MT-06 | ورود به استک | «ورود به مشاوره» | صفحهٔ تمامصفحهٔ «مشاوره»؛ بازگشت دقیقاً به تب پشتیبانی | ☐ |
| MT-07 | محدودهٔ خدمت | خانهٔ مشاوره | `notice_text_fa=null` ⇒ «متن هشدار هنوز تأیید حقوقی نشده است.» + «تشخیص خودکار اورژانس و پاسخ فوری ارائه نمیشود.»؛ هیچ متن حقوقی/شمارهٔ اورژانس/دکمهٔ تماس | ☐ |
| MT-08 | چهار موجودی جدا | خانه | نقدی، جبرانی (ریال/تومان)، رایگان، Pro (فقط عدد، بدون واحد پول) + «برداشت نقدی و انتقال بین کاربران فعال نیست.» | ☐ |
| MT-09 | کاتالوگ سروری | خانه، اسکرول | قیمت فقط از `GET /service-catalog/pricing` (۵۰۰٬۰۰۰ IRR سروری)؛ `service-info/sla/policies` **۲۰۰** با ۳۰/۱۵/۲۴h/۶۰m؛ Topic/Intent از سرور ولی **غیرفعال/فاقد تأیید محصول** ⇒ «تعیین نشده» یا لیست خالی صادقانه؛ فرم فقط شناسه، **هیچ فیلدی رندر نشود** | ☐ |
| MT-10 | پزشک غیرفعال | خانه + پنل چرخه | «مشاورهٔ پزشک در این نسخه فعال نیست.» + «ساختار مشاورهٔ پزشک آماده اما غیرفعال است.»؛ بدون کارت/دکمه قابلانتخاب | ☐ |
| MT-11 | موارد باز | انتهای خانه | «موارد در انتظار تصمیم» با **۲۷** کلید و برچسبهای توصیفی؛ هیچ مقداری پر نشده | ☐ |
| MT-12 | میانبرها | ۴ دکمه | هرکدام صفحهٔ متناظر در همان استک؛ آفلاین ⇒ «درخواست new» غیرفعال با دلیل | ☐ |
| MT-13 | ویزارد — اعتبارسنجی | درخواست جدید | «تأیید و ثبت پرونده» تا وقتی پرسش + **روش پرداخت** انتخاب نشده غیرفعال؛ «انتخاب روش پرداخت الزامی است.» | ☐ |
| MT-14 | ویزارد — روش پرداخت | همان | ۴ گزینه؛ گزینهای که سرور موجودی ندارد غیرفعال با دلیل واقعی؛ هیچ قیمت hardcode نشده | ☐ |
| MT-15 | رضایت و فایل | همان | رضایت ⇒ «نیازمند تأیید حقوقی»؛ فایل ⇒ «انتخابگر امن فایل و اسکنر بدافزار تأمین نشدهاند»؛ بدون دکمهٔ آپلود/تأیید؛ فرمتها فقط از سرور (JPG/PNG/PDF) | ☐ |
| MT-16 | پرسش آزاد | ۸۰۰۱ نویسه | «پرسش نمیتواند بیش از ۸۰۰۰ نویسه باشد.» + شمارندهٔ فارسی؛ بدون Topic/Intent هم مجاز | ☐ |
| MT-17 | **ثبت پروندهٔ واقعی** | پرسش + «مشاورهٔ رایگان» + تأیید | بهترتیب `POST /service-cases` → `POST /service-cases/{id}/submit` → **`POST /consultation-lifecycle/patient/checkout-intents`**؛ پرونده → `awaiting_assignment`؛ **هیچ مصرف اعتبار/هیچ «پرداخت شد»**؛ سپس جزئیات همان پرونده | ☐ |
| MT-18 | شکست میانمسیر | ۴۰۹/۵۰۳ روی `submit` یا `checkout-intents` | پیام فارسی طبقهبندیشده، پرونده گم نشود، هدایت به جزئیات همان پرونده، بدون موفقیت جعلی | ☐ |
| MT-19 | Idempotency | دوبار سریع روی تأیید | فقط **یک** پرونده/یک سفارش؛ `Idempotency-Key` تازه؛ لاگ بدون توکن/بدنهٔ پرسش | ☐ |
| MT-20 | فهرست پروندهها | «پروندههای من» | لیست واقعی + فیلتر ۱۲ وضعیت؛ خالی ⇒ «هنوز درخواستی ثبت نکردهاید»؛ خطا ⇒ «دریافت پروندهها ناموفق بود» + «تلاش مجدد»، **نه لیست خالی** | ☐ |
| MT-21 | ۴۰۳ ≠ خالی | ۴۰۳ روی لیست | «دسترسی لازم برای این کار را ندارید.»؛ هیچ Empty State | ☐ |
| MT-22 | جزئیات پرونده | باز کردن هر پرونده | شماره، چیپ فارسی، اولویت، تاریخ شمسی، تخصیص، پرداخت، بازپرداخت، روند، گفتگو + **پنل «وضعیت مشاوره و دسترسی»**؛ مقادیر ناشناخته ⇒ «تعیین نشده» | ☐ |
| MT-23 | پروندهٔ ترمینال | `S07` / `33333333-…` | «این پرونده پایان یافته است؛ امکان ارسال پیام وجود ندارد.» + قطع دسترسی؛ فرم پیام و دکمهها غیرفعال؛ **بخش روش پرداخت وجود ندارد**؛ `access_expires_at` سروری | ☐ |
| MT-24 | گفتگو | `in_consultation` | پیامها فقط از `GET …/messages` (`content`)؛ ارسال پس از **پاسخ سرور** تازه شود؛ متن قبل از تأیید «ثبت شده» جا زده نشود | ☐ |
| MT-25 | نمایشگر امن فایل | جزئیات → نمایشگر | «مدت اعتبار نمایشگر هنوز تنظیم نشده است.» + «دانلود مستقیم غیرفعال است.» + «جلوگیری مطلق از عکس گرفتن ادعا نمیشود.»؛ بدون دانلود/لینک/تصویر ساختگی | ☐ |
| MT-26 | **لغو پرونده** | جزئیات → «لغو پرونده» | `Dialog` استاندارد + دکمهٔ قرمز `destructive`؛ اگر وضعیت `awaiting_assignment` ⇒ **`POST /consultation-lifecycle/patient/cases/{id}/cancel`** و `cancelled_no_charge`؛ سایر وضعیتها ⇒ `POST /service-cases/{id}/cancel`؛ انصراف ⇒ بدون تغییر | ☐ |
| MT-27 | امتیازدهی قدیمی | «امتیاز به مشاوره» | Dialog ۱..۵ فارسی؛ بدون انتخاب غیرفعال؛ `POST /service-cases/{id}/feedback` (جدای از نظرسنجی چهارمحورهٔ MT-53) | ☐ |
| MT-28 | کیف پول | «کیف پول و اعتبارها» | چهار موجودی؛ «شارژ کیف پول» غیرفعال؛ «تاریخچهٔ تراکنشها» ⇒ «در قرارداد فعلی ارائه نشده است.» | ☐ |
| MT-29 | پلنهای Pro | «پلنهای Pro» | `GET /subscriptions/plans` = `[]`؛ «هیچ پلن فعالی اعلام نشده است»؛ بدون دکمهٔ «خرید»/قیمت/نام برند؛ «خرید نیازمند سفارش معتبر سرور است» | ☐ |
| MT-30 | آفلاین سراسری | Airplane در ۳ صفحه | بنر آفلاین؛ دادهٔ کششده «دادهٔ فعلی و معتبر سرور» معرفی **نشود**؛ نوشتن/شارژ غیرفعال؛ بدون Alert سیستمی | ☐ |
| MT-31 | عدم نشت داده | حین MT-17 / MT-24 لاگها | هیچ متن پرسش، محتوای پیام، توکن، `Idempotency-Key` یا شناسهٔ بیمار در لاگ/خطا/UI؛ مسیرها `:id` | ☐ |
| MT-32 | دیزاین سیستم / RTL | ۷ صفحه | فونت/رنگ/فاصله/شعاع/چیپ/Dialog/دکمهٔ تخریبگر قرمز/اعداد و تاریخ فارسی/راستچین/بدون حاشیه یا اسکرول دوتایی/کنترل روبهروی برچسب/اقدام اصلی پایین/حداقل لمس ۴۸ | ☐ |
| MT-33 | دسترسپذیری | TalkBack/VoiceOver | `accessibilityLabel` روی دکمهها؛ آیکون تنها برچسب دارد؛ disabled در `accessibilityState`؛ چیپ خوانا | ☐ |
| MT-34 | رگرسیون پشتیبانی | تب پشتیبانی | «ارتباطهای شما»، «راهنما»، «تیکتها»، «پشتیبانی مستقیم»، جستوجوی FAQ سالم | ☐ |
| MT-35 | رگرسیون CareTask | وظایف مراقبتی | ایجاد/تکمیل/وظایف امروز سالم (`PUT /care-tasks`) | ☐ |
| MT-36 | کارت Pro قدیمی | پروفایل → Pro | بر اساس `pro_quota` سرور؛ بدون «هیچ بکاندی وجود ندارد» و بدون قیمت/تاریخ ساختگی | ☐ |
| MT-37 | خروج/تعویض حساب | خروج → ورود حساب دوم | وضعیت Pro حساب قبل نمایش داده نشود؛ کش مشاوره پاک شود | ☐ |
| MT-38 | صف آفلاین — ذخیره | آفلاین + درخواست + «ذخیره در صف همگامسازی» | چیپ «در صف همگامسازی»؛ **هیچ** «ثبت شد/پرداخت شد»؛ آیتم به `ownerUserId` همان حساب (SecureStore) | ☐ |
| MT-39 | **replay صف** | وصل کردن اینترنت | `POST /service-cases` ← `submit` ← **`POST /consultation-lifecycle/patient/checkout-intents`** با کلیدهای مشتقشده؛ چیپ ناپدید؛ پرونده در لیست؛ **دوبار** ساخته نشود | ☐ |
| MT-40 | شکست replay | ۴۰۹ روی `submit` | چیپ «رد دائمی توسط سرور» بماند؛ سفارش/مصرف سهمیهای انجام **نشود**؛ آیتم حذف نشود | ☐ |
| MT-41 | پیام آفلاین | پروندهٔ باز + آفلاین | ذخیره در صف؛ بهعنوان «ارسال شده» جا زده نشود؛ وصل ⇒ `POST …/messages` | ☐ |
| MT-42 | ویرایش پیشنویس | `S16` → ویرایش پرسش | `PATCH /service-cases/{id}`؛ وضعیت از سرور تازه شود؛ بدون optimistic جعلی | ☐ |
| MT-43 | descriptor سهمیه | پروندهٔ `eligible=true` + پلنها | `GET/POST /service-cases/{id}/subscription` و `POST /service-catalog/service-types/subscription`؛ نتیجهٔ سروری (پشتیبانی/فقط داروساز)؛ **این مسیر جایگزین checkout اصلی نیست** | ☐ |
| MT-44 | دیپلینکها | `salamat://consultation/case/11111111-1111-4111-8111-111111111111`، `/wallet`، `/plans` | صفحهٔ دقیق متناظر در همان استک؛ لینکهای قدیمی `today/reminder/:occurrenceId` سالم | ☐ |
| MT-45 | **شفافیت کامل** | «نمایش همهٔ ۲۷ مورد» + «پیشنیازهای بکاند» | تمام **۲۷** کلید و ۶ ردیف پیشنیاز قابل مشاهده؛ هیچ مقداری پر نشده؛ هیچ دکمهای وعدهٔ رفع نمیدهد. **بدهی شناختهشده:** `BackendPreconditionsNotice` هنوز ۲ ردیف تاریخی («هیچ GETـای برای اشتراک فعلی»، «مجوز seed نشده») دارد که اکنون توسط `/subscriptions/me` و Seed پوشش داده شدهاند ⇒ بهعنوان **بدهی UI/مستندات** ثبت کنید، نه Fail امنیتی | ☐ |

### ب) MT-46 … MT-63 (جدید؛ چرخهٔ عمر تکمیلشده)

| ID | عنوان | گامها | نتیجهٔ مورد انتظار | نتیجه |
|---|---|---|---|---|
| MT-46 | ورود حساب چرخه | ورود با `lifecycle@…` | دقیقاً ۲ پرونده: `QA-LC-001` (`awaiting_assignment`) و `QA-LC-002` (`in_consultation`)؛ `entitlements`: `free_trial=2`, بقیه صفر, `open_decisions=27` | ☐ |
| MT-47 | سیاست سروری | جزئیات هر پرونده → کارت «وضعیت مشاوره و دسترسی» | «زمانها بر اساس ساعت سرور محاسبه میشوند.» + مهلت پذیرش **۳۰ دقیقه**، پاسخ **۱۵ دقیقه**، گفتگو **۲۴ ساعت**، اعلان پیش از پایان **۶۰ دقیقه**، دسترسی سوابق **۷۲ ساعت**، اعتراض **۷۲ ساعت**، تقویم تسویه **۱۴ / ۲۸**؛ «سهم پلتفرم و متخصص هنوز تعیین نشده و تسویه مسدود است.»؛ پزشک غیرفعال؛ **هیچ عددی در کلاینت hardcode نشده** (`GET /consultation-lifecycle/patient/policy`) | ☐ |
| MT-48 | دسترسی سروری | همان → کارت دسترسی | پروندهٔ باز ⇒ «دسترسی به پیامها و فایلها تا پایان مهلت برقرار است.» + `access_expires_at` از سرور؛ پروندهٔ ترمینال ⇒ وضعیت `accessible` سروری (باز/منقضی)، بدون محاسبهٔ کلاینت | ☐ |
| MT-49 | درخواست پایان معلق | `QA-LC-002` | «درخواست پایان مشاوره توسط متخصص» + «پرسش پاسخ داده شده است» + ۲ دکمه «تأیید پایان مشاوره» / «ثبت اعتراض»؛ بدون اعلان جعلی «پاسخ داده شد» | ☐ |
| MT-50 | **صف و پذیرش اتمیک** | با `provider@…` و `provider2@…` (curl/اسکریپت §۷-ج) | هر دو `GET /consultation-lifecycle/provider/queue` پروندهٔ `88888888-…` را ببینند؛ دو `accept` همزمان ⇒ **دقیقاً یکی** ۲۰۰/۲۰۱ و دیگری ۴۰۹؛ `trial_consumptions` دقیقاً ۱؛ `provider_earnings` قبل از تأیید بیمار **۰**؛ وضعیت `accepted` | ☐ |
| MT-51 | **لغو پیش از پذیرش** | با `lifecycle@…` یک پروندهٔ **تازه** بسازید (MT-17) تا `awaiting_assignment` شود → Dialog لغو | `POST /consultation-lifecycle/patient/cases/{id}/cancel` ⇒ `cancelled_no_charge`؛ سفارش `cancelled_no_charge`؛ `free_trial` همچنان ۲؛ هیچ ردیف `wallet_ledger_entries` debit؛ یک `lifecycle_notices` با `pending_template_approval` ساخته میشود (**اعلان ارسالشده نیست**) | ☐ |
| MT-52 | تأیید / اعتراض پایان | `QA-LC-002` → «تأیید پایان مشاوره» | `PATCH /consultation-lifecycle/patient/end-requests/{id}` با `response:'confirm'` ⇒ `status=confirmed`، پرونده `completed`، `access_expires_at=now+72h`، `appeal_deadline_at=now+72h`، یک `provider_earnings` با `status=blocked`. سپس «ثبت اعتراض» ⇒ `POST …/appeals` با یکی از ۷ کد (`NO_RESPONSE_IN_TIME`…`OTHER`) ⇒ `status=appealed` و Earning همچنان `blocked` | ☐ |
| MT-53 | نظرسنجی چهارمحوره | «نظرسنجی چهار محوره» | Dialog با ۴ ورودی عددی ۱..۵ (رضایت کلی / سرعت پاسخگویی / رفتار متخصص / مفید بودن پاسخ) + توضیح اختیاری ⇒ `POST …/surveys`؛ پاسخ `axes` چهارگانه سروری | ☐ |
| MT-54 | گزارش رفتار | «گزارش رفتار نامناسب» | ۶ کد (`INSULT_OR_DISRESPECT`…`OTHER`)؛ `reportedUserId` همان داروساز تخصیصیافته ⇒ `POST …/reports`؛ اگر تخصیصی نباشد دکمه غیرفعال + «متخصصی برای این پرونده تخصیص نیافته است.»؛ کاربر خارج از پرونده ⇒ ۴۰۳ `REPORTED_USER_NOT_CASE_PARTICIPANT` | ☐ |
| MT-55 | اشتراک جاری سروری | `GET /consultation-lifecycle/patient/subscriptions/me` | `lifecycle@…` ⇒ `{subscription:null, pro_quota:0}`؛ `S03` ⇒ `pro_quota=8` و `subscription` با `price_minor=null`, `duration_days=null`, `qa_only=true` ⇒ **هیچ قیمت/مدت/نام برندی** نشان داده نشود | ☐ |
| MT-56 | رزرو پیش از پذیرش (K03) | `POST /consultation-lifecycle/patient/wallet-holds` | `{blocked:true, decision_key:'pre_acceptance_hold_management', amount_reserved_minor:0}`؛ هیچ رزرو واقعی/کسر وجه/ردیف `amount_minor>0` | ☐ |
| MT-57 | مسیر قدیمی 410 | `POST /consultation-commerce/checkout-intents` | **410 `LEGACY_CHECKOUT_DISABLED`** + اشاره به `/consultation-lifecycle/patient/checkout-intents`؛ APP هرگز این مسیر را صدا نکند (لاگ شبکه را چک کنید) | ☐ |
| MT-58 | پزشک Fail-Closed | ورود `doctor@…` / `serviceTypeKey:'doctor'` | تب پشتیبانی ⇒ «این بخش با حساب بیمار در دسترس است.»؛ `checkout-intents` با `doctor` ⇒ ۵۰۳ `DOCTOR_SERVICE_NOT_ENABLED`؛ `doctor_consultation` در DB غیرفعال؛ هیچ UI پزشک | ☐ |
| MT-59 | ۴۰۱ / تعلیق | توکن منقضی / پاسخ `ACCOUNT_SUSPENDED` | ۴۰۱ ⇒ یک تلاش refresh + خروج به لاگین؛ تعلیق ⇒ `account-suspended` و صفحهٔ تعلیق، **بدون حلقهٔ بینهایت** و بدون تبدیل به Empty State | ☐ |
| MT-60 | عدم جعل ۲۷ مقدار | خانه + ویزارد + پنل + کیف پول + پلنها | هیچ قیمت/مدت Pro، سهم پلتفرم/متخصص، حق الزحمهٔ پزشک، متن رضایت/اورژانس، TTL نمایشگر، قالب/زبان اعلان، آستانهٔ مانیتورینگ، مسئول شیفت، نام برند پلن سوم، مجوز انتشار دیده نشود؛ همه «تعیین نشده» / غیرفعال | ☐ |
| MT-61 | Fail-Closed سروری | `cash-top-ups`, `viewer-grants`, `attachments/{id}`, `content?token=…`, `realtime`, `health-records`, `voice/video` | بهترتیب ۵۰۳ / ۴۰۳ / ۴۰۳ / ۴۰۳ / **۵۰۱** / **۵۰۱** / **۵۰۱**؛ هیچ فایل `clean`، هیچ Grant، هیچ موفقیت پرداخت/اسکن/اعلان | ☐ |
| MT-62 | لاگ و حریم خصوصی | کل اجرا | لاگ APP fixture فقط `METHOD pathname scenario`؛ بکاند بدون PHI/توکن/secret/بدنه؛ `Idempotency-Key` در لاگ نباشد؛ مسیرها `:id` | ☐ |
| MT-63 | PANEL (اختیاری/مکمل) | ورود `admin@…` به پنل | صفحهٔ `ConsultationLifecycle` + `ConsultationOperations` با **۱۷ دامنه**؛ تب «سلامت» ادمین ⇒ `WITHHELD_ADMIN_POLICY` (نه لیست خالی)؛ ۴۰۱ تعلیق؛ mutationها Idempotent؛ هیچ مقدار باز جعل نشده | ☐ |

### ج) اسکریپت قطعی MT-50 (بدون چاپ توکن)

```js
// /tmp/yara-double-accept.mjs — فقط وضعیتها چاپ میشوند
const BASE = 'http://127.0.0.1:3100';
const PASS = 'YaraConsultationQA!234';
const CASE = '88888888-8888-4888-8888-888888888888';
async function login(email) {
  const r = await fetch(`${BASE}/auth/login`, {
    method: 'POST', headers: { 'content-type': 'application/json' },
    body: JSON.stringify({ email, password: PASS }),
  });
  const j = await r.json();
  if (r.status !== 200) throw new Error('LOGIN_FAILED');
  return j.access_token;
}
async function accept(token, key) {
  const r = await fetch(`${BASE}/consultation-lifecycle/provider/cases/${CASE}/accept`, {
    method: 'POST',
    headers: { 'content-type': 'application/json', authorization: `Bearer ${token}`, 'Idempotency-Key': key },
    body: '{}',
  });
  return r.status;
}
const [a, b] = await Promise.all([
  login('provider@yara-consultation-qa.local'),
  login('provider2@yara-consultation-qa.local'),
]);
const [s1, s2] = await Promise.all([accept(a, 'qa-manual-1'), accept(b, 'qa-manual-2')]);
console.log('accept statuses =', s1, s2, '(exactly ONE must be 200/201)');
```

> بعد از MT-50 تا MT-54 وضعیت DB تغییر میکند. برای ادامهٔ تست دستی تمیز، `npm run seed:consultation-commerce -- --bootstrap --reset` را دوباره اجرا کنید.

---

## ۸) چکلیستهای تکمیلی

### ۸-۱) ماتریس ۹ حالت UI (برای ۷ صفحه + پنل چرخه)

| حالت | Home | NewCase | Cases | CaseDetail | LifecyclePanel | SecureViewer | Wallet | Plans |
|---|:---:|:---:|:---:|:---:|:---:|:---:|:---:|:---:|
| Loading | ☐ | ☐ | ☐ | ☐ | ☐ | ☐ | ☐ | ☐ |
| Empty واقعی | ☐ | ☐ | ☐ | ☐ | ☐ | ☐ | ☐ | ☐ |
| Error + تلاش مجدد | ☐ | ☐ | ☐ | ☐ | ☐ | ☐ | ☐ | ☐ |
| Success واقعی (پس از پاسخ سرور) | ☐ | ☐ | ☐ | ☐ | ☐ | ☐ | ☐ | ☐ |
| Permission Denied (≠ Empty) | ☐ | ☐ | ☐ | ☐ | ☐ | ☐ | ☐ | ☐ |
| Expired / Revoked / Terminal | ☐ | ☐ | ☐ | ☐ | ☐ | ☐ | ☐ | ☐ |
| Offline | ☐ | ☐ | ☐ | ☐ | ☐ | ☐ | ☐ | ☐ |
| Conflict (۴۰۹ / نسخه) | ☐ | ☐ | ☐ | ☐ | ☐ | ☐ | ☐ | ☐ |
| «تعیین نشده» بهجای مقدار جعلی | ☐ | ☐ | ☐ | ☐ | ☐ | ☐ | ☐ | ☐ |

### ۸-۲) امنیت / حریم خصوصی

| # | بررسی | نتیجه |
|---|---|---|
| S-01 | امنیت، کنترل بیمار، لغو دسترسی و رضایت در هیچ سطحی پولی/Pro نشدهاند | ☐ |
| S-02 | هیچ `patient_id` / actor / subjectـای توسط کلاینت ساخته نشده | ☐ |
| S-03 | هیچ صفحهای برای ۱۰ مسیر 501 وجود ندارد | ☐ |
| S-04 | هیچ موفقیت پرداخت/اسکن/اعلان شبیهسازیشده وجود ندارد | ☐ |
| S-05 | محتوای پزشکی فقط تا بستهشدن + پنجرهٔ ۷۲ساعته سروری | ☐ |
| S-06 | ادمین/پشتیبانی در اپ هیچ مسیر مشاهدهٔ محتوای پزشکی ندارند | ☐ |
| S-07 | متن رضایت/هشدار/شرایط از سرور است یا «تأیید نشده» | ☐ |
| S-08 | هیچ PHI / توکن / Secret / بدنه در log / metric / خطا / صف نیست | ☐ |
| S-09 | `Idempotency-Key` تازه و پایدار؛ دابلتپ رکورد دوم نسازد | ☐ |
| S-10 | خروج ⇒ کش پاک؛ دادهٔ بیمار قبل به بعد نسبت داده نشود | ☐ |
| S-11 | مصرف اعتبار **فقط** پس از پذیرش و در همان تراکنش | ☐ |
| S-12 | دو داروساز همزمان ⇒ دقیقاً یک پذیرش / یک مصرف / صفر Earning پیش از تأیید | ☐ |

### ۸-۳) «هیچ مقداری جعل نشد» — ۲۷ کلید (گروهبندی)

| گروه | کلیدها | نباید دید |
|---|---|---|
| مالی/سهم | `provider_platform_share`, `gift_credit_priority`, `pre_acceptance_hold_management`, `pro_plan_prices`, `pro_plan_duration_days`, `pro_third_plan_brand_name`, `pro_quota_compensation_after_expiry` | سهم، ترتیب مصرف هدیه، رزرو واقعی، قیمت/مدت/برند پلن |
| کیف پول/حقوقی | `cash_wallet_withdrawal`, `wallet_legal_structure` | برداشت/انتقال فعال، متن حقوقی کیف پول |
| کاتالوگ/پزشک | `topic_specialty_catalog`, `doctor_fee_minor`, `doctor_in_pro` | Topic/Specialty تأییدشده، کارت/دکمهٔ پزشک |
| بالینی/حقوقی | `emergency_detection_rules`, `consent_legal_text`, `secure_archive_policy` | هشدار اورژانس، متن رضایت، مدت نگهداری ساختگی |
| ارائهدهندگان | `psp_provider`, `callback_signature`, `malware_scanner_vendor`, `notification_templates_locale` | «پرداخت شد»، «فایل اسکن شد»، اعلان جعلی |
| عملیات | `concurrent_chat_limit`, `panel_queue_structure`, `appeal_review_criteria`, `management_report_details`, `monitoring_stack`, `alert_thresholds`, `on_call_owner` | سقف چت، ساختار صف، معیار اعتراض، «سبز» ساختگی مانیتورینگ |
| انتشار | `staging_production_authorization` | «آماده انتشار» در UI |

---

## ۹) ثبت نتایج و معیار پذیرش

| تاریخ | آزمونگر | بیلد/دستگاه | حالت (A/B) | Pass | Fail | Blocked | شمارهٔ باگها | امضا |
|---|---|---|---|---:|---:|---:|---|---|
| | | | | | | | | |

**معیار پذیرش:**
- تمام `MT-01 … MT-63` یا `Pass` باشند یا `Blocked` با ارجاع صریح به یکی از K01–K27 / بلاکر خارجی.
- **هیچ `Fail` قابل قبول نیست** و هیچ موردی نباید با «تغییر رفتار به موفقیت جعلی» بسته شود.
- قبل از امضا، `qa:consultation-db:verify` روی همان DB **۹۲/۹۲** باشد.
- `Skip` ≠ `Pass`؛ تست حذف/غیرفعال نشده باشد.

---

## ۱۰) عیبیابی سریع

| خطا | علت | راهحل |
|---|---|---|
| `REFUSING non-loopback host` | هاست غیرلوکال | `QA_DB_HOST=127.0.0.1` |
| `REFUSING unsafe DB name` | نام DB خارج از پیشوند | `QA_DB_NAME=yara_consultation_qa` |
| `MEDICAL_DATA_KEY must be a 64-hex-char local key` | کلید `.env` نامعتبر | از `.env` بکاند؛ مقدار چاپ نمیشود |
| `migration:run failed` | پورت/پسورد/نام DB | `QA_DB_PORT`, `QA_DB_PASSWORD`, `QA_DB_NAME` |
| `DB_SYNCHRONIZE=true` در لاگ | override جاافتاده | حتماً `export DB_SYNCHRONIZE=false` بعد از `. ./.env` |
| پیامها decrypt نمیشوند | `MEDICAL_DATA_KEY` متفاوت | Seed و بکاند با همان `.env` |
| اپ به IP قدیمی وصل است | `.env` APP دارای conflict marker | `EXPO_PUBLIC_API_BASE_URL=… npx expo start --go -c` |
| اپ به ۳۰۹۹ وصل است | حالت B فعال است | baseURL را به `3100` بده |
| کاتالوگ ۵۰۳ میدهد | سیاست فنی QA نصب نشده | `seed --bootstrap --reset`؛ سپس `service-info` باید ۲۰۰ شود |
| صف داروساز خالی است | پرونده به Topic/Intent تأییدنشده اشاره دارد / Availability نیست | از `QA-LC-001` (free-form) استفاده کنید؛ `provider@…` و `provider2@…` هفتهای ۰..۱۴۴۰ دارند |
| `ACCEPTANCE_WINDOW_EXPIRED` | `acceptance_due_at` گذشته | Seed دوباره `(now()+30min)` میسازد |
| `NO_PENDING_ORDER` | سفارش معلق حذف شده | `QA-LC-001` دارای `pending_acceptance` است؛ reset کنید |
| `410 LEGACY_CHECKOUT_DISABLED` | APP قدیمی هنوز مسیر قدیمی را میزند | کلاینت باید `consultationLifecycleApi.createPendingOrder` استفاده کند |
| `DB-019-operational_metric_counters` بعد از smoke FAIL | `api-smoke` capability denial مینویسد | **طبیعی است**؛ آخرین دستور `seed --bootstrap --reset` باشد |
| `S18 needs --i-understand…` | فلگ امنیتی | فقط در DB جداگانه با فلگ کامل |
| لاگ Scheduler خطای policy | قالب اعلان/سیاست باز | مورد انتظار؛ جعل نکنید، اعلان ارسالشده نسازید |
| `EADDRINUSE` روی ۳۰۹۹ | پورت اشغال | `QA_PORT=3101` و همان پورت در env APP |

---

## ۱۱) Cleanup / Reset

```bash
# DB صادق
npm run seed:consultation-commerce -- --cleanup --yes
# صادق + نامعتبر
npm run seed:consultation-commerce -- --cleanup-all --yes
# بازگرداندن DB دستنخورده برای تست دستی (توصیهشده بعد از هر تست تخریبگر)
npm run seed:consultation-commerce -- --bootstrap --reset
npm run qa:consultation-db:verify
```

`DROP DATABASE ... WITH (FORCE)` فقط روی نامهای `yara_consultation_qa*` اثر میگذارد و بدون `--yes` اجرا نمیشود.

---

## ۱۲) آنچه این پرونده **ادعا نمیکند**

- `Production Ready` / `fully secure` / «بدون باگ» / `zero bugs` **نیست**.
- هیچ PSP، امضای Callback، Push/SMS، Scanner، مانیتورینگ، On-call، متن حقوقی/رضایت/اورژانس، قالب اعلان، Health-Record، ارجاع پزشکی یا مجوز Staging/Production **واقعی** تأمین نشده است.
- K01–K27 همچنان `BLOCKED_MANAGED` / Fail-Closed / Adapter / Decision Registerاند؛ هیچ مقدار مالک/حقوقی/پزشکی/Provider جعل نشده.
- `PROVIDER_ACCEPTED ≠ DELIVERED`؛ `READY FOR STAGING VALIDATION` ≠ مجوز انتشار.
- تستهای خودکار جایگزین تست دستی نمیشوند؛ ۵ suite / ۱۶ test Skip، بدهی ESLint کل مخزن، هشدارهای `npm audit` و ۵۹۷ warning غیربحرانی OpenAPI lint همچنان بهعنوان محدودیت ثبت شدهاند.
- تغییرات این مأموریت **Commit/Push نشدهاند**؛ برای Push نیاز به دستور صریح جدید شماست. توکن/PAT قدیمی همچنان باید توسط مالک Revoke شود.

---

**منابع داخل ریپو:**
`qa/README.md` · `qa/consultation-commerce-db-state.mjs` · `qa/seed-consultation-commerce.mjs` · `qa/consultation-commerce-db-verify.mjs` · `qa/consultation-commerce-db-api-smoke.mjs` · `qa/launch-readiness-e2e.mjs` · `openapi/openapi-v1.yaml` · `docs/launch-readiness/YARA_LAUNCH_READINESS_FINAL_REPORT_FA.md` · `docs/launch-readiness/YARA_DECISION_REGISTER_FA.md` · `docs/launch-readiness/YARA_REQUIREMENT_MATRIX_FA.md` · `YARA_APP/qa/README.md`.
