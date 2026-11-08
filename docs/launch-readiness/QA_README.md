# ابزارهای QA بکاند

## Seed واقعی دیتابیس ماژول مشاوره / Commerce

این پوشه اکنون یک **Seed واقعی PostgreSQL** برای `Consultation Commerce` دارد؛
این همان چیزی است که قبلاً وجود نداشت و `YARA_APP/qa/` فقط یک Fixture حافظهای HTTP
بود.

فایلها:

- `qa/consultation-commerce-db-state.mjs` — تعریف ۱۸ سناریو، مقادیر فریزشده، شناسههای پایدار.
- `qa/seed-consultation-commerce.mjs` — ساخت/Reset دیتابیس محلی، اجرای Migration، درج ردیفهای واقعی، نوشتن Manifest.
- `qa/consultation-commerce-db-verify.mjs` — ۸۱ بررسی واقعی DB + بررسی RLS با نقش `NOBYPASSRLS`.
- `qa/consultation-commerce-db-api-smoke.mjs` — ۶۵ بررسی HTTP واقعی بعد از اجرای بکاند.
- `qa/consultation-commerce-db-seed.test.mjs` — ۱۵ تست قراردادی بدون نیاز به DB.

دستورها:

```bash
npm ci
npm run test:qa-consultation-db-seed
npm run seed:consultation-commerce -- --bootstrap --reset
npm run qa:consultation-db:verify
npm run qa:consultation-db:api-smoke   # فقط وقتی بکاند روی همان DB بالا است
npm run seed:consultation-commerce -- --list
npm run seed:consultation-commerce -- --cleanup-all --yes
```

متغیرهای قابل تنظیم:

```text
QA_DB_HOST, QA_DB_PORT, QA_DB_USERNAME, QA_DB_PASSWORD, QA_DB_NAME,
QA_PASSWORD, MEDICAL_DATA_KEY
```

راهنمای کامل و گامبهگام فارسی در فایل ریشهٔ workspace:

```text
/home/user/YARA_BACKEND_CONSULTATION_DB_SEED_GUIDE_FA.md
```

قواعد سخت:

- فقط `127.0.0.1` / `localhost` / `::1` و نام DB با پیشوند `yara_consultation_qa`.
- `NODE_ENV=production` رد میشود.
- هیچ Migrationـای روی Staging/Production اجرا نمیشود.
- هیچ Commit / Push / Merge / Deploy انجام نشده است.
- قیمت و مدت Pro، متن حقوقی، سهم پلتفرم/متخصص، اعتبار هدیه، PSP، Scanner، TTL نمایشگر، مانیتورینگ و قالب اعلان جعل نشدهاند. مقادیر عددی SLA طبق سند جامع تصمیمگیری شدهاند.
- هیچ پرداخت، فایل `clean`، Grant نمایشگر، Refund، Notification یا ردیف Audit ساختگی ساخته نشده است.
- سناریوهای ۵۰۰ / ۴۰۱ / ۴۲۹ ذاتاً Transport هستند و بهصورت ردیف DB جعل نشدهاند.
- وضعیت نامعتبر `S18` فقط در دیتابیس جداگانهٔ `yara_consultation_qa_invalid` ساخته میشود.

## Launch-readiness E2E (real PostgreSQL + real JWT)

```bash
# backend must already run against the seeded yara_consultation_qa DB on :3100
npm run qa:launch-e2e
```

Covers: create case → pending order → no pre-acceptance consumption →
eligible provider queue → two DIFFERENT concurrent providers → exactly one
acceptance/consumption → chat start → structured end → patient confirm →
72h access → appeal → survey → report → cross-case rejection → cancel-after
rejection → idempotent sweep → no duplicate earning → in-app dispatcher →
operations health. No mock is used for transaction, RLS, authorization or
ledger. No token/password/PHI is printed.
