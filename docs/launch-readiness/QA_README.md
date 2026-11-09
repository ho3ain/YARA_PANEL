# ابزارهای QA بکاند — ماژول مشاوره / اتصال به داروساز و پزشک

> **مرجع واحد تست دستی:** `docs/launch-readiness/YARA_CONSULTATION_MANUAL_TEST_MASTER_FA.md`
> (در هر سه ریپوی `YARA_BACKEND` / `YARA_APP` / `YARA_PANEL` کپی شده است).
> نسخهٔ فنی (مسیرها، شناسهها، اسکریپتها): `YARA_CONSULTATION_MANUAL_TEST_TECHNICAL_REFERENCE_FA.md`، همان پوشه — فقط برای تیم مهندسی.
> معماری نهایی صفحهٔ خدمات: `YARA_SERVICE_HUB_EXECUTION_REPORT_FA.md` (همان پوشه) — شامل ماتریس ۱۲۴ قابلیت و وضعیت واقعی هرکدام.
> سه راهنمای قدیمی `YARA_APP_CONSULTATION_MANUAL_TEST_FA.md`،
> `YARA_APP_CONSULTATION_SEED_TEST_GUIDE_FA.md` و
> `YARA_BACKEND_CONSULTATION_DB_SEED_GUIDE_FA.md` **منسوخ**اند و فقط برای ارجاع تاریخی
> نگهداری میشوند؛ مبنای اجرا، فایل `..._MASTER_FA.md` است.

## ۱) دو لایهٔ تست؛ اشتباه نشود

| لایه | محل | ماهیت | پورت |
|---|---|---|---|
| **Seed واقعی PostgreSQL** (مرجع اصلی این مأموریت) | `YARA_BACKEND/qa/` | جداول واقعی، ۷۷ Migration، JWT واقعی، RLS، تراکنش اتمیک | بکاند `:3100` |
| **Fixture حافظهای APP** (کمکی/آفلاین) | `YARA_APP/qa/` | سرور HTTP در حافظه، بدون DB، بدون PSP/Scanner | `:3099` |

`YARA_APP/qa/consultation-seed.mjs` **Seed دیتابیس نیست**؛ صرفاً fixture حافظهای است.

## ۲) فایلها

- `qa/consultation-commerce-db-state.mjs` — تکمنبع ۱۸ سناریو، ۲۴ حساب قطعی، ۲۷ کلید باز مالک، سیاست v2، مقادیر `LIFECYCLE_DEFAULTS`، شناسههای UUID پایدار و ۲ پروندهٔ چرخهٔ عمر.
- `qa/seed-consultation-commerce.mjs` — ساخت/Reset دیتابیس محلی، اجرای Migration، درج ردیفها، Manifest و فایل env بدون secret.
- `qa/consultation-commerce-db-verify.mjs` — **۹۲ بررسی** واقعی DB + RLS با نقش `NOLOGIN NOBYPASSRLS`.
- `qa/consultation-commerce-db-api-smoke.mjs` — **۹۲ بررسی** HTTP واقعی بعد از بالا آمدن بکاند (۰ Limitation).
- `qa/launch-readiness-e2e.mjs` — **۲۳ بررسی** E2E روی PostgreSQL + JWT واقعی، بدون Mock در تراکنش/RLS/ledger.
- `qa/consultation-commerce-db-seed.test.mjs` — **۱۷ تست** قراردادی خالص، بدون DB.
- `docs/launch-readiness/YARA_CONSULTATION_MANUAL_TEST_MASTER_FA.md` — پروندهٔ نهایی تست دستی APP (ادغامشده با Seed DB).

## ۳) حسابهای قطعی (رمز محلی همه: `YaraConsultationQA!234`)

| نقش | ایمیل | کاربرد |
|---|---|---|
| بیمار چرخهٔ عمر | `lifecycle@yara-consultation-qa.local` | ۲ پروندهٔ قطعی: صف/پذیرش + درخواست پایان |
| داروساز ۱ | `provider@yara-consultation-qa.local` | صف، پذیرش، شروع چت، درخواست پایان |
| داروساز ۲ | `provider2@yara-consultation-qa.local` | تست پذیرش همزمان / رقابت دو متخصص |
| پزشک (فقط ساختار) | `doctor@yara-consultation-qa.local` | اثبات غیرفعالبودن سرویس پزشک؛ هیچ جریان فعالی ندارد |
| ادمین | `admin@yara-consultation-qa.local` | `consultation.commerce.manage` + Operations Center |
| بیمار غیرمالک | `stranger@yara-consultation-qa.local` | ۴۰۳ واقعی ≠ Empty State |
| ۱۸ سناریو | `S01-empty@` … `S18-plans-invalid@` + همان دامنه | حالات UI/خطا/موجودی |

پروندههای چرخهٔ عمر:

| شناسه | وضعیت | مالک | هدف |
|---|---|---|---|
| `88888888-8888-4888-8888-888888888888` | `awaiting_assignment` + سفارش `pending_acceptance` | lifecycle | صف داروساز، پذیرش اتمیک، لغو پیش از پذیرش |
| `99999999-9999-4999-8999-999999999999` | `in_consultation` + `end_request` معلق | lifecycle | پنل چرخه، تأیید/اعتراض، نظرسنجی، گزارش، دسترسی ۷۲ساعته |

## ۴) دستورها (لینوکس/macOS؛ ویندوز معادل `$env:` )

```bash
cd YARA_BACKEND
npm ci

# متغیرهای لوکال؛ مقادیر Production نیستند
export QA_DB_HOST=127.0.0.1
export QA_DB_PORT=5432
export QA_DB_USERNAME=postgres
export QA_DB_PASSWORD='<postgres-local-password>'
export QA_DB_NAME=yara_consultation_qa
export QA_PASSWORD='YaraConsultationQA!234'
# MEDICAL_DATA_KEY از همان .env بکاند خوانده میشود؛ چاپ/ذخیره نمیشود

npm run test:qa-consultation-db-seed                 # ۱۷ / ۱۷
npm run seed:consultation-commerce -- --bootstrap --reset
npm run qa:consultation-db:verify                    # ۹۲ / ۹۲
npm run seed:consultation-commerce -- --list

# بکاند را روی همان DB بالا بیاور (پورت ۳۱۰۰، DB_SYNCHRONIZE=false)
npm run qa:consultation-db:api-smoke                 # ۹۲ / ۹۲ / ۰ Limitation
npm run qa:launch-e2e                               # ۲۳ / ۲۳
```

> **ترتیب مهم:** `api-smoke` و `launch-e2e` روی DB مینویسند (capability denial، metric،
> پروندهٔ E2E، مصرف Trial). برای تحویل یک DB دستنخورده به تست دستی، **آخرین دستور**
> حتماً `npm run seed:consultation-commerce -- --bootstrap --reset` باشد و بعد از آن فقط
> `qa:consultation-db:verify` اجرا شود.

> **راستیآزمایی دیتابیس معمولی (بدون Seed QA):** `npm run qa:consultation-bootstrap`
> روی DBای که فقط Migrationها خوردهاند، ۱۱ بررسی انجام میدهد: ۲۰۰ شدن
> `entitlements`، `service-info`، `pricing`، `sla`، `policies` و `wallet`، وجود
> DEFAULT روی `quota_id` و تأییدشدن سرویس `text_consultation`. پیش از Migration
> `1799900002007` این گیت ۱۰ Fail میداد.

پاکسازی:

```bash
npm run seed:consultation-commerce -- --cleanup --yes
npm run seed:consultation-commerce -- --cleanup-all --yes
```

DB نامعتبر `S18` فقط جداگانه:

```bash
npm run seed:consultation-commerce -- --invalid-db --bootstrap --reset --i-understand-contract-violation
npm run qa:consultation-db:verify -- --invalid-db
```

## ۵) قواعد سخت (بدون استثناء)

- فقط `127.0.0.1` / `localhost` / `::1` و نام DB با پیشوند `yara_consultation_qa`.
- `NODE_ENV=production` رد میشود؛ هیچ Migrationـای روی Staging/Production اجرا نمیشود.
- هیچ Commit / Push / Merge / Deploy در این مأموریت انجام نشده است.
- **تصمیمات باز K01–K27 جعل نشدهاند**: سهم پلتفرم/متخصص، قیمت و مدت Pro، حق الزحمهٔ پزشک، متن حقوقی/رضایت/اورژانس، PSP و امضای Callback، Scanner، TTL نمایشگر، مانیتورینگ، آستانهٔ هشدار، مسئول شیفت، قالب/زبان اعلان، مجوز Staging/Production همچنان `null` / غیرفعال / Fail-Closedاند.
- **تصمیمات قطعی مالک** که نصب شدهاند: `۳۰` دقیقه پذیرش، `۱۵` دقیقه پاسخ، `۲۴` ساعت چت، `۶۰` دقیقه هشدار، `۷۲` ساعت دسترسی به سوابق، `۷۲` ساعت اعتراض، تقویم تسویه `۱۴/۲۸`؛ پزشک `enabled=false, fee_minor=null, in_pro=false`.
- هیچ پرداخت، فایل `clean`، Grant نمایشگر، Refund، اعلان ارسالشده، قالب اعلان، `wallet_holds` با مبلغ، Appeal/Survey/Report ساختگی و هیچ ردیف Audit/Workflow جعلی ساخته نمیشود.
- سناریوهای `۵۰۰ / ۴۰۱ / ۴۲۹` ذاتاً Transport هستند و بهصورت ردیف DB جعل نشدهاند.
- کاتالوگ QA (۵ Topic + ۲ Intent) عمداً **غیرفعال و فاقد تأیید محصول** است (K04)؛ پروندههای چرخهٔ عمر `topic_id/intent_id=NULL` (پرسش آزاد) دارند تا صف داروساز واقعی کار کند.
- `POST /consultation-commerce/checkout-intents` قدیمی **410 Gone** است؛ تنها مسیر فعال `POST /consultation-lifecycle/patient/checkout-intents` است.
- وضعیت نامعتبر `S18` فقط در `yara_consultation_qa_invalid` ساخته میشود.
- PostgreSQL superuser بهطور پیشفرض RLS را bypass میکند؛ ایزولیشن با نقش `NOBYPASSRLS` اثبات شده است.
- هیچ ادعای `Production Ready` / `fully secure` / «بدون باگ» صادر نمیشود. حکم کلی محصول: `READY FOR STAGING VALIDATION`.
