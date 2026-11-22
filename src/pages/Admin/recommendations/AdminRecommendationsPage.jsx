import React, { useState } from "react";

export default function AdminRecommendationsPage() {
  const [killSwitchActive, setKillSwitchActive] = useState(false);
  const [suppressedCategories, setSuppressedCategories] = useState([]);
  const [feedbackSuccess, setFeedbackSuccess] = useState("");

  const categories = [
    { key: "NEXT_BEST_ACTION", title: "قدم بعدی شما (Next Best Action)", desc: "اقدامات باز پرونده، پرداخت نوبت، پاسخ به پزشک", critical: true },
    { key: "SUGGESTED_DOCTORS", title: "پزشکان مناسب شما (Suggested Doctors)", desc: "پزشکان تأییدشده بر اساس تخصص‌های منتخب و جست‌وجوی اخیر" },
    { key: "CARE_CONTINUITY", title: "ادامه مراقبت شما (Care Continuity)", desc: "پیگیری نوبت، تمدید نسخه و یادآورهای ثبت‌شده" },
    { key: "RELEVANT_SERVICES", title: "خدمات مرتبط با شما (Relevant Services)", desc: "بررسی آنلاین آزمایش، نظر تخصصی دوم، ویزیت در منزل" },
    { key: "HEALTH_GOALS", title: "اهداف سلامت شما (Health Goals)", desc: "برنامه‌های سبک زندگی و پایش شاخص‌های حیاتی" },
    { key: "EDUCATIONAL_CONTENT", title: "مطالب و آموزش‌های مرتبط (Educational Content)", desc: "مقالات بازبینی‌شده علمی متناسب با علایق کاربر" },
    { key: "DISCOVERY", title: "پیشنهادهای تازه برای کشف (Discovery)", desc: "پویش‌های فصلی پایش سلامت و چکاپ همگانی" },
    { key: "HISTORY_FEEDBACK", title: "تاریخچه و بازخورد (Feedback & History)", desc: "ثبت بازخوردها و درخواست‌های عدم نمایش مجدد" },
  ];

  const handleToggleKillSwitch = () => {
    const next = !killSwitchActive;
    setKillSwitchActive(next);
    setFeedbackSuccess(next ? "کلید توقف اضطراری (Kill Switch) فعال شد." : "موتور به وضعیت عادی بازگشت.");
    setTimeout(() => setFeedbackSuccess(""), 4000);
  };

  const handleToggleCategory = (catKey) => {
    setSuppressedCategories((prev) =>
      prev.includes(catKey) ? prev.filter((c) => c !== catKey) : [...prev, catKey],
    );
  };

  return (
    <div className="p-6 max-w-6xl mx-auto text-right font-sans" dir="rtl">
      {/* Header */}
      <div className="flex justify-between items-center mb-6 border-b pb-4">
        <div>
          <h1 className="text-2xl font-bold text-gray-900">مدیریت و حاکمیت پیشنهادهای هوشمند (For You)</h1>
          <p className="text-sm text-gray-500 mt-1">
            نظارت بر پایپ‌لاین ۷ مرحله‌ای، کنترل کلید توقف اضطراری، و بررسی انطباق با قواعد غیرقابل‌مذاکره یارا
          </p>
        </div>
        <div className="flex items-center gap-3">
          <span className="text-xs bg-emerald-50 text-emerald-700 border border-emerald-200 px-3 py-1.5 rounded-full font-medium">
            نسخه فعال قواعد: 2026.11-R1
          </span>
        </div>
      </div>

      {feedbackSuccess && (
        <div className="mb-6 p-4 rounded-xl bg-blue-50 border border-blue-200 text-blue-800 text-sm font-medium">
          {feedbackSuccess}
        </div>
      )}

      {/* Emergency Kill Switch Card */}
      <div className={`mb-8 p-6 rounded-2xl border transition-colors ${killSwitchActive ? 'bg-red-50 border-red-300' : 'bg-white border-gray-200 shadow-sm'}`}>
        <div className="flex justify-between items-center">
          <div>
            <h2 className="text-lg font-bold text-gray-900 flex items-center gap-2">
              🚨 کلید توقف اضطراری (Emergency Kill Switch)
            </h2>
            <p className="text-sm text-gray-600 mt-1 max-w-2xl">
              در صورت فعال‌سازی، تمامی پردازش‌های شخصی‌سازی کلاینت و سرور متوقف شده و سیستم صرفاً خدمات عمومی و گردش‌کار حیاتی را سرو می‌کند.
            </p>
          </div>
          <button
            onClick={handleToggleKillSwitch}
            className={`px-5 py-2.5 rounded-xl font-bold text-sm transition-all ${
              killSwitchActive
                ? "bg-red-600 hover:bg-red-700 text-white shadow-md"
                : "bg-gray-100 hover:bg-gray-200 text-gray-700 border border-gray-300"
            }`}
          >
            {killSwitchActive ? "توقف فعال است (غیرفعال‌سازی)" : "فعال‌سازی توقف اضطراری"}
          </button>
        </div>
      </div>

      {/* Non-Negotiable Governance Invariants */}
      <div className="grid grid-cols-1 md:grid-cols-3 gap-4 mb-8">
        <div className="bg-slate-50 border border-slate-200 p-4 rounded-xl">
          <div className="text-sm font-bold text-slate-800 mb-1">🛡️ ضریب اسپانسری صفر</div>
          <div className="text-xs text-slate-600 leading-relaxed">
            هیچ وزن تجاری یا رتبه‌بندی اسپانسری در مسیرهای مراقبتی اعمال نمی‌شود (Sponsored Weight = 0).
          </div>
        </div>
        <div className="bg-slate-50 border border-slate-200 p-4 rounded-xl">
          <div className="text-sm font-bold text-slate-800 mb-1">🔒 عدم استنباط بیماری</div>
          <div className="text-xs text-slate-600 leading-relaxed">
            رفتار جست‌وجو و کلیک هرگز به عنوان بیماری یا تشخیص در پروفایل کاربر ثبت نمی‌شود.
          </div>
        </div>
        <div className="bg-slate-50 border border-slate-200 p-4 rounded-xl">
          <div className="text-sm font-bold text-slate-800 mb-1">⚖️ تفکیک کامل رضایت‌ها</div>
          <div className="text-xs text-slate-600 leading-relaxed">
            رد کردن شخصی‌سازی اختیاری هرگز مانع دریافت نوبت‌دهی یا خدمات اصلی کاربر نمی‌گردد.
          </div>
        </div>
      </div>

      {/* Categories Management Table */}
      <div className="bg-white border border-gray-200 rounded-2xl shadow-sm overflow-hidden mb-8">
        <div className="p-4 border-b bg-gray-50 flex justify-between items-center">
          <h3 className="font-bold text-gray-800 text-sm">وضعیت دسته‌های ۸ گانه موتور پیشنهادها</h3>
          <span className="text-xs text-gray-500">مجموع دسته‌ها: ۸</span>
        </div>
        <div className="divide-y divide-gray-100">
          {categories.map((cat) => {
            const isSuppressed = suppressedCategories.includes(cat.key);
            return (
              <div key={cat.key} className="p-4 flex items-center justify-between hover:bg-gray-50 transition-colors">
                <div>
                  <div className="flex items-center gap-2">
                    <span className="font-bold text-sm text-gray-900">{cat.title}</span>
                    {cat.critical && (
                      <span className="text-xs bg-amber-100 text-amber-800 px-2 py-0.5 rounded font-medium">
                        حساس / گردش‌کار
                      </span>
                    )}
                  </div>
                  <p className="text-xs text-gray-500 mt-1">{cat.desc}</p>
                </div>
                <div className="flex items-center gap-3">
                  <span className={`text-xs px-2.5 py-1 rounded-full font-medium ${isSuppressed ? 'bg-red-50 text-red-600 border border-red-200' : 'bg-emerald-50 text-emerald-700 border border-emerald-200'}`}>
                    {isSuppressed ? "غیرفعال (موقوف)" : "فعال"}
                  </span>
                  {!cat.critical && (
                    <button
                      onClick={() => handleToggleCategory(cat.key)}
                      className="text-xs text-blue-600 hover:text-blue-800 underline font-medium"
                    >
                      {isSuppressed ? "فعال‌سازی" : "توقف موقت"}
                    </button>
                  )}
                </div>
              </div>
            );
          })}
        </div>
      </div>
    </div>
  );
}
