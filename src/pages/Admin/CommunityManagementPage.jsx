import React, { useState, useEffect } from "react";
import { communityApi } from "../../api/communityApi";

export default function CommunityManagementPage() {
  const [activeTab, setActiveTab] = useState("overview"); // overview, content, studio, pending, authors, reviewers, graph, reports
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

  // Moderation Reports State
  const [reportsList, setReportsList] = useState([
    {
      id: "rep-101",
      targetType: "POST",
      targetId: "post-101",
      targetTitle: "نکته مصرف خودسرانه آنتی‌بیوتیک",
      category: "DANGEROUS_MEDICATION",
      categoryTitle: "توصیه دارویی پرخطر",
      description: "نویسنده دوز داروی تجویزی را بدون ویزیت تغییر داده است.",
      status: "OPEN",
      reporter: "کاربر ناشناس (محرمانه)",
      createdAt: "امروز ۱۱:۲۰",
      internalNotes: "در دست بررسی داروساز بالینی",
    },
    {
      id: "rep-102",
      targetType: "POST",
      targetId: "post-102",
      targetTitle: "درمان معجزه‌آسای کبد چرب در ۷ روز",
      category: "CURE_GUARANTEE",
      categoryTitle: "ادعای درمان تضمینی و قطعی",
      description: "ادعای درمان قطعی با معجون گیاهی بدون مراجعه به پزشک.",
      status: "ACTION_REQUIRED",
      reporter: "دکتر احسان باقری (همکار)",
      createdAt: "دیروز ۱۴:۱۰",
      internalNotes: "محتوا باید فوراً مخفی شود.",
    },
    {
      id: "rep-103",
      targetType: "POST",
      targetId: "post-103",
      targetTitle: "گزارش آزمایش خون بیمار",
      category: "PRIVACY_VIOLATION",
      categoryTitle: "افشای اطلاعات هویتی و کد ملی",
      description: "کد ملی بیمار در تصویر آزمایش تار نشده است.",
      status: "RESOLVED",
      reporter: "سیستم هوشمند پایش حریم خصوصی",
      createdAt: "۱۴۰۳/۰۸/۱۹",
      internalNotes: "تصویر جایگزین شد و پرونده بسته شد.",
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
              reason: !a.mandatoryApproval ? "تغییر سیاست توسط ادمین: تایید اجباری فعال شد" : "تغییر سیاست: انتشار مستقیم فعال شد",
              updatedAt: "هم‌اکنون",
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
              status: r.status === "QUALIFIED" ? "SUSPENDED" : "QUALIFIED",
            }
          : r
      )
    );
  };

  const handleResolveReport = (reportId, actionType) => {
    setReportsList((prev) =>
      prev.map((r) =>
        r.id === reportId
          ? {
              ...r,
              status: "RESOLVED",
              internalNotes: `اقدام نظارتی انجام شد: ${actionType}`,
            }
          : r
      )
    );
  };

  return (
    <div style={{ padding: "24px", direction: "rtl", fontFamily: "sans-serif", backgroundColor: "#f8fafc", minHeight: "100vh" }}>
      {/* ── HEADER ─────────────────────────────────────────────────── */}
      <div style={{ display: "flex", justifyContent: "space-between", alignItems: "center", marginBottom: "24px" }}>
        <div>
          <h1 style={{ fontSize: "24px", fontWeight: "bold", color: "#111827", margin: "0 0 6px 0" }}>
            مدیریت یکپارچه پایگاه دانش سلامت و جامعه یارا
          </h1>
          <p style={{ fontSize: "14px", color: "#6b7280", margin: 0 }}>
            مرکز کنترل هوشمند انتشارات پزشکی، استودیو سئو، دستیار ایمنی بالینی، داوری علمی و نظارت بر محتوا.
          </p>
        </div>
        <div style={{ display: "flex", gap: "10px" }}>
          <button
            onClick={() => setActiveTab("studio")}
            style={{
              backgroundColor: "#00A389",
              color: "white",
              padding: "10px 18px",
              borderRadius: "8px",
              fontWeight: "bold",
              border: "none",
              cursor: "pointer",
              fontSize: "14px",
            }}
          >
            + نگارش مقاله جدید در استودیو سئو
          </button>
        </div>
      </div>

      {/* ── METRIC STATS ROW ───────────────────────────────────────── */}
      <div style={{ display: "grid", gridTemplateColumns: "repeat(6, 1fr)", gap: "14px", marginBottom: "24px" }}>
        {[
          { label: "مقالات تخصصی", value: stats.totalArticles, color: "#00A389" },
          { label: "پست‌ها و نکات", value: stats.totalPosts, color: "#2563eb" },
          { label: "نظرسنجی‌ها", value: stats.totalPolls, color: "#7c3aed" },
          { label: "صف تایید انتشار", value: stats.pendingApproval, color: "#d97706" },
          { label: "گزارش‌های تخلف", value: stats.openReports, color: "#dc2626" },
          { label: "داوران علمی فعال", value: stats.verifiedReviewers, color: "#059669" },
        ].map((s, idx) => (
          <div key={idx} style={{ backgroundColor: "white", borderRadius: "10px", padding: "16px", border: "1px solid #e5e7eb" }}>
            <div style={{ fontSize: "12px", color: "#6b7280", marginBottom: "4px" }}>{s.label}</div>
            <div style={{ fontSize: "22px", fontWeight: "bold", color: s.color }}>{s.value}</div>
          </div>
        ))}
      </div>

      {/* ── MAIN TABS NAV ──────────────────────────────────────────── */}
      <div style={{ display: "flex", gap: "8px", borderBottom: "2px solid #e5e7eb", marginBottom: "20px" }}>
        {[
          { id: "overview", label: "نمای کلی داشبورد" },
          { id: "content", label: "کاتالوگ محتوا و مقالات" },
          { id: "studio", label: "استودیو نگارش و سئو زنده" },
          { id: "pending", label: `صف تایید پیش از انتشار (${pendingQueue.length})` },
          { id: "reports", label: `گزارش‌های تخلف و نظارت (${reportsList.filter((r) => r.status !== "RESOLVED").length})` },
          { id: "authors", label: "سیاست‌های انتشار نویسندگان" },
          { id: "reviewers", label: "پزشکان ناظر و داوران علمی" },
          { id: "graph", label: "گراف دانش و پیشنهادات لینک" },
        ].map((tab) => (
          <button
            key={tab.id}
            onClick={() => setActiveTab(tab.id)}
            style={{
              padding: "12px 18px",
              backgroundColor: "transparent",
              border: "none",
              borderBottom: activeTab === tab.id ? "3px solid #00A389" : "3px solid transparent",
              color: activeTab === tab.id ? "#00A389" : "#4b5563",
              fontWeight: activeTab === tab.id ? "bold" : "normal",
              fontSize: "14px",
              cursor: "pointer",
              marginBottom: "-2px",
            }}
          >
            {tab.label}
          </button>
        ))}
      </div>

      {/* ── TAB 1: OVERVIEW ────────────────────────────────────────── */}
      {activeTab === "overview" && (
        <div style={{ display: "grid", gridTemplateColumns: "2fr 1fr", gap: "20px" }}>
          <div style={{ backgroundColor: "white", borderRadius: "12px", border: "1px solid #e5e7eb", padding: "20px" }}>
            <h3 style={{ fontSize: "16px", fontWeight: "bold", margin: "0 0 16px 0", color: "#111827" }}>
              تازه‌ترین مقالات منتشرشده در پایگاه دانش
            </h3>
            <div style={{ display: "flex", flexDirection: "column", gap: "12px" }}>
              {contentList.slice(0, 3).map((item) => (
                <div key={item.id} style={{ display: "flex", justifyContent: "space-between", alignItems: "center", padding: "12px", backgroundColor: "#f9fafb", borderRadius: "8px" }}>
                  <div>
                    <div style={{ fontWeight: "bold", fontSize: "14px", color: "#111827" }}>{item.title}</div>
                    <div style={{ fontSize: "12px", color: "#6b7280", marginTop: "4px" }}>
                      {item.author} ({item.specialty}) • {item.publishedAt} • {item.views} بازدید • {item.likes} پسند
                    </div>
                  </div>
                  <span style={{ fontSize: "12px", padding: "4px 8px", backgroundColor: "#dcfce7", color: "#15803d", borderRadius: "6px", fontWeight: "bold" }}>
                    امتیاز سئو: {item.seoScore}
                  </span>
                </div>
              ))}
            </div>
          </div>

          <div style={{ backgroundColor: "white", borderRadius: "12px", border: "1px solid #e5e7eb", padding: "20px" }}>
            <h3 style={{ fontSize: "16px", fontWeight: "bold", margin: "0 0 16px 0", color: "#111827" }}>
              وضعیت نظارت و سلامت محتوا
            </h3>
            <div style={{ display: "flex", flexDirection: "column", gap: "14px", fontSize: "13px" }}>
              <div style={{ display: "flex", justifyContent: "space-between" }}>
                <span style={{ color: "#4b5563" }}>نرخ مقالات دارای بازبینی علمی:</span>
                <strong style={{ color: "#00A389" }}>۷۸٪</strong>
              </div>
              <div style={{ display: "flex", justifyContent: "space-between" }}>
                <span style={{ color: "#4b5563" }}>میانگین امتیاز سئو مقالات:</span>
                <strong style={{ color: "#2563eb" }}>۸۸ از ۱۰۰</strong>
              </div>
              <div style={{ display: "flex", justifyContent: "space-between" }}>
                <span style={{ color: "#4b5563" }}>زمان پاسخ به گزارشات تخلف:</span>
                <strong style={{ color: "#059669" }}>کمتر از ۲ ساعت</strong>
              </div>
              <div style={{ display: "flex", justifyContent: "space-between" }}>
                <span style={{ color: "#4b5563" }}>مقالات نیازمند بازبینی دوره‌ای:</span>
                <strong style={{ color: "#d97706" }}>۴ مقاله (قدمت بالای ۱ سال)</strong>
              </div>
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
                <th style={{ padding: "14px 18px", fontSize: "13px", color: "#374151" }}>عنوان محتوا</th>
                <th style={{ padding: "14px 18px", fontSize: "13px", color: "#374151" }}>نوع</th>
                <th style={{ padding: "14px 18px", fontSize: "13px", color: "#374151" }}>نویسنده و تخصص</th>
                <th style={{ padding: "14px 18px", fontSize: "13px", color: "#374151" }}>بازدید / لایک</th>
                <th style={{ padding: "14px 18px", fontSize: "13px", color: "#374151" }}>سئو و خوانایی</th>
                <th style={{ padding: "14px 18px", fontSize: "13px", color: "#374151" }}>بازبینی علمی</th>
                <th style={{ padding: "14px 18px", fontSize: "13px", color: "#374151" }}>وضعیت</th>
                <th style={{ padding: "14px 18px", fontSize: "13px", color: "#374151" }}>عملیات</th>
              </tr>
            </thead>
            <tbody>
              {contentList.map((item) => (
                <tr key={item.id} style={{ borderBottom: "1px solid #f3f4f6" }}>
                  <td style={{ padding: "14px 18px", fontWeight: "bold", fontSize: "14px", maxWidth: "260px" }}>
                    {item.title}
                  </td>
                  <td style={{ padding: "14px 18px" }}>
                    <span style={{ fontSize: "12px", padding: "3px 8px", borderRadius: "4px", backgroundColor: "#f3f4f6", color: "#374151" }}>
                      {item.type}
                    </span>
                  </td>
                  <td style={{ padding: "14px 18px", fontSize: "13px" }}>
                    <div>{item.author}</div>
                    <div style={{ color: "#6b7280", fontSize: "11px" }}>{item.specialty}</div>
                  </td>
                  <td style={{ padding: "14px 18px", fontSize: "13px", color: "#4b5563" }}>
                    {item.views} / {item.likes}
                  </td>
                  <td style={{ padding: "14px 18px", fontSize: "13px" }}>
                    <div style={{ color: item.seoScore >= 80 ? "#15803d" : "#b45309", fontWeight: "bold" }}>
                      سئو: {item.seoScore}
                    </div>
                    <div style={{ color: "#6b7280", fontSize: "11px" }}>{item.readabilityGrade}</div>
                  </td>
                  <td style={{ padding: "14px 18px", fontSize: "12px" }}>
                    {item.scientificReview ? (
                      <span style={{ color: "#15803d", fontWeight: "bold" }}>✓ {item.scientificReview.reviewerName}</span>
                    ) : (
                      <span style={{ color: "#9ca3af" }}>فاقد بازبینی</span>
                    )}
                  </td>
                  <td style={{ padding: "14px 18px" }}>
                    <span
                      style={{
                        padding: "4px 8px",
                        borderRadius: "6px",
                        fontSize: "12px",
                        fontWeight: "bold",
                        backgroundColor: item.status === "PUBLISHED" ? "#dcfce7" : "#fee2e2",
                        color: item.status === "PUBLISHED" ? "#15803d" : "#dc2626",
                      }}
                    >
                      {item.status === "PUBLISHED" ? "منتشر شده" : "مخفی شده"}
                    </span>
                  </td>
                  <td style={{ padding: "14px 18px" }}>
                    {item.status === "PUBLISHED" ? (
                      <button
                        onClick={() => handleToggleContentStatus(item.id, "HIDDEN")}
                        style={{ padding: "4px 10px", fontSize: "12px", backgroundColor: "#fee2e2", color: "#dc2626", border: "1px solid #fecaca", borderRadius: "6px", cursor: "pointer" }}
                      >
                        مخفی‌سازی
                      </button>
                    ) : (
                      <button
                        onClick={() => handleToggleContentStatus(item.id, "PUBLISHED")}
                        style={{ padding: "4px 10px", fontSize: "12px", backgroundColor: "#dcfce7", color: "#15803d", border: "1px solid #bbf7d0", borderRadius: "6px", cursor: "pointer" }}
                      >
                        بازیابی
                      </button>
                    )}
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      )}

      {/* ── TAB 3: CONTENT & SEO STUDIO ────────────────────────────── */}
      {activeTab === "studio" && (
        <div style={{ display: "grid", gridTemplateColumns: "1.2fr 1fr", gap: "20px" }}>
          {/* Right: Structured Editor Pane */}
          <div style={{ backgroundColor: "white", borderRadius: "12px", border: "1px solid #e5e7eb", padding: "20px" }}>
            <h3 style={{ fontSize: "16px", fontWeight: "bold", margin: "0 0 16px 0", color: "#111827" }}>
              ویرایشگر ساختاریافته مقاله
            </h3>

            <div style={{ display: "flex", flexDirection: "column", gap: "14px" }}>
              <div>
                <label style={{ display: "block", fontSize: "13px", fontWeight: "bold", color: "#374151", marginBottom: "4px" }}>عنوان اصلی مقاله</label>
                <input
                  type="text"
                  value={editorState.title}
                  onChange={(e) => setEditorState({ ...editorState, title: e.target.value })}
                  style={{ width: "100%", padding: "10px", borderRadius: "6px", border: "1px solid #d1d5db", fontSize: "14px" }}
                />
              </div>

              <div>
                <label style={{ display: "block", fontSize: "13px", fontWeight: "bold", color: "#374151", marginBottom: "4px" }}>کلمه کلیدی کانونی (Focus Keyword)</label>
                <input
                  type="text"
                  value={editorState.focusKeyword}
                  onChange={(e) => setEditorState({ ...editorState, focusKeyword: e.target.value })}
                  style={{ width: "100%", padding: "10px", borderRadius: "6px", border: "1px solid #d1d5db", fontSize: "14px" }}
                />
              </div>

              <div>
                <label style={{ display: "block", fontSize: "13px", fontWeight: "bold", color: "#374151", marginBottom: "4px" }}>متن بدنه مقاله (Markdown / AST Blocks)</label>
                <textarea
                  rows={12}
                  value={editorState.body}
                  onChange={(e) => setEditorState({ ...editorState, body: e.target.value })}
                  style={{ width: "100%", padding: "10px", borderRadius: "6px", border: "1px solid #d1d5db", fontSize: "13px", lineHeight: "1.6", fontFamily: "monospace" }}
                />
              </div>
            </div>
          </div>

          {/* Left: Live SEO Studio & SERP Snippet Preview */}
          <div style={{ display: "flex", flexDirection: "column", gap: "16px" }}>
            {/* Google SERP Preview Box */}
            <div style={{ backgroundColor: "white", borderRadius: "12px", border: "1px solid #e5e7eb", padding: "18px" }}>
              <div style={{ fontSize: "13px", fontWeight: "bold", color: "#374151", marginBottom: "10px", display: "flex", justifyContent: "space-between" }}>
                <span>پیش‌نمایش قطعه سرچ گوگل (SERP Snippet)</span>
                <span style={{ color: "#00A389" }}>امتیاز سئو: {seoResult.score} / ۱۰۰</span>
              </div>

              <div style={{ padding: "14px", backgroundColor: "#ffffff", border: "1px solid #e2e8f0", borderRadius: "8px", direction: "ltr", textAlign: "left" }}>
                <div style={{ fontSize: "12px", color: "#202124" }}>https://yara.health › articles › {editorState.slug}</div>
                <div style={{ fontSize: "18px", color: "#1a0dab", textDecoration: "underline", cursor: "pointer", margin: "2px 0 4px 0", fontWeight: "bold" }}>
                  {editorState.seoTitle}
                </div>
                <div style={{ fontSize: "13px", color: "#4d5156", lineHeight: "1.4" }}>
                  {editorState.seoDescription}
                </div>
              </div>
            </div>

            {/* Checklist & Safety Findings */}
            <div style={{ backgroundColor: "white", borderRadius: "12px", border: "1px solid #e5e7eb", padding: "18px" }}>
              <h4 style={{ fontSize: "14px", fontWeight: "bold", margin: "0 0 10px 0", color: "#111827" }}>
                چک‌لیست استانداردهای بالینی و سئو
              </h4>
              <div style={{ display: "flex", flexDirection: "column", gap: "8px", fontSize: "13px" }}>
                {seoResult.recommendations.map((rec) => (
                  <div key={rec.id} style={{ display: "flex", alignItems: "center", gap: "8px", color: rec.passed ? "#15803d" : "#dc2626" }}>
                    <span>{rec.passed ? "✓" : "✗"}</span>
                    <span>{rec.text}</span>
                  </div>
                ))}
              </div>
            </div>
          </div>
        </div>
      )}

      {/* ── TAB 4: PENDING QUEUE ────────────────────────────────────── */}
      {activeTab === "pending" && (
        <div style={{ backgroundColor: "white", borderRadius: "12px", border: "1px solid #e5e7eb", padding: "20px" }}>
          <h3 style={{ fontSize: "16px", fontWeight: "bold", margin: "0 0 16px 0", color: "#111827" }}>
            صف بررسی و تأیید پیش از انتشار مقالات
          </h3>

          {pendingQueue.length === 0 ? (
            <div style={{ textAlign: "center", padding: "40px", color: "#9ca3af" }}>
              هیچ مطلبی در صف بررسی قرار ندارد.
            </div>
          ) : (
            pendingQueue.map((item) => (
              <div
                key={item.id}
                style={{
                  border: "1px solid #e5e7eb",
                  borderRadius: "8px",
                  marginBottom: "12px",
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

      {/* ── TAB 5: MODERATION REPORTS & CASES ──────────────────────── */}
      {activeTab === "reports" && (
        <div style={{ backgroundColor: "white", borderRadius: "12px", border: "1px solid #e5e7eb", overflow: "hidden" }}>
          <div style={{ padding: "18px 24px", borderBottom: "1px solid #e5e7eb", backgroundColor: "#f9fafb", display: "flex", justifyContent: "space-between", alignItems: "center" }}>
            <div>
              <h3 style={{ fontSize: "16px", fontWeight: "bold", margin: "0 0 4px 0", color: "#111827" }}>صندوق پرونده‌ها و گزارش‌های تخلف</h3>
              <p style={{ fontSize: "13px", color: "#6b7280", margin: 0 }}>رسیدگی، انتساب کارشناس، یادداشت‌های داخلی و تصمیم‌گیری نظارتی بر محتواهای گزارش‌شده.</p>
            </div>
          </div>

          <table style={{ width: "100%", borderCollapse: "collapse", textAlign: "right" }}>
            <thead>
              <tr style={{ backgroundColor: "#f9fafb", borderBottom: "1px solid #e5e7eb" }}>
                <th style={{ padding: "14px 18px", fontSize: "13px", color: "#374151" }}>عنوان هدف گزارش</th>
                <th style={{ padding: "14px 18px", fontSize: "13px", color: "#374151" }}>دسته‌بندی تخلف</th>
                <th style={{ padding: "14px 18px", fontSize: "13px", color: "#374151" }}>شرح گزارش کاربر</th>
                <th style={{ padding: "14px 18px", fontSize: "13px", color: "#374151" }}>گزارش‌دهنده</th>
                <th style={{ padding: "14px 18px", fontSize: "13px", color: "#374151" }}>وضعیت پرونده</th>
                <th style={{ padding: "14px 18px", fontSize: "13px", color: "#374151" }}>اقدامات مدیریتی</th>
              </tr>
            </thead>
            <tbody>
              {reportsList.map((rep) => (
                <tr key={rep.id} style={{ borderBottom: "1px solid #f3f4f6" }}>
                  <td style={{ padding: "14px 18px", fontWeight: "bold", fontSize: "14px" }}>
                    <div>{rep.targetTitle}</div>
                    <div style={{ fontSize: "11px", color: "#6b7280", marginTop: "2px" }}>شناسه: {rep.targetId} • {rep.createdAt}</div>
                  </td>
                  <td style={{ padding: "14px 18px" }}>
                    <span style={{ fontSize: "12px", padding: "4px 8px", borderRadius: "6px", backgroundColor: "#fee2e2", color: "#991b1b", fontWeight: "bold" }}>
                      {rep.categoryTitle}
                    </span>
                  </td>
                  <td style={{ padding: "14px 18px", fontSize: "13px", color: "#4b5563", maxWidth: "260px" }}>
                    <div>{rep.description}</div>
                    {rep.internalNotes && <div style={{ fontSize: "11px", color: "#00A389", marginTop: "4px" }}>یادداشت ادمین: {rep.internalNotes}</div>}
                  </td>
                  <td style={{ padding: "14px 18px", fontSize: "12px", color: "#6b7280" }}>
                    {rep.reporter}
                  </td>
                  <td style={{ padding: "14px 18px" }}>
                    <span
                      style={{
                        padding: "4px 8px",
                        borderRadius: "6px",
                        fontSize: "12px",
                        fontWeight: "bold",
                        backgroundColor: rep.status === "RESOLVED" ? "#dcfce7" : rep.status === "ACTION_REQUIRED" ? "#fee2e2" : "#fef3c7",
                        color: rep.status === "RESOLVED" ? "#15803d" : rep.status === "ACTION_REQUIRED" ? "#dc2626" : "#b45309",
                      }}
                    >
                      {rep.status === "RESOLVED" ? "حل شده" : rep.status === "ACTION_REQUIRED" ? "نیازمند اقدام فوری" : "در حال بررسی"}
                    </span>
                  </td>
                  <td style={{ padding: "14px 18px" }}>
                    {rep.status !== "RESOLVED" ? (
                      <div style={{ display: "flex", gap: "6px" }}>
                        <button
                          onClick={() => handleResolveReport(rep.id, "مخفی‌سازی محتوا")}
                          style={{ padding: "5px 10px", fontSize: "12px", backgroundColor: "#fee2e2", color: "#dc2626", border: "1px solid #fecaca", borderRadius: "6px", cursor: "pointer", fontWeight: "bold" }}
                        >
                          مخفی‌سازی
                        </button>
                        <button
                          onClick={() => handleResolveReport(rep.id, "رد گزارش (فاقد تخلف)")}
                          style={{ padding: "5px 10px", fontSize: "12px", backgroundColor: "#f3f4f6", color: "#4b5563", border: "1px solid #d1d5db", borderRadius: "6px", cursor: "pointer" }}
                        >
                          رد گزارش
                        </button>
                      </div>
                    ) : (
                      <span style={{ fontSize: "12px", color: "#15803d", fontWeight: "bold" }}>اقدام ثبت شد</span>
                    )}
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      )}

      {/* ── TAB 6: AUTHOR POLICIES ─────────────────────────────────── */}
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

      {/* ── TAB 7: SCIENTIFIC REVIEWERS ────────────────────────────── */}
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

      {/* ── TAB 8: KNOWLEDGE GRAPH ─────────────────────────────────── */}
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
