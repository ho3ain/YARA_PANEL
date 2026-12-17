import React, { useState } from "react";
import {
  Box,
  Typography,
  Card,
  CardContent,
  Button,
  Table,
  TableHead,
  TableRow,
  TableCell,
  TableBody,
  TableContainer,
  Paper,
  Tabs,
  Tab,
  Chip,
  TextField,
  Grid,
  Stack,
  useTheme,
} from "@mui/material";

export default function CommunityManagementPage() {
  const theme = useTheme();
  const [activeTab, setActiveTab] = useState("overview");

  // Stats
  const [stats] = useState({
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

  // Editor State
  const [editorState, setEditorState] = useState({
    title: "راهنمای جامع مدیریت و کنترل پرفشاری خون در منزل",
    slug: "hypertension-management-home-guide",
    focusKeyword: "پرفشاری خون",
    seoTitle: "راهنمای جامع مدیریت پرفشاری خون | دانشنامه یارا",
    seoDescription: "راهنمای علمی و تأییدشده کنترل پرفشاری خون در منزل به همراه نکات تغذیه و جدول فشار خون استاندارد.",
    body: `## مقدمه و اهمیت پرفشاری خون
پرفشاری خون یکی از شایع‌ترین بیماری‌های مزمن است که در صورت عدم کنترل مناسب، می‌تواند خطر سکته‌های قلبی و مغزی را افزایش دهد.

### اصول اندازه‌گیری دقیق در منزل
برای اندازه‌گیری صحیح فشار خون، حداقل ۵ دقیقه قبل از سنجش در حالت استراحت بنشینید و از مصرف چای یا قهوه خودداری کنید.`,
  });

  // Live SEO
  const [seoResult] = useState({
    score: 92,
    recommendations: [
      { id: "r1", passed: true, text: "کلمه کلیدی در عنوان و توضیحات متا درج شده است." },
      { id: "r2", passed: true, text: "ساختار سرفصل‌ها (H2 و H3) کاملاً استاندارد است." },
      { id: "r3", passed: true, text: "طول عنوان سئو و توضیحات متا در محدوده بهینه است." },
      { id: "r4", passed: true, text: "تمام تصاویر دارای متن جایگزین (Alt) هستند." },
      { id: "r5", passed: true, text: "تراکم کلمه کلیدی در بازه مطلوب ۱.۵٪ قرار دارد." },
    ],
  });

  // Handlers
  const handleToggleContentStatus = (id, newStatus) => {
    setContentList((prev) =>
      prev.map((item) => (item.id === id ? { ...item, status: newStatus } : item))
    );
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

  const handleApprovePending = (pendingId) => {
    setPendingQueue((prev) => prev.filter((p) => p.id !== pendingId));
    setStats((prev) => ({
      ...prev,
      pendingApproval: Math.max(0, prev.pendingApproval - 1),
      totalArticles: prev.totalArticles + 1,
    }));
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
    <Box sx={{ p: 3, direction: "rtl", minHeight: "100vh", bgcolor: "background.default" }}>
      {/* Header */}
      <Box sx={{ display: "flex", justifyContent: "space-between", alignItems: "center", mb: 3 }}>
        <Box>
          <Typography variant="h5" fontWeight="bold" color="text.primary" gutterBottom>
            مدیریت یکپارچه پایگاه دانش سلامت و جامعه یارا
          </Typography>
          <Typography variant="body2" color="text.secondary">
            مرکز کنترل هوشمند انتشارات پزشکی، استودیو سئو، دستیار ایمنی بالینی، داوری علمی و نظارت بر محتوا.
          </Typography>
        </Box>
        <Button
          variant="contained"
          color="primary"
          onClick={() => setActiveTab("studio")}
          sx={{ fontWeight: "bold" }}
        >
          + نگارش مقاله جدید در استودیو سئو
        </Button>
      </Box>

      {/* Metric Stats Cards */}
      <Grid container spacing={2} sx={{ mb: 3 }}>
        {[
          { label: "مقالات تخصصی", value: stats.totalArticles, color: theme.palette.primary.main },
          { label: "پست‌ها و نکات", value: stats.totalPosts, color: theme.palette.info.main },
          { label: "نظرسنجی‌ها", value: stats.totalPolls, color: theme.palette.secondary.main },
          { label: "صف تایید انتشار", value: stats.pendingApproval, color: theme.palette.warning.main },
          { label: "گزارش‌های تخلف", value: stats.openReports, color: theme.palette.error.main },
          { label: "داوران علمی فعال", value: stats.verifiedReviewers, color: theme.palette.success.main },
        ].map((s, idx) => (
          <Grid item xs={12} sm={6} md={2} key={idx}>
            <Card variant="outlined" sx={{ bgcolor: "background.paper" }}>
              <CardContent sx={{ p: 2, "&:last-child": { pb: 2 } }}>
                <Typography variant="caption" color="text.secondary">
                  {s.label}
                </Typography>
                <Typography variant="h5" fontWeight="bold" sx={{ color: s.color, mt: 0.5 }}>
                  {s.value}
                </Typography>
              </CardContent>
            </Card>
          </Grid>
        ))}
      </Grid>

      {/* Main Tabs Navigation */}
      <Paper sx={{ mb: 3, bgcolor: "background.paper" }} variant="outlined">
        <Tabs
          value={activeTab}
          onChange={(_, val) => setActiveTab(val)}
          variant="scrollable"
          scrollButtons="auto"
          textColor="primary"
          indicatorColor="primary"
        >
          <Tab value="overview" label="نمای کلی داشبورد" />
          <Tab value="content" label="کاتالوگ محتوا و مقالات" />
          <Tab value="studio" label="استودیو نگارش و سئو زنده" />
          <Tab value="pending" label={`صف تایید پیش از انتشار (${pendingQueue.length})`} />
          <Tab value="reports" label={`گزارش‌های تخلف (${reportsList.filter((r) => r.status !== "RESOLVED").length})`} />
          <Tab value="authors" label="سیاست‌های انتشار نویسندگان" />
          <Tab value="reviewers" label="پزشکان ناظر و داوران علمی" />
          <Tab value="graph" label="گراف دانش و پیشنهادات لینک" />
        </Tabs>
      </Paper>

      {/* TAB 1: OVERVIEW */}
      {activeTab === "overview" && (
        <Grid container spacing={3}>
          <Grid item xs={12} md={8}>
            <Card variant="outlined">
              <CardContent>
                <Typography variant="h6" fontWeight="bold" gutterBottom>
                  تازه‌ترین مقالات منتشرشده در پایگاه دانش
                </Typography>
                <Stack spacing={1.5} sx={{ mt: 2 }}>
                  {contentList.slice(0, 3).map((item) => (
                    <Box
                      key={item.id}
                      sx={{
                        display: "flex",
                        justifyContent: "space-between",
                        alignItems: "center",
                        p: 1.5,
                        bgcolor: "background.default",
                        borderRadius: 1,
                        border: 1,
                        borderColor: "divider",
                      }}
                    >
                      <Box>
                        <Typography variant="subtitle2" fontWeight="bold">
                          {item.title}
                        </Typography>
                        <Typography variant="caption" color="text.secondary">
                          {item.author} ({item.specialty}) • {item.publishedAt} • {item.views} بازدید • {item.likes} پسند
                        </Typography>
                      </Box>
                      <Chip
                        label={`امتیاز سئو: ${item.seoScore}`}
                        color="success"
                        size="small"
                        variant="outlined"
                      />
                    </Box>
                  ))}
                </Stack>
              </CardContent>
            </Card>
          </Grid>

          <Grid item xs={12} md={4}>
            <Card variant="outlined">
              <CardContent>
                <Typography variant="h6" fontWeight="bold" gutterBottom>
                  وضعیت نظارت و سلامت محتوا
                </Typography>
                <Stack spacing={2} sx={{ mt: 2 }}>
                  <Box sx={{ display: "flex", justifyContent: "space-between" }}>
                    <Typography variant="body2" color="text.secondary">نرخ مقالات دارای بازبینی علمی:</Typography>
                    <Typography variant="body2" fontWeight="bold" color="primary.main">۷۸٪</Typography>
                  </Box>
                  <Box sx={{ display: "flex", justifyContent: "space-between" }}>
                    <Typography variant="body2" color="text.secondary">میانگین امتیاز سئو مقالات:</Typography>
                    <Typography variant="body2" fontWeight="bold" color="info.main">۸۸ از ۱۰۰</Typography>
                  </Box>
                  <Box sx={{ display: "flex", justifyContent: "space-between" }}>
                    <Typography variant="body2" color="text.secondary">زمان پاسخ به گزارشات تخلف:</Typography>
                    <Typography variant="body2" fontWeight="bold" color="success.main">کمتر از ۲ ساعت</Typography>
                  </Box>
                  <Box sx={{ display: "flex", justifyContent: "space-between" }}>
                    <Typography variant="body2" color="text.secondary">مقالات نیازمند بازبینی دوره‌ای:</Typography>
                    <Typography variant="body2" fontWeight="bold" color="warning.main">۴ مقاله</Typography>
                  </Box>
                </Stack>
              </CardContent>
            </Card>
          </Grid>
        </Grid>
      )}

      {/* TAB 2: CONTENT CATALOG */}
      {activeTab === "content" && (
        <TableContainer component={Paper} variant="outlined">
          <Table>
            <TableHead sx={{ bgcolor: "background.default" }}>
              <TableRow>
                <TableCell align="right">عنوان محتوا</TableCell>
                <TableCell align="right">نوع</TableCell>
                <TableCell align="right">نویسنده و تخصص</TableCell>
                <TableCell align="right">بازدید / لایک</TableCell>
                <TableCell align="right">سئو و خوانایی</TableCell>
                <TableCell align="right">بازبینی علمی</TableCell>
                <TableCell align="right">وضعیت</TableCell>
                <TableCell align="center">عملیات</TableCell>
              </TableRow>
            </TableHead>
            <TableBody>
              {contentList.map((item) => (
                <TableRow key={item.id} hover>
                  <TableCell align="right" sx={{ fontWeight: "bold", maxWidth: 280 }}>
                    {item.title}
                  </TableCell>
                  <TableCell align="right">
                    <Chip label={item.type} size="small" variant="outlined" />
                  </TableCell>
                  <TableCell align="right">
                    <Typography variant="body2">{item.author}</Typography>
                    <Typography variant="caption" color="text.secondary">{item.specialty}</Typography>
                  </TableCell>
                  <TableCell align="right">
                    <Typography variant="body2">{item.views} / {item.likes}</Typography>
                  </TableCell>
                  <TableCell align="right">
                    <Typography variant="body2" fontWeight="bold" color={item.seoScore >= 80 ? "success.main" : "warning.main"}>
                      سئو: {item.seoScore}
                    </Typography>
                    <Typography variant="caption" color="text.secondary">{item.readabilityGrade}</Typography>
                  </TableCell>
                  <TableCell align="right">
                    {item.scientificReview ? (
                      <Chip label={`✓ ${item.scientificReview.reviewerName}`} size="small" color="success" />
                    ) : (
                      <Typography variant="caption" color="text.secondary">فاقد بازبینی</Typography>
                    )}
                  </TableCell>
                  <TableCell align="right">
                    <Chip
                      label={item.status === "PUBLISHED" ? "منتشر شده" : "مخفی شده"}
                      color={item.status === "PUBLISHED" ? "success" : "error"}
                      size="small"
                    />
                  </TableCell>
                  <TableCell align="center">
                    {item.status === "PUBLISHED" ? (
                      <Button
                        size="small"
                        color="error"
                        variant="outlined"
                        onClick={() => handleToggleContentStatus(item.id, "HIDDEN")}
                      >
                        مخفی‌سازی
                      </Button>
                    ) : (
                      <Button
                        size="small"
                        color="success"
                        variant="outlined"
                        onClick={() => handleToggleContentStatus(item.id, "PUBLISHED")}
                      >
                        بازیابی
                      </Button>
                    )}
                  </TableCell>
                </TableRow>
              ))}
            </TableBody>
          </Table>
        </TableContainer>
      )}

      {/* TAB 3: CONTENT & SEO STUDIO */}
      {activeTab === "studio" && (
        <Grid container spacing={3}>
          <Grid item xs={12} md={7}>
            <Card variant="outlined">
              <CardContent>
                <Typography variant="h6" fontWeight="bold" gutterBottom>
                  ویرایشگر ساختاریافته مقاله
                </Typography>
                <Stack spacing={2} sx={{ mt: 2 }}>
                  <TextField
                    fullWidth
                    label="عنوان اصلی مقاله"
                    value={editorState.title}
                    onChange={(e) => setEditorState({ ...editorState, title: e.target.value })}
                  />
                  <TextField
                    fullWidth
                    label="کلمه کلیدی کانونی (Focus Keyword)"
                    value={editorState.focusKeyword}
                    onChange={(e) => setEditorState({ ...editorState, focusKeyword: e.target.value })}
                  />
                  <TextField
                    fullWidth
                    label="متن بدنه مقاله (Markdown / AST Blocks)"
                    multiline
                    rows={10}
                    value={editorState.body}
                    onChange={(e) => setEditorState({ ...editorState, body: e.target.value })}
                  />
                </Stack>
              </CardContent>
            </Card>
          </Grid>

          <Grid item xs={12} md={5}>
            <Stack spacing={3}>
              <Card variant="outlined">
                <CardContent>
                  <Box sx={{ display: "flex", justifyContent: "space-between", alignItems: "center", mb: 2 }}>
                    <Typography variant="subtitle1" fontWeight="bold">
                      پیش‌نمایش قطعه سرچ گوگل (SERP)
                    </Typography>
                    <Chip label={`امتیاز سئو: ${seoResult.score} / ۱۰۰`} color="primary" size="small" />
                  </Box>

                  <Box sx={{ p: 2, bgcolor: "background.paper", border: 1, borderColor: "divider", borderRadius: 1, direction: "ltr", textAlign: "left" }}>
                    <Typography variant="caption" color="text.secondary">
                      https://yara.health › articles › {editorState.slug}
                    </Typography>
                    <Typography variant="subtitle1" color="primary.main" sx={{ textDecoration: "underline", fontWeight: "bold" }}>
                      {editorState.seoTitle}
                    </Typography>
                    <Typography variant="body2" color="text.secondary">
                      {editorState.seoDescription}
                    </Typography>
                  </Box>
                </CardContent>
              </Card>

              <Card variant="outlined">
                <CardContent>
                  <Typography variant="subtitle1" fontWeight="bold" gutterBottom>
                    چک‌لیست استانداردهای بالینی و سئو
                  </Typography>
                  <Stack spacing={1} sx={{ mt: 1.5 }}>
                    {seoResult.recommendations.map((rec) => (
                      <Box key={rec.id} sx={{ display: "flex", alignItems: "center", gap: 1 }}>
                        <Typography color={rec.passed ? "success.main" : "error.main"} fontWeight="bold">
                          {rec.passed ? "✓" : "✗"}
                        </Typography>
                        <Typography variant="body2" color="text.secondary">
                          {rec.text}
                        </Typography>
                      </Box>
                    ))}
                  </Stack>
                </CardContent>
              </Card>
            </Stack>
          </Grid>
        </Grid>
      )}

      {/* TAB 4: PENDING QUEUE */}
      {activeTab === "pending" && (
        <Card variant="outlined">
          <CardContent>
            <Typography variant="h6" fontWeight="bold" gutterBottom>
              صف بررسی و تأیید پیش از انتشار مقالات
            </Typography>
            <Stack spacing={2} sx={{ mt: 2 }}>
              {pendingQueue.map((item) => (
                <Box
                  key={item.id}
                  sx={{
                    p: 2,
                    border: 1,
                    borderColor: "divider",
                    borderRadius: 1,
                    bgcolor: "background.paper",
                    display: "flex",
                    justifyContent: "space-between",
                    alignItems: "center",
                  }}
                >
                  <Box>
                    <Typography variant="subtitle1" fontWeight="bold">{item.title}</Typography>
                    <Typography variant="caption" color="text.secondary">
                      نویسنده: {item.author} ({item.specialty}) • تاریخ ارسال: {item.submittedAt}
                    </Typography>
                    <Typography variant="body2" color="warning.main" sx={{ mt: 0.5 }}>
                      علت بازبینی: {item.reason}
                    </Typography>
                  </Box>
                  <Button variant="contained" color="success" size="small" onClick={() => handleApprovePending(item.id)}>
                    تأیید و انتشار
                  </Button>
                </Box>
              ))}
            </Stack>
          </CardContent>
        </Card>
      )}

      {/* TAB 5: MODERATION REPORTS */}
      {activeTab === "reports" && (
        <TableContainer component={Paper} variant="outlined">
          <Table>
            <TableHead sx={{ bgcolor: "background.default" }}>
              <TableRow>
                <TableCell align="right">عنوان هدف گزارش</TableCell>
                <TableCell align="right">دسته‌بندی تخلف</TableCell>
                <TableCell align="right">شرح گزارش کاربر</TableCell>
                <TableCell align="right">گزارش‌دهنده</TableCell>
                <TableCell align="right">وضعیت پرونده</TableCell>
                <TableCell align="center">اقدامات مدیریتی</TableCell>
              </TableRow>
            </TableHead>
            <TableBody>
              {reportsList.map((rep) => (
                <TableRow key={rep.id} hover>
                  <TableCell align="right">
                    <Typography variant="subtitle2" fontWeight="bold">{rep.targetTitle}</Typography>
                    <Typography variant="caption" color="text.secondary">شناسه: {rep.targetId} • {rep.createdAt}</Typography>
                  </TableCell>
                  <TableCell align="right">
                    <Chip label={rep.categoryTitle} color="error" size="small" />
                  </TableCell>
                  <TableCell align="right" sx={{ maxWidth: 280 }}>
                    <Typography variant="body2">{rep.description}</Typography>
                    {rep.internalNotes && (
                      <Typography variant="caption" color="primary.main" display="block">
                        یادداشت ادمین: {rep.internalNotes}
                      </Typography>
                    )}
                  </TableCell>
                  <TableCell align="right">
                    <Typography variant="caption" color="text.secondary">{rep.reporter}</Typography>
                  </TableCell>
                  <TableCell align="right">
                    <Chip
                      label={rep.status === "RESOLVED" ? "حل شده" : rep.status === "ACTION_REQUIRED" ? "نیازمند اقدام فوری" : "در حال بررسی"}
                      color={rep.status === "RESOLVED" ? "success" : rep.status === "ACTION_REQUIRED" ? "error" : "warning"}
                      size="small"
                    />
                  </TableCell>
                  <TableCell align="center">
                    {rep.status !== "RESOLVED" ? (
                      <Stack direction="row" spacing={1} justifyContent="center">
                        <Button
                          size="small"
                          color="error"
                          variant="outlined"
                          onClick={() => handleResolveReport(rep.id, "مخفی‌سازی محتوا")}
                        >
                          مخفی‌سازی
                        </Button>
                        <Button
                          size="small"
                          color="inherit"
                          variant="outlined"
                          onClick={() => handleResolveReport(rep.id, "رد گزارش")}
                        >
                          رد گزارش
                        </Button>
                      </Stack>
                    ) : (
                      <Typography variant="caption" color="success.main" fontWeight="bold">اقدام ثبت شد</Typography>
                    )}
                  </TableCell>
                </TableRow>
              ))}
            </TableBody>
          </Table>
        </TableContainer>
      )}

      {/* TAB 6: AUTHOR POLICIES */}
      {activeTab === "authors" && (
        <TableContainer component={Paper} variant="outlined">
          <Table>
            <TableHead sx={{ bgcolor: "background.default" }}>
              <TableRow>
                <TableCell align="right">نام نویسنده</TableCell>
                <TableCell align="right">نقش / تخصص</TableCell>
                <TableCell align="right">وضعیت انتشار</TableCell>
                <TableCell align="right">علت و لاگ ممیزی</TableCell>
                <TableCell align="center">تغییر سیاست</TableCell>
              </TableRow>
            </TableHead>
            <TableBody>
              {authorPolicies.map((a) => (
                <TableRow key={a.id} hover>
                  <TableCell align="right" sx={{ fontWeight: "bold" }}>{a.name}</TableCell>
                  <TableCell align="right">{a.specialty}</TableCell>
                  <TableCell align="right">
                    <Chip
                      label={a.mandatoryApproval ? "نیازمند تأیید ادمین" : "انتشار مستقیم و آزاد"}
                      color={a.mandatoryApproval ? "warning" : "success"}
                      size="small"
                    />
                  </TableCell>
                  <TableCell align="right">
                    <Typography variant="caption" color="text.secondary">{a.reason}</Typography>
                  </TableCell>
                  <TableCell align="center">
                    <Button
                      size="small"
                      variant="outlined"
                      color={a.mandatoryApproval ? "success" : "warning"}
                      onClick={() => handleToggleAuthorMandatoryApproval(a.id)}
                    >
                      {a.mandatoryApproval ? "لغو تأیید اجباری" : "فعال‌سازی تأیید اجباری"}
                    </Button>
                  </TableCell>
                </TableRow>
              ))}
            </TableBody>
          </Table>
        </TableContainer>
      )}

      {/* TAB 7: SCIENTIFIC REVIEWERS */}
      {activeTab === "reviewers" && (
        <TableContainer component={Paper} variant="outlined">
          <Table>
            <TableHead sx={{ bgcolor: "background.default" }}>
              <TableRow>
                <TableCell align="right">نام بازبین علمی</TableCell>
                <TableCell align="right">تخصص بالینی</TableCell>
                <TableCell align="right">تعداد مقالات بازبینی‌شده</TableCell>
                <TableCell align="right">وضعیت صلاحیت</TableCell>
                <TableCell align="center">عملیات صلاحیت</TableCell>
              </TableRow>
            </TableHead>
            <TableBody>
              {reviewers.map((r) => (
                <TableRow key={r.id} hover>
                  <TableCell align="right" sx={{ fontWeight: "bold" }}>{r.name}</TableCell>
                  <TableCell align="right">{r.specialty}</TableCell>
                  <TableCell align="right">
                    <Typography variant="body2" fontWeight="bold" color="primary.main">
                      {r.approvedReviewsCount} مقاله
                    </Typography>
                  </TableCell>
                  <TableCell align="right">
                    <Chip
                      label={r.status === "QUALIFIED" ? "صلاحیت تأییدشده" : "در انتظار بررسی مدارک"}
                      color={r.status === "QUALIFIED" ? "success" : "warning"}
                      size="small"
                    />
                  </TableCell>
                  <TableCell align="center">
                    <Button
                      size="small"
                      variant="outlined"
                      color={r.status === "QUALIFIED" ? "error" : "success"}
                      onClick={() => handleToggleReviewerStatus(r.id)}
                    >
                      {r.status === "QUALIFIED" ? "تعلیق صلاحیت" : "تأیید صلاحیت"}
                    </Button>
                  </TableCell>
                </TableRow>
              ))}
            </TableBody>
          </Table>
        </TableContainer>
      )}

      {/* TAB 8: KNOWLEDGE GRAPH */}
      {activeTab === "graph" && (
        <Card variant="outlined">
          <CardContent>
            <Typography variant="h6" fontWeight="bold" gutterBottom>
              گراف دانش پزشکی و تحلیل ارتباط موضوعی مقالات
            </Typography>
            <Typography variant="body2" color="text.secondary" sx={{ mb: 3 }}>
              شناسایی ارتباطات بین تخصص‌های بالینی، مفاهیم سلامت، مراجع و پیشنهادات لینک‌سازی خودکار درون‌متنی.
            </Typography>

            <Grid container spacing={3}>
              <Grid item xs={12} md={6}>
                <Paper variant="outlined" sx={{ p: 2 }}>
                  <Typography variant="subtitle1" fontWeight="bold" color="primary.main" gutterBottom>
                    آمار گره‌ها و اتصالات
                  </Typography>
                  <Stack spacing={1}>
                    <Typography variant="body2">تعداد گره‌های مقاله: ۱۴۸</Typography>
                    <Typography variant="body2">تعداد تخصص‌های بالینی: ۲۴</Typography>
                    <Typography variant="body2">تعداد موضوعات سلامت: ۶۸</Typography>
                    <Typography variant="body2">تعداد پیوندهای داخلی ثبت‌شده: ۱۹۲</Typography>
                    <Typography variant="body2">تعداد مقالات بدون لینک ورودی (Orphan): ۴</Typography>
                  </Stack>
                </Paper>
              </Grid>

              <Grid item xs={12} md={6}>
                <Paper variant="outlined" sx={{ p: 2 }}>
                  <Typography variant="subtitle1" fontWeight="bold" color="info.main" gutterBottom>
                    پیشنهادات لینک‌سازی هوشمند
                  </Typography>
                  <Stack spacing={1.5}>
                    <Box sx={{ p: 1.5, bgcolor: "background.default", borderRadius: 1 }}>
                      <Typography variant="subtitle2">«راهنمای پرفشاری خون» ➔ «داروهای قلبی و مکمل کلسیم»</Typography>
                      <Typography variant="caption" color="success.main">امتیاز تطابق: ۸۵٪ (اشتراک تخصص قلب و عروق و تغذیه)</Typography>
                    </Box>
                    <Box sx={{ p: 1.5, bgcolor: "background.default", borderRadius: 1 }}>
                      <Typography variant="subtitle2">«تغذیه در دیابت نوع ۲» ➔ «کنترل قند خون ناشتا»</Typography>
                      <Typography variant="caption" color="success.main">امتیاز تطابق: ۹۰٪ (اشتراک تخصص غدد و متابولیسم)</Typography>
                    </Box>
                  </Stack>
                </Paper>
              </Grid>
            </Grid>
          </CardContent>
        </Card>
      )}
    </Box>
  );
}
