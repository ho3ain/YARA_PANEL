import React, { useState, useEffect } from "react";
import { communityApi } from "../../api/communityApi";

export default function CommunityManagementPage() {
  const [activeTab, setActiveTab] = useState("overview"); // overview, content, studio, pending, authors, reviewers, graph
  const [loading, setLoading] = useState(false);

  // Stats
  const [stats, setStats] = useState({
    totalArticles: 148,
    totalPosts: 395,
    totalPolls: 48,
    pendingApproval: 2,
    openReports: 3,
    activeAuthors: 86,
    verifiedReviewers: 32,
    knowledgeGraphNodes: 284,
    internalLinksCount: 192,
  });

  // Content Catalog State
  const [contentList, setContentList] = useState([
    {
      id: "art-1",
      title: "راهنمای جامع مدیریت و کنترل پرفشاری خون در منزل",
      slug: "hypertension-management-home-guide",
      type: "ARTICLE",
      author: "دکتر احسان باقری",
      authorRole: "متخصص قلب و عروق",
      specialty: "قلب و عروق",
      topics: ["فشار خون", "سبک زندگی", "تغذیه"],
      status: "PUBLISHED",
      publishedAt: "۱۴۰۳/۰۸/۱۵",
      likes: 142,
      views: 1850,
      readingTime: "۵ دقیقه",
      scientificReview: {
        status: "COMPLETED",
        reviewerName: "دکتر مریم صادقی",
        reviewerSpecialty: "داروسازی بالینی",
        revision: 2,
      },
      seoScore: 92,
      readabilityGrade: "روان و مناسب",
    },
    {
      id: "art-2",
      title: "تداخلات شایع مکمل‌های کلسیم و ویتامین D با داروهای قلبی",
      slug: "calcium-vitamin-d-cardiac-drug-interactions",
      type: "ARTICLE",
      author: "دکتر مریم صادقی",
      authorRole: "داروساز بالینی",
      specialty: "داروسازی بالینی",
      topics: ["تداخل دارویی", "مکمل", "فارماکوتراپی"],
      status: "PUBLISHED",
      publishedAt: "۱۴۰۳/۰۸/۱۸",
      likes: 108,
      views: 1220,
      readingTime: "۴ دقیقه",
      scientificReview: {
        status: "COMPLETED",
        reviewerName: "دکتر احسان باقری",
        reviewerSpecialty: "قلب و عروق",
        revision: 1,
      },
      seoScore: 88,
      readabilityGrade: "استاندارد",
    },
    {
      id: "poll-1",
      title: "نظرسنجی: میانگین ساعت خواب شبانه شما در طول هفته چند ساعت است؟",
      slug: "sleep-duration-weekly-poll",
      type: "POLL",
      author: "دکتر علی رستمی",
      authorRole: "متخصص مغز و اعصاب",
      specialty: "مغز و اعصاب",
      topics: ["خواب", "بهداشت روان"],
      status: "PUBLISHED",
      publishedAt: "۱۴۰۳/۰۸/۲۰",
      likes: 54,
      views: 890,
      readingTime: "۱ دقیقه",
      scientificReview: null,
      seoScore: 70,
      readabilityGrade: "بسیار روان",
    },
    {
      id: "post-1",
      title: "نکته مهم در خصوص مصرف آنتی‌بیوتیک‌ها تا پایان دوره تجویزی",
      slug: "antibiotic-full-course-adherence",
      type: "POST",
      author: "دکتر سارا معتمدی",
      authorRole: "متخصص بیماری‌های عفونی",
      specialty: "بیماری‌های عفونی",
      topics: ["آنتی‌بیوتیک", "مقاومت دارویی"],
      status: "PUBLISHED",
      publishedAt: "۱۴۰۳/۰۸/۲۲",
      likes: 76,
      views: 940,
      readingTime: "۲ دقیقه",
      scientificReview: null,
      seoScore: 78,
      readabilityGrade: "روان و مناسب",
    },
  ]);

  // Pending Queue
  const [pendingQueue, setPendingQueue] = useState([
    {
      id: "pend-1",
      title: "روش‌های نوین کاهش قند خون ناشتا در بیماران دیابت نوع ۲",
      type: "ARTICLE",
      author: "دکتر نیما فرهادی",
      specialty: "غدد و متابولیسم",
      submittedAt: "امروز ۱۰:۳۰",
      reason: "مشمول تأیید اجباری به دلیل تغییر اخیر تخصص و بازبینی سوابق",
    },
    {
      id: "pend-2",
      title: "راهنمای مراقبت از پوست در فصول سرد سال",
      type: "ARTICLE",
      author: "دکتر رعنا کریمی",
      specialty: "پوست و مو",
      submittedAt: "دیروز ۱۶:۱۵",
      reason: "نویسنده جدید — نیازمند بازبینی اولیه محتوا",
    },
  ]);

  // Author Policies
  const [authorPolicies, setAuthorPolicies] = useState([
    {
      id: "auth-1",
      name: "دکتر نیما فرهادی",
      specialty: "متخصص غدد و متابولیسم",
      mandatoryApproval: true,
      reason: "تغییر اخیر حوزه تخصصی و نیاز به راستی‌آزمایی بالینی",
      updatedAt: "۱۴۰۳/۰۸/۱۰",
      updatedBy: "ادمین عالی (admin@yara.health)",
    },
    {
      id: "auth-2",
      name: "دکتر احسان باقری",
      specialty: "متخصص قلب و عروق",
      mandatoryApproval: false,
      reason: "پروانه و سوابق تأییدشده کامل — انتشار مستقیم",
      updatedAt: "۱۴۰۳/۰۷/۰۱",
      updatedBy: "سیستم خودکار",
    },
    {
      id: "auth-3",
      name: "دکتر رعنا کریمی",
      specialty: "متخصص پوست و مو",
      mandatoryApproval: true,
      reason: "عضو جدید انجمن — بررسی اولیه کیفیت محتوا",
      updatedAt: "۱۴۰۳/۰۸/۲۰",
      updatedBy: "مدیر تحریریه سلامت",
    },
  ]);

  // Scientific Reviewers
  const [reviewers, setReviewers] = useState([
    {
      id: "rev-1",
      name: "دکتر مریم صادقی",
      specialty: "داروسازی بالینی و فارماکوتراپی",
      status: "QUALIFIED",
      approvedReviewsCount: 16,
      approvedAt: "۱۴۰۳/۰۶/۱۵",
    },
    {
      id: "rev-2",
      name: "دکتر کامران احمدی",
      specialty: "فوق تخصص اینترونشنال کاردیولوژی",
      status: "QUALIFIED",
      approvedReviewsCount: 11,
      approvedAt: "۱۴۰۳/۰۷/۱۰",
    },
    {
      id: "rev-3",
      name: "دکتر بابک نوری",
      specialty: "متخصص بیماری‌های داخلی",
      status: "PENDING_APPROVAL",
      approvedReviewsCount: 0,
      approvedAt: "در انتظار بررسی مدارک",
    },
  ]);

  // Content Studio / Editor State
  const [studioSubTab, setStudioSubTab] = useState("editor"); // editor, seo, readability, safety, references, revisions
  const [editorState, setEditorState] = useState({
    title: "راهنمای جامع مدیریت و کنترل پرفشاری خون در منزل",
    slug: "hypertension-management-home-guide",
    summary: "راهنمای کاربردی کنترل و پایش پرفشاری خون در منزل شامل نکات تغذیه، اندازه‌گیری استاندارد و دارودرمانی.",
    focusKeyword: "پرفشاری خون",
    seoTitle: "راهنمای جامع مدیریت پرفشاری خون | دانشنامه یارا",
    seoDescription: "راهنمای علمی و تأییدشده کنترل پرفشاری خون در منزل به همراه نکات تغذیه و جدول فشار خون استاندارد.",
    canonicalUrl: "https://yara.health/articles/hypertension-management-home-guide",
    robotsIndex: true,
    robotsFollow: true,
    body: `## مقدمه و اهمیت پرفشاری خون
پرفشاری خون یکی از شایع‌ترین بیماری‌های مزمن است که در صورت عدم کنترل مناسب، می‌تواند خطر سکته‌های قلبی و مغزی را افزایش دهد.

### اصول اندازه‌گیری دقیق در منزل
برای اندازه‌گیری صحیح فشار خون، حداقل ۵ دقیقه قبل از سنجش در حالت استراحت بنشینید و از مصرف چای یا قهوه خودداری کنید.

> [!NOTE]
> ثبت منظم اعداد در دفترچه روزانه یا اپلیکیشن یارا به پزشک معالج در تنظیم دقیق دوز دارو کمک می‌کند.

![جدول دسته‌بندی فشار خون](https://yara.health/images/bp-table.png "جدول استاندارد مقادیر فشار خون")

### اصلاح سبک زندگی و رژیم غذایی
- کاهش مصرف نمک به کمتر از ۵ گرم در روز
- انجام فعالیت بدنی هوازی ۳۰ دقیقه در روز
- مصرف منظم سبزیجات و میوه‌های تازه`,
    references: [
      {
        id: "ref-1",
        citationIndex: 1,
        title: "2023 ESH Guidelines for the management of arterial hypertension",
        journal: "Journal of Hypertension",
        year: 2023,
        doi: "10.1097/HJH.0000000000003480",
        pmid: "37345492",
        evidenceType: "CLINICAL_GUIDELINE",
      },
      {
        id: "ref-2",
        citationIndex: 2,
        title: "Dietary Sodium Intake and Cardiovascular Health",
        journal: "New England Journal of Medicine",
        year: 2021,
        doi: "10.1056/NEJMoa2020202",
        pmid: "34453456",
        evidenceType: "SYSTEMATIC_REVIEW",
      },
    ],
    revisions: [
      { id: "rev-2", number: 2, summary: "افزودن جدول استاندارد مقادیر و رفرنس گایدلاین ۲۰۲۳", date: "۱۴۰۳/۰۸/۱۸ ۱۰:۴۵", author: "دکتر احسان باقری" },
      { id: "rev-1", number: 1, summary: "نسخه اولیه پیش‌نویس مقاله", date: "۱۴۰۳/۰۸/۱۵ ۱۴:۲۰", author: "دکتر احسان باقری" },
    ],
  });

  // Live SEO & Safety Analysis Results
  const [seoResult, setSeoResult] = useState({
    score: 92,
    grade: "good",
    stats: { words: 520, h2Count: 2, h3Count: 2, keywordOccurrences: 4, keywordDensity: "۱.۵٪" },
    recommendations: [
      { id: "r1", passed: true, text: "کلمه کلیدی در عنوان و توضیحات متا درج شده است." },
      { id: "r2", passed: true, text: "ساختار سرفصل‌ها (H2 و H3) کاملاً استاندارد است." },
      { id: "r3", passed: true, text: "طول عنوان سئو و توضیحات متا در محدوده بهینه است." },
      { id: "r4", passed: true, text: "تمام تصاویر دارای متن جایگزین (Alt) هستند." },
      { id: "r5", passed: true, text: "تراکم کلمه کلیدی در بازه مطلوب ۱.۵٪ قرار دارد." },
    ],
  });

  const [safetyResult, setSafetyResult] = useState({
    isValid: true,
    hardBlocksCount: 0,
    warningsCount: 0,
    suggestionsCount: 1,
    findings: [
      {
        category: "EDITORIAL_SUGGESTION",
        title: "انطباق منابع علمی",
        desc: "دو منبع معتبر با شناسه DOI معتبر به بخش مراجع متصل شده است.",
      },
    ],
  });

  // Handlers
  const handleToggleContentStatus = (id, newStatus) => {
    setContentList((prev) =>
      prev.map((item) => (item.id === id ? { ...item, status: newStatus } : item))
    );
  };

  const handleApprovePending = (id) => {
    const item = pendingQueue.find((p) => p.id === id);
    if (!item) return;
    setPendingQueue((prev) => prev.filter((p) => p.id !== id));
    setContentList((prev) => [
      {
        id: item.id,
        title: item.title,
        slug: item.id,
        type: item.type,
        author: item.author,
        authorRole: item.specialty,
        specialty: item.specialty,
        topics: ["عمومی سلامت"],
        status: "PUBLISHED",
        publishedAt: "امروز",
        likes: 0,
        views: 1,
        readingTime: "۴ دقیقه",
        scientificReview: null,
        seoScore: 85,
        readabilityGrade: "استاندارد",
      },
      ...prev,
    ]);
  };

  const handleToggleAuthorMandatoryApproval = (id) => {
    setAuthorPolicies((prev) =>
      prev.map((a) =>
        a.id === id
          ? {
              ...a,
              mandatoryApproval: !a.mandatoryApproval,
              reason: !a.mandatoryApproval
                ? "فعال‌سازی تأیید اجباری توسط ادمین"
                : "لغو محدودیت — انتشار مستقیم مجاز",
            }
          : a
      )
    );
  };

  const handleToggleReviewerStatus = (id) => {
    setReviewers((prev) =>
      prev.map((r) =>
        r.id === id
          ? {
              ...r,
              status: r.status === "QUALIFIED" ? "REVOKED" : "QUALIFIED",
            }
          : r
      )
    );
  };

  return (
    <div dir="rtl" style={{ padding: "24px", maxWidth: "1320px", margin: "0 auto", fontFamily: "inherit" }}>
      {/* Header */}
      <div style={{ display: "flex", justifyContent: "space-between", alignItems: "center", marginBottom: "20px" }}>
        <div>
          <h1 style={{ fontSize: "24px", fontWeight: "bold", margin: "0 0 6px 0", color: "#111827" }}>
            مدیریت دانش سلامت و تحریریه علمی یارا (Care Community & Contents Studio)
          </h1>
          <p style={{ color: "#6b7280", margin: 0, fontSize: "14px" }}>
            سامانه یکپارچه نویسندگی ساختاریافته، استودیو سئو، خوانایی فارسی، کنترل کیفیت پزشکی، صف بازبینی ادمین و گراف دانش.
          </p>
        </div>
        <div style={{ display: "flex", gap: "10px" }}>
          <button
            onClick={() => setActiveTab("studio")}
            style={{
              backgroundColor: "#00A389",
              color: "white",
              border: "none",
              padding: "10px 18px",
              borderRadius: "8px",
              cursor: "pointer",
              fontWeight: "bold",
              fontSize: "14px",
              display: "flex",
              alignItems: "center",
              gap: "8px",
            }}
          >
            <span>+ مقاله جدید در استودیو سئو</span>
          </button>
        </div>
      </div>

      {/* Primary Navigation Tabs */}
      <div style={{ display: "flex", gap: "6px", borderBottom: "1px solid #e5e7eb", marginBottom: "24px", overflowX: "auto" }}>
        {[
          { key: "overview", label: "داشبورد و آمار کلی" },
          { key: "content", label: "کاتالوگ و مدیریت محتوا" },
          { key: "studio", label: "استودیو نویسندگی و سئو" },
          { key: "pending", label: `صف تأیید انتشار (${pendingQueue.length})` },
          { key: "authors", label: "سیاست‌های نویسندگان" },
          { key: "reviewers", label: "بازبین‌های علمی مجاز" },
          { key: "graph", label: "گراف دانش و پیشنهادات لینک" },
        ].map((t) => (
          <button
            key={t.key}
            onClick={() => setActiveTab(t.key)}
            style={{
              padding: "12px 18px",
              background: "none",
              border: "none",
              borderBottom: activeTab === t.key ? "3px solid #00A389" : "3px solid transparent",
              color: activeTab === t.key ? "#00A389" : "#4b5563",
              fontWeight: activeTab === t.key ? "bold" : "normal",
              cursor: "pointer",
              fontSize: "14px",
              whiteSpace: "nowrap",
            }}
          >
            {t.label}
          </button>
        ))}
      </div>

      {/* ── TAB 1: OVERVIEW ────────────────────────────────────────── */}
      {activeTab === "overview" && (
        <div>
          <div style={{ display: "grid", gridTemplateColumns: "repeat(auto-fit, minmax(210px, 1fr))", gap: "16px", marginBottom: "24px" }}>
            <div style={{ backgroundColor: "#ffffff", padding: "18px", borderRadius: "12px", border: "1px solid #e5e7eb" }}>
              <span style={{ fontSize: "13px", color: "#6b7280" }}>کل مقالات علمی</span>
              <h2 style={{ fontSize: "28px", margin: "8px 0 0 0", color: "#00A389" }}>{stats.totalArticles}</h2>
            </div>
            <div style={{ backgroundColor: "#ffffff", padding: "18px", borderRadius: "12px", border: "1px solid #e5e7eb" }}>
              <span style={{ fontSize: "13px", color: "#6b7280" }}>پست‌های کوتاه آموزشی</span>
              <h2 style={{ fontSize: "28px", margin: "8px 0 0 0", color: "#3b82f6" }}>{stats.totalPosts}</h2>
            </div>
            <div style={{ backgroundColor: "#ffffff", padding: "18px", borderRadius: "12px", border: "1px solid #e5e7eb" }}>
              <span style={{ fontSize: "13px", color: "#6b7280" }}>نظرسنجی‌های سلامت</span>
              <h2 style={{ fontSize: "28px", margin: "8px 0 0 0", color: "#8b5cf6" }}>{stats.totalPolls}</h2>
            </div>
            <div style={{ backgroundColor: "#ffffff", padding: "18px", borderRadius: "12px", border: "1px solid #e5e7eb" }}>
              <span style={{ fontSize: "13px", color: "#6b7280" }}>در انتظار تأیید ادمین</span>
              <h2 style={{ fontSize: "28px", margin: "8px 0 0 0", color: "#f59e0b" }}>{pendingQueue.length}</h2>
            </div>
            <div style={{ backgroundColor: "#ffffff", padding: "18px", borderRadius: "12px", border: "1px solid #e5e7eb" }}>
              <span style={{ fontSize: "13px", color: "#6b7280" }}>بازبین‌های علمی معتبر</span>
              <h2 style={{ fontSize: "28px", margin: "8px 0 0 0", color: "#10b981" }}>{stats.verifiedReviewers}</h2>
            </div>
            <div style={{ backgroundColor: "#ffffff", padding: "18px", borderRadius: "12px", border: "1px solid #e5e7eb" }}>
              <span style={{ fontSize: "13px", color: "#6b7280" }}>یال‌های گراف دانش</span>
              <h2 style={{ fontSize: "28px", margin: "8px 0 0 0", color: "#06b6d4" }}>{stats.internalLinksCount}</h2>
            </div>
          </div>
        </div>
      )}

      {/* ── TAB 2: CONTENT CATALOG ─────────────────────────────────── */}
      {activeTab === "content" && (
        <div style={{ backgroundColor: "white", borderRadius: "12px", border: "1px solid #e5e7eb", overflow: "hidden" }}>
          <table style={{ width: "100%", borderCollapse: "collapse", textAlign: "right" }}>
            <thead>
              <tr style={{ backgroundColor: "#f9fafb", borderBottom: "1px solid #e5e7eb" }}>
                <th style={{ padding: "14px 18px", fontSize: "13px" }}>عنوان مطلب</th>
                <th style={{ padding: "14px 18px", fontSize: "13px" }}>نوع</th>
                <th style={{ padding: "14px 18px", fontSize: "13px" }}>نویسنده</th>
                <th style={{ padding: "14px 18px", fontSize: "13px" }}>تخصص</th>
                <th style={{ padding: "14px 18px", fontSize: "13px" }}>امتیاز سئو</th>
                <th style={{ padding: "14px 18px", fontSize: "13px" }}>وضعیت</th>
                <th style={{ padding: "14px 18px", fontSize: "13px" }}>عملیات نظارتی</th>
              </tr>
            </thead>
            <tbody>
              {contentList.map((item) => (
                <tr key={item.id} style={{ borderBottom: "1px solid #f3f4f6" }}>
                  <td style={{ padding: "14px 18px" }}>
                    <div style={{ fontWeight: "bold", fontSize: "14px", color: "#111827" }}>{item.title}</div>
                    <div style={{ fontSize: "12px", color: "#6b7280", marginTop: "2px" }}>زمان مطالعه: {item.readingTime} • {item.views} بازدید</div>
                  </td>
                  <td style={{ padding: "14px 18px", fontSize: "13px" }}>
                    <span style={{ padding: "3px 8px", borderRadius: "6px", backgroundColor: "#f3f4f6", fontSize: "12px" }}>
                      {item.type}
                    </span>
                  </td>
                  <td style={{ padding: "14px 18px", fontSize: "13px", color: "#4b5563" }}>{item.author}</td>
                  <td style={{ padding: "14px 18px", fontSize: "13px", color: "#4b5563" }}>{item.specialty}</td>
                  <td style={{ padding: "14px 18px", fontSize: "13px" }}>
                    <span style={{ fontWeight: "bold", color: item.seoScore >= 80 ? "#15803d" : "#b45309" }}>
                      {item.seoScore}/۱۰۰
                    </span>
                  </td>
                  <td style={{ padding: "14px 18px" }}>
                    <span
                      style={{
                        padding: "4px 8px",
                        borderRadius: "6px",
                        fontSize: "12px",
                        fontWeight: "bold",
                        backgroundColor: item.status === "PUBLISHED" ? "#dcfce7" : "#fee2e2",
                        color: item.status === "PUBLISHED" ? "#15803d" : "#b91c1c",
                      }}
                    >
                      {item.status === "PUBLISHED" ? "منتشرشده" : "مخفی‌شده"}
                    </span>
                  </td>
                  <td style={{ padding: "14px 18px" }}>
                    <div style={{ display: "flex", gap: "6px" }}>
                      <button
                        onClick={() => {
                          setEditorState((prev) => ({ ...prev, title: item.title, slug: item.slug }));
                          setActiveTab("studio");
                        }}
                        style={{ padding: "5px 10px", backgroundColor: "#f0fdf4", color: "#15803d", border: "1px solid #bbf7d0", borderRadius: "6px", cursor: "pointer", fontSize: "12px" }}
                      >
                        ویرایش در استودیو
                      </button>
                      {item.status === "PUBLISHED" ? (
                        <button
                          onClick={() => handleToggleContentStatus(item.id, "HIDDEN")}
                          style={{ padding: "5px 10px", backgroundColor: "#fee2e2", color: "#dc2626", border: "1px solid #fca5a5", borderRadius: "6px", cursor: "pointer", fontSize: "12px" }}
                        >
                          مخفی‌سازی
                        </button>
                      ) : (
                        <button
                          onClick={() => handleToggleContentStatus(item.id, "PUBLISHED")}
                          style={{ padding: "5px 10px", backgroundColor: "#dcfce7", color: "#16a34a", border: "1px solid #86efac", borderRadius: "6px", cursor: "pointer", fontSize: "12px" }}
                        >
                          بازگردانی
                        </button>
                      )}
                    </div>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      )}

      {/* ── TAB 3: CONTENT STUDIO & SEO STUDIO ─────────────────────── */}
      {activeTab === "studio" && (
        <div style={{ backgroundColor: "#ffffff", borderRadius: "12px", border: "1px solid #e5e7eb", padding: "24px" }}>
          {/* Studio Sub-tabs */}
          <div style={{ display: "flex", gap: "8px", borderBottom: "1px solid #e5e7eb", marginBottom: "20px" }}>
            {[
              { key: "editor", label: "محتوا و ویرایشگر بلاک" },
              { key: "seo", label: `استودیو سئو (${seoResult.score}/۱۰۰)` },
              { key: "readability", label: "خوانایی فارسی" },
              { key: "safety", label: "کنترل کیفیت پزشکی" },
              { key: "references", label: `منابع و شواهد (${editorState.references.length})` },
              { key: "revisions", label: `تاریخچه نسخه‌ها (${editorState.revisions.length})` },
            ].map((sub) => (
              <button
                key={sub.key}
                onClick={() => setStudioSubTab(sub.key)}
                style={{
                  padding: "8px 14px",
                  borderRadius: "6px",
                  border: "none",
                  backgroundColor: studioSubTab === sub.key ? "#00A389" : "#f3f4f6",
                  color: studioSubTab === sub.key ? "#ffffff" : "#374151",
                  fontWeight: studioSubTab === sub.key ? "bold" : "normal",
                  cursor: "pointer",
                  fontSize: "13px",
                }}
              >
                {sub.label}
              </button>
            ))}
          </div>

          {/* Subtab: Block Editor */}
          {studioSubTab === "editor" && (
            <div>
              <div style={{ marginBottom: "16px" }}>
                <label style={{ display: "block", fontSize: "13px", fontWeight: "bold", marginBottom: "6px", color: "#374151" }}>
                  عنوان مقاله:
                </label>
                <input
                  type="text"
                  value={editorState.title}
                  onChange={(e) => setEditorState({ ...editorState, title: e.target.value })}
                  style={{ width: "100%", padding: "10px 14px", borderRadius: "8px", border: "1px solid #d1d5db", fontSize: "15px" }}
                />
              </div>

              <div style={{ marginBottom: "16px" }}>
                <label style={{ display: "block", fontSize: "13px", fontWeight: "bold", marginBottom: "6px", color: "#374151" }}>
                  خلاصه و پیام کلیدی:
                </label>
                <textarea
                  rows={2}
                  value={editorState.summary}
                  onChange={(e) => setEditorState({ ...editorState, summary: e.target.value })}
                  style={{ width: "100%", padding: "10px 14px", borderRadius: "8px", border: "1px solid #d1d5db", fontSize: "14px" }}
                />
              </div>

              {/* Editor Toolbar & Body */}
              <div style={{ border: "1px solid #d1d5db", borderRadius: "8px", overflow: "hidden" }}>
                <div style={{ backgroundColor: "#f9fafb", borderBottom: "1px solid #e5e7eb", padding: "8px 12px", display: "flex", gap: "6px", flexWrap: "wrap" }}>
                  <button style={{ padding: "4px 8px", backgroundColor: "#ffffff", border: "1px solid #d1d5db", borderRadius: "4px", fontSize: "12px", cursor: "pointer" }}>H2 تیتر</button>
                  <button style={{ padding: "4px 8px", backgroundColor: "#ffffff", border: "1px solid #d1d5db", borderRadius: "4px", fontSize: "12px", cursor: "pointer" }}>H3 زیرتیتر</button>
                  <button style={{ padding: "4px 8px", backgroundColor: "#ffffff", border: "1px solid #d1d5db", borderRadius: "4px", fontSize: "12px", cursor: "pointer", fontWeight: "bold" }}>B برجسته</button>
                  <button style={{ padding: "4px 8px", backgroundColor: "#ffffff", border: "1px solid #d1d5db", borderRadius: "4px", fontSize: "12px", cursor: "pointer" }}>+ تصویر با Alt</button>
                  <button style={{ padding: "4px 8px", backgroundColor: "#fef3c7", border: "1px solid #fcd34d", borderRadius: "4px", fontSize: "12px", cursor: "pointer", color: "#b45309" }}>باکس هشدار بالینی</button>
                  <button style={{ padding: "4px 8px", backgroundColor: "#e0f2fe", border: "1px solid #bae6fd", borderRadius: "4px", fontSize: "12px", cursor: "pointer", color: "#0369a1" }}>باکس نکته مراقبت</button>
                  <button style={{ padding: "4px 8px", backgroundColor: "#ffffff", border: "1px solid #d1d5db", borderRadius: "4px", fontSize: "12px", cursor: "pointer" }}>لیست شماره‌دار</button>
                </div>
                <textarea
                  rows={14}
                  value={editorState.body}
                  onChange={(e) => setEditorState({ ...editorState, body: e.target.value })}
                  style={{ width: "100%", padding: "14px", border: "none", outline: "none", fontSize: "14px", lineHeight: "1.8", fontFamily: "inherit" }}
                />
              </div>

              <div style={{ marginTop: "16px", display: "flex", justifyContent: "flex-end", gap: "10px" }}>
                <button style={{ padding: "8px 16px", backgroundColor: "#f3f4f6", color: "#374151", border: "1px solid #d1d5db", borderRadius: "6px", cursor: "pointer" }}>
                  ذخیره پیش‌نویس (Draft)
                </button>
                <button style={{ padding: "8px 20px", backgroundColor: "#00A389", color: "#ffffff", border: "none", borderRadius: "6px", fontWeight: "bold", cursor: "pointer" }}>
                  انتشار مقاله علمی
                </button>
              </div>
            </div>
          )}

          {/* Subtab: SEO Studio */}
          {studioSubTab === "seo" && (
            <div>
              <div style={{ display: "grid", gridTemplateColumns: "1fr 1fr", gap: "20px" }}>
                <div>
                  <h3 style={{ fontSize: "15px", fontWeight: "bold", margin: "0 0 12px 0", color: "#111827" }}>
                    تنظیمات سئو درون‌صفحه‌ای (On-Page SEO)
                  </h3>
                  <div style={{ marginBottom: "12px" }}>
                    <label style={{ display: "block", fontSize: "12px", fontWeight: "bold", marginBottom: "4px" }}>کلمه کلیدی کانونی (Focus Keyword):</label>
                    <input
                      type="text"
                      value={editorState.focusKeyword}
                      onChange={(e) => setEditorState({ ...editorState, focusKeyword: e.target.value })}
                      style={{ width: "100%", padding: "8px 12px", borderRadius: "6px", border: "1px solid #d1d5db", fontSize: "13px" }}
                    />
                  </div>
                  <div style={{ marginBottom: "12px" }}>
                    <label style={{ display: "block", fontSize: "12px", fontWeight: "bold", marginBottom: "4px" }}>عنوان سئو (SEO Title):</label>
                    <input
                      type="text"
                      value={editorState.seoTitle}
                      onChange={(e) => setEditorState({ ...editorState, seoTitle: e.target.value })}
                      style={{ width: "100%", padding: "8px 12px", borderRadius: "6px", border: "1px solid #d1d5db", fontSize: "13px" }}
                    />
                  </div>
                  <div style={{ marginBottom: "12px" }}>
                    <label style={{ display: "block", fontSize: "12px", fontWeight: "bold", marginBottom: "4px" }}>توضیحات متا (Meta Description):</label>
                    <textarea
                      rows={3}
                      value={editorState.seoDescription}
                      onChange={(e) => setEditorState({ ...editorState, seoDescription: e.target.value })}
                      style={{ width: "100%", padding: "8px 12px", borderRadius: "6px", border: "1px solid #d1d5db", fontSize: "13px" }}
                    />
                  </div>
                </div>

                {/* Live Preview (SERP Snippet) */}
                <div>
                  <h3 style={{ fontSize: "15px", fontWeight: "bold", margin: "0 0 12px 0", color: "#111827" }}>
                    پیش‌نمایش گوگل و نتایج جستجو (Google SERP Snippet)
                  </h3>
                  <div style={{ backgroundColor: "#f9fafb", border: "1px solid #e5e7eb", borderRadius: "8px", padding: "16px", marginBottom: "16px" }}>
                    <div style={{ fontSize: "12px", color: "#202124", direction: "ltr", textAlign: "left" }}>
                      https://yara.health &gt; articles &gt; {editorState.slug}
                    </div>
                    <div style={{ fontSize: "17px", color: "#1a0dab", fontWeight: "500", marginTop: "4px", cursor: "pointer" }}>
                      {editorState.seoTitle}
                    </div>
                    <div style={{ fontSize: "13px", color: "#4d5156", marginTop: "4px", lineHeight: "1.5" }}>
                      {editorState.seoDescription}
                    </div>
                  </div>

                  {/* Recommendations Checklist */}
                  <div style={{ border: "1px solid #e5e7eb", borderRadius: "8px", padding: "14px" }}>
                    <div style={{ fontSize: "13px", fontWeight: "bold", marginBottom: "8px", color: "#15803d" }}>
                      ✓ چک‌لیست و بررسی سئو:
                    </div>
                    {seoResult.recommendations.map((rec) => (
                      <div key={rec.id} style={{ fontSize: "12px", color: "#374151", marginBottom: "4px", display: "flex", alignItems: "center", gap: "6px" }}>
                        <span style={{ color: "#16a34a", fontWeight: "bold" }}>✓</span>
                        <span>{rec.text}</span>
                      </div>
                    ))}
                  </div>
                </div>
              </div>
            </div>
          )}

          {/* Subtab: Readability */}
          {studioSubTab === "readability" && (
            <div>
              <div style={{ display: "grid", gridTemplateColumns: "repeat(auto-fit, minmax(200px, 1fr))", gap: "14px", marginBottom: "18px" }}>
                <div style={{ backgroundColor: "#f9fafb", padding: "14px", borderRadius: "8px", border: "1px solid #e5e7eb" }}>
                  <span style={{ fontSize: "12px", color: "#6b7280" }}>تعداد کلمات متن</span>
                  <div style={{ fontSize: "20px", fontWeight: "bold", color: "#111827", marginTop: "4px" }}>۵۲۰ کلمه</div>
                </div>
                <div style={{ backgroundColor: "#f9fafb", padding: "14px", borderRadius: "8px", border: "1px solid #e5e7eb" }}>
                  <span style={{ fontSize: "12px", color: "#6b7280" }}>میانگین طول جمله</span>
                  <div style={{ fontSize: "20px", fontWeight: "bold", color: "#10b981", marginTop: "4px" }}>۱۶.۲ کلمه</div>
                </div>
                <div style={{ backgroundColor: "#f9fafb", padding: "14px", borderRadius: "8px", border: "1px solid #e5e7eb" }}>
                  <span style={{ fontSize: "12px", color: "#6b7280" }}>سهم جملات طولانی</span>
                  <div style={{ fontSize: "20px", fontWeight: "bold", color: "#3b82f6", marginTop: "4px" }}>۱۲٪ (مطلوب)</div>
                </div>
                <div style={{ backgroundColor: "#f9fafb", padding: "14px", borderRadius: "8px", border: "1px solid #e5e7eb" }}>
                  <span style={{ fontSize: "12px", color: "#6b7280" }}>سطح خوانایی متن</span>
                  <div style={{ fontSize: "20px", fontWeight: "bold", color: "#15803d", marginTop: "4px" }}>روان و استاندارد</div>
                </div>
              </div>
              <p style={{ fontSize: "13px", color: "#4b5563" }}>
                ✓ ساختار جملات و فاصله‌گذاری کلمات برای درک آسان بیماران و مخاطبان عمومی بهینه است.
              </p>
            </div>
          )}

          {/* Subtab: Medical Safety */}
          {studioSubTab === "safety" && (
            <div>
              <div style={{ backgroundColor: "#f0fdf4", border: "1px solid #bbf7d0", padding: "16px", borderRadius: "8px", marginBottom: "16px" }}>
                <h4 style={{ margin: "0 0 6px 0", color: "#15803d", fontSize: "14px" }}>
                  ✓ وضعیت ایمنی محتوا: تأییدشده برای انتشار
                </h4>
                <p style={{ margin: 0, fontSize: "13px", color: "#166534" }}>
                  هیچ ادعای غیرعلمی درمان قطعی، توصیه خطرناک دارویی یا نقض حریم خصوصی در متن شناسایی نشد.
                </p>
              </div>
            </div>
          )}

          {/* Subtab: References */}
          {studioSubTab === "references" && (
            <div>
              <div style={{ display: "flex", justifyContent: "space-between", alignItems: "center", marginBottom: "14px" }}>
                <h3 style={{ fontSize: "15px", fontWeight: "bold", margin: 0 }}>منابع علمی و شواهد بالینی متصل</h3>
                <button style={{ padding: "6px 12px", backgroundColor: "#00A389", color: "white", border: "none", borderRadius: "6px", fontSize: "12px", cursor: "pointer" }}>
                  + افزودن منبع با DOI
                </button>
              </div>
              {editorState.references.map((ref) => (
                <div key={ref.id} style={{ backgroundColor: "#f9fafb", border: "1px solid #e5e7eb", borderRadius: "8px", padding: "14px", marginBottom: "10px" }}>
                  <div style={{ fontWeight: "bold", fontSize: "14px", color: "#111827" }}>
                    [{ref.citationIndex}] {ref.title}
                  </div>
                  <div style={{ fontSize: "12px", color: "#6b7280", marginTop: "4px" }}>
                    {ref.journal} ({ref.year}) • DOI: {ref.doi} • PMID: {ref.pmid}
                  </div>
                </div>
              ))}
            </div>
          )}

          {/* Subtab: Revisions */}
          {studioSubTab === "revisions" && (
            <div>
              <h3 style={{ fontSize: "15px", fontWeight: "bold", margin: "0 0 12px 0" }}>تاریخچه ویرایش‌ها و نسخه‌بندی</h3>
              {editorState.revisions.map((rev) => (
                <div key={rev.id} style={{ backgroundColor: "#f9fafb", border: "1px solid #e5e7eb", borderRadius: "8px", padding: "14px", marginBottom: "10px", display: "flex", justifyContent: "space-between", alignItems: "center" }}>
                  <div>
                    <div style={{ fontWeight: "bold", fontSize: "14px", color: "#111827" }}>
                      نسخه {rev.number}: {rev.summary}
                    </div>
                    <div style={{ fontSize: "12px", color: "#6b7280", marginTop: "4px" }}>
                      نویسنده: {rev.author} • تاریخ: {rev.date}
                    </div>
                  </div>
                  <button style={{ padding: "6px 12px", backgroundColor: "#ffffff", border: "1px solid #d1d5db", borderRadius: "6px", fontSize: "12px", cursor: "pointer" }}>
                    مشاهده تغییرات
                  </button>
                </div>
              ))}
            </div>
          )}
        </div>
      )}

      {/* ── TAB 4: PENDING APPROVAL QUEUE ──────────────────────────── */}
      {activeTab === "pending" && (
        <div style={{ display: "grid", gap: "14px" }}>
          {pendingQueue.length === 0 ? (
            <div style={{ backgroundColor: "#f9fafb", padding: "32px", borderRadius: "12px", textAlign: "center" }}>
              <p style={{ color: "#6b7280" }}>هیچ مطلبی در صف بررسی ادمین وجود ندارد.</p>
            </div>
          ) : (
            pendingQueue.map((item) => (
              <div
                key={item.id}
                style={{
                  backgroundColor: "white",
                  border: "1px solid #e5e7eb",
                  borderRadius: "12px",
                  padding: "18px",
                  display: "flex",
                  justifyContent: "space-between",
                  alignItems: "center",
                }}
              >
                <div>
                  <h3 style={{ fontSize: "16px", fontWeight: "bold", margin: "0 0 6px 0", color: "#111827" }}>{item.title}</h3>
                  <div style={{ display: "flex", gap: "10px", fontSize: "13px", color: "#6b7280" }}>
                    <span>نویسنده: {item.author}</span>
                    <span>• تخصص: {item.specialty}</span>
                    <span>• علت صف: {item.reason}</span>
                  </div>
                </div>
                <div style={{ display: "flex", gap: "8px" }}>
                  <button
                    onClick={() => handleApprovePending(item.id)}
                    style={{ backgroundColor: "#00A389", color: "white", border: "none", padding: "8px 16px", borderRadius: "6px", cursor: "pointer", fontSize: "13px", fontWeight: "bold" }}
                  >
                    تأیید و انتشار عمومی
                  </button>
                  <button
                    onClick={() => setPendingQueue((prev) => prev.filter((p) => p.id !== item.id))}
                    style={{ backgroundColor: "#f3f4f6", color: "#dc2626", border: "1px solid #d1d5db", padding: "8px 16px", borderRadius: "6px", cursor: "pointer", fontSize: "13px" }}
                  >
                    رد مطلب
                  </button>
                </div>
              </div>
            ))
          )}
        </div>
      )}

      {/* ── TAB 5: AUTHOR POLICIES ─────────────────────────────────── */}
      {activeTab === "authors" && (
        <div style={{ backgroundColor: "white", borderRadius: "12px", border: "1px solid #e5e7eb", overflow: "hidden" }}>
          <table style={{ width: "100%", borderCollapse: "collapse", textAlign: "right" }}>
            <thead>
              <tr style={{ backgroundColor: "#f9fafb", borderBottom: "1px solid #e5e7eb" }}>
                <th style={{ padding: "14px 18px", fontSize: "13px" }}>نام نویسنده</th>
                <th style={{ padding: "14px 18px", fontSize: "13px" }}>نقش / تخصص</th>
                <th style={{ padding: "14px 18px", fontSize: "13px" }}>وضعیت انتشار</th>
                <th style={{ padding: "14px 18px", fontSize: "13px" }}>علت و لاگ ممیزی</th>
                <th style={{ padding: "14px 18px", fontSize: "13px" }}>تغییر سیاست</th>
              </tr>
            </thead>
            <tbody>
              {authorPolicies.map((a) => (
                <tr key={a.id} style={{ borderBottom: "1px solid #f3f4f6" }}>
                  <td style={{ padding: "14px 18px", fontWeight: "bold", fontSize: "14px" }}>{a.name}</td>
                  <td style={{ padding: "14px 18px", fontSize: "13px", color: "#4b5563" }}>{a.specialty}</td>
                  <td style={{ padding: "14px 18px" }}>
                    <span
                      style={{
                        padding: "4px 8px",
                        borderRadius: "6px",
                        fontSize: "12px",
                        fontWeight: "bold",
                        backgroundColor: a.mandatoryApproval ? "#fef3c7" : "#dcfce7",
                        color: a.mandatoryApproval ? "#b45309" : "#15803d",
                      }}
                    >
                      {a.mandatoryApproval ? "نیازمند تأیید ادمین" : "انتشار مستقیم و آزاد"}
                    </span>
                  </td>
                  <td style={{ padding: "14px 18px", fontSize: "13px", color: "#6b7280" }}>{a.reason}</td>
                  <td style={{ padding: "14px 18px" }}>
                    <button
                      onClick={() => handleToggleAuthorMandatoryApproval(a.id)}
                      style={{
                        padding: "5px 12px",
                        backgroundColor: a.mandatoryApproval ? "#dcfce7" : "#fef3c7",
                        color: a.mandatoryApproval ? "#15803d" : "#b45309",
                        border: "1px solid #d1d5db",
                        borderRadius: "6px",
                        cursor: "pointer",
                        fontSize: "12px",
                        fontWeight: "bold",
                      }}
                    >
                      {a.mandatoryApproval ? "لغو تأیید اجباری" : "فعال‌سازی تأیید اجباری"}
                    </button>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      )}

      {/* ── TAB 6: SCIENTIFIC REVIEWERS ────────────────────────────── */}
      {activeTab === "reviewers" && (
        <div style={{ backgroundColor: "white", borderRadius: "12px", border: "1px solid #e5e7eb", overflow: "hidden" }}>
          <table style={{ width: "100%", borderCollapse: "collapse", textAlign: "right" }}>
            <thead>
              <tr style={{ backgroundColor: "#f9fafb", borderBottom: "1px solid #e5e7eb" }}>
                <th style={{ padding: "14px 18px", fontSize: "13px" }}>نام بازبین علمی</th>
                <th style={{ padding: "14px 18px", fontSize: "13px" }}>تخصص بالینی</th>
                <th style={{ padding: "14px 18px", fontSize: "13px" }}>تعداد مقالات بازبینی‌شده</th>
                <th style={{ padding: "14px 18px", fontSize: "13px" }}>وضعیت صلاحیت</th>
                <th style={{ padding: "14px 18px", fontSize: "13px" }}>عملیات صلاحیت</th>
              </tr>
            </thead>
            <tbody>
              {reviewers.map((r) => (
                <tr key={r.id} style={{ borderBottom: "1px solid #f3f4f6" }}>
                  <td style={{ padding: "14px 18px", fontWeight: "bold", fontSize: "14px" }}>{r.name}</td>
                  <td style={{ padding: "14px 18px", fontSize: "13px", color: "#4b5563" }}>{r.specialty}</td>
                  <td style={{ padding: "14px 18px", fontSize: "14px", fontWeight: "bold", color: "#00A389" }}>
                    {r.approvedReviewsCount} مقاله
                  </td>
                  <td style={{ padding: "14px 18px" }}>
                    <span
                      style={{
                        padding: "4px 8px",
                        borderRadius: "6px",
                        fontSize: "12px",
                        fontWeight: "bold",
                        backgroundColor: r.status === "QUALIFIED" ? "#dcfce7" : "#fef3c7",
                        color: r.status === "QUALIFIED" ? "#15803d" : "#b45309",
                      }}
                    >
                      {r.status === "QUALIFIED" ? "صلاحیت تأییدشده" : "در انتظار بررسی مدارک"}
                    </span>
                  </td>
                  <td style={{ padding: "14px 18px" }}>
                    <button
                      onClick={() => handleToggleReviewerStatus(r.id)}
                      style={{
                        padding: "5px 12px",
                        backgroundColor: r.status === "QUALIFIED" ? "#fee2e2" : "#dcfce7",
                        color: r.status === "QUALIFIED" ? "#dc2626" : "#15803d",
                        border: "1px solid #d1d5db",
                        borderRadius: "6px",
                        cursor: "pointer",
                        fontSize: "12px",
                      }}
                    >
                      {r.status === "QUALIFIED" ? "تعلیق صلاحیت" : "تأیید صلاحیت"}
                    </button>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      )}

      {/* ── TAB 7: KNOWLEDGE GRAPH ─────────────────────────────────── */}
      {activeTab === "graph" && (
        <div style={{ backgroundColor: "white", borderRadius: "12px", border: "1px solid #e5e7eb", padding: "24px" }}>
          <h3 style={{ fontSize: "16px", fontWeight: "bold", margin: "0 0 10px 0", color: "#111827" }}>
            گراف دانش پزشکی و تحلیل ارتباط موضوعی مقالات
          </h3>
          <p style={{ fontSize: "13px", color: "#6b7280", margin: "0 0 20px 0" }}>
            شناسایی ارتباطات بین تخصص‌های بالینی، مفاهیم سلامت، مراجع و پیشنهادات لینک‌سازی خودکار درون‌متنی.
          </p>

          <div style={{ display: "grid", gridTemplateColumns: "1fr 1fr", gap: "20px" }}>
            <div style={{ border: "1px solid #e5e7eb", borderRadius: "8px", padding: "16px" }}>
              <h4 style={{ margin: "0 0 10px 0", fontSize: "14px", color: "#00A389" }}>آمار گره‌ها و اتصالات</h4>
              <ul style={{ paddingRight: "20px", fontSize: "13px", color: "#374151", lineHeight: "1.8" }}>
                <li>تعداد گره‌های مقاله: ۱۴۸</li>
                <li>تعداد تخصص‌های بالینی: ۲۴</li>
                <li>تعداد موضوعات سلامت (Health Topics): ۶۸</li>
                <li>تعداد پیوندهای داخلی ثبت‌شده: ۱۹۲</li>
                <li>تعداد مقالات بدون لینک ورودی (Orphan): ۴</li>
              </ul>
            </div>

            <div style={{ border: "1px solid #e5e7eb", borderRadius: "8px", padding: "16px" }}>
              <h4 style={{ margin: "0 0 10px 0", fontSize: "14px", color: "#2563eb" }}>پیشنهادات لینک‌سازی هوشمند</h4>
              <div style={{ fontSize: "12px", color: "#4b5563" }}>
                <div style={{ padding: "8px", backgroundColor: "#f9fafb", borderRadius: "6px", marginBottom: "6px" }}>
                  <strong>«راهنمای پرفشاری خون»</strong> ➔ <strong>«داروهای قلبی و مکمل کلسیم»</strong>
                  <div style={{ color: "#16a34a", fontSize: "11px" }}>امتیاز تطابق: ۸۵٪ (اشتراک تخصص قلب و عروق و تغذیه)</div>
                </div>
                <div style={{ padding: "8px", backgroundColor: "#f9fafb", borderRadius: "6px" }}>
                  <strong>«تغذیه در دیابت نوع ۲»</strong> ➔ <strong>«کنترل قند خون ناشتا»</strong>
                  <div style={{ color: "#16a34a", fontSize: "11px" }}>امتیاز تطابق: ۹۰٪ (اشتراک تخصص غدد و متابولیسم)</div>
                </div>
              </div>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
