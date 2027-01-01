# راهنمای فضای کاری پزشک در پنل Yara

## ۱. هدف و منبع این راهنما

این سند رفتار **کد جاری شاخهٔ `YARA_PANEL` و قراردادهای Backend مرتبط** را توضیح می‌دهد؛ نه یک نقشهٔ خیالی از قابلیت‌ها. داده‌های هویتی، پروفایل، بیماران، گفتگوها و نوبت‌ها از API واقعی خوانده می‌شوند و guardهای React فقط برای هدایت کاربر هستند؛ مجوز نهایی هر درخواست همچنان در Backend بررسی می‌شود.

## ۲. ورود و نقش‌های مجاز

پنل وب از مسیرهای اختصاصی زیر استفاده می‌کند:

| عملیات | مسیر | رفتار |
|---|---|---|
| ورود | `POST /auth/panel/login` | رمز و نقش جاری کاربر در DB بررسی می‌شود؛ پیش از صدور توکن و ساخت نشست |
| تمدید نشست | `POST /auth/panel/refresh` | نقش جاری DB پیش از rotation دوباره بررسی می‌شود |
| هویت پنل | `GET /auth/panel/me` | identity، permissions و workspaces زنده از سرور |

مسیرهای موبایل `POST /auth/login`، `POST /auth/refresh` و `GET /auth/me` قرارداد جداگانه و بدون تغییر باقی می‌مانند. نقش‌های `patient` و `caregiver` workspace پنل ندارند و با کد پایدار `AUTH.PANEL_ROLE_NOT_ALLOWED` رد می‌شوند. نقش‌های `admin`، `super_admin`، `support`، `pharmacist` و `doctor` بر اساس نقشهٔ سرور workspace می‌گیرند؛ `super_admin` هر چهار workspace را دارد.

توکن‌ها در `localStorage` پنل نگهداری می‌شوند. refresh به‌صورت single-flight انجام و درخواست اصلی فقط یک‌بار retry می‌شود. خطای ۴۰۳ نقش پنل، refresh loop نمی‌سازد و پیام فارسی اختصاصی نشان می‌دهد.

## ۳. ماتریس مسیر، گارد، API و تست

| مسیر React | component | گارد UX | منبع API اصلی | فایل تست |
|---|---|---|---|---|
| `/doctor` | `DoctorDashboardPage` | نقش پزشک | `GET /doctor/profile/me` | `DoctorDashboardPage.test.jsx` |
| `/doctor/calendar` | `DoctorCalendarPage` | نقش پزشک | booking: bookingهای ارائه‌دهنده، خدمات، محل‌ها و اسلات‌ها | `DoctorCalendarPage.test.jsx` |
| `/doctor/schedule` | `DoctorScheduleEditorPage` | نقش پزشک | booking: شیفت، اسلات، استثنا، پرسنل، waitlist و تخفیف | `DoctorScheduleEditorPage.test.jsx` |
| `/doctor/messages` | `DoctorMessagesPage` | نقش + `doctor.conversation.read` | `GET /support/tickets` با `type=doctor_patient` و بیماران متصل | `DoctorMessagesPage.test.jsx` |
| `/doctor/messages/:conversationId` | `DoctorThreadPage` | نقش + `doctor.conversation.read` | `GET/POST /support/tickets/{ticket_id}/messages` | `DoctorThreadPage.test.jsx` |
| `/doctor/patients` | `DoctorPatientsPage` | نقش + `doctor.patients.view` | `GET /doctor/patients?page=1&limit=20` | `DoctorPatientsPage.test.jsx` |
| `/doctor/patients/:id` | `DoctorPatientOverviewPage` | نقش + `doctor.patients.view` | `GET /doctor/patients/{patientId}/overview` | `DoctorPatientOverviewPage.test.jsx` |
| `/doctor/profile` | `DoctorProfilePage` | نقش پزشک در UX؛ `doctor.profile.manage` در Backend | `GET/PATCH /doctor/profile/me` | `DoctorProfilePage.test.jsx` |
| `/doctor/provider-onboarding` | `ProviderOnboardingPage` | نقش پزشک | `/provider-registration/me` | `ProviderOnboardingPage.test.jsx` |
| `/doctor/public-profile` | `ProviderPublicProfilePage` | نقش + `provider.public_profile.manage` | `/professionals/me` و media | `ProviderPublicProfilePage.test.jsx` |
| `/doctor/clinical-review` | `ClinicalIntakeReviewPage` | نقش + `intake.clinical.review` | `/clinical-review/intake/*` | `ClinicalIntakeReviewPage.test.jsx` |
| `/doctor/matching-workspace` | `ProviderMatchingWorkspacePage` | نقش + `provider.matching.work` | `/matching/*` | `ProviderMatchingWorkspacePage.test.jsx` |

ماتریس ساختاری این bindings را در `src/__repoChecks__/doctorRoutes.test.js` ثابت می‌کند: مسیر، component، permission و وجود فایل تست. همچنین `src/api/__tests__/apiContract.test.js` مسیر و method هر endpoint ثبت‌شده را با OpenAPI مقایسه می‌کند.

## ۴. راهنمای صفحه‌ها

### ۴.۱ داشبورد پزشک

- ایمیل کاربر از session تأییدشده نمایش داده می‌شود.
- نام، شماره پروانه و وضعیت تأیید از `GET /doctor/profile/me` می‌آیند.
- لینک‌های پروفایل، بیماران و گفتگوها مسیرهای واقعی همان route table هستند.
- هیچ KPI، شمارنده یا «آخرین فعالیت» ساختگی ساخته نمی‌شود. اگر پروفایل خطا دهد، پیام خطا و امکان تلاش دوباره نشان داده می‌شود.

### ۴.۲ پروفایل پزشک

- `GET /doctor/profile/me` پروفایل actor جاری را می‌خواند؛ شناسهٔ پزشک از client ارسال نمی‌شود.
- ویرایش فقط `first_name`، `last_name` و `license_number` را می‌پذیرد.
- `verification_status`، `verified_at` و `verified_note` فقط-خواندنی هستند و در payload ذخیرهٔ پروفایل فرستاده نمی‌شوند.
- خطای 404 یعنی پروفایل هنوز ساخته نشده است؛ فرم تکمیل اولیه نشان داده می‌شود.
- editor عمومی حرفه‌ای جدا از وضعیت تأیید هویتی است و آن را تأیید نمی‌کند.

### ۴.۳ بیماران من

- لیست فقط بیمارانی است که connection فعال پزشک جاری با آن‌ها ثبت شده باشد.
- صفحه‌بندی سرور است (`page` و `limit=20`)؛ فیلتر یا جست‌وجوی خیالی روی صفحهٔ ناقص انجام نمی‌شود.
- ستون‌ها فقط identity، تاریخ شروع ارتباط و permissions ثبت‌شدهٔ ارتباط هستند.
- overview یک projection حداقلی از identity، relationship و مجموع medication plans است؛ measurements، symptoms و یادداشت‌های بالینی در این صفحه ساخته نمی‌شوند.
- پاسخ 403 برای بیمار متصل نبودن یا لغو ارتباط، با پیام یکسان و غیرافشاگرانه نمایش داده می‌شود.

### ۴.۴ گفتگوها و پیام‌ها

- فهرست گفتگوها با `type=doctor_patient` از همان مدل conversation پشتیبانی استفاده می‌کند؛ مسیر پزشک جداگانهٔ `doctor_*` ساخته نشده است.
- شروع گفتگو فقط برای بیمار متصل ممکن است و `POST /support/tickets/doctor-threads` با `Idempotency-Key` فراخوانی می‌شود. تکرار یک درخواست منطقی همان conversation را برمی‌گرداند.
- پیام‌های thread به‌صورت oldest-first نمایش داده می‌شوند. ارسال با `visibility=CUSTOMER` است؛ پیام `INTERNAL` برای پزشک ساخته نمی‌شود.
- `Idempotency-Key` برای هر تلاش منطقی ارسال یک‌بار ساخته می‌شود. retry همان کلید را reuse می‌کند تا پیام دوبار ثبت نشود.
- 404 یعنی thread برای actor جاری در دسترس نیست؛ محتوا یا وجود آن افشا نمی‌شود.

### ۴.۵ تقویم و نوبت‌ها

- چهار نما وجود دارد: Agenda، Day، Week و Month.
- فیلتر وضعیت و محل روی نتیجهٔ بارگذاری‌شده اعمال می‌شود؛ محل نامشخص با فیلتر محل خاص تطبیق نمی‌یابد.
- خدمات و اسلات‌ها از `GET /booking/providers/{providerUserId}/services` و `GET /booking/providers/{providerUserId}/availability` می‌آیند و service ساخته‌شده در client وجود ندارد.
- عملیات واقعی شامل confirm، attendance، cancel، reschedule و direct booking است. reschedule با service و slot همان booking موجود کار می‌کند، نه state فرم booking جدید.
- direct booking شناسهٔ UUID بیمار، provider و `service_type_key` را می‌فرستد؛ overbooking فقط با دلیل مربوطه ارسال می‌شود.

### ۴.۶ ویرایشگر برنامه و ظرفیت

بخش‌های متصل به API واقعی عبارت‌اند از:

| بخش | API |
|---|---|
| شیفت‌های هفتگی | `PUT /booking/providers/{providerUserId}/schedule/weekly` |
| تولید اسلات | `POST /booking/providers/{providerUserId}/slots/generate` با `days` و `service_type_key` |
| تعطیلی/استثنای روزانه | `POST /booking/providers/{providerUserId}/schedule/daily` |
| بررسی تداخل | `POST /booking/providers/{providerUserId}/schedule/preview-conflicts` |
| واگذاری پرسنل | `POST /booking/providers/{providerUserId}/staff` |
| قوانین تخفیف | `POST /booking/schedule/discount-rules` و toggle/delete مربوط |
| waitlist و staff | `GET` مربوط به provider waitlist و delegated staff |

**محدودیت صادقانهٔ کد جاری:** switch اصلی سرویس نوبت‌دهی، پیکربندی خدمات/تعرفه‌ها، طول اسلات/buffer/auto-confirm، دکمهٔ «کپی به همه روزها» و دکمهٔ «پیشنهاد نوبت آزاد» فقط state محلی یا بدون mutation واقعی هستند. دکمهٔ ذخیرهٔ خدمات/تعرفه‌ها نیز فقط پیام موفقیت محلی می‌دهد. کارت‌های آمار تب ششم مقادیر ثابت دارند و دادهٔ سرور نیستند. بنابراین این کنترل‌ها در این راهنما به‌عنوان تنظیمات ذخیره‌شده معرفی نمی‌شوند؛ قبل از اتکای عملی باید به قرارداد Backend واقعی متصل یا از UI حذف/غیرفعال شوند.

## ۵. قراردادهای امنیتی و تست

- Backend برای patients از JWT + ProfessionalAuthorityGuard + RolesGuard + PermissionGuard و scope فعال connection استفاده می‌کند.
- پروفایل پزشک نیز `ProfessionalOwnerSurface` دارد؛ route guard React جایگزین آن نیست.
- تمام endpointهای استفاده‌شده باید در `src/api/endpoints.js` ثبت شوند و با `openapi/openapi-v1.yaml` هم‌خوانی داشته باشند.
- برای اجرای تست‌های متمرکز:

```bash
cd YARA_PANEL
npx jest --watchAll=false --runInBand --forceExit \
  src/__repoChecks__/doctorRoutes.test.js \
  src/api/__tests__/apiContract.test.js \
  src/pages/doctor
```

این دستور فقط تست‌های واحد و contract را می‌سنجد؛ تأیید ذخیره‌سازی واقعی در دیتابیس یا smoke تست مرورگر نیست.
