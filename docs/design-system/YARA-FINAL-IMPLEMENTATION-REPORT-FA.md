# گزارش نهایی اجرا — یکدست‌سازی پریمیوم دیزاین‌سیستم یارا

**تاریخ تکمیل QA نهایی:** ۲۰ اکتبر ۲۰۲۶  
**مبنای اجرا:** `YARA-MASTER-PROMPT.md`  
**ممیزی اولیه:** `DESIGN-SYSTEMS-AUDIT-FA.md`  
**چک‌لیست زندهٔ پذیرش:** `YARA-ACCEPTANCE-CHECKLIST.md`  
**منبع رسمی توکن‌ها:** `docs/design-system/tokens.json` (نسخهٔ همسان در هر چهار ریپو)  
**شاخهٔ کاری در هر چهار ریپو:** `design-system/premium-unification`

> وضعیت تحویل کد: تغییرات و این بستهٔ اسناد روی شاخهٔ `design-system/premium-unification` در هر چهار ریپو کامیت و پوش شده‌اند و آمادهٔ review/merge هستند.

---

## ۱) خلاصهٔ اجرایی

کار اصلی تسک کامل شده است: سه سطح محصول یارا — وب‌سایت، پنل عملیات و اپ بیمار — به‌همراه خروجی PDF بک‌اند، از سه زبان بصری جدا به **یک زبان برند واحد** رسیده‌اند:

- هویت رنگی وب‌سایت، یعنی سبزآبی عمیق `#174A46`، نعنایی‌های روشن، کرم گرم `#F6F5F0` و لایمِ محدود و هدفمند، به مرجع کل محصول تبدیل شد.
- **Estedad** در هر چهار سطح تایپ‌فیس فارسی محصول شد؛ با وزن‌های ۴۰۰/۵۰۰/۶۰۰/۷۰۰، بدون letter-spacing فارسی و بدون uppercase اجباری.
- وب‌سایت طبق تصمیم ثابت محصول **روشن و بدون تاگل دارک‌مود** ماند، اما توکن‌ها، دکمه‌ها و پالت سایه‌اش کامل و متمرکز شدند.
- پنل از تم روشنِ پراکنده و احراز هویت ایندیگو/آبی به یک تم کامل **روشن + تیره** با ذخیرهٔ انتخاب کاربر رسید.
- اپ معماری بالغ سه‌لایهٔ خودش را حفظ کرد، اما رمپ برند بنفش آن به خانوادهٔ سبزآبی وب‌سایت مهاجرت کرد؛ دارک‌مود آن روی پایهٔ `#0B2623` یکدست شد.
- PDF گزارش پیشرفت از نظر رنگ و سری‌های نمودار با محصول یکی شد و مهم‌تر از آن، چند باگ قدیمیِ رندر فارسی‌اش ریشه‌ای رفع شد؛ خروجی نهایی در Poppler و MuPDF خوانا و درست است.
- لوگو در هیچ سطحی بازطراحی یا جایگزین نشد؛ هیچ فایل لوگو/آیکن/اسپلش در diffها نیست.

**نتیجهٔ QA نهایی:** گیت‌های اصلی هر چهار ریپو سبز هستند؛ اپ ۱۱۱۵ تست، پنل ۵۳۳ تست و بک‌اند ۱۳۶۹ تست پاس شده‌اند و بیلد/اکسپورت‌ها موفق‌اند.

> **به‌روزرسانی closure در ۲۰۲۶-۱۰-۲۰:** موارد فنی باقی‌ماندهٔ این گزارش—تمیزکاری فونت/کامپوننت، هشدارهای پنل، TypeScript و open-handle اپ، و Tagged PDF/ToUnicode معنایی—در مرحلهٔ جداگانه بسته و دوباره verify شدند. جزئیات و امتیازهای بازبینی‌شده در `YARA-FOLLOW-UP-CLOSURE-REPORT-FA.md` آمده است.

**تنها گیت انتشارِ بازمانده** طراحی یا رگرسیون کدی نیست: در ریپوها URL رسمی استورها/شبکه‌های اجتماعی و endpoint فرم تماس وجود ندارد و فایل نهایی لوگو/فاوآیکون هم طبق تصمیم شما بعداً تحویل می‌شود. این موارد دقیق و بدون حدس در بخش ۸ و چک‌لیست با وضعیت **BLOCKED** ثبت شده‌اند؛ URL یا نشان جایگزین ساخته نشده است.

---

## ۲) ممیزی اولیه — نقطهٔ شروع چه بود؟

گزارش کامل ممیزی در `DESIGN-SYSTEMS-AUDIT-FA.md` موجود است. خلاصهٔ یافته‌هایی که مسیر اجرا را تعیین کردند:

### نقاط قوت موجود

- **وب‌سایت** قوی‌ترین هویت بصری را داشت: سبزآبی عمیق، کرم گرم، تایپوگرافی ادیتوریال، RTL تمیز، skip-link، فوکوس قابل‌مشاهده و احترام خوب به reduced-motion.
- **اپ** بالغ‌ترین معماری مهندسی را داشت: توکن سه‌لایهٔ تایپ‌شده، گاردریل `lint:ui`، تست‌های کنتراست/CVD/تم و کامپوننت‌های منضبط.
- **پنل** تست‌پوشش و ساختار عملیاتی خوبی داشت و MUI/Tailwind آن ظرفیت تبدیل‌شدن به یک تم متمرکز واقعی را داشتند.
- **PDF بک‌اند** تست‌های ساختاری جدی برای xref و streamها داشت، هرچند متن فارسی در عمل خراب رندر می‌شد.

### مشکلات و ریسک‌های اصلی

1. وب‌سایت Vazirmatn داشت، پنل نام Vazirmatn را می‌آورد ولی فونت را لود نمی‌کرد، و فقط اپ Estedad واقعی داشت.
2. وب‌سایت یک «پالت سایه» دوم داشت: ۵۸ رنگ یکتا و ۴۸۸ ارجاع هگز خارج از `tokens.css` و چند خانوادهٔ دکمهٔ موازی.
3. هویت اپ بنفش/خنثای سرد بود، درحالی‌که وب‌سایت و موکاپ‌هایش سبزآبی بودند؛ کاربر در سایت و گوشی دو محصول متفاوت می‌دید.
4. پنل دارک‌مود کامل نداشت؛ احراز هویت آن از گرادیان ایندیگو/آبی خارج از برند استفاده می‌کرد و رنگ‌های هاردکد در صفحات پخش بود.
5. PDF از پالت قدیمی و فونت‌های محیط اجرا استفاده می‌کرد و فارسی را به‌علت چند باگ زنجیره‌ای در cmap، عرض گلیف، shaping و ساختار PDF ناخوانا رندر می‌کرد.
6. لوگو/آیکن در سطوح مختلف ناهماهنگ بود، اما طبق محدودیت صریح تسک نباید در این مرحله بازطراحی می‌شد.

---

## ۳) دیزاین‌سیستم نهایی

### ۳–۱) معماری و محل توکن‌ها

| لایه | محل |
|---|---|
| منبع رسمی بین‌ریپویی | `docs/design-system/tokens.json` (نسخهٔ همسان در هر چهار ریپو) |
| راهنمای حاکمیت و توسعه | `docs/design-system/README.md` (نسخهٔ همسان در هر چهار ریپو) |
| وب‌سایت | `YARA_WEBSITE/css/base/tokens.css` + دکمه‌های canonical در `css/base/base.css` |
| پنل | `YARA_PANEL/src/theme.js` (`getYaraTheme(light\|dark)`) + `src/app/DesignSystemProvider.jsx` |
| اپ | `YARA_APP/src/constants/colors.ts` → `src/theme/light.ts` / `src/theme/dark.ts` با قرارداد `src/theme/types.ts` |
| PDF | `COLORS` و `SERIES_COLORS` در `YARA_BACKEND/src/modules/progress/pdf/progress-pdf-renderer.service.ts` |

قانون نگهداری از این به بعد: مقدار ابتدا در `tokens.json` عوض می‌شود و در همان changeset به فایل native هر سطح mirror می‌شود. کامپوننت‌ها باید از نقش‌های معنایی مصرف کنند، نه هگز خام.

### ۳–۲) رنگ

- برند اصلی: `#174A46`
- پایهٔ دارک: `#0B2623`، سطوح تیره `#0F3B37` و `#143F3A`
- پس‌زمینهٔ روشن: `#F6F5F0`
- نعنایی روی تیره: `#8FD3B5` و `#B8E8D4`
- لایم فقط برای پیشرفت/موفقیت/لحظه‌های امضادار، نه متن بدنه و نه پس‌زمینهٔ صفحه
- رنگ‌های معنایی متن‌امن جدا از fillها تعریف شده‌اند: success `#466B2D`، warning `#8D6800`، error `#B9344A`، info `#39758A`
- سری نمودار PDF: `#174A46, #536F14, #6F9F45, #8D6800, #D6455D, #39758A`

در QA نهایی همهٔ **۳۸ جفت** متن/اکشن/معنایی/فوکوس در روشن و تیره بررسی شدند و همه از WCAG AA عبور کردند. یک مورد مرزی واقعی پیدا و اصلاح شد: متن هشدار تیره از ۴٫۴۸:۱ به **۴٫۸۵:۱** رسید.

### ۳–۳) تایپوگرافی

- تنها تایپ‌فیس فارسی: **Estedad**، وزن‌های ۴۰۰، ۵۰۰، ۶۰۰ و ۷۰۰.
- وب‌سایت و پنل: WOFF2 خودمیزبان (~۵۸KB برای هر وزن، به‌جای TTF حدود ۱۶۰KB) + فایل OFL کنار فونت.
- اپ: TTFهای bundled قبلی بدون تغییر باقی ماندند.
- PDF: فونت pristine کنار نسخهٔ PDF-materialised و لایسنس OFL در خود ریپو قرار گرفت.
- نقش‌های تایپی از Display تا Caption در `tokens.json` مستندند؛ هر سطح تراکم native خود را نگه داشته است: وب‌سایت ادیتوریال/سیال، اپ لمسی، پنل متراکم عملیاتی.

### ۳–۴) کامپوننت و تم

- وب‌سایت: ۳۵ قاعدهٔ دکمهٔ تکراری حذف و خانواده‌های `.btn-cream`، `.btn-ghost` و `.btn-dark` در لایهٔ پایه متمرکز شدند؛ حالت‌های hover/focus-visible یکدست شدند.
- پنل: `AuthShell` و `ThemeModeToggle` ساخته شدند؛ تم MUI در هر دو حالت از یک منبع می‌آید و انتخاب کاربر با کلید `yara-panel-theme-mode` ذخیره می‌شود؛ ترتیب اولویت: انتخاب ذخیره‌شده ← سیستم.
- اپ: معماری و کامپوننت‌ها دست نخوردند؛ فقط مقادیر primitive و نگاشت‌های معنایی لازم عوض شدند تا صدها کامپوننت بدون بازنویسی هویت جدید بگیرند.
- PDF: منطق layout و API حفظ شد؛ فقط پالت، انتخاب فونت و زیرساخت رندر متن اصلاح شد.

---

## ۴) گزارش پیاده‌سازی

### ۴–۱) وب‌سایت — حفظ قدرت موجود، حذف گسست‌ها

- Estedad WOFF2 در چهار وزن جایگزین Vazirmatn شد؛ در HTML/CSS/JS هیچ ارجاعی به Vazirmatn باقی نمانده است.
- `tokens.css` به منبع واقعی رنگ/سایه/فونت تبدیل شد:
  - هگز خارج از `tokens.css`: **۰**
  - `rgba()` کامایی و RGB triplet خام خارج از توکن: **۰**
- دکمه‌های موازی صفحات به خانوادهٔ canonical لایهٔ پایه منتقل شدند.
- هر ۱۰ صفحهٔ HTML و ۲۰ فایل CSS سطح/صفحه به توکن‌های جدید متصل شدند.
- اسکرین‌شات before/after نشان می‌دهد تغییر چیدمان رخ نداده است؛ اختلاف پیکسلی نمونه‌برداری‌شده حداکثر **۸٫۶٪** و فقط ناشی از فونت/سایه‌روشن‌های نزدیک است.
- در QA نهایی چهار لینک فوتر «حریم خصوصی/شرایط استفاده» که `#` بودند به صفحات واقعی خودشان وصل شدند.
- دارک‌مود وب‌سایت عمداً اضافه نشد.

### ۴–۲) پنل عملیات — بزرگ‌ترین جهش تم و دارک‌مود

- `src/theme.js` با `getYaraTheme(mode)` بازنویسی شد؛ پالت روشن و تیره هر دو از توکن‌های canonical می‌آیند.
- Estedad WOFF2 به‌صورت self-hosted لود می‌شود و برای همهٔ variantها `letterSpacing: 0` و `textTransform: none` اعمال شده است.
- `DesignSystemProvider` حالت ذخیره‌شده/سیستم را resolve می‌کند و اسکریپت inline در `public/index.html` از فلش تم اشتباه جلوگیری می‌کند.
- تاگل تم در Topbar و صفحات احراز هویت قرار گرفت.
- Login/Register از گرادیان ایندیگو/آبی به `AuthShell` تختِ سبزآبی عمیق منتقل شدند.
- کلاس‌های Tailwind وابسته به سطح روشن و هگزهای پراکنده از صفحات/کامپوننت‌های عملیاتی جمع شدند تا دارک‌مود در کل رابط از تم مرکزی تغذیه شود.
- `@mui/material` که عملاً استفاده می‌شد به dependency مستقیم تبدیل شد؛ dependency اجرایی جدیدی به محصول اضافه نشده است.
- چهار تست جدید برای رفتار mode/resolution تم اضافه شد.

### ۴–۳) اپ — مهاجرت هویت بدون دست‌کاری معماری

- رمپ `brand` از بنفش به سبزآبی عمیق canonical تغییر کرد؛ `neutral` گرم شد؛ `darkFoundation` و `darkBrand` با پایهٔ `#0B2623` و نعنایی روی تیره هم‌خانواده شدند.
- نگاشت معنایی فقط جاهایی تغییر کرد که معنی پله عوض شده بود؛ از جمله primary روشن روی `brand[700]` و danger نمودار تیره روی `error[100]` پس از شبیه‌سازی CVD.
- شبیه‌سازی Viénot دوباره اجرا شد: بدترین جفت سری‌ها ΔE **۱۷٫۱** و همهٔ سری‌ها روی کارت حداقل ۳:۱ هستند.
- در QA نهایی `warningText` تیره از `warning[100]` به `warning[50]` منتقل شد تا روی `warningSoft` به ۴٫۸۵:۱ برسد.
- baselineهای بصری فقط پس از بررسی drift رنگی regenerate شدند؛ تغییر ساختاری در DOM بصری وجود نداشت.
- آیکن مارون اپ و اسپلش دست نخوردند، چون لوگوی نهایی بعداً یکپارچه می‌شود.

### ۴–۴) PDF بک‌اند — از تغییر پالت تا تعمیر واقعی رندر فارسی

رنگ‌ها و سری‌های نمودار canonical شدند و Estedad در خود ریپو ship شد. در بررسی شواهد مشخص شد ناخوانایی فارسی **از قبل وجود داشته** و ربطی به تغییر پالت ندارد. زنجیرهٔ باگ‌ها و اصلاح‌ها:

1. `ttf-metrics.ts`: آفست آرایهٔ range در cmap format-4 اشتباه بود و GIDهای غلط تولید می‌کرد.
2. `pdf-document.ts`: آرایهٔ `/W` به فرم استاندارد `cFirst [widths…]` اصلاح شد.
3. `/CIDToGIDMap /Identity` اضافه شد، چون writer مستقیماً GID خام emit می‌کند.
4. اپراتور dash از فرم ناقص `3 2 0 d` به `[3 2] 0 d` رسید؛ فرم قبلی باعث می‌شد Poppler ادامهٔ صفحه را رندر نکند.
5. `rtl-text.ts` با جدول authoritative فرم‌های Unicode، joining type درست، نگاه‌عبوری از علائم combining، لیگاچر الزامی لام‌الف و برعکس‌سازی cluster-محور بازنویسی شد.
6. پاراگراف‌ها و سلول‌های جدول دو بار shape می‌شدند؛ قرارداد `wrapRtl`/`truncateRtl` به «متن logical برگردان، فقط یک بار در `textRtl` شکل بده» اصلاح شد.
7. ریشهٔ نهایی: Estedad upstream برای ۱۰۹ فرم نمایشی مرتبط گلیف خالی دارد، چون انتظار دارد HarfBuzz با GSUB/GPOS حروف را از stem + mark بسازد؛ PDF writer عمداً dependency-free است و فقط cmap را اجرا می‌کند. راه‌حل بدون افزودن dependency به سرور: اسکریپت قابل‌بازتولید `scripts/build-pdf-font.py` در زمان ساخت فونت، همان توالی‌های HarfBuzz را به compositeهای TrueType در `Estedad-Regular-pdf.ttf` materialise می‌کند و خودش verify می‌کند که همهٔ فرم‌های emit‌شده outline دارند. فونت pristine و OFL کنار آن حفظ شده‌اند.

خروجی نمونهٔ نهایی در هر دو Poppler و MuPDF عبارت «گزارش پیشرفت درمان» و کل صفحه را درست رندر می‌کند.

### ۴–۵) فایل‌های تغییرکرده

تعداد فایل‌های تغییرکرده/جدید به تفکیک:

| ریپو/حوزه | تعداد فایل | فایل‌های محوری |
|---|---:|---|
| `YARA_WEBSITE` | ۳۶ | `css/base/tokens.css`, `css/base/base.css`, هر ۱۰ HTML، ۲۰ CSS صفحه/سطح، ۴ WOFF2 + OFL استعداد |
| `YARA_PANEL` | ۳۲ | `src/theme.js`, `src/app/DesignSystemProvider.jsx` (+test), `src/components/auth/AuthShell.jsx`, `ThemeModeToggle.jsx`, Login/Register، `src/index.css`, `tailwind.config.js`, `public/index.html`, فونت‌ها و صفحات/کامپوننت‌های عملیاتی هم‌تم‌شده |
| `YARA_APP` | ۲۱ | `src/constants/colors.ts`, `src/theme/light.ts`, `src/theme/dark.ts`, `src/theme/types.ts`, `src/constants/shadows.ts`, `src/components/ui/Button.tsx`, تست CVD و ۱۴ baseline بصری |
| `YARA_BACKEND` | ۹ | پنج فایل PDF در `src/modules/progress/pdf/`، اسکریپت ساخت فونت، دو TTF + OFL |
| بستهٔ اسناد تحویل | در هر چهار ریپو | `docs/design-system/` شامل توکن‌ها، راهنمای حاکمیت، این گزارش، چک‌لیست، ممیزی اولیه، Master Prompt و `evidence/` |

فهرست فایل‌به‌فایل در پیوست همین گزارش آمده است.

---

## ۵) گزارش راستی‌آزمایی

همهٔ دستورهای زیر در QA نهایی واقعاً اجرا شده‌اند.

| سطح | دستور / بررسی | نتیجه |
|---|---|---|
| وب‌سایت | سرو استاتیک + Playwright/Chromium روی home, blog, about, audience, partnership در دسکتاپ و موبایل ۳۹۰px | **PASS** — ۰ خطای JS در هارنس capture؛ اسکرین‌شات‌های after تازه‌سازی شدند |
| وب‌سایت | کیبورد: Tab اول، سلکت سفارشی فرم همکاری با ArrowDown/Enter، submit خالی | **PASS** — فوکوس روی skip-link؛ انتخاب با کیبورد کار می‌کند؛ submit خالی فوکوس را به فیلد اجباری برمی‌گرداند |
| وب‌سایت | اسکن استاتیک فونت/رنگ/دارک‌مود | **PASS** — Vazirmatn: ۰ ارجاع؛ هگز خارج از `tokens.css`: ۰؛ marker دارک‌مود: ۰ |
| پنل | `npm run test:ci` | **PASS** — ۶۲ suite / ۵۳۳ تست |
| پنل | `ALLOW_LOCAL_API_URL=true npm run build` | **PASS** — main JS برابر 344.68kB gzip؛ `Compiled successfully` و بدون warning پس از closure |
| پنل | Chromium روی login/register در روشن/تیره/موبایل؛ تاگل تم؛ Tab؛ submit خالی | **PASS** — ۰ خطای کنسول؛ تاگل و فوکوس کار می‌کنند؛ فیلدها `aria-invalid` و پیام فارسی می‌گیرند |
| اپ | `npm run lint:ui` | **PASS** — ۴۱۶ فایل، بدون violation |
| اپ | `npm run typecheck` | **PASS** — `tsc --noEmit` بدون خطا |
| اپ | `npm test -- --ci` | **PASS** — ۱۲۶ suite / ۱۱۱۵ تست؛ خروج Jest بدون open-handle warning |
| اپ | `npx expo export --platform web` + capture موبایل روشن/تیره | **PASS** — پس‌زمینهٔ پیکسلی `#F6F5F0` / `#0B2623`؛ تنها خطای شبکه، DNS بک‌اند غایب در سندباکس است |
| بک‌اند | `npm test -- --ci --runInBand` | **PASS** — ۱۷۳ suite پاس، ۲ suite اسکیپِ قبلی؛ ۱۳۶۹ تست پاس، ۱۲ اسکیپ |
| بک‌اند | `npm run build` | **PASS** |
| PDF | رندر و استخراج نمونه با Poppler + تست‌های رگرسیون | **PASS** — `Tagged: yes`، عنوان Unicode و زبان `fa-IR`، `ActualText` منطقی، `ToUnicode` معنایی، ترتیب خواندن جدول RTL و فونت bundled در Build واقعی اثبات شدند |
| کنتراست | محاسبهٔ WCAG روی ۳۸ جفت canonical | **PASS** — همهٔ متن‌ها ≥۴٫۵:۱ و فوکوس‌ها ≥۳:۱ |
| CVD اپ | شبیه‌سازی Viénot و تست `dataViz.cvd` | **PASS** — بدترین جفت ΔE ۱۷٫۱؛ جفت ناموفق جدیدی نسبت به baseline ایجاد نشده است |
| RTL/دوزبانه | اسکرین‌شات‌ها، تست‌های Panel/App و PDF | **PASS** — فارسی RTL، اعداد/واحدهای لاتین و `Asia/Tehran` در PDF درست کنار هم قرار می‌گیرند |
| Reduced motion | مدیاکوئری‌های وب‌سایت، capture با `reducedMotion: reduce` و تست‌های motion اپ | **PASS** |

### خطاها/هشدارهای شناخته‌شده و طبقه‌بندی آن‌ها

- **رگرسیون بحرانی از این کار: هیچ مورد شناخته‌شده‌ای باقی نمانده است.**
- وب‌سایت در سشن مستقیم مرورگر برای `/favicon.ico` پاسخ 404 می‌دهد، چون هیچ فاوآیکونی در ریپو نیست؛ ساخت نشان موقت طبق محدودیت لوگو ممنوع بود.
- موارد قبلیِ failure ناپایدار cache، قرمزی `tsc --noEmit`، هشدار open-handle اپ و نبود لایهٔ معنایی PDF در مرحلهٔ closure ریشه‌یابی و بسته شدند؛ شواهد در گزارش follow-up است.
- `npm run lint` سراسری اپ هنوز بدهی قبلی گسترده خارج از مسیرهای این تسک دارد و به‌عنوان PASS گزارش نمی‌شود؛ گیت‌های `typecheck`، `lint:ui`، Jest کامل و Expo export سبزند.
- برای PDF، اعتبارسنجی رسمی PDF/UA و تست زنده با screen reader هنوز انجام نشده است؛ ادعای فعلی محدود به ساختار Tagged، تست‌های رگرسیون و استخراج/رندر Poppler است.

---

## ۶) شواهد قبل/بعد

همهٔ فایل‌ها در `evidence/before/` و `evidence/after/` هستند.

### وب‌سایت

- قبل: `website-home-desktop.png`, `website-home-mobile.png`, `website-blog-desktop.png`
- بعد: همان سه نما + `website-about-desktop.png`, `website-audience-desktop.png`, `website-partnership-mobile.png`

![وب‌سایت — خانه دسکتاپ](evidence/after/website-home-desktop.png)

### پنل

- قبل: `evidence/before/panel-root-desktop.png`, `panel-root-mobile.png`
- بعد: `panel-login-light-desktop.png`, `panel-login-dark-desktop.png`, `panel-login-dark-mobile.png`, `panel-register-light-desktop.png`

![پنل — ورود در دارک‌مود](evidence/after/panel-login-dark-desktop.png)

### اپ

- بعد: `evidence/after/app-web-light-mobile.png`, `app-web-dark-mobile.png` از خروجی واقعی Expo Web

![اپ — روشن](evidence/after/app-web-light-mobile.png)
![اپ — تیره](evidence/after/app-web-dark-mobile.png)

### PDF بک‌اند

- قبل: `evidence/before/backend-progress-pdf-before.pdf` و PNG متناظر
- بعد: `evidence/after/backend-progress-pdf-after.pdf` و PNG متناظر (رندر Poppler)

![PDF گزارش پیشرفت — بعد](evidence/after/backend-progress-pdf-after.png)

---

## ۷) چک‌لیست تکمیل‌شدهٔ §17

جزئیات و شواهد هر بند در `YARA-ACCEPTANCE-CHECKLIST.md` است. جمع‌بندی:

| بخش | وضعیت |
|---|---|
| A. برند و جهت‌گیری | **PASS** |
| B. دیزاین‌سیستم | **PASS** |
| C. وب‌سایت | **BLOCKED** — طراحی و validation کامل است؛ URLهای رسمی، endpoint فرم و فاوآیکون نهایی در ریپوها وجود ندارند |
| D. پنل مدیریت | **PASS** — با این محدودیت شفاف که مسیرهای authenticated با تست‌ها و تم مرکزی پوشش داده شدند، نه سشن زندهٔ لاگین‌شده |
| E. اپلیکیشن | **PASS** — با این محدودیت که دستگاه فیزیکی iOS/Android و TalkBack/VoiceOver در سندباکس نبود |
| F. مهندسی | **PASS** |
| G. دسترس‌پذیری و بومی‌سازی | **PASS** |
| H. تحویل و مستندات | **PASS** |

---

## ۸) کارهای باقی‌مانده و تصمیم‌های لازم

### مسدودکنندهٔ انتشار — نیازمند ورودی مالک محصول

1. **URLهای رسمی دانلود و شبکه‌های اجتماعی وب‌سایت:** ۱۲۳ لینک `href="#"` باقی مانده است (دانلود اپ، بازار، مایکت، گوگل‌پلی، اپ‌استور، اینستاگرام، تلگرام، لینکدین، واتساپ، یوتیوب، آپارات و چند کارت مقاله). در هیچ‌یک از چهار ریپو URL رسمی پیدا نشد و حدس‌زدن آن‌ها درست نیست.
2. **مقصد واقعی فرم‌های تماس/همکاری:** فرم‌ها validation و پیام وضعیت دارند اما خود کد صریحاً می‌گوید نسخهٔ نمایشی‌اند. بک‌اند endpoint تماس/همکاری ندارد. باید endpoint، CRM یا مقصد ایمیلی تأییدشده معرفی شود.
3. **لوگوی نهایی و مشتقات آن:** فاوآیکون وب‌سایت، آیکن/اسپلش اپ (فعلاً مارون قبلی) و هر جایگذاری نهایی لوگو منتظر asset رسمی شماست. در این تسک هیچ نشان جایگزینی ساخته نشد.

### بهبودهای بعدی پیشنهادی — به‌ترتیب اولویت

1. تست زندهٔ مسیرهای authenticated پنل روی محیط staging با کاربر تستی (دیالوگ، منو، جدول و فرم در هر دو تم).
2. تست دستی اپ روی دستگاه واقعی Android/iOS با TalkBack/VoiceOver، فونت بزرگ و چند اندازهٔ صفحه.
3. اعتبارسنجی رسمی PDF/UA و تست PDF با screen reader واقعی؛ Tagged بودن و استخراج معنایی اکنون پیاده‌سازی و با Poppler اثبات شده‌اند.
4. چرخاندن/باطل‌کردن توکن گیت‌هابی که در گفت‌وگو به اشتراک گذاشته شد، اگر تاکنون انجام نشده است؛ توکن در remoteها یا فایل‌های workspace ذخیره نشده است.

موارد ۳ تا ۵ فهرست قبلی—Tagged PDF/ToUnicode، حذف Vazirmatn و wrapperهای بلااستفاده، سبز شدن `tsc`، متغیر unused پنل و open-handle اپ—در مرحلهٔ closure انجام شدند و دیگر باقی‌مانده نیستند.

---

## ۹) امتیاز کیفیت نهایی

امتیازها بر اساس روبریک ۱۰۰ امتیازی Master Prompt و فقط با شواهد قابل‌بررسی داده شده‌اند. امتیاز عددی، مورد BLOCKED بخش C را به PASS تبدیل نمی‌کند.

### امتیاز کلی بر اساس دسته‌ها

| دسته | امتیاز |
|---|---:|
| کیفیت بصری و اجرای پریمیوم | ۲۳ از ۲۵ |
| یکدستی دیزاین‌سیستم | ۲۰ از ۲۰ |
| UX و درستی عملکرد | ۱۸ از ۲۰ |
| ریسپانسیو و RTL | ۹ از ۱۰ |
| دسترس‌پذیری | ۱۰ از ۱۰ |
| مهندسی و پرفورمنس | ۹ از ۱۰ |
| مستندات و تحویل | ۵ از ۵ |
| **مجموع** | **۹۴ از ۱۰۰** |

### امتیاز هر سطح

| سطح | امتیاز | دلیل فشرده |
|---|---:|---|
| وب‌سایت | **۸۹/۱۰۰** | هویت و اجرا قوی و متمرکز و تمیزکاری فونت/SVG بسته شد؛ کسر اصلی برای CTA/استور/سوشال بدون URL، فرم نمایشی و نبود فاوآیکون است — هر سه منتظر ورودی رسمی‌اند، نه نقص طراحی |
| پنل عملیات | **۹۵/۱۰۰** | تم کامل روشن/تیره، Estedad، lint/test/build سبز و بدون warning؛ کسر فقط برای نبود سشن زندهٔ authenticated در سندباکس |
| اپ بیمار | **۹۵/۱۰۰** | کامل‌ترین پوشش تست و دسترس‌پذیری، TypeScript سبز، Jest با خروج تمیز و دارک‌مود منسجم؛ کسر برای نبود تست دستگاه فیزیکی، بدهی سراسری Expo lint و آیکن منتظر لوگوی نهایی |
| PDF بک‌اند | **۹۷/۱۰۰** | پالت canonical، رندر فارسی، Tagged structure، `ActualText` و `ToUnicode` معنایی و packaging تولیدی فونت؛ کسر برای نبود اعتبارسنجی رسمی PDF/UA و تست screen reader زنده |

**جمع‌بندی نهایی:** تحول دیزاین‌سیستم و همهٔ موارد فنی قابل‌اقدام با کد/دارایی موجود کامل و verify شده‌اند. برای اعلام «آمادهٔ انتشار عمومی»، سه ورودی رسمی (URLها، مقصد فرم و asset لوگو) و اعتبارسنجی محیط زندهٔ authenticated/دستگاه فیزیکی لازم است؛ به همین دلیل امتیاز صادقانه ۹۴ است، نه ۱۰۰.

---

## پیوست — فهرست کامل فایل‌های تغییرکرده/جدید

### YARA_WEBSITE

```text
about.html
audience.html
blog/communicate-with-care-team.html
blog/index.html
blog/on-time-medication.html
blog/track-daily-symptoms.html
css/base/base.css
css/base/tokens.css
css/components/backdrop.css
css/components/header.css
css/pages/about.css
css/pages/audience.css
css/pages/blog-article.css
css/pages/blog-list.css
css/pages/partnership.css
css/sections/audience.css
css/sections/blog.css
css/sections/collaboration.css
css/sections/faq.css
css/sections/final-cta.css
css/sections/footer.css
css/sections/hero.css
css/sections/how-it-works.css
css/sections/journey.css
css/sections/platform.css
css/sections/trust.css
css/sections/why-yara.css
fonts/Estedad-Bold.woff2
fonts/Estedad-Medium.woff2
fonts/Estedad-OFL.txt
fonts/Estedad-Regular.woff2
fonts/Estedad-SemiBold.woff2
index.html
partnership.html
privacy.html
terms.html
```

### YARA_PANEL

```text
package-lock.json
package.json
public/index.html
src/app/DesignSystemProvider.jsx
src/app/DesignSystemProvider.test.jsx
src/assets/fonts/Estedad-Bold.woff2
src/assets/fonts/Estedad-Medium.woff2
src/assets/fonts/Estedad-OFL.txt
src/assets/fonts/Estedad-Regular.woff2
src/assets/fonts/Estedad-SemiBold.woff2
src/components/auth/AuthShell.jsx
src/components/dashboard/StatCard.jsx
src/components/layout/Sidebar.jsx
src/components/layout/ThemeModeToggle.jsx
src/components/layout/Topbar.jsx
src/components/prescriptions/PrescriptionFilters.jsx
src/components/prescriptions/PrescriptionTable.jsx
src/index.css
src/layouts/OperationsShell.jsx
src/pages/Admin/AdminOverviewPage.jsx
src/pages/Admin/AuditCenterPage.jsx
src/pages/Admin/analytics/AdminAnalyticsPage.jsx
src/pages/Login/LoginPage.jsx
src/pages/PrescriptionCreate/PrescriptionCreatePage.jsx
src/pages/PrescriptionTemplates/PrescriptionTemplatesPage.jsx
src/pages/Prescriptions/PrescriptionDetailsPage.jsx
src/pages/Prescriptions/PrescriptionsPage.jsx
src/pages/Register/RegisterPage.jsx
src/router/guards.jsx
src/theme.js
src/utils/passwordStrength.js
tailwind.config.js
```

### YARA_APP

```text
src/components/ui/Button.tsx
src/constants/colors.ts
src/constants/shadows.ts
src/theme/dark.ts
src/theme/dataViz.cvd.test.ts
src/theme/light.ts
src/theme/types.ts
visual/baselines/appText-hierarchy-light.json
visual/baselines/button-outline-dark.json
visual/baselines/button-primary-disabled-light.json
visual/baselines/button-primary-light.json
visual/baselines/card-light.json
visual/baselines/chart-failed-light.json
visual/baselines/chart-line-populated-dark.json
visual/baselines/chart-line-populated-light.json
visual/baselines/chart-summary-only-dark.json
visual/baselines/empty-state-dark.json
visual/baselines/empty-state-light.json
visual/baselines/input-error-light.json
visual/baselines/success-state-dark.json
visual/baselines/success-state-light.json
```

### YARA_BACKEND

```text
assets/fonts/Estedad-OFL.txt
assets/fonts/Estedad-Regular-pdf.ttf
assets/fonts/Estedad-Regular.ttf
scripts/build-pdf-font.py
src/modules/progress/pdf/pdf-document.ts
src/modules/progress/pdf/pdf.foundation.spec.ts
src/modules/progress/pdf/progress-pdf-renderer.service.ts
src/modules/progress/pdf/rtl-text.ts
src/modules/progress/pdf/ttf-metrics.ts
```

### بستهٔ اسناد داخل هر چهار ریپو

```text
docs/design-system/README.md
docs/design-system/tokens.json
docs/design-system/DESIGN-SYSTEMS-AUDIT-FA.md
docs/design-system/YARA-MASTER-PROMPT.md
docs/design-system/YARA-ACCEPTANCE-CHECKLIST.md
docs/design-system/YARA-FINAL-IMPLEMENTATION-REPORT-FA.md
docs/design-system/YARA-FOLLOW-UP-CLOSURE-REPORT-FA.md
docs/design-system/evidence/before/*
docs/design-system/evidence/after/*
docs/design-system/evidence/capture.js
```


---

## پیوست مرحلهٔ Closure — ۲۰۲۶-۱۰-۲۰

فهرست کامل فایل‌های مرحلهٔ دوم، دستورهای دقیق اجراشده و مواردی که عمداً حدس زده نشدند در
`YARA-FOLLOW-UP-CLOSURE-REPORT-FA.md` ثبت شده است. آن گزارش مرجع امتیازهای بازبینی‌شدهٔ
وب‌سایت ۸۹، پنل ۹۵، اپ ۹۵، PDF بک‌اند ۹۷ و مجموع ۹۴ از ۱۰۰ است.
