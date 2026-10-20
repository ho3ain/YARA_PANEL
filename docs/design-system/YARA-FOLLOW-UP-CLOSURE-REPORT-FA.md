# گزارش بستن موارد باقی‌ماندهٔ دیزاین‌سیستم یارا

**تاریخ:** ۲۰ اکتبر ۲۰۲۶  
**شاخه:** `design-system/premium-unification`  
**محدوده:** همهٔ موارد فنیِ قابل‌اقدامی که پس از گزارش نهایی قبلی مانع رسیدن به امتیاز کامل بودند؛ بدون حدس‌زدن URL رسمی، مقصد فرم یا دارایی لوگو.

## نتیجهٔ اجرایی

موارد فنی داخلی بسته شدند و با اجرای واقعی دوباره بررسی شدند:

- وب‌سایت: حذف فونت و مجوز بلااستفادهٔ Vazirmatn و یکدست‌سازی SVG آماری با Estedad.
- پنل: حذف wrapperهای بلااستفاده، حذف متغیر مرده، سبز شدن lint، جایگزینی پلاگین RTL نگه‌داری‌نشده با پلاگین رسمی MUI و حذف هشدار source-map از build.
- اپ: سبز شدن کامل TypeScript، اصلاح قرارداد واقعی Toast، چند نقص hook/scope و تایپینگ تست‌ها، و رفع علت‌های open-handle و flaky شدن تست cache.
- بک‌اند PDF: خروجی Tagged با ساختار `Document/Table/TR/TH/TD`، `ActualText` فارسی منطقی، `ToUnicode` معنایی از روی reverse cmap، ترتیب خواندن منطقی جدول RTL، عنوان و زبان سند، و بسته‌بندی مطمئن فونت PDF در خروجی Nest.

امتیاز بازبینی‌شده بر اساس شواهد این مرحله:

| سطح | امتیاز قبلی | امتیاز فعلی |
|---|---:|---:|
| وب‌سایت | ۸۸ | **۸۹** |
| پنل عملیات | ۹۲ | **۹۵** |
| اپ بیمار | ۹۳ | **۹۵** |
| PDF بک‌اند | ۹۱ | **۹۷** |
| **مجموع روبریک** | **۹۰** | **۹۴ از ۱۰۰** |

امتیاز ۱۰۰ اعلام نمی‌شود، چون چند مورد هنوز ذاتاً به ورودی رسمی کارفرما یا محیط زنده نیاز دارد و ساختن مقدار جایگزین برای آن‌ها خلاف محدودیت‌های تسک است.

## اصلاحات انجام‌شده

### وب‌سایت

- `images/app-screen-stats.svg` اکنون `Estedad, Tahoma, sans-serif` دارد.
- `fonts/Vazirmatn-Variable.woff2` و `fonts/OFL.txt` عمومی حذف شدند؛ چهار WOFF2 استعداد و `Estedad-OFL.txt` باقی ماندند.
- اسکن استاتیک: ۱۰ فایل HTML، ۵۰۴ ارجاع، ۰ فایل محلی مفقود در HTML/CSS، ۲۴ SVG معتبر XML، ۰ شناسهٔ تکراری و ۰ ارجاع Vazirmatn خارج از اسناد تاریخی دیزاین‌سیستم.

### پنل عملیات

- متغیر بلااستفادهٔ `series` از `AdminOverviewPage.jsx` حذف شد.
- هفت wrapper بلااستفاده در `src/components/ui/` حذف شدند؛ هیچ import زنده‌ای به آن‌ها وجود نداشت.
- وضعیت loading فهرست بیماران اکنون `role="status"`، نام دسترس‌پذیر فارسی و `aria-busy="true"` دارد و تست آن به‌جای DOM query مستقیم از query معنایی Testing Library استفاده می‌کند.
- تست پروفایل کاربر نیز از query معنایی استفاده می‌کند؛ `npm run lint` اکنون کاملاً سبز است.
- `stylis-plugin-rtl@2.1.1` با `@mui/stylis-plugin-rtl@^7.3.10` جایگزین شد. پلاگین MUI همان Stylis 4 API را هدف می‌گیرد و build production اکنون **Compiled successfully** است؛ هشدار source-map قبلی ۰ بار رخ می‌دهد و source mapهای خود پنل همچنان تولید می‌شوند.

### اپ بیمار

- `npm run typecheck` به‌عنوان script رسمی اضافه و `@types/node` وابستگی مستقیم dev شد؛ `tsc --noEmit` بدون خطا پایان می‌یابد.
- قرارداد واقعی `react-native-toast-message` اصلاح شد: داده‌های action زیر `props` خوانده می‌شوند، نه در سطح بالا.
- hookهای مشروط/جای‌نادرست در آزمایشگاه‌های P4/P6 و nesting خراب `SelectMedicationScreen` اصلاح شدند.
- چند تست و fixture برای تایپ‌های واقعی، prop اجباری `OfflineBanner.visible` و مدل درست نمودار اصلاح شدند؛ baseline بنر آفلاین پس از مشاهدهٔ diff عمدی approve شد.
- علت flaky تست `useProgress` مشخص شد: `gcTime: 0` برای query بدون observer با assertion مسابقه می‌داد. کلاینت تست Progress اکنون `gcTime: Infinity` دارد و در `afterEach` صریحاً clear می‌شود؛ پنج اجرای serial هدفمند پشت‌سرهم سبز شدند.
- تایمرهای TanStack Query فقط در Jest با provider اختصاصی `unref` می‌شوند. رفتار cache عوض نشده، اما worker پس از پایان تست با تایمر GC پنج‌دقیقه‌ای باز نمی‌ماند. اجرای کامل Jest اکنون بدون پیام `Jest did not exit` تمام می‌شود.

### PDF بک‌اند

- `ToUnicode` همانی با CMap معنایی جایگزین شد: glyph id از reverse cmap به codepoint منطقی نگاشت می‌شود؛ فرم‌های نمایشی عربی با NFKD به حروف منطقی برمی‌گردند و لیگچر لام‌-الف به دو codepoint تبدیل می‌شود.
- خروجی اکنون Tagged است: `/MarkInfo`، `/StructTreeRoot`، `/ParentTree`، `/Tabs /S`، `/Lang (fa-IR)`، عنوان Unicode سند و نقش‌های `H1/H2/P/TH/TD` دارد.
- متن فارسیِ رسم‌شده با `ActualText` به متن منطقی اصلی متصل است؛ گرافیک تزئینی Artifact است.
- جدول RTL سلول‌ها را با ترتیب منطقی ستون‌ها منتشر می‌کند، اما مختصات از لبهٔ راست محاسبه می‌شود؛ تست رگرسیون هم ترتیب خواندن و هم هندسه را قفل می‌کند.
- باگ مسیر فونت اصلاح شد: مقدار پیش‌فرض قبلی با `:` ساخته اما با `,` split می‌شد. اکنون فونت bundled از cwd و layoutهای source/compiled پیدا می‌شود.
- `nest-cli.json` فقط `Estedad-Regular-pdf.ttf` را به `dist/assets/fonts/` کپی می‌کند. Build واقعی وجود همین یک فونت ۱۶۱٬۰۵۶ بایتی را در خروجی ثابت کرد.
- PDF تولیدشده از کد compileشده و از cwd خارج پروژه با Poppler بررسی شد: `Tagged: yes`، عنوان «گزارش پیشرفت سلامت»، فونت `Estedad-Regular-PDFForms` به‌صورت embedded با Unicode mapping، و استخراج متن فارسی/جدول به‌صورت خوانا.

## شواهد نهایی اجراشده

| سطح | بررسی | نتیجه |
|---|---|---|
| وب‌سایت | Playwright/Chromium روی home، blog، about، audience، partnership، privacy و terms در دسکتاپ؛ صفحات اصلی در 390px | PASS؛ تنها خطای شبکه favicon مفقود است |
| وب‌سایت | Tab اول، custom select با Enter/ArrowDown/Enter، submit خالی | PASS؛ skip-link اولین توقف است و select کاملاً با کیبورد کار می‌کند |
| پنل | `npm run lint` | PASS — بدون error/warning |
| پنل | `CI=true npm run test:ci` | PASS — ۶۲ suite / ۵۳۳ تست |
| پنل | `ALLOW_LOCAL_API_URL=true npm run build` | PASS — `Compiled successfully`؛ main JS برابر 344.68kB gzip |
| پنل | Chromium زنده روی login روشن/تیره/موبایل و submit خالی | PASS — ۰ خطای کنسول در سشن پنل؛ `aria-invalid` و پیام فارسی درست‌اند |
| اپ | `npm run typecheck` | PASS — `tsc --noEmit` بدون خروجی خطا |
| اپ | `npm run lint:ui` | PASS — ۴۱۶ فایل، بدون violation |
| اپ | `npm test -- --ci` | PASS — ۱۲۶ suite / ۱۱۱۵ تست؛ بدون open-handle warning |
| اپ | `npx expo export --platform web --output-dir /tmp/yara-app-export-final` | PASS |
| بک‌اند | `npm test -- --ci --runInBand` | PASS — ۱۷۳ suite پاس، ۲ suite اسکیپ قبلی؛ ۱۳۶۹ تست پاس، ۱۲ اسکیپ |
| بک‌اند | `npm run build` | PASS — فونت PDF در `dist/assets/fonts/` حاضر است |
| PDF | `pdfinfo`، `pdffonts`، `pdftotext -layout` و `pdftoppm` روی خروجی compileشده | PASS — Tagged، embedded Estedad، متن قابل استخراج و رندر RTL سالم |

## مواردی که عمداً ساخته یا حدس زده نشدند

این‌ها نقص قابل‌حل با کد موجود نیستند؛ برای بستن آن‌ها ورودی رسمی لازم است:

1. **۱۲۳ لینک `href="#"` وب‌سایت:** ۶۰ شبکه اجتماعی، ۲۴ دانلود عمومی، ۳۲ فروشگاه و ۷ کارت مقاله. در چهار ریپو URL رسمی آن‌ها وجود ندارد و فقط سه مقالهٔ واقعی داریم؛ نگاشت تقریبی کارت‌ها انجام نشد.
2. **مقصد فرم تماس/همکاری:** بک‌اند endpoint تماس/همکاری ندارد و CRM یا ایمیل مقصد تأییدشده‌ای برای submit معرفی نشده است.
3. **دارایی نهایی برند:** فاوآیکون وب‌سایت و آیکن/اسپلش اپ باید از لوگوی نهایی مشتق شوند؛ طبق دستور، هیچ نشان موقتی ساخته نشد.
4. **محیط زندهٔ authenticated پنل:** برای مسیرهای لاگین‌شده به API، PostgreSQL، Redis و seed/session معتبر نیاز است. در این سندباکس چنین stackای در دسترس نبود؛ مسیرها با suiteهای کامپوننت/workflow و تم مرکزی پوشش دارند، اما ادعای سشن زنده نمی‌شود.
5. **دستگاه فیزیکی موبایل:** `adb`، emulator، `xcrun` یا Maestro در دسترس نبود؛ TalkBack/VoiceOver و تست دستگاه واقعی ادعا نشده است.
6. **اعتبارسنجی رسمی PDF/UA و اسکرین‌ریدر PDF:** ساختار Tagged و استخراج Poppler اثبات شد، اما validator رسمی PDF/UA یا تست زنده با screen reader در محیط موجود نبود.

## بدهی‌های خارج از گیت‌های این تسک

- `npm run lint` اپ (Expo ESLint کل ریپو) هنوز به‌علت بدهی قبلی گسترده قرمز است: در اجرای این مرحله ۶۵ error و ۲۰۷ warning گزارش شد؛ تنها error موجود در فایل لمس‌شدهٔ `env.test.ts` اصلاح شد و پس از آن شمارش کلی دوباره گرفته نشده است. گیت‌های طراحی/کیفیت این تسک برای اپ `typecheck`، `lint:ui`، Jest کامل و Expo export هستند و هر چهار سبزند.
- فایل‌های PDF بک‌اند از قبل با Prettier/ESLint کل فایل هم‌خوان نبودند؛ برای جلوگیری از churn قالب‌بندی نامرتبط، format سراسری روی آن‌ها اعمال نشد. `git diff --check` تمیز است و تست/Build سبزند.

## فهرست فایل‌های این مرحله

### YARA_WEBSITE

```text
D fonts/OFL.txt
D fonts/Vazirmatn-Variable.woff2
M images/app-screen-stats.svg
```

### YARA_PANEL

```text
M README.md
M package-lock.json
M package.json
M src/app/DesignSystemProvider.jsx
D src/components/ui/AppCard.jsx
D src/components/ui/DataTable.jsx
D src/components/ui/FormInput.jsx
D src/components/ui/FormSelect.jsx
D src/components/ui/PageHeader.jsx
D src/components/ui/PrimaryButton.jsx
D src/components/ui/StatusChip.jsx
M src/pages/Admin/AdminOverviewPage.jsx
M src/pages/PharmacyConnections/PharmacyConnectionsPage.jsx
M src/pages/PharmacyConnections/PharmacyConnectionsPage.test.jsx
M src/pages/UserProfile/UserProfilePage.test.jsx
```

### YARA_APP

```text
M jest.setup.js
M package-lock.json
M package.json
M src/components/feedback/toastConfig.test.tsx
M src/components/feedback/toastConfig.tsx
M src/config/env.test.ts
M src/features/account/screens/CreatePatientProfileScreen.test.tsx
M src/features/dev/P4AccessibilityLabScreen.tsx
M src/features/dev/P6AvatarLabScreen.tsx
M src/features/progress/components/charts/ProgressChartCard.insights.test.tsx
M src/features/progress/components/charts/renderers.readout.test.tsx
M src/features/progress/testing/progressTestClient.tsx
M src/features/reminder/screens/medication/medicationWizardReview.p3.test.tsx
M src/features/settings/dataExportFlow.test.tsx
M src/features/today/hooks/useReminders.test.tsx
M src/features/treatment/screens/SelectMedicationScreen.tsx
M tsconfig.json
M visual/baselines/offline-banner-light.json
M visual/matrix.test.tsx
```

### YARA_BACKEND

```text
M nest-cli.json
M src/modules/progress/controllers/progress-http.foundation.spec.ts
M src/modules/progress/pdf/pdf-document.ts
M src/modules/progress/pdf/pdf.foundation.spec.ts
M src/modules/progress/pdf/progress-pdf-renderer.service.ts
```

### اسناد مشترک در هر چهار ریپو

```text
M docs/design-system/README.md
M docs/design-system/YARA-ACCEPTANCE-CHECKLIST.md
M docs/design-system/YARA-FINAL-IMPLEMENTATION-REPORT-FA.md
A docs/design-system/YARA-FOLLOW-UP-CLOSURE-REPORT-FA.md
```
