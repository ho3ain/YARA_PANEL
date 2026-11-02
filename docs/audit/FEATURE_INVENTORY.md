# موجودی قابلیت‌ها (Feature Inventory) — یارا

مبنای وضعیت‌ها: تعریف‌های استاندارد بخش ۵ دستورالعمل ممیزی. «پیاده‌سازی هست» به‌تنهایی `VERIFIED COMPLETE` محسوب نشده است. در این ممیزی به‌جز FEAT-034 هیچ جریان زنده‌ای اجرا نشد؛ بنابراین وضعیت غالب عمداً `IMPLEMENTED — NOT FULLY VERIFIED` است.

اختصارات: **FE** فرانت‌اند · **BE** بک‌اند · **DB** دیتابیس · **INT** یکپارچگی · **T** تست · ✔ پیاده‌سازی مشهود · ◐ ناقص · ✖ ناموجود/خراب · ؟ نامشخص · — نامرتبط

## جدول کلی و ماتریس لایه‌ای

| ID | قابلیت | دامنه | FE | BE | DB | INT | مجوز | تست | وضعیت نهایی | اولویت لانچ |
|---|---|---|---|---|---|---|---|---|---|---|
| FEAT-001 | ثبت‌نام و ورود با رمز عبور | هویت | ✔ | ✔ | ✔ | ◐ | ✔ | EXISTS | IMPLEMENTED — NOT FULLY VERIFIED | P1 |
| FEAT-002 | ورود با OTP پیامکی | هویت | ✔ | ◐ | ✔ | ✖ | ✔ | EXISTS | PARTIALLY IMPLEMENTED | P0 (تصمیم) |
| FEAT-003 | بازیابی/تغییر رمز عبور | هویت | ✔ | ✔ | ✔ | ◐ | ✔ | EXISTS | IMPLEMENTED — NOT FULLY VERIFIED | P1 |
| FEAT-004 | قفل PIN و امنیت حساب (اپ) | هویت | ✔ | — | — | — | — | EXISTS | IMPLEMENTED — NOT FULLY VERIFIED | P2 |
| FEAT-005 | پروفایل بیمار/مراقب | بیمار | ✔ | ✔ | ✔ | ◐ | ✔ | EXISTS | IMPLEMENTED — NOT FULLY VERIFIED | P1 |
| FEAT-006 | اتصال شبکهٔ مراقبت | بیمار | ✔ | ✔ | ✔ | ◐ | ✔ | EXISTS | IMPLEMENTED — NOT FULLY VERIFIED | P1 |
| FEAT-007 | رضایت‌ها و دادهٔ حساب (خروجی/دستگاه) | بیمار | ✔ | ✔ | ✔ | ◐ | ✔ | EXISTS | IMPLEMENTED — NOT FULLY VERIFIED | P2 |
| FEAT-008 | پلن دارویی و کاتالوگ دارو | درمان | ✔ | ✔ | ✔ | ◐ | ✔ | EXISTS | IMPLEMENTED — NOT FULLY VERIFIED | P1 |
| FEAT-009 | یادآور «امروز» و ثبت مصرف | درمان | ✔ | ✔ | ✔ | ◐ | ✔ | EXISTS | IMPLEMENTED — NOT FULLY VERIFIED | P1 |
| FEAT-010 | موجودی دارو و درخواست شارژ بیمار | درمان | ✔ | ✔ | ✔ | ◐ | ✔ | EXISTS | IMPLEMENTED — NOT FULLY VERIFIED | P1 |
| FEAT-011 | پلن و ثبت علائم | درمان | ✔ | ✔ | ✔ | ◐ | ✔ | EXISTS | IMPLEMENTED — NOT FULLY VERIFIED | P1 |
| FEAT-012 | اندازه‌گیری‌ها و هشدار آستانه | درمان | ✔ | ◐ | ✔ | ◐ | ✔ | EXISTS | PARTIALLY IMPLEMENTED | P1 |
| FEAT-013 | فعالیت‌ها و روتین | درمان | ✔ | ✔ | ✔ | ◐ | ✔ | EXISTS | IMPLEMENTED — NOT FULLY VERIFIED | P2 |
| FEAT-014 | پیشرفت درمان، PDF و اشتراک‌گذاری | درمان | ✔ | ✔ | ✔ | ◐ | ✔ | EXISTS | IMPLEMENTED — NOT FULLY VERIFIED | P1 |
| FEAT-015 | اعلان‌ها (لوکال/پوش) و ترجیحات | درمان | ◐ | ✔ | ✔ | ؟ | ✔ | EXISTS | PARTIALLY IMPLEMENTED | P0 (راستی‌آزمایی) |
| FEAT-016 | اتصال سلامت (دادهٔ پوشیدنی) | درمان | ✔ | ✔ | ✔ | ؟ | ✔ | EXISTS | IMPLEMENTED — NOT FULLY VERIFIED | P2 |
| FEAT-017 | نسخه‌نویسی و نسخهٔ بیمار | داروخانه | ✔ | ✔ | ✔ | ◐ | ✔ | EXISTS | IMPLEMENTED — NOT FULLY VERIFIED | P1 |
| FEAT-018 | شارژ نسخه سمت داروخانه | داروخانه | ✔ | ✔ | ✔ | ◐ | ✔ | EXISTS | IMPLEMENTED — NOT FULLY VERIFIED | P1 |
| FEAT-019 | قالب نسخه و داروهای منتخب | داروخانه | ✔ | ✔ | ✔ | ◐ | ✔ | EXISTS | IMPLEMENTED — NOT FULLY VERIFIED | P2 |
| FEAT-020 | مدیریت داروخانه (شعبه/پرسنل/مشتری/اتصال) | داروخانه | ✔ | ✔ | ✔ | ◐ | ✔ | EXISTS | IMPLEMENTED — NOT FULLY VERIFIED | P1 |
| FEAT-021 | تداخلات دارویی | داروخانه | ✔ | ✔ | ؟ | ◐ | ✔ | EXISTS | IMPLEMENTED — NOT FULLY VERIFIED | P2 |
| FEAT-022 | بیماران و پیام‌های پزشک | پزشک | ✔ | ✔ | ✔ | ◐ | ✔ | EXISTS | IMPLEMENTED — NOT FULLY VERIFIED | P2 |
| FEAT-023 | مدیریت کاربران (ادمین) | مدیریت | ✔ | ✔ | ✔ | ◐ | ✔ | EXISTS | IMPLEMENTED — NOT FULLY VERIFIED | P1 |
| FEAT-024 | تأییدات ادمین (verifications) | مدیریت | ✔ | ✔ | ✔ | ◐ | ✔ | EXISTS | IMPLEMENTED — NOT FULLY VERIFIED | P2 |
| FEAT-025 | سازمان‌ها و اعضا | مدیریت | ✔ | ✔ | ✔ | ◐ | ✔ | EXISTS | IMPLEMENTED — NOT FULLY VERIFIED | P2 |
| FEAT-026 | تحلیل و نمای کلی ادمین | مدیریت | ✔ | ✔ | ✔ | ◐ | ✔ | EXISTS | IMPLEMENTED — NOT FULLY VERIFIED | P2 |
| FEAT-027 | محتوای آموزشی (مدیریت + نمایش در اپ) | محتوا | ✔ | ✔ | ✔ | ◐ | ✔ | EXISTS | IMPLEMENTED — NOT FULLY VERIFIED | P2 |
| FEAT-028 | تیکت پشتیبانی | پشتیبانی | ✔ | ✔ | ✔ | ◐ | ✔ | EXISTS | IMPLEMENTED — NOT FULLY VERIFIED | P1 |
| FEAT-029 | گفت‌وگو/پیام‌رسانی | ارتباط | ◐ | ✔ | ✔ | ؟ | ✔ | EXISTS | PARTIALLY IMPLEMENTED | P2 |
| FEAT-030 | اشتراک Pro | تجاری | ✔ | ✖ | ✖ | ✖ | — | EXISTS | FRONTEND ONLY | P3 |
| FEAT-031 | وب‌سایت بازاریابی و بلاگ | وب‌سایت | ◐ | — | — | — | — | NO RELEVANT TEST FOUND | PARTIALLY IMPLEMENTED | P0 (محتوا/لینک) |
| FEAT-032 | فرم‌های تماس/همکاری وب‌سایت | وب‌سایت | ◐ | ✖ | — | ✖ | — | NO RELEVANT TEST FOUND | MOCK / DEMO | P0 (تصمیم) |
| FEAT-033 | قرارداد API و OpenAPI | پلتفرم | — | ✔ | — | ◐ | — | EXISTS | IMPLEMENTED — NOT FULLY VERIFIED | P1 |
| FEAT-034 | انتخاب تاریخ جلالی (اپ) | درمان | ✔ | — | — | ✔ | — | PASS (اجرا شده) | VERIFIED COMPLETE* | — |

\* دامنهٔ تأیید FEAT-034 رفتار کامپوننت است (مقدار/تأیید/لغو/مناطق زمانی)؛ رندر پیکسلی روی دستگاه فیزیکی — مثل کل اپ — `NOT VERIFIED` است.

دلیل علامت ◐ در ستون INT تقریباً همهٔ ردیف‌ها یکسان است: مسیر کد از UI تا دیتابیس به‌صورت ایستا کامل ردگیری شد، اما در این ممیزی سرور زنده‌ای اجرا نشد. آخرین شواهد زنده، ممیزی داخلی ۲۰۲۶-۰۹-۱۶ روی HEADهای قدیمی‌تر است (`YARA_BACKEND/docs/release/RELEASE-AUDIT-REPORT.md`).

## جزئیات هر قابلیت

### FEAT-001 — ثبت‌نام و ورود با رمز عبور
- **سفر کاربر:** ثبت‌نام بیمار/داروساز ← ورود ← سشن JWT + رفرش ← `GET /auth/me`.
- **شواهد:** `YARA_BACKEND/src/modules/auth/auth.controller.ts:73,79,85,108,120`؛ اپ: `src/features/auth/screens/{LoginScreen,RegisterScreen}.tsx` و `src/lib/api/endpoints/auth.ts`؛ پنل: `src/pages/Login`، `src/api/authApi.js`، رفرش خودکار `src/api/client.js:114`.
- **شکاف:** رفتار زنده در این ممیزی اجرا نشد؛ سشن پنل روی staging واقعی هرگز در اسناد تأیید نشده. **اقدام بعدی:** TASK-007. **اطمینان:** متوسط.

### FEAT-002 — ورود با OTP پیامکی
- **واقعیت فعلی:** `POST /auth/phone/request-otp` کد را تولید و هش‌شده ذخیره می‌کند، ولی هیچ آداپتر ارسالی وجود ندارد؛ `isSmsProviderConfigured()` تا وقتی ارائه‌دهنده واقعی نباشد false است (`auth.service.ts:277`) و پاسخ API صادقانه عدم تحویل را می‌گوید. بای‌پس توسعه با کد ثابت فقط خارج از production و با `AUTH_DEV_BYPASS=true` (`auth.service.ts:123`).
- **اثر:** در محیط واقعی بیمار هرگز پیامک نمی‌گیرد؛ دفتر داخلی هم باز است: `RR-01` (`RELEASE-BUG-LEDGER.md:271`).
- **اقدام بعدی:** TASK-001 (وصل ارائه‌دهنده یا حذف از دامنهٔ لانچ). **اطمینان:** بالا (شاهد مستقیم کد + سند داخلی).

### FEAT-003 — بازیابی/تغییر رمز عبور
- **شواهد:** `POST /auth/password/change|reset` (`account-password.controller.ts:42,58`)؛ اپ `ForgotPasswordScreen.tsx`؛ پنل `/reset-password` و `/account/password`.
- **شکاف:** کانال تحویل لینک/کد بازیابی (ایمیل/پیامک) در این ممیزی اثبات نشد — با توجه به نبود SMTP/SMS مستند، `UNKNOWN`. **اقدام بعدی:** TASK-001/TASK-007. **اطمینان:** متوسط رو به پایین.

### FEAT-004 — قفل PIN و امنیت حساب (اپ)
- **شواهد:** `src/features/auth/screens/PinScreen.tsx`، `src/app/state/pinStore.ts`، `src/lib/settings/pinCrypto.ts`، موجودیت تنظیمات امنیتی بک‌اند `user-security-settings.entity.ts`.
- **شکاف:** رفتار روی دستگاه و چرخهٔ فراموشی PIN تأیید نشده. **اطمینان:** متوسط.

### FEAT-005 — پروفایل بیمار/مراقب
- **شواهد:** اپ `src/features/account/screens/CreatePatientProfileScreen.tsx` و `CreateCaregiverProfileScreen.tsx`؛ ماژول `userProfile` بک‌اند؛ پنل `src/pages/UserProfile` و `userProfileApi.js`.
- **شکاف:** E2E زنده اجرا نشد. **اطمینان:** متوسط.

### FEAT-006 — اتصال شبکهٔ مراقبت
- **شواهد:** `src/modules/connection` (کنترلرهای `connections` و `connection-requests` + موجودیت audit)؛ اپ `src/features/connection` (شامل `ConnectionCodeScreen`) و `CareNetworkStackNavigator`.
- **شکاف:** جدول `connections` در seed خالی گزارش شده (`RR-02`) — یعنی جریان ساخت اتصال باید دستی تست شود. **اطمینان:** متوسط.

### FEAT-007 — رضایت‌ها و دادهٔ حساب
- **شواهد:** `@Controller('account/consents')`، `@Controller('account')` در account-data (شامل `data-export-job.entity` و ثبت دستگاه `auth/device`).
- **شکاف:** تحویل فایل خروجی و حذف حساب به‌صورت زنده بررسی نشد. **اطمینان:** متوسط رو به پایین.

### FEAT-008 — پلن دارویی و کاتالوگ
- **شواهد:** کنترلرهای `medication/my`، `medication/my/plans`، `medication/catalog`؛ اپ ویزارد دارو (`medicationWizardStore`)؛ پنل `src/components/medications` و `medicationApi.js`.
- **شکاف:** کامل‌بودن دادهٔ کاتالوگ دارو در تولید `UNKNOWN`. **اطمینان:** متوسط.

### FEAT-009 — یادآور «امروز» و ثبت مصرف
- **شواهد:** `@Controller('reminders')` + `reminderScheduler.service.ts`، صف و `deadLetterQueue.service.ts`؛ اپ `TodayStackNavigator` و فیچر reminder با هوک‌های occurrence.
- **شکاف:** رفتار زمان‌بندی در بار واقعی و روی دستگاه تأیید نشده (وابسته به FEAT-015). **اطمینان:** متوسط.

### FEAT-010 — موجودی و شارژ بیمار
- **شواهد:** `medication/my/inventory`، `medication/my/refill-requests`، `medicationRefill.scheduler.ts`؛ پنل `src/pages/Refill`.
- **شکاف:** `refill_requests` در seed خالی (`RR-02`). **اطمینان:** متوسط.

### FEAT-011 — علائم
- **شواهد:** ماژول `symptom` بک‌اند؛ اپ `src/lib/api/endpoints/symptom.ts`؛ سابقهٔ اصلاح قرارداد واقعی (`79f8b81`: آیتم‌ها باید `{symptom_id}` باشند) نشان می‌دهد قرارداد زمانی ناسازگار بوده و اصلاح شده است.
- **شکاف:** رگرسیون زندهٔ امروز اجرا نشد. **اطمینان:** متوسط.

### FEAT-012 — اندازه‌گیری‌ها و هشدار
- **شواهد:** چهار کنترلر `measurement/*` + موجودیت‌های کامل در `src/entities/measurement`؛ اپ `MeasurementConfigurationScreen`.
- **شکاف تأییدشده:** منطق آستانهٔ هشدار TODO است (`measurementAlert.service.ts:31`) ⇒ بخش هشدار `NOT IMPLEMENTED`. **اقدام:** TASK-010. **اطمینان:** بالا برای شکاف، متوسط برای بقیه.

### FEAT-013 — فعالیت و روتین
- **شواهد:** کنترلرهای `activities/{catalog,plans,logs,analytics}` و ماژول `routine`. **شکاف:** E2E اجرا نشد. **اطمینان:** متوسط.

### FEAT-014 — پیشرفت، PDF و اشتراک‌گذاری
- **شواهد:** `@Controller('progress')` و `progress/share-view`؛ موجودیت‌های share-code و pdf-export-job؛ اپ `ProgressExportPdfScreen`/`ProgressOnlineViewScreen` و تست قرارداد `progress.contract.test.ts`. رندر فارسی PDF و Tagged بودن در سوابق ۲۰۲۶-۱۰-۲۰ با Poppler اثبات شده؛ اعتبارسنجی رسمی PDF/UA و screen-reader زنده انجام نشده (خود اسناد تصریح کرده‌اند).
- **اطمینان:** متوسط رو به بالا برای رندر، متوسط برای جریان اشتراک.

### FEAT-015 — اعلان‌ها
- **شواهد:** بک‌اند `notifications` + `notifications/preferences` + کرون (`notificationCron.service.ts`)؛ اپ `src/features/notifications` و پایپ‌لاین `src/lib/settings/notificationPipeline.test.ts`.
- **شکاف حیاتی:** در Expo Go غیرفعال (`TEMP_DISABLED_NOTIFICATIONS.md`) و هیچ مدرک تست روی دستگاه/Development Build در ریپو نیست؛ ارائه‌دهندهٔ پوش (FCM/APNs) در اسناد دیده نشد ⇒ تحویل واقعی `NOT VERIFIED`. **اقدام:** TASK-002. **اطمینان:** بالا برای «اثبات‌نشده بودن».

### FEAT-016 — اتصال سلامت
- **شواهد:** `@Controller('health')`، موجودیت‌های connector/observation؛ اپ `src/lib/settings/healthAdapter.ts` (+ تست).
- **شکاف:** همگام‌سازی واقعی با HealthKit/Health Connect روی دستگاه `NOT VERIFIED`. **اطمینان:** پایین تا متوسط.

### FEAT-017 — نسخه‌نویسی
- **شواهد:** `pharmacist/prescriptions`، `patient/prescriptions`، `pharmacy/prescription`؛ پنل `PrescriptionCreate`/`Prescriptions` + `prescriptionApi.js`؛ موجودیت‌های prescription/item.
- **شکاف:** E2E و چاپ/خروجی نسخه زنده بررسی نشد. **اطمینان:** متوسط.

### FEAT-018 — شارژ نسخه (داروخانه)
- **شواهد:** `pharmacist/refills` و مایگریشن `RefillLifecycle`؛ پنل `refillApi.js`. **شکاف:** seed خالی؛ چرخهٔ عمر کامل دستی تست نشده در این ممیزی. **اطمینان:** متوسط.

### FEAT-019 — قالب و داروهای منتخب
- **شواهد:** `pharmacist/prescription-templates`، `pharmacist/favorite-medications`؛ پنل `PrescriptionTemplates`. **اطمینان:** متوسط.

### FEAT-020 — مدیریت داروخانه
- **شواهد:** ۸ کنترلر `pharmacy/*` (شعبه، پرسنل، مشتری، داشبورد، اتصالات)؛ پنل `PharmacyProfile`/`PharmacyStaff`/`PharmacyConnections`. **اطمینان:** متوسط.

### FEAT-021 — تداخلات دارویی
- **شواهد:** `medication/my/interactions` و `pharmacy/medication-interactions`.
- **شکاف:** منبع و کامل‌بودن دادهٔ تداخل `UNKNOWN` — برای قابلیتی با بار بالینی، پیش از اتکا باید منبع داده مستند شود. **اقدام:** TASK-016. **اطمینان:** پایین.

### FEAT-022 — پزشک: بیماران و پیام
- **شواهد:** `@Controller('doctor/patients')`؛ پنل روت‌های `/doctor`، `/doctor/patients/:id`، `/doctor/messages` (از `src/router/index.jsx:298`). **اطمینان:** متوسط.

### FEAT-023 تا FEAT-026 — مدیریت سیستم
- **شواهد:** `admin/users` (+ جزئیات کاربر)، `admin/verifications`، `admin/organizations`، ماژول‌های `admin-analytics`/`admin-overview`؛ پنل روت‌های `/admin/*` شامل analytics و audit؛ مجوزهای اختصاصی در مایگریشن‌ها (`AdminOverviewPermission` و امثال آن).
- **شکاف مشترک:** هیچ‌کدام با سشن زندهٔ ادمین در این ممیزی اجرا نشدند. **اطمینان:** متوسط.

### FEAT-027 — محتوا
- **شواهد:** `@Controller('content/admin')` + ۱۲ موجودیت محتوا و اسکجولر انتشار؛ پنل روت‌های `/admin/content*`؛ اپ `src/features/content` با تست قرارداد.
- **شکاف:** `content_articles` در seed خالی (`RR-02`) — محتوای واقعی انتشار باید تولید/تأیید شود. **اطمینان:** متوسط.

### FEAT-028 — پشتیبانی
- **شواهد:** `support/tickets`، `support/categories`، `admin/support`؛ اپ فیچر support (ساخت/جزئیات تیکت، FAQ)؛ پنل `/support/*` و `/admin/support`. سابقهٔ اصلاح ایزولیشن تیکت در دفتر باگ (RV-H5) نشان می‌دهد کنترل دسترسی سطح شیء زمانی تست و اصلاح شده است.
- **اطمینان:** متوسط.

### FEAT-029 — گفت‌وگو
- **شواهد:** `@Controller('communication')`، موجودیت‌های chat در `src/entities/communication`، پنل پیام پزشک.
- **شکاف:** سمت اپ بیمار برای چت در این ممیزی به‌طور قطعی ردگیری نشد ⇒ `PARTIALLY IMPLEMENTED` با سلول نامشخص. **اقدام:** TASK-017 (کشف/تکمیل یا حذف از دامنه). **اطمینان:** پایین.

### FEAT-030 — Pro
- **شواهد:** `src/features/pro` کامل در اپ؛ اما `useProEntitlement.ts:6` تصریح می‌کند هیچ‌چیز در استور نوشته نمی‌شود و `isConfigured` همیشه false است؛ هیچ SDK پرداخت یا اندپوینت اشتراک یافت نشد.
- **نتیجه:** `FRONTEND ONLY`. **اقدام:** TASK-014. **اطمینان:** بالا.

### FEAT-031 — وب‌سایت بازاریابی و بلاگ
- **شواهد:** ۱۰ صفحه (`index/about/audience/partnership/privacy/terms` + بلاگ)؛ بیلد Vite؛ شواهد تصویری دسکتاپ/موبایل در `docs/design-system/evidence`.
- **شکاف‌های تأییدشده:** ۱۲۳ لینک `href="#"` شامل «دانلود اپلیکیشن» و فروشگاه‌ها و شبکه‌های اجتماعی در همهٔ صفحات (نمونه: `privacy.html:31,112,149`)؛ صفر لینک خارجی واقعی؛ نبود فاوآیکون (حتی در صفحات خطای ۴۰۴ مرورگر در QA قبلی ثبت شده)، OG/canonical/sitemap/robots/آنالیتیکس.
- **اقدام:** TASK-004/TASK-015. **اطمینان:** بالا.

### FEAT-032 — فرم‌های وب‌سایت
- **شواهد:** `about.html:150` (`about-form`) و `partnership.html:160` (`partner-form-el`) بدون `action`؛ در `js/` هیچ `fetch`/XHRای نیست؛ اسناد خود پروژه آن‌ها را «نسخهٔ نمایشی» می‌نامند چون بک‌اند اندپوینت تماس/همکاری ندارد (چک‌لیست پذیرش، بخش C).
- **نتیجه:** `MOCK / DEMO`. **اقدام:** TASK-004. **اطمینان:** بالا.

### FEAT-033 — قرارداد API / OpenAPI
- **شواهد:** `openapi/openapi-v1.yaml` (۲۹۱ مسیر) + baseline + اسکریپت‌های lint/validate-paths/diff و CI (`.github/workflows/contract-lint.yml`)؛ Swagger زنده در `/api/docs` (`main.ts`). در برابر ۳۵۴ متد HTTP کنترلرها؛ شمارش عملیات از روی `operationId` (۱۳۷) معیار کامل نیست ⇒ پوشش کامل سند نسبت به کد `NOT VERIFIED`.
- **اقدام:** TASK-011. **اطمینان:** متوسط.

### FEAT-034 — انتخاب تاریخ جلالی (اپ)
- **شواهد اجرایی امروز:** تست‌های adapter/wrapper/کتابخانهٔ واقعی در ۹ منطقهٔ زمانی (۳۷/۳۷ در هرکدام)، Jest کامل اپ ۱۳۰/۱۱۵۲، typecheck و خروجی‌های Expo وب/اندروید روی `0ebcafc`. باگ +۱ روز کتابخانه در timezoneهای غیر UTC پیدا، اصلاح (`datepickerPolyfillRepair.ts`) و با mutation check اثبات شد.
- **شکاف باقی‌مانده:** رندر روی دستگاه فیزیکی دیده نشده است. **اطمینان:** بالا برای منطق و مقدار خروجی.
