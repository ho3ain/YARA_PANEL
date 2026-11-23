import { useEffect, useState } from "react";
import { communityApi } from "../../api/communityApi";

export default function CommunityManagementPage() {
  const [activeTab, setActiveTab] = useState("overview"); // overview, content, pending, authors, reviewers
  const [loading, setLoading] = useState(true);
  const [stats, setStats] = useState({
    totalArticles: 142,
    totalPosts: 389,
    totalPolls: 45,
    pendingApproval: 3,
    openReports: 5,
    activeAuthors: 84,
    verifiedReviewers: 28,
  });

  const [contentList, setContentList] = useState([
    {
      id: "art-1",
      title: "راهنمای جامع مدیریت و کنترل پرفشاری خون در منزل",
      type: "ARTICLE",
      author: "دکتر احسان باقری (متخصص قلب و عروق)",
      specialty: "قلب و عروق",
      status: "PUBLISHED",
      publishedAt: "۱۴۰۳/۰۸/۱۵",
      likes: 124,
      scientificReview: "تأییدشده (دکتر مریم صادقی)",
    },
    {
      id: "art-2",
      title: "تداخلات شایع مکمل‌های کلسیم و ویتامین D با داروهای قلبی",
      type: "ARTICLE",
      author: "دکتر مریم صادقی (داروساز بالینی)",
      specialty: "داروسازی بالینی",
      status: "PUBLISHED",
      publishedAt: "۱۴۰۳/۰۸/۱۸",
      likes: 98,
      scientificReview: "تأییدشده",
    },
    {
      id: "poll-1",
      title: "نظرسنجی: میانگین ساعت خواب شبانه شما در طول هفته چند ساعت است؟",
      type: "POLL",
      author: "دکتر علی رستمی (متخصص مغز و اعصاب)",
      specialty: "مغز و اعصاب",
      status: "PUBLISHED",
      publishedAt: "۱۴۰۳/۰۸/۲۰",
      likes: 45,
      scientificReview: "—",
    },
    {
      id: "post-1",
      title: "نکته مهم در خصوص مصرف آنتی‌بیوتیک‌ها تا پایان دوره تجویزی",
      type: "POST",
      author: "دکتر سارا معتمدی (متخصص عفونی)",
      specialty: "بیماری‌های عفونی",
      status: "PUBLISHED",
      publishedAt: "۱۴۰۳/۰۸/۲۲",
      likes: 67,
      scientificReview: "—",
    },
  ]);

  const [pendingQueue, setPendingQueue] = useState([
    {
      id: "pend-1",
      title: "روش‌های کاهش قند خون ناشتا در بیماران دیابت نوع ۲",
      type: "ARTICLE",
      author: "دکتر نیما فرهادی (نویسنده مشمول بازبینی ادمین)",
      specialty: "غدد و متابولیسم",
      submittedAt: "امروز ۱۰:۳۰",
      reason: "مشمول تأیید اجباری به دلیل تغییر اخیر تخصص",
    },
  ]);

  const [authorPolicies, setAuthorPolicies] = useState([
    {
      id: "auth-1",
      name: "دکتر نیما فرهادی",
      role: "متخصص غدد",
      mandatoryApproval: true,
      reason: "تغییر اخیر حوزه تخصص و نیاز به راستی‌آزمایی بالینی",
      updatedAt: "۱۴۰۳/۰۸/۱۰",
      updatedBy: "ادمین عالی (admin@yara.health)",
    },
    {
      id: "auth-2",
      name: "دکتر احسان باقری",
      role: "متخصص قلب و عروق",
      mandatoryApproval: false,
      reason: "پروانه و سوابق تأییدشده کامل — انتشار مستقیم",
      updatedAt: "۱۴۰۳/۰۷/۰۱",
      updatedBy: "سیستم خودکار",
    },
  ]);

  const [reviewers, setReviewers] = useState([
    {
      id: "rev-1",
      name: "دکتر مریم صادقی",
      specialty: "داروسازی بالینی و فارماکوتراپی",
      status: "QUALIFIED",
      approvedReviewsCount: 14,
      approvedAt: "۱۴۰۳/۰۶/۱۵",
    },
    {
      id: "rev-2",
      name: "دکتر کامران احمدی",
      specialty: "فوق تخصص اینترونشنال کاردیولوژی",
      status: "QUALIFIED",
      approvedReviewsCount: 9,
      approvedAt: "۱۴۰۳/۰۷/۱۰",
    },
  ]);

  useEffect(() => {
    setLoading(false);
  }, []);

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
        type: item.type,
        author: item.author,
        specialty: item.specialty,
        status: "PUBLISHED",
        publishedAt: "امروز",
        likes: 0,
        scientificReview: "در انتظار",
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

  return (
    <div dir="rtl" style={{ padding: "24px", maxWidth: "1280px", fontFamily: "inherit" }}>
      <div style={{ display: "flex", justifyContent: "space-between", alignItems: "center", marginBottom: "20px" }}>
        <div>
          <h1 style={{ fontSize: "24px", fontWeight: "bold", margin: "0 0 6px 0" }}>
            مدیریت دانش سلامت و انجمن یارا (Care Community Governance)
          </h1>
          <p style={{ color: "#6b7280", margin: 0, fontSize: "14px" }}>
            پلتفرم نظارت بر محتوای علمی، مقالات تخصصی، صف تأیید انتشار، سیاست‌های نویسندگان و بازبین‌های علمی.
          </p>
        </div>
      </div>

      {/* Tabs Navigation */}
      <div style={{ display: "flex", gap: "8px", borderBottom: "1px solid #e5e7eb", marginBottom: "24px" }}>
        {[
          { key: "overview", label: "داشبورد و آمار کلی" },
          { key: "content", label: "کاتالوگ و مدیریت محتوا" },
          { key: "pending", label: `صف تأیید انتشار (${pendingQueue.length})` },
          { key: "authors", label: "سیاست‌های نویسندگان" },
          { key: "reviewers", label: "بازبین‌های علمی مجاز" },
        ].map((t) => (
          <button
            key={t.key}
            onClick={() => setActiveTab(t.key)}
            style={{
              padding: "10px 18px",
              background: "none",
              border: "none",
              borderBottom: activeTab === t.key ? "3px solid #00A389" : "3px solid transparent",
              color: activeTab === t.key ? "#00A389" : "#4b5563",
              fontWeight: activeTab === t.key ? "bold" : "normal",
              cursor: "pointer",
              fontSize: "14px",
            }}
          >
            {t.label}
          </button>
        ))}
      </div>

      {/* TAB 1: OVERVIEW */}
      {activeTab === "overview" && (
        <div>
          <div style={{ display: "grid", gridTemplateColumns: "repeat(auto-fit, minmax(200px, 1fr))", gap: "16px", marginBottom: "24px" }}>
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
          </div>
        </div>
      )}

      {/* TAB 2: CONTENT MANAGEMENT */}
      {activeTab === "content" && (
        <div style={{ backgroundColor: "white", borderRadius: "12px", border: "1px solid #e5e7eb", overflow: "hidden" }}>
          <table style={{ width: "100%", borderCollapse: "collapse", textAlign: "right" }}>
            <thead>
              <tr style={{ backgroundColor: "#f9fafb", borderBottom: "1px solid #e5e7eb" }}>
                <th style={{ padding: "14px 18px", fontSize: "13px" }}>عنوان مطلب</th>
                <th style={{ padding: "14px 18px", fontSize: "13px" }}>نوع</th>
                <th style={{ padding: "14px 18px", fontSize: "13px" }}>نویسنده</th>
                <th style={{ padding: "14px 18px", fontSize: "13px" }}>تخصص</th>
                <th style={{ padding: "14px 18px", fontSize: "13px" }}>وضعیت</th>
                <th style={{ padding: "14px 18px", fontSize: "13px" }}>عملیات نظارتی</th>
              </tr>
            </thead>
            <tbody>
              {contentList.map((item) => (
                <tr key={item.id} style={{ borderBottom: "1px solid #f3f4f6" }}>
                  <td style={{ padding: "14px 18px", fontWeight: "bold", fontSize: "14px" }}>{item.title}</td>
                  <td style={{ padding: "14px 18px", fontSize: "13px" }}>
                    <span style={{ padding: "3px 8px", borderRadius: "6px", backgroundColor: "#f3f4f6", fontSize: "12px" }}>
                      {item.type}
                    </span>
                  </td>
                  <td style={{ padding: "14px 18px", fontSize: "13px", color: "#4b5563" }}>{item.author}</td>
                  <td style={{ padding: "14px 18px", fontSize: "13px", color: "#4b5563" }}>{item.specialty}</td>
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
                    {item.status === "PUBLISHED" ? (
                      <button
                        onClick={() => handleToggleContentStatus(item.id, "HIDDEN")}
                        style={{ padding: "5px 12px", backgroundColor: "#fee2e2", color: "#dc2626", border: "1px solid #fca5a5", borderRadius: "6px", cursor: "pointer", fontSize: "12px" }}
                      >
                        مخفی‌سازی
                      </button>
                    ) : (
                      <button
                        onClick={() => handleToggleContentStatus(item.id, "PUBLISHED")}
                        style={{ padding: "5px 12px", backgroundColor: "#dcfce7", color: "#16a34a", border: "1px solid #86efac", borderRadius: "6px", cursor: "pointer", fontSize: "12px" }}
                      >
                        بازگردانی
                      </button>
                    )}
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      )}

      {/* TAB 3: PENDING APPROVAL QUEUE */}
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
                  <h3 style={{ fontSize: "16px", fontWeight: "bold", margin: "0 0 6px 0" }}>{item.title}</h3>
                  <div style={{ display: "flex", gap: "10px", fontSize: "13px", color: "#6b7280" }}>
                    <span>نویسنده: {item.author}</span>
                    <span>• تخصص: {item.specialty}</span>
                    <span>• دلیل بررسی: {item.reason}</span>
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

      {/* TAB 4: AUTHOR APPROVAL POLICIES */}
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
                  <td style={{ padding: "14px 18px", fontSize: "13px", color: "#4b5563" }}>{a.role}</td>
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

      {/* TAB 5: SCIENTIFIC REVIEWERS */}
      {activeTab === "reviewers" && (
        <div style={{ backgroundColor: "white", borderRadius: "12px", border: "1px solid #e5e7eb", overflow: "hidden" }}>
          <table style={{ width: "100%", borderCollapse: "collapse", textAlign: "right" }}>
            <thead>
              <tr style={{ backgroundColor: "#f9fafb", borderBottom: "1px solid #e5e7eb" }}>
                <th style={{ padding: "14px 18px", fontSize: "13px" }}>نام بازبین علمی</th>
                <th style={{ padding: "14px 18px", fontSize: "13px" }}>تخصص بالینی</th>
                <th style={{ padding: "14px 18px", fontSize: "13px" }}>تعداد مقالات بازبینی‌شده</th>
                <th style={{ padding: "14px 18px", fontSize: "13px" }}>وضعیت صلاحیت</th>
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
                    <span style={{ padding: "4px 8px", borderRadius: "6px", fontSize: "12px", fontWeight: "bold", backgroundColor: "#dcfce7", color: "#15803d" }}>
                      صلاحیت تأییدشده
                    </span>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      )}
    </div>
  );
}
