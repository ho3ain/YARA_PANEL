> ⛔ **این سند منسوخ است (Superseded).** مبنای قطعی تست دستی ماژول مشاوره / اتصال به داروساز و پزشک،
> فایل `YARA_CONSULTATION_MANUAL_TEST_MASTER_FA.md` در همین پوشه است که با Seed واقعی دیتابیس،
> تغییرات `consultation-lifecycle`، ۲۷ تصمیم باز مالک و گیتهای واقعی بهروزشده است.
> این فایل فقط برای ارجاع تاریخی نگهداری میشود؛ اعداد و مسیرهای قدیمی آن (۱۹ کلید باز،
> ۷۴ Migration، `POST /consultation-commerce/checkout-intents`، محدودیت ۵۰۱/۵۰۰) دیگر معتبر نیستند.

---

# راهنمای کامل Seed واقعی دیتابیس «مشاوره / Commerce» در YARA_BACKEND

تاریخ: ۲۰۲۶-۱۱-۰۷  
مخاطب: مالک محصول / توسعهدهنده / تست دستی  
وضعیت: **ساختهشده، اجراشده و Verifyشده روی PostgreSQL محلی؛ بدون Commit / Push / Deploy**

---

## ۰) تصحیح مهم: این بار واقعاً Seed دیتابیس ساختم

پاسخ قبلی من اشتباه بود؛ گفته بودم «هیچ Seed دیتابیسی وجود ندارد». منظور شما این بود که **یک Seed واقعی برای PostgreSQL بسازم** تا ماژول جدید را بهتر از Fixture حافظهای APP تست کنید.

الان دقیقاً همان کار انجام شده است:

| مورد | `YARA_APP/qa/consultation-seed.mjs` | **Seed جدید `YARA_BACKEND/qa/seed-consultation-commerce.mjs`** |
|---|---|---|
| محل داده | حافظهٔ Node، سرور HTTP روی پورت ۳۰۹۹ | **جداول واقعی PostgreSQL** |
| کاربر | یک کاربر فیک `qa-patient@yara.local` | **۲۱ کاربر واقعی `auth.users`** شامل ۱۸ سناریو + ادمین + داروساز + بیمار غیرمالک |
| پرونده | آبجکتهای جاوااسکریپتی | **ردیفهای `service_case.service_cases` با FK واقعی** |
| کیفپول | آبجکت در حافظه | **ردیفهای `consultation_commerce.user_wallets` و `wallet_ledger_entries`** |
| Trial / Pro | متغیر جاوااسکریپتی | **ردیفهای `free_trial_quotas`, `trial_consumptions`, `user_subscriptions`** |
| RLS | وجود ندارد | **۱۹ جدول Commerce + ۶ جدول Lifecycle با FORCE RLS + بررسی با نقش `NOBYPASSRLS`** |
| لاگین | توکن فیک | **`/auth/login` واقعی با bcrypt و JWT** |
| پاک کردن | ریاستارت سرور | **`--cleanup --yes` یا `--cleanup-all --yes`** |

خروجی `npm run test:qa-seed` که فرستادید، مربوط به **Fixture اپ** است و همچنان پابرجاست. Seed جدید **جایگزین آن نشده**؛ یک لایهٔ واقعیتر برای تست بکاند و اپ روی بکاند اضافه کرده است.

---

## ۱) فایلهایی که ساخته شدند

همه در `YARA_BACKEND` هستند، مگر راهنمای ریشه:

| فایل | نقش |
|---|---|
| `qa/consultation-commerce-db-state.mjs` | تک منبع ۱۸ سناریو، مقادیر فریزشده، ۲۷ کلید باز، سیاست v2، شناسههای UUID پایدار |
| `qa/seed-consultation-commerce.mjs` | ساخت/Reset DB محلی، اجرای Migration، درج ردیفها، ساخت Manifest و فایل env کمکی |
| `qa/consultation-commerce-db-verify.mjs` | ۸۱ بررسی SQL/RLS روی دیتابیس واقعی |
| `qa/consultation-commerce-db-api-smoke.mjs` | ۶۵ بررسی HTTP واقعی بعد از بالا آمدن بکاند |
| `qa/consultation-commerce-db-seed.test.mjs` | ۱۵ تست قراردادی خالص، بدون DB |
| `qa/README.md` | خلاصهٔ فارسی دستورها |
| `package.json` | چهار اسکریپت جدید (پایینتر) |
| `YARA_BACKEND_CONSULTATION_DB_SEED_GUIDE_FA.md` | همین راهنما، در ریشهٔ workspace و خارج از git |

اسکریپتهای اضافهشده به `package.json`:

```json
{
  "seed:consultation-commerce": "node qa/seed-consultation-commerce.mjs",
  "qa:consultation-db:verify": "node qa/consultation-commerce-db-verify.mjs",
  "test:qa-consultation-db-seed": "node --test qa/consultation-commerce-db-seed.test.mjs",
  "qa:consultation-db:api-smoke": "node qa/consultation-commerce-db-api-smoke.mjs"
}
```

خروجیهای اجرا در `qa/out/` نوشته میشوند و چون `.gitignore` شامل `qa/out/` است، وارد git نمیشوند:

```text
qa/out/consultation-commerce-db-seed.json
qa/out/consultation-commerce-db-seed.invalid.json
qa/out/consultation-commerce-db.env
```

هیچ پسورد، توکن، `JWT_ACCESS_SECRET`، `MEDICAL_DATA_KEY` یا `DB_PASSWORD` در این فایلها چاپ یا ذخیره نشده است.

---

## ۲) دقیقاً چه چیزی در دیتابیس ساخته میشود؟

### ۲-۱) دیتابیسها

| DB | هدف | وضعیت پلنها |
|---|---|---|
| `yara_consultation_qa` | ۱۸ سناریوی صادق | ۳ پلن `pro_8 / pro_15 / pro_20`، `active=false`، `price_minor=null`، `duration_days=null` |
| `yara_consultation_qa_invalid` | فقط `S18` منفی | همان ۳ پلن ولی `active=true` و همچنان قیمت/مدت `null`؛ صرفاً تست مقاومت UI |

`S18` عمداً **نقض قرارداد** است؛ بههمینخاطر در DB جداگانه و فقط با فلگ `--i-understand-contract-violation` ساخته میشود. بکاند معمولی نباید به آن وصل شود.

### ۲-۲) کاربران واقعی

- ۱۸ بیمار، یکی برای هر سناریو:
  `S01-empty@yara-consultation-qa.local` تا `S18-plans-invalid@yara-consultation-qa.local`
- `admin@yara-consultation-qa.local` با `role=admin` و grantهای `consultation.commerce.manage` و `consultation.finance.manage`
- `provider@yara-consultation-qa.local` با `role=pharmacist`، پروفایل داروساز و `provider_profiles`
- `stranger@yara-consultation-qa.local` با `role=patient` برای تست ۴۰۳ واقعی

رمز محلی پیشفرض همهٔ کاربران:

```text
YaraConsultationQA!234
```

این یک رمز دمو/محلی است، نه Production Secret. قابل تغییر با `QA_PASSWORD`. در Manifest ذخیره نشده؛ تنها نام متغیر و توضیح آمده است.

### ۲-۳) جدولها و ردیفها

| ناحیه | ردیفهای ساختهشده |
|---|---|
| `auth.users`, `user_profiles.patients`, `user_profiles.pharmacists` | ۲۱ کاربر، ۱۹ پروفایل بیمار، ۱ پروفایل داروساز |
| `auth.permissions`, `auth.role_permissions` | دو grant فنی QA برای ادمین و super_admin |
| `service_case.service_types` | همان `text_consultation` فریزشده، `active=true`, `engineering_validated` |
| `service_case.service_topics`, `service_intents` | ۵ تاپیک و ۲ Intent از همان مقادیر Fixture اپ، بدون فرم و بدون متن حقوقی |
| `service_case.pricing_configs` | `500000 IRR = 350000 + 150000`، `commission_bps=3000`, `active=true` |
| `service_case.service_cases` | ۱۸ پرونده: ۱۲ وضعیت برای `S02` + پروندههای خاص `S03/S07/S11/S12/S15/S16` |
| `service_case.conversations`, `messages` | ۴ مکالمه و ۱۲ پیام با متن غیربالینی و رمزنگاریشده توسط همان `MEDICAL_DATA_KEY` بکاند |
| `service_case.attachments` | ۸ ردیف متادیتا، همگی `quarantined` یا `scan_failed`؛ **هیچ `clean` وجود ندارد** |
| `consultation_commerce.user_wallets` | ۱۸ کیفپول با موجودیهای سناریوها |
| `consultation_commerce.wallet_ledger_entries` | فقط ۶ ردیف `qa_seed_initial_balance`؛ هیچ `gateway_payment` و هیچ شبیهسازی PSP |
| `consultation_commerce.free_trial_quotas` | ۱۸ سهمیه؛ `S03` با `wiped_by_pro=true` |
| `consultation_commerce.trial_consumptions` | دقیقاً ۲ ردیف: یکی `S02`، یکی مربوط به سفارش تکراری `S12` |
| `consultation_commerce.user_subscriptions` | دقیقاً ۱ ردیف `S03` با `quota_total=8`؛ `plan_snapshot` صریحاً `qa_only=true` |
| `consultation_commerce.consultation_orders` | دقیقاً ۱ ردیف `S12` برای تولید ۴۰۹ واقعی |
| `consultation_commerce.provider_wallets/provider_earnings/settlement_runs` | هرکدام ۱ ردیف QA با سهم داروساز `350000` و رزرو `1000000` |
| `consultation_commerce.operations_incidents/incident_actions/admin_action_logs` | هرکدام ۱ ردیف QA، بدون PHI |

### ۲-۴) چیزهایی که عمداً ساخته **نمیشوند**

اینها همان ۲۷ تصمیم باز مالک پس از سند جامع هستند؛ Seed حق جعل آنها را ندارد:

- قیمت و مدت پلنهای Pro
- هزینه و فعالسازی سرویس دکتر
- متن حقوقی، رضایتنامه، هشدار اورژانس، متن ارجاع
- اعداد SLA
- PSP، امضای Callback، Scanner بدافزار
- TTL نمایشگر امن
- مانیتورینگ، Alert Threshold، Owner On-call
- قالبها و زبان اعلان
- مجوز Staging/Production
- نام برند پلن سوم Pro
- ردیفهای `payments`, `refunds`, `outbox_events`, `notifications`, `workflow_transitions`, `case_timeline`, `medical_file_grants`, `commerce_policy_changes`
- فایل `clean` یا لینک دانلود موفق
- موفقیت پرداخت یا خرید Pro

در نتیجه چند endpoint بکاند **بهدرستی Fail-Closed** میدهند؛ اینها باگ Seed نیستند، بلکه پیشنیازهای باز محصول هستند (section ۷).

---

## ۳) پیشنیازها

1. **PostgreSQL محلی** روی `127.0.0.1` (پیشفرض پورت `5432`؛ اگر پورت دیگری دارید `QA_DB_PORT` را ست کنید).
2. **Node 20+** و `npm ci` در `YARA_BACKEND`.
3. فایل `.env` بکاند باید `MEDICAL_DATA_KEY` معتبر ۶۴ هگز داشته باشد. Seed مقدار آن را نمیخواند به بیرون، فقط از آن برای رمزنگاری همان متنهای غیربالینی QA استفاده میکند تا بکاند بتواند پیامها را decrypt کند.
4. هنگام اجرای بکاند حتماً `DB_SYNCHRONIZE=false` ست شود.
5. اپ نباید به پورت ۳۰۹۹ Fixture وصل باشد؛ برای تست DB seed باید `EXPO_PUBLIC_API_BASE_URL` به پورت بکاند واقعی مثلاً `3100` اشاره کند.

---

## ۴) اجرای گامبهگام

### ۴-۱) Git Bash / MINGW64 / Linux / macOS

مسیرها را با مسیر واقعی بکاند خودتان جایگزین کنید؛ مثلاً:

```bash
cd /d/YARA/DEVELOPE/backend
npm ci

export QA_DB_HOST=127.0.0.1
export QA_DB_PORT=5432
export QA_DB_USERNAME=postgres
export QA_DB_PASSWORD='password-postgres-mahali'
export QA_DB_NAME=yara_consultation_qa
export QA_PASSWORD='YaraConsultationQA!234'
# اگر MEDICAL_DATA_KEY در همان .env بکاند هست، نیازی به export جداگانه نیست.
```

تست قراردادی خالص:

```bash
npm run test:qa-consultation-db-seed
```

ساخت DB، اجرای ۷۳ Migration و درج Seed:

```bash
npm run seed:consultation-commerce -- --bootstrap --reset
```

Verify مستقل:

```bash
npm run qa:consultation-db:verify
```

نمایش ۱۸ سناریو:

```bash
npm run seed:consultation-commerce -- --list
```

اجرای مجدد بدون `--reset` هم Idempotent است:

```bash
npm run seed:consultation-commerce
```

### ۴-۲) PowerShell ویندوز

```powershell
cd D:\YARA\DEVELOPE\backend
npm ci

$env:QA_DB_HOST="127.0.0.1"
$env:QA_DB_PORT="5432"
$env:QA_DB_USERNAME="postgres"
$env:QA_DB_PASSWORD="password-postgres-mahali"
$env:QA_DB_NAME="yara_consultation_qa"
$env:QA_PASSWORD="YaraConsultationQA!234"

npm run test:qa-consultation-db-seed
npm run seed:consultation-commerce -- --bootstrap --reset
npm run qa:consultation-db:verify
npm run seed:consultation-commerce -- --list
```

### ۴-۳) DB نامعتبر S18 فقط در صورت نیاز

```bash
npm run seed:consultation-commerce -- --invalid-db --bootstrap --reset --i-understand-contract-violation
npm run qa:consultation-db:verify -- --invalid-db
```

بدون فلگ `--i-understand-contract-violation` اسکریپت عمداً اجرا نمیشود.

---

## ۵) بالا آوردن بکاند روی DB Seed شده

### Git Bash

```bash
cd /d/YARA/DEVELOPE/backend

set -a
. ./.env
set +a

export DB_HOST=127.0.0.1
export DB_PORT=5432
export DB_USERNAME=postgres
export DB_PASSWORD='password-postgres-mahali'
export DB_NAME=yara_consultation_qa
export DB_SSL=false
export DB_SYNCHRONIZE=false
export NODE_ENV=development
export PORT=3100
export AUTH_OTP_CONSOLE=true
export CORS_ORIGINS='*'

npm run start:dev
```

### PowerShell

همین مقادیر را با `$env:...` ست کنید؛ مهمترینها:

```powershell
$env:DB_NAME="yara_consultation_qa"
$env:DB_SYNCHRONIZE="false"
$env:PORT="3100"
$env:NODE_ENV="development"
$env:AUTH_OTP_CONSOLE="true"
npm run start:dev
```

فایل `qa/out/consultation-commerce-db.env` فقط یک **چکلیست بدون_secret** است؛ مقادیر `DB_PASSWORD`, `JWT_ACCESS_SECRET`, `JWT_REFRESH_SECRET`, `MEDICAL_DATA_KEY` را از `.env` محلی خودتان یا shell بدهید.

### تست HTTP خودکار

در ترمینال دیگر:

```bash
cd /d/YARA/DEVELOPE/backend
npm run qa:consultation-db:api-smoke
```

اگر بکاند روی پورت دیگری است:

```bash
QA_BASE_URL=http://127.0.0.1:3200 npm run qa:consultation-db:api-smoke
```

---

## ۶) وصل کردن APP به بکاند واقعی بهجای Fixture

```bash
cd /d/YARA/DEVELOPE/app
npm ci
node qa/print-lan-ip.mjs
EXPO_PUBLIC_API_BASE_URL=http://<LAN-IP>:3100 npx expo start --go -c
```

نکات:

- برای Android Emulator معمولاً `http://10.0.2.2:3100` works میکند.
- برای گوشی فیزیکی حتماً IP LAN کامپیوتر بکاند را بگذارید، نه `localhost`.
- سرور Fixture پورت ۳۰۹۹ را یا متوقف کنید یا صرفاً به آن وصل نشوید.
- فایل `YARA_APP/.env` همچنان conflict marker دارد؛ به همین دلیل دستور بالا از **shell override** استفاده میکند و به آن فایل متکی نیست.
- ورود با ایمیل سناریو + رمز محلی، یا با شماره تلفن Manifest و OTP Console ممکن است.

### گرفتن توکن بدون چاپ کردن آن

```bash
TOKEN=$(curl -s -X POST http://127.0.0.1:3100/auth/login \
  -H 'content-type: application/json' \
  -d '{"email":"S02-full@yara-consultation-qa.local","password":"YaraConsultationQA!234"}' \
  | node -pe "JSON.parse(require('fs').readFileSync(0,'utf8')).access_token")

curl -s -H "Authorization: Bearer $TOKEN" \
  http://127.0.0.1:3100/consultation-commerce/entitlements
```

هیچ توکنی در خروجی چاپ نمیشود.

---

## ۷) جدول تست دستی ۱۸ سناریو

ایمیل هر سناریو: `<ID>@yara-consultation-qa.local`.  
شناسهها و شمارهها در `qa/out/consultation-commerce-db-seed.json` هستند.

| ID | ورود / اقدام | خروجی درست | نشانهٔ غلط |
|---|---|---|---|
| `S01-empty` | لاگین با `S01-empty@...` | `GET /service-cases` = `total:0`؛ entitlements: `cash=0`, `compensatory=0`, `free_trial=2`, `pro_quota=0`؛ `GET /subscriptions/plans` = `[]` | نمایش پلن فعال، موجودی nonzero، یا Empty State بهجای ۴۰۳ |
| `S02-full` | لاگین با `S02-full@...` | لیست ۱۲ پرونده با هر ۱۲ وضعیت؛ entitlements: `1500000 / 500000 / 1 / 0`؛ پیامها و فایلهای قرنطینهای | وضعیت جاافتاده، موجودی اشتباه، فایل `clean` |
| `S03-pro-active` | لاگین با `S03-pro-active@...` | `pro_quota=8`, `free_trial=0`, `trial_wiped_by_pro=true`؛ `GET /subscriptions/plans` همچنان `[]` | نمایش قیمت/مدت، پلن فعال، یا `ends_at` بهعنوان تصمیم محصول |
| `S04-no-funds` | لاگین با `S04-no-funds@...` | هر چهار مقدار صفر؛ `POST checkout-intents` با هر چهار روش باید رد شود، بدون موفقیت جعلی | دکمهٔ پرداخت فعال یا پیام «پرداخت موفق» |
| `S05-cash-rich` | لاگین با `S05-cash-rich@...` | `GET /consultation-commerce/wallet` = `cash_minor:5000000`؛ `POST cash-top-ups` = ۵۰۳ Fail-Closed | شارژ موفق یا ردیف `gateway_payment` |
| `S06-compensatory` | لاگین با `S06-compensatory@...` | `compensatory_minor=2000000`؛ بدون PSP و بدون برداشت | نمایش «درگاه پیکربندی شد» |
| `S07-terminal` | لاگین با `S07-terminal@...` | پروندهٔ `completed` با ID `33333333-...`؛ فایلها قرنطینهای؛ `viewer-grants` = ۴۰۳ `VIEWER_TTL_NOT_CONFIGURED` | فرم پیام باز، Grant صادرشده، یا `CASE_CLOSED` نشان داده نشود |
| `S08-permission-denied` | لاگین با `stranger@...` سپس `GET /service-cases/<foreign_case_id>` | ۴۰۳ `PERMISSION_DENIED` | فهرست خالی، ۴۰۴، یا نمایش پروندهٔ S02 |
| `S09-server-error` | موقتاً PostgreSQL/بکاند را قطع کنید، سپس درخواست بزنید | ۵۰۰ واقعی + ErrorState و Retry | ۵۰۰ جعلی بهصورت ردیف DB، یا موفقیت کاذب |
| `S10-unauthorized` | Bearer نامعتبر/منقضی بزنید | ۴۰۱؛ refresh تکپرواز و خروج به لاگین | حلقهٔ بینهایت refresh، یا تبدیل ۴۰۱ به Empty State |
| `S11-not-found` | لاگین با `S11-not-found@...`؛ لیست یک draft دارد؛ `GET /service-cases/00000000-0000-4000-8000-000000000404` | ۴۰۴ `CASE_NOT_FOUND` | صفحهٔ خالی یا ۴۰۳ |
| `S12-conflict` | لاگین با `S12-conflict@...`؛ `POST /consultation-commerce/checkout-intents` روی `66666666-...` با Idempotency-Key متفاوت | ۴۰۹ `ORDER_ALREADY_EXISTS_FOR_CASE` | سفارش دوم ساخته شود یا ۲۰۰ |
| `S13-rate-limited` | طبق حد Throttler بکاند، درخواستهای پشتسرهم واقعی | ۴۲۹ + Retry-After | شبیهسازی ۴۲۹ با ردیف DB یا شکست دائمی |
| `S14-undecided` | لاگین با `S14-undecided@...` | اعتبارها صفر؛ پلنها `[]`؛ `GET /service-catalog/pricing|sla|policies` = ۵۰۳ `SLA_POLICY_NOT_CONFIGURED` / `SAFETY_POLICY_NOT_CONFIGURED`؛ `notice_text_fa=null` | عدد SLA، متن حقوقی، یا دکمهٔ خرید |
| `S15-deep-link` | `salamat://consultation/case/11111111-1111-4111-8111-111111111111` | پرونده و ۳ پیام و فایلهای قرنطینهای دیده شوند؛ Grant نمایشگر Fail-Closed | دانلود مستقیم موفق، فایل `clean`، یا Grant صادرشده |
| `S16-case-draft` | لاگین با `S16-case-draft@...` | یک `draft` با ID `22222222-...`؛ `cash_minor=1000000`؛ ویرایش/لغو/ثبت قابل تست | پروندهٔ `submitted` یا سفارش ازپیشساخته |
| `S17-profiles` | لاگین با `S17-profiles@...` | `PRO_NOT_ENTITLED`؛ بنر ۱۹ پیشنیاز بکاند؛ بدون پلن فعال | «اشتراک Pro فعال» یا قیمت ساختگی |
| `S18-plans-invalid` | فقط DB جداگانهٔ `yara_consultation_qa_invalid` | ۳ پلن `active=true` ولی `price_minor=null`, `duration_days=null`، با برچسب `contractViolation=true` | جعل قیمت/مدت، یا اتصال بکاند معمولی به این DB |

---

## ۸) چکهای Fail-Closed که حتماً باید ببینید

| درخواست | نتیجهٔ مورد انتظار | دلیل |
|---|---|---|
| `GET /service-catalog/service-info` | ۵۰۳ `SLA_POLICY_NOT_CONFIGURED` | SLA عددی تصمیم باز است |
| `GET /service-catalog/pricing` | ۵۰۳ `SLA_POLICY_NOT_CONFIGURED` | `publicCatalog()` قبل از pricing نیاز به SLA فعال دارد |
| `GET /service-catalog/sla` | ۵۰۳ `SLA_POLICY_NOT_CONFIGURED` | SLA عددی جعل نشده |
| `GET /service-catalog/policies` | ۵۰۳ `SAFETY_POLICY_NOT_CONFIGURED` | متن حقوقی/اورژانس جعل نشده |
| `POST /consultation-commerce/cash-top-ups` | ۵۰۳ `CALLBACK_VERIFICATION_FAILED` | PSP و امضای Callback باز است |
| `POST /consultation-commerce/medical-files/viewer-grants` | ۴۰۳ `VIEWER_TTL_NOT_CONFIGURED` | TTL نمایشگر باز است |
| `POST /consultation-commerce/checkout-intents` با `serviceTypeKey=doctor` | ۴۰۳ `DOCTOR_SERVICE_NOT_ENABLED` | هزینه/فعالسازی دکتر باز است |
| `POST /subscriptions` | ۵۰۳/۴۰۹ `PRO_PLAN_NOT_SELLABLE` یا `ORDER_NOT_FOUND_OR_NOT_OWNED` | پلن فعال و قیمت تاییدشده وجود ندارد |
| `GET /service-cases/<case>/attachments/<id>` | ۵۰۳ `FILE_POLICY_NOT_CONFIGURED` | Scanner/سیاست فایل باز است |
| `GET .../content?token=...` | ۴۰۳ `INVALID_ATTACHMENT_TOKEN` | هیچ Grantـی ساخته نشده |
| `GET /service-cases/<case>/realtime` | فعلاً ۵۰۰، نه ۲۰۰ | محدودیت شناختهشده بکاند؛ پایینتر توضیح داده شده |

اینها **درست** هستند و نباید برای سبز شدن تستها غیرفعال شوند.

---

## ۹) نتایج دقیقی که در این workspace اجرا شد

روی PostgreSQL 17.11 محلی، بعد از `npm ci`:

| Gate | نتیجه |
|---|---|
| `npm run test:qa-consultation-db-seed` | **۱۵ تست / ۱۵ Pass / ۰ Fail / ۰ Skip** |
| `npm run seed:consultation-commerce -- --bootstrap --reset` | ۷۴ Migration + **۸۱ بررسی DB / ۸۱ Pass / ۰ Fail** |
| `npm run qa:consultation-db:verify` | **۷۶ / ۷۶ Pass** |
| اجرای مجدد Seed بدون `--reset` | **Idempotent؛ ۷۶ / ۷۶ Pass** |
| DB نامعتبر `S18` | **۴ / ۴ Pass** |
| `npm run qa:consultation-db:api-smoke` | **۳۷ Pass / ۰ Fail / ۱ Limitation** |

بررسی RLS:

- مالک کیفپول/پروندهٔ خودش را میبیند.
- `stranger` کیفپول/پروندهٔ `S02` را نمیبیند.
- Actor خالی صفر ردیف مالکمحور میبیند.
- Context سرویس `consultation-commerce-ops` همهٔ ۱۸ کیفپول را میبیند.
- ادمین با permission زنده لاگهای ادمین را میبیند.
- درج کیفپول برای کاربر دیگر تحت Actor `S02` با `42501` رد میشود.
- ۱۹ جدول `consultation_commerce` همچنان `FORCE ROW LEVEL SECURITY` دارند.

---

## ۱۰) محدودیتها و خطاهایی که نباید پنهان شوند

1. **کاتالوگ عمومی بکاند Fail-Closed است.** مقادیر عددی SLA در سند جامع تصمیمگیری شدهاند، ولی متن حقوقی/اورژانس همچنان باز است؛ Seed آن متن را جعل نکرده و `GET /service-catalog/*` تا تأیید حقوقی ۵۰۳ میدهد. این همان «شک بستن» است، نه نقص Seed.
2. **مسیر out-of-scope realtime فعلاً ۵۰۰ میدهد نه ۵۰۱ قراردادی.** لاگ بکاند نشان داد `AuditService.log` یک رشتهٔ hash را بهجای UUID در ستون `correlation_id` مینویسد و PostgreSQL خطای `invalid input syntax for type uuid` میدهد. این یک **محدودیت بکاند** است؛ Seed آن را تعمیر نکرده، چون مأموریت فعلی ساخت Seed DB بود. مسیر همچنان بهصورت ۲۰۰ سرو نمیشود.
3. **Schedulerهای پسزمینه بکاند خطاهای ۵۰۳ مربوط به policyهای باز میدهند** (`POLICY_NOT_EFFECTIVE`, `NOTIFICATION_TEMPLATE_NOT_APPROVED`, `ASSIGNMENT_POLICY_NOT_CONFIGURED`). اعلانهای چرخه مشاوره بهجای Outbox، در جدول `consultation_lifecycle.lifecycle_notices` با وضعیت `pending_template_approval` ذخیره میشوند تا اعلان ارسالشده جعل نشود و خطای تاریخ Outbox تکرار نشود.
4. **`S03` یک Sentinel محلی است**: `user_subscriptions.ends_at` برابر `2099-12-31` فقط برای اینکه `remainingQuota()` عدد ۸ بدهد. `plan_snapshot` صریحاً `qa_only=true`, `price_minor=null`, `duration_days=null`, `owner_decision_pending=true` دارد. این **مدت اشتراک محصول نیست** و نباید به Staging/Production منتقل شود.
5. **PostgreSQL superuser بهطور پیشفرض RLS را bypass میکند.** بکاند در این تست با `postgres` اجرا شد؛ لذا ایزولیشن DB با نقش جداگانهٔ `NOLOGIN NOBYPASSRLS` و `SET LOCAL ROLE` اثبات شد، نه با superuser. اگر بکاند را با کاربر `NOBYPASSRLS` اجرا کنید، برخی endpointهای Commerce چون مستقیماً `RlsContextService.withActor` صدا نمیزنند، ممکن است Fail-Closed کنند؛ این هم محدودیت بکاند است و نباید با غیرفعال کردن RLS دور زده شود.
6. **`DB_SYNCHRONIZE=false` هنگام استارت بکاند الزامی است.** در یکی از تستها مقدار `true` لاگ شد؛ DB دوباره `--bootstrap --reset` شد و مقایسهٔ `information_schema.columns` با DB فقط Migrationخورده تفاوتی نشان نداد، ولی دستور نهایی راهنما حتماً `false` دارد.
7. **`MEDICAL_DATA_KEY` باید بین Seed و بکاند یکسان باشد.** در غیراینصورت پیامها decrypt نمیشوند. مقدار آن هرگز چاپ یا ذخیره نشد.
8. **هیچ ادعای Production Ready / Fully Secure / بدون باگ نمیشود.** PSP، Scanner، مانیتورینگ، تأیید حقوقی، E2E Production و Backup Restore همچنان بازاند.
9. **هیچ Commit / Push / Merge / Deploy انجام نشد.** تغییرات در Working Tree باقیاند؛ برای Push نیاز به دستور صریح جدید شماست.
10. **`YARA_PANEL` همچنان توسعه داده نشده** و این Seed صرفاً بکاند + اپ است.

---

## ۱۱) Cleanup

پاک کردن DB صادق:

```bash
npm run seed:consultation-commerce -- --cleanup --yes
```

پاک کردن هر دو DB صادق و نامعتبر:

```bash
npm run seed:consultation-commerce -- --cleanup-all --yes
```

این دستور `DROP DATABASE ... WITH (FORCE)` انجام میدهد و فقط روی نامهای مجاز `yara_consultation_qa*` اثر میگذارد. بدون `--yes` اجرا نمیشود.

---

## ۱۲) عیبیابی سریع

| خطا | علت | راهحل |
|---|---|---|
| `REFUSING non-loopback host` | هاست غیرلوکال | `QA_DB_HOST=127.0.0.1` |
| `REFUSING unsafe DB name` | نام DB خارج از پیشوند | `QA_DB_NAME=yara_consultation_qa` |
| `MEDICAL_DATA_KEY must be a 64-hex-char local key` | کلید `.env` نامعتبر یا موجود نیست | از `.env` بکاند ست کنید؛ مقدار چاپ نمیشود |
| `migration:run failed` | پورت/پسورد/نام DB اشتباه | `QA_DB_PORT`, `QA_DB_PASSWORD`, `QA_DB_NAME` |
| `password authentication failed` | پسورد PostgreSQL | `QA_DB_PASSWORD` را اصلاح کنید |
| `S18 needs --i-understand...` | فلگ امنیتی جاافتاده | فلگ را اضافه کنید |
| `Cleanup requires --yes` | محافظت در برابر DROP تصادفی | `--yes` اضافه کنید |
| اپ همچنان به ۳۰۹۹ وصل است | Fixture قدیمی | `EXPO_PUBLIC_API_BASE_URL` را به پورت ۳۱۰۰ بدهید |
| کاتالوگ ۵۰۳ میدهد | SLA/متون حقوقی باز | مورد انتظار است؛ section ۸ |
| پیامها خالی/Decrypt نمیشوند | `MEDICAL_DATA_KEY` متفاوت | بکاند و Seed را با همان `.env` اجرا کنید |
| لاگ Scheduler خطا دارد | policyها/قالب اعلان باز | مورد انتظار است؛ جعل نکنید |

---

## ۱۳) خلاصهٔ نهایی برای تصمیمگیری

- درخواست شما («Seed برای دیتابیس بساز») **انجام شد** و دیگر پاسخ «هیچ Seed DB نداریم» معتبر نیست.
- Seed جدید، واقعی، Idempotent، محلی، امن از نظر عدم جعل تصمیمات مالک، و قابل Verify است.
- ۱۸ سناریو پوشش داده شدهاند؛ خطاهای Transportـی بهعنوان ردیف DB جعل نشدهاند و روش تولید واقعیشان نوشته شده است.
- تست خودکار DB و HTTP روی بکاند واقعی اجرا شد؛ تنها یک Limitation بکاند (۵۰۰ بهجای ۵۰۱ در realtime) صادقانه گزارش شد.
- هیچ Pushـای انجام نشد. اگر میخواهید این تغییرات Commit/Push شوند، دستور صریح بدهید.
