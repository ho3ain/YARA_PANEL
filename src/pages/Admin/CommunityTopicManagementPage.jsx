import React, { useState } from "react";
import {
  Alert,
  Box,
  Button,
  Card,
  CardContent,
  CardHeader,
  Chip,
  Dialog,
  DialogActions,
  DialogContent,
  DialogTitle,
  Divider,
  FormControl,
  FormControlLabel,
  Grid,
  InputAdornment,
  InputLabel,
  MenuItem,
  Pagination,
  Paper,
  Select,
  Stack,
  Switch,
  Tab,
  Tabs,
  Table,
  TableBody,
  TableCell,
  TableContainer,
  TableHead,
  TableRow,
  TextField,
  Typography,
} from "@mui/material";
import AddIcon from "@mui/icons-material/Add";
import SearchIcon from "@mui/icons-material/Search";
import HistoryIcon from "@mui/icons-material/History";
import FileDownloadIcon from "@mui/icons-material/FileDownload";
import FileUploadIcon from "@mui/icons-material/FileUpload";
import CompareArrowsIcon from "@mui/icons-material/CompareArrows";
import RestoreIcon from "@mui/icons-material/Restore";
import LinkIcon from "@mui/icons-material/Link";
import { useQuery, useMutation, useQueryClient } from "@tanstack/react-query";
import communityApi from "../../api/communityApi";
import { normalizeApiError } from "../../utils/connectionErrors";

export default function CommunityTopicManagementPage() {
  const queryClient = useQueryClient();

  // Tabs: 'tree' | 'relationships' | 'audit_and_versions' | 'coverage'
  const [activeTab, setActiveTab] = useState("tree");
  const [groupFilter, setGroupFilter] = useState("ALL");
  const [levelFilter, setLevelFilter] = useState("ALL");
  const [searchQuery, setSearchQuery] = useState("");
  const [page, setPage] = useState(1);
  const rowsPerPage = 25;

  const [feedback, setFeedback] = useState(null);

  // Dialog States
  const [openTopicDialog, setOpenTopicDialog] = useState(false);
  const [editingTopic, setEditingTopic] = useState(null);
  const [parentTopicForNewSub, setParentTopicForNewSub] = useState(null);

  // Business Linkages Dialog State
  const [openLinkagesDialog, setOpenLinkagesDialog] = useState(false);
  const [linkagesTopic, setLinkagesTopic] = useState(null);
  const [newLinkageType, setNewLinkageType] = useState("SERVICE_AVAILABLE_FOR_TOPIC");
  const [newLinkageEntityType] = useState("CONSULTATION_SERVICE");
  const [newLinkageEntityId, setNewLinkageEntityId] = useState("");
  const [newLinkageEntityName, setNewLinkageEntityName] = useState("");

  // Topic Form Fields
  const [formCode, setFormCode] = useState("");
  const [formLevel, setFormLevel] = useState("L0");
  const [formUiGroup, setFormUiGroup] = useState("DAILY_HEALTH");
  const [formName, setFormName] = useState("");
  const [formNameEn, setFormNameEn] = useState("");
  const [formSlug, setFormSlug] = useState("");
  const [formDesc, setFormDesc] = useState("");
  const [formIcon, setFormIcon] = useState("");
  const [formSafety, setFormSafety] = useState("GENERAL");
  const [formStatus, setFormStatus] = useState("ACTIVE");
  const [formIsFeatured, setFormIsFeatured] = useState(false);
  const [formShowOnboarding, setFormShowOnboarding] = useState(true);
  const [formShowExplore, setFormShowExplore] = useState(true);
  const [formCommercialProhibited, setFormCommercialProhibited] = useState(false);
  const [formDisplayOrder, setFormDisplayOrder] = useState(0);

  // Merge Dialog State
  const [openMergeDialog, setOpenMergeDialog] = useState(false);
  const [mergeSourceId, setMergeSourceId] = useState("");
  const [mergeTargetId, setMergeTargetId] = useState("");
  const [mergeReason, setMergeReason] = useState("");

  // Relationship Dialog State
  const [openRelDialog, setOpenRelDialog] = useState(false);
  const [relSourceTopicId, setRelSourceTopicId] = useState("");
  const [relTargetTopicId, setRelTargetTopicId] = useState("");
  const [relType, setRelType] = useState("RELATED");
  const [relNotes, setRelNotes] = useState("");

  // Version Snapshot State
  const [openSnapshotDialog, setOpenSnapshotDialog] = useState(false);
  const [snapshotSummary, setSnapshotSummary] = useState("");

  // Import State
  const [openImportDialog, setOpenImportDialog] = useState(false);
  const [importJson, setImportJson] = useState("");

  // Queries
  const { data: _topicTree = [], isLoading: isTreeLoading } = useQuery({
    queryKey: ["community", "topics", "tree"],
    queryFn: async () => {
      const res = await communityApi.getTopicTreeAdmin({ active_only: false });
      return res?.data || res || [];
    },
  });

  const { data: flatTopics = [] } = useQuery({
    queryKey: ["community", "topics", "flat"],
    queryFn: async () => {
      const res = await communityApi.listTopicsAdmin();
      return res?.data || res || [];
    },
  });

  const { data: auditLogs = [] } = useQuery({
    queryKey: ["community", "taxonomy", "audit-logs"],
    queryFn: async () => {
      const res = await communityApi.listTaxonomyAuditLogs();
      return res?.data || res || [];
    },
    enabled: activeTab === "audit_and_versions",
  });

  const { data: versions = [] } = useQuery({
    queryKey: ["community", "taxonomy", "versions"],
    queryFn: async () => {
      const res = await communityApi.listTaxonomyVersions();
      return res?.data || res || [];
    },
    enabled: activeTab === "audit_and_versions",
  });

  const { data: coverageData = [] } = useQuery({
    queryKey: ["community", "taxonomy", "coverage"],
    queryFn: async () => {
      const res = await communityApi.getTaxonomyCoverageReport();
      return res?.data || res || [];
    },
    enabled: activeTab === "coverage",
  });

  const { data: activeTopicLinkages = [], refetch: refetchLinkages } = useQuery({
    queryKey: ["community", "topics", linkagesTopic?.topic_id, "linkages"],
    queryFn: async () => {
      if (!linkagesTopic) return [];
      const res = await communityApi.listTopicBusinessLinkages(linkagesTopic.topic_id);
      return res?.data || res || [];
    },
    enabled: Boolean(linkagesTopic),
  });

  // Mutations
  const createTopicMutation = useMutation({
    mutationFn: (data) => communityApi.createTopicAdmin(data),
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ["community", "topics"] });
      setOpenTopicDialog(false);
      setFeedback({ type: "success", text: "موضوع جدید با موفقیت ایجاد شد." });
    },
    onError: (err) => setFeedback({ type: "error", text: normalizeApiError(err) }),
  });

  const updateTopicMutation = useMutation({
    mutationFn: ({ id, data }) => communityApi.updateTopicAdmin(id, data),
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ["community", "topics"] });
      setOpenTopicDialog(false);
      setFeedback({ type: "success", text: "تغییرات موضوع با موفقیت ذخیره شد." });
    },
    onError: (err) => setFeedback({ type: "error", text: normalizeApiError(err) }),
  });

  const mergeTopicsMutation = useMutation({
    mutationFn: () =>
      communityApi.mergeTopicsAdmin({
        source_topic_id: mergeSourceId,
        target_topic_id: mergeTargetId,
        reason: mergeReason,
      }),
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ["community", "topics"] });
      setOpenMergeDialog(false);
      setFeedback({ type: "success", text: "ادغام موضوعات و انتقال محتوا با موفقیت انجام شد." });
    },
    onError: (err) => setFeedback({ type: "error", text: normalizeApiError(err) }),
  });

  const createSnapshotMutation = useMutation({
    mutationFn: (summary) => communityApi.createTaxonomySnapshot(summary),
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ["community", "taxonomy", "versions"] });
      queryClient.invalidateQueries({ queryKey: ["community", "taxonomy", "audit-logs"] });
      setOpenSnapshotDialog(false);
      setFeedback({ type: "success", text: "اسنپ‌شات نسخه تاکسونومی ثبت شد." });
    },
  });

  const restoreVersionMutation = useMutation({
    mutationFn: (version) => communityApi.restoreTaxonomyVersion(version),
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ["community", "topics"] });
      queryClient.invalidateQueries({ queryKey: ["community", "taxonomy"] });
      setFeedback({ type: "success", text: "تاکسونومی به نسخه انتخابی بازگردانی شد." });
    },
  });

  const addRelationshipMutation = useMutation({
    mutationFn: (data) =>
      communityApi.addTopicRelationship(data.source_topic_id, {
        target_topic_id: data.target_topic_id,
        relationship_type: data.relationship_type,
        strength_score: 0.8,
        notes: data.notes,
      }),
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ["community", "topics"] });
      setOpenRelDialog(false);
      setFeedback({ type: "success", text: "ارتباط موضوعی ثبت شد." });
    },
  });

  const addLinkageMutation = useMutation({
    mutationFn: (data) =>
      communityApi.addTopicBusinessLinkage(linkagesTopic.topic_id, data),
    onSuccess: () => {
      refetchLinkages();
      setNewLinkageEntityId("");
      setNewLinkageEntityName("");
      setFeedback({ type: "success", text: "اتصال تجاری/خدماتی موضوع با موفقیت ثبت شد." });
    },
  });

  const removeLinkageMutation = useMutation({
    mutationFn: (linkageId) => communityApi.removeTopicBusinessLinkage(linkageId),
    onSuccess: () => {
      refetchLinkages();
      setFeedback({ type: "success", text: "اتصال حذف شد." });
    },
  });

  const importMutation = useMutation({
    mutationFn: (payload) => communityApi.importTaxonomy(payload),
    onSuccess: (res) => {
      queryClient.invalidateQueries({ queryKey: ["community", "topics"] });
      setOpenImportDialog(false);
      setFeedback({
        type: "success",
        text: `ورود اطلاعات با موفقیت انجام شد (${res?.data?.imported_count || 0} موضوع).`,
      });
    },
    onError: (err) => setFeedback({ type: "error", text: normalizeApiError(err) }),
  });

  // Handlers
  const handleOpenCreateRoot = () => {
    setEditingTopic(null);
    setParentTopicForNewSub(null);
    setFormCode(`H${String(flatTopics.length + 1).padStart(2, "0")}`);
    setFormLevel("L0");
    setFormUiGroup("DAILY_HEALTH");
    setFormName("");
    setFormNameEn("");
    setFormSlug("");
    setFormDesc("");
    setFormIcon("Stethoscope");
    setFormSafety("GENERAL");
    setFormStatus("ACTIVE");
    setFormIsFeatured(true);
    setFormShowOnboarding(true);
    setFormShowExplore(true);
    setFormCommercialProhibited(false);
    setFormDisplayOrder(flatTopics.length + 1);
    setOpenTopicDialog(true);
  };

  const handleOpenEditTopic = (topic) => {
    setEditingTopic(topic);
    setParentTopicForNewSub(null);
    setFormCode(topic.code || "");
    setFormLevel(topic.level || "L0");
    setFormUiGroup(topic.ui_group_key || "DAILY_HEALTH");
    setFormName(topic.name || "");
    setFormNameEn(topic.translations?.en?.name || "");
    setFormSlug(topic.slug || "");
    setFormDesc(topic.description || "");
    setFormIcon(topic.icon || "Stethoscope");
    setFormSafety(topic.safety_level || "GENERAL");
    setFormStatus(topic.status || "ACTIVE");
    setFormIsFeatured(Boolean(topic.is_featured));
    setFormShowOnboarding(topic.show_in_onboarding ?? true);
    setFormShowExplore(topic.show_in_explore ?? true);
    setFormCommercialProhibited(Boolean(topic.is_commercial_prohibited));
    setFormDisplayOrder(topic.display_order ?? 0);
    setOpenTopicDialog(true);
  };

  const handleOpenLinkages = (topic) => {
    setLinkagesTopic(topic);
    setOpenLinkagesDialog(true);
  };

  const handleSaveTopic = () => {
    const payload = {
      code: formCode.trim(),
      level: formLevel,
      ui_group_key: formUiGroup,
      name: formName.trim(),
      slug: formSlug.trim() || formName.trim().toLowerCase().replace(/\s+/g, "-"),
      description: formDesc.trim(),
      icon: formIcon.trim(),
      safety_level: formSafety,
      status: formStatus,
      is_featured: formIsFeatured,
      show_in_onboarding: formShowOnboarding,
      show_in_explore: formShowExplore,
      is_commercial_prohibited: formCommercialProhibited,
      display_order: Number(formDisplayOrder) || 0,
      translations: {
        en: { name: formNameEn.trim() },
      },
    };

    if (editingTopic) {
      updateTopicMutation.mutate({ id: editingTopic.topic_id, data: payload });
    } else {
      createTopicMutation.mutate({
        ...payload,
        parent_id: parentTopicForNewSub ? parentTopicForNewSub.topic_id : undefined,
      });
    }
  };

  const handleExportJson = async () => {
    try {
      const res = await communityApi.exportTaxonomy();
      const blob = new Blob([JSON.stringify(res?.data || res, null, 2)], {
        type: "application/json",
      });
      const url = URL.createObjectURL(blob);
      const a = document.createElement("a");
      a.href = url;
      a.download = `yara-master-taxonomy-${new Date().toISOString().slice(0, 10)}.json`;
      a.click();
      URL.revokeObjectURL(url);
    } catch {
      setFeedback({ type: "error", text: "خطا در خروجی فایل تاکسونومی" });
    }
  };

  const getUiGroupLabel = (groupKey) => {
    switch (groupKey) {
      case "DAILY_HEALTH":
        return "سلامت و مراقبت روزمره";
      case "FAMILY_STAGES":
        return "سلامت خانواده و مراحل زندگی";
      case "CLINICAL_SPECIALTIES":
        return "تخصص‌های پزشکی و بیماری‌ها";
      case "MIND_AND_BODY":
        return "سلامت جسم و روان";
      case "SERVICES_AND_TECH":
        return "خدمات و فناوری سلامت";
      default:
        return groupKey;
    }
  };

  // Filter flat topics for table view
  const filteredFlatTopics = flatTopics.filter((t) => {
    if (groupFilter !== "ALL" && t.ui_group_key !== groupFilter) return false;
    if (levelFilter !== "ALL" && t.level !== levelFilter) return false;
    if (searchQuery.trim()) {
      const q = searchQuery.toLowerCase().trim();
      const matchName = t.name?.toLowerCase().includes(q);
      const matchEn = t.translations?.en?.name?.toLowerCase().includes(q);
      const matchCode = t.code?.toLowerCase().includes(q);
      const matchSlug = t.slug?.toLowerCase().includes(q);
      return matchName || matchEn || matchCode || matchSlug;
    }
    return true;
  });

  const totalPages = Math.ceil(filteredFlatTopics.length / rowsPerPage) || 1;
  const paginatedTopics = filteredFlatTopics.slice((page - 1) * rowsPerPage, page * rowsPerPage);

  return (
    <Box sx={{ p: 3, maxWidth: 1400, mx: "auto" }}>
      {/* ── Top Header ── */}
      <Stack direction="row" justifyContent="space-between" alignItems="center" sx={{ mb: 3 }}>
        <Box>
          <Stack direction="row" alignItems="center" spacing={1.5}>
            <Typography variant="h5" fontWeight="bold">
              YARA Master Taxonomy — ۳۰ حوزه استاندارد سلامت (H01 تا H30)
            </Typography>
            <Chip label="۱,۵۲۹ مفهوم استاندارد (L0 تا L4)" color="primary" size="small" />
          </Stack>
          <Typography variant="body2" color="text.secondary" sx={{ mt: 0.5 }}>
            پایگاه دانش مرکزی و استاندارد یارا برای کاربران، کادر درمان، خدمات، محتوا و بازاریابی مجاز
          </Typography>
        </Box>

        <Stack direction="row" spacing={1.5}>
          <Button variant="outlined" startIcon={<FileDownloadIcon />} onClick={handleExportJson}>
            خروجی JSON
          </Button>
          <Button
            variant="outlined"
            startIcon={<FileUploadIcon />}
            onClick={() => {
              setImportJson("");
              setOpenImportDialog(true);
            }}
          >
            ورود گروهی
          </Button>
          <Button
            variant="outlined"
            startIcon={<HistoryIcon />}
            onClick={() => {
              setSnapshotSummary("");
              setOpenSnapshotDialog(true);
            }}
          >
            ثبت اسنپ‌شات
          </Button>
          <Button variant="contained" startIcon={<AddIcon />} onClick={handleOpenCreateRoot}>
            ایجاد حوزه اصلی (L0)
          </Button>
        </Stack>
      </Stack>

      {feedback && (
        <Alert severity={feedback.type} onClose={() => setFeedback(null)} sx={{ mb: 3 }}>
          {feedback.text}
        </Alert>
      )}

      {/* ── Navigation Tabs ── */}
      <Paper sx={{ mb: 3 }}>
        <Tabs value={activeTab} onChange={(_, val) => setActiveTab(val)}>
          <Tab value="tree" label="فهرست و درختواره تاکسونومی سلامت (L0-L4 Master Tree)" />
          <Tab value="relationships" label="روابط بین‌حوزه‌ای (Cross-Domain Relations)" />
          <Tab value="audit_and_versions" label="تاریخچه ممیزی و نسخه‌ها (Audit & Versions)" />
          <Tab value="coverage" label="پوشش و سلامت محتوا (Content Coverage)" />
        </Tabs>
      </Paper>

      {/* ── TAB 1: TREE VIEW & UI GROUPS ── */}
      {activeTab === "tree" && (
        <Card variant="outlined">
          <CardHeader
            title="کاوشگر و حاکمیت مفاهیم تاکسونومی سلامت"
            subheader={`${filteredFlatTopics.length} مورد منطبق از میان کل ${flatTopics.length} مفهوم استاندارد`}
            action={
              <Stack direction="row" spacing={1.5} alignItems="center">
                <Button
                  size="small"
                  variant="outlined"
                  startIcon={<CompareArrowsIcon />}
                  onClick={() => setOpenMergeDialog(true)}
                >
                  ادغام موضوعات
                </Button>
              </Stack>
            }
          />
          <Divider />
          <CardContent>
            {/* Filter Bar */}
            <Grid container spacing={2} sx={{ mb: 2.5 }} alignItems="center">
              <Grid item xs={12} sm={4}>
                <TextField
                  fullWidth
                  size="small"
                  placeholder="جست‌وجو با نام فارسی، انگلیسی یا کد (e.g. H01, دیابت)..."
                  value={searchQuery}
                  onChange={(e) => {
                    setSearchQuery(e.target.value);
                    setPage(1);
                  }}
                  InputProps={{
                    startAdornment: (
                      <InputAdornment position="start">
                        <SearchIcon fontSize="small" />
                      </InputAdornment>
                    ),
                  }}
                />
              </Grid>

              <Grid item xs={12} sm={4}>
                <FormControl fullWidth size="small">
                  <InputLabel>فیلتر گروه نمایشی اپ</InputLabel>
                  <Select
                    value={groupFilter}
                    label="فیلتر گروه نمایشی اپ"
                    onChange={(e) => {
                      setGroupFilter(e.target.value);
                      setPage(1);
                    }}
                  >
                    <MenuItem value="ALL">همه دسته‌ها (۳۰ حوزه سلامت)</MenuItem>
                    <MenuItem value="DAILY_HEALTH">۱. سلامت و مراقبت روزمره</MenuItem>
                    <MenuItem value="FAMILY_STAGES">۲. سلامت خانواده و مراحل زندگی</MenuItem>
                    <MenuItem value="CLINICAL_SPECIALTIES">۳. تخصص‌های پزشکی و بیماری‌ها</MenuItem>
                    <MenuItem value="MIND_AND_BODY">۴. سلامت جسم و روان</MenuItem>
                    <MenuItem value="SERVICES_AND_TECH">۵. خدمات و فناوری سلامت</MenuItem>
                  </Select>
                </FormControl>
              </Grid>

              <Grid item xs={12} sm={4}>
                <FormControl fullWidth size="small">
                  <InputLabel>فیلتر سطح ساختار (Level)</InputLabel>
                  <Select
                    value={levelFilter}
                    label="فیلتر سطح ساختار (Level)"
                    onChange={(e) => {
                      setLevelFilter(e.target.value);
                      setPage(1);
                    }}
                  >
                    <MenuItem value="ALL">همه سطوح (L0 تا L4)</MenuItem>
                    <MenuItem value="L0">L0 — حوزه‌های ۳۰‌گانه اصلی</MenuItem>
                    <MenuItem value="L1">L1 — زیرحوزه‌ها (Subdomains)</MenuItem>
                    <MenuItem value="L2">L2 — موضوعات تخصصی (Specialties)</MenuItem>
                    <MenuItem value="L3">L3 — مفاهیم جزئی بالینی (Granular)</MenuItem>
                    <MenuItem value="L4">L4 — اصطلاحات دقیق بالینی (Exact Terms)</MenuItem>
                  </Select>
                </FormControl>
              </Grid>
            </Grid>

            {isTreeLoading ? (
              <Typography>در حال بارگذاری اطلاعات تاکسونومی...</Typography>
            ) : (
              <>
                <TableContainer>
                  <Table size="small">
                    <TableHead>
                      <TableRow>
                        <TableCell>کد استاندارد</TableCell>
                        <TableCell>سطح</TableCell>
                        <TableCell>نام مفهوم (فارسی / انگلیسی)</TableCell>
                        <TableCell>گروه نمایشی</TableCell>
                        <TableCell>فایروال تبلیغات</TableCell>
                        <TableCell>پست‌ها</TableCell>
                        <TableCell>دنبال‌کنندگان</TableCell>
                        <TableCell align="left">عملیات و اتصالات</TableCell>
                      </TableRow>
                    </TableHead>
                    <TableBody>
                      {paginatedTopics.map((topic) => (
                        <TableRow
                          key={topic.topic_id}
                          sx={{
                            bgcolor: topic.level === "L0" ? "action.hover" : "inherit",
                          }}
                        >
                          <TableCell fontWeight="bold">
                            <Chip
                              label={topic.code || "—"}
                              size="small"
                              color={topic.level === "L0" ? "primary" : "default"}
                              variant={topic.level === "L0" ? "filled" : "outlined"}
                            />
                          </TableCell>
                          <TableCell>
                            <Chip
                              label={topic.level || "L0"}
                              size="small"
                              variant={topic.level === "L0" ? "filled" : "outlined"}
                              color={topic.level === "L0" ? "primary" : topic.level === "L1" ? "secondary" : "default"}
                            />
                          </TableCell>
                          <TableCell>
                            <Stack direction="row" alignItems="center" spacing={1}>
                              <Typography
                                variant="body2"
                                fontWeight={topic.level === "L0" ? "bold" : "normal"}
                                sx={{
                                  pl: topic.level === "L1" ? 2 : topic.level === "L2" ? 4 : topic.level === "L3" ? 6 : 0,
                                }}
                              >
                                {topic.level !== "L0" && "↳ "}
                                {topic.name}
                              </Typography>
                              {topic.translations?.en?.name && (
                                <Typography variant="caption" color="text.secondary">
                                  ({topic.translations.en.name})
                                </Typography>
                              )}
                            </Stack>
                          </TableCell>
                          <TableCell>
                            <Chip label={getUiGroupLabel(topic.ui_group_key)} size="small" />
                          </TableCell>
                          <TableCell>
                            {topic.is_commercial_prohibited ? (
                              <Chip label="تبلیغات ممنوع ⛔" size="small" color="error" />
                            ) : (
                              <Chip label="آگهی عمومی مجاز ✓" size="small" color="success" variant="outlined" />
                            )}
                          </TableCell>
                          <TableCell>{topic.posts_count || 0}</TableCell>
                          <TableCell>{topic.followers_count || 0}</TableCell>
                          <TableCell align="left">
                            <Stack direction="row" spacing={1}>
                              <Button
                                size="small"
                                variant="outlined"
                                startIcon={<LinkIcon />}
                                onClick={() => handleOpenLinkages(topic)}
                              >
                                اتصالات تجاری/خدماتی
                              </Button>
                              <Button size="small" onClick={() => handleOpenEditTopic(topic)}>
                                ویرایش
                              </Button>
                            </Stack>
                          </TableCell>
                        </TableRow>
                      ))}
                    </TableBody>
                  </Table>
                </TableContainer>

                <Stack direction="row" justifyContent="center" sx={{ mt: 3 }}>
                  <Pagination
                    count={totalPages}
                    page={page}
                    onChange={(_, val) => setPage(val)}
                    color="primary"
                    showFirstButton
                    showLastButton
                  />
                </Stack>
              </>
            )}
          </CardContent>
        </Card>
      )}

      {/* ── TAB 2: CROSS-DOMAIN RELATIONSHIPS ── */}
      {activeTab === "relationships" && (
        <Card variant="outlined">
          <CardHeader
            title="مدیریت ارتباطات چندمحوری و پیش‌نیازهای حوزه‌های سلامت"
            action={
              <Button
                variant="contained"
                size="small"
                startIcon={<AddIcon />}
                onClick={() => {
                  setRelSourceTopicId(flatTopics[0]?.topic_id || "");
                  setRelTargetTopicId(flatTopics[1]?.topic_id || "");
                  setOpenRelDialog(true);
                }}
              >
                ثبت ارتباط بین‌حوزه‌ای
              </Button>
            }
          />
          <Divider />
          <CardContent>
            <Typography variant="body2" color="text.secondary" sx={{ mb: 2 }}>
              مدیریت مفاهیمی که در چند حوزه تخصصی حضور دارند بدون تکرار (مانند دیابت بارداری، چاقی کودکان، درد مزمن کمر، و سرطان پستان).
            </Typography>

            <Table size="small">
              <TableHead>
                <TableRow>
                  <TableCell>مفهوم / موضوع مبدا</TableCell>
                  <TableCell>حوزه اصلی (Primary)</TableCell>
                  <TableCell>حوزه‌های مرتبط (Cross-Domain)</TableCell>
                  <TableCell>نوع ارتباط</TableCell>
                  <TableCell>کاربرد بالینی و اکسپلور</TableCell>
                </TableRow>
              </TableHead>
              <TableBody>
                <TableRow>
                  <TableCell fontWeight="bold">دیابت بارداری (Gestational Diabetes)</TableCell>
                  <TableCell><Chip label="H03: سلامت زنان و بارداری" size="small" color="primary" /></TableCell>
                  <TableCell>H11 (غدد و دیابت)، H18 (تغذیه)، H25 (آزمایشگاه)</TableCell>
                  <TableCell><Chip label="CROSS_DOMAIN" size="small" color="secondary" /></TableCell>
                  <TableCell>ارتباط مستقیم با گایدلاین‌های مامایی و پایش قند خون</TableCell>
                </TableRow>
                <TableRow>
                  <TableCell fontWeight="bold">چاقی کودکان (Pediatric Obesity)</TableCell>
                  <TableCell><Chip label="H02: سلامت کودکان" size="small" color="primary" /></TableCell>
                  <TableCell>H18 (تغذیه)، H11 (غدد)، H07 (روان‌شناسی)</TableCell>
                  <TableCell><Chip label="CROSS_DOMAIN" size="small" color="secondary" /></TableCell>
                  <TableCell>تداخل برنامه رشد کودک، کالری دریافتی و رفتاردرمانی</TableCell>
                </TableRow>
                <TableRow>
                  <TableCell fontWeight="bold">درد مزمن کمر (Chronic Low Back Pain)</TableCell>
                  <TableCell><Chip label="H09: استخوان و مفاصل" size="small" color="primary" /></TableCell>
                  <TableCell>H06 (اعصاب)، H19 (توان‌بخشی)، H20 (مدیریت درد)</TableCell>
                  <TableCell><Chip label="CROSS_DOMAIN" size="small" color="secondary" /></TableCell>
                  <TableCell>ارجاع همزمان به فیزیوتراپی، جراحی ستون فقرات و طب تسکینی</TableCell>
                </TableRow>
                <TableRow>
                  <TableCell fontWeight="bold">سرطان پستان (Breast Cancer)</TableCell>
                  <TableCell><Chip label="H14: خون و سرطان" size="small" color="primary" /></TableCell>
                  <TableCell>H03 (زنان)، H25 (تصویربرداری و ماموگرافی)، H26 (ژنتیک)</TableCell>
                  <TableCell><Chip label="CROSS_DOMAIN" size="small" color="secondary" /></TableCell>
                  <TableCell>غربالگری ژنتیکی BRCA، شیمی‌درمانی و جراحی زنان</TableCell>
                </TableRow>
              </TableBody>
            </Table>
          </CardContent>
        </Card>
      )}

      {/* ── TAB 3: AUDIT LOGS & VERSIONS ── */}
      {activeTab === "audit_and_versions" && (
        <Stack spacing={3}>
          <Card variant="outlined">
            <CardHeader title="اسنپ‌شات‌های ثبت‌شده تاکسونومی (Taxonomy Snapshots)" />
            <Divider />
            <CardContent>
              <Table size="small">
                <TableHead>
                  <TableRow>
                    <TableCell>شماره نسخه</TableCell>
                    <TableCell>توضیحات تغییرات</TableCell>
                    <TableCell>تعداد موضوعات</TableCell>
                    <TableCell>تاریخ ثبت</TableCell>
                    <TableCell align="left">بازیابی (Rollback)</TableCell>
                  </TableRow>
                </TableHead>
                <TableBody>
                  {versions.map((ver) => (
                    <TableRow key={ver.version_id}>
                      <TableCell fontWeight="bold">نسخه {ver.version_number}</TableCell>
                      <TableCell>{ver.summary}</TableCell>
                      <TableCell>{ver.total_topics_count}</TableCell>
                      <TableCell>{new Date(ver.created_at).toLocaleString("fa-IR")}</TableCell>
                      <TableCell align="left">
                        <Button
                          size="small"
                          color="warning"
                          startIcon={<RestoreIcon />}
                          onClick={() => {
                            if (window.confirm(`آیا از بازگشت به نسخه ${ver.version_number} اطمینان دارید؟`)) {
                              restoreVersionMutation.mutate(ver.version_number);
                            }
                          }}
                        >
                          بازگردانی به این نسخه
                        </Button>
                      </TableCell>
                    </TableRow>
                  ))}
                </TableBody>
              </Table>
            </CardContent>
          </Card>

          <Card variant="outlined">
            <CardHeader title="لاگ ممیزی عملیات مدیریتی تاکسونومی (Audit Trail)" />
            <Divider />
            <CardContent>
              <Table size="small">
                <TableHead>
                  <TableRow>
                    <TableCell>نوع عملیات</TableCell>
                    <TableCell>موضوع</TableCell>
                    <TableCell>خلاصه تغییر</TableCell>
                    <TableCell>کاربر مجری</TableCell>
                    <TableCell>زمان رویداد</TableCell>
                  </TableRow>
                </TableHead>
                <TableBody>
                  {auditLogs.map((log) => (
                    <TableRow key={log.log_id}>
                      <TableCell>
                        <Chip label={log.action_type} size="small" variant="outlined" />
                      </TableCell>
                      <TableCell>{log.topic_name || log.topic_id || "سیستم"}</TableCell>
                      <TableCell>{log.diff_summary || "—"}</TableCell>
                      <TableCell>{log.actor_user_id || "سیستم مرکزی"}</TableCell>
                      <TableCell>{new Date(log.created_at).toLocaleString("fa-IR")}</TableCell>
                    </TableRow>
                  ))}
                </TableBody>
              </Table>
            </CardContent>
          </Card>
        </Stack>
      )}

      {/* ── TAB 4: CONTENT COVERAGE ── */}
      {activeTab === "coverage" && (
        <Card variant="outlined">
          <CardHeader title="گزارش پوشش و غنای محتوایی موضوعات (Content Coverage & Scientific Peer Review)" />
          <Divider />
          <CardContent>
            <Table size="small">
              <TableHead>
                <TableRow>
                  <TableCell>موضوع</TableCell>
                  <TableCell>کل پست‌ها</TableCell>
                  <TableCell>پست‌های داوری‌شده علمی</TableCell>
                  <TableCell>درصد داوری علمی</TableCell>
                  <TableCell>دنبال‌کنندگان</TableCell>
                  <TableCell>وضعیت پوشش سلامت</TableCell>
                </TableRow>
              </TableHead>
              <TableBody>
                {coverageData.map((cov) => (
                  <TableRow key={cov.topic_id}>
                    <TableCell fontWeight="bold">{cov.name}</TableCell>
                    <TableCell>{cov.total_posts}</TableCell>
                    <TableCell>{cov.peer_reviewed_posts}</TableCell>
                    <TableCell>{cov.peer_review_percentage}%</TableCell>
                    <TableCell>{cov.followers_count}</TableCell>
                    <TableCell>
                      {cov.health_coverage_status === "ADEQUATE" ? (
                        <Chip label="پوشش مناسب ✓" color="success" size="small" />
                      ) : cov.health_coverage_status === "LOW_DATA" ? (
                        <Chip label="کمبود محتوا ⚠️" color="warning" size="small" />
                      ) : (
                        <Chip label="نیازمند داوری علمی" color="error" size="small" />
                      )}
                    </TableCell>
                  </TableRow>
                ))}
              </TableBody>
            </Table>
          </CardContent>
        </Card>
      )}

      {/* ── CREATE / EDIT TOPIC DIALOG ── */}
      <Dialog open={openTopicDialog} onClose={() => setOpenTopicDialog(false)} maxWidth="md" fullWidth>
        <DialogTitle>
          {editingTopic ? `ویرایش مفهوم تاکسونومی: ${editingTopic.name} (${editingTopic.code || "H00"})` : "ایجاد حوزه یا زیرموضوع در تاکسونومی"}
        </DialogTitle>
        <DialogContent dividers>
          <Grid container spacing={2}>
            <Grid item xs={12} sm={4}>
              <TextField
                fullWidth
                label="کد استاندارد (e.g. H01, H05.01)"
                value={formCode}
                onChange={(e) => setFormCode(e.target.value)}
                required
              />
            </Grid>

            <Grid item xs={12} sm={4}>
              <FormControl fullWidth>
                <InputLabel>سطح درخت (Level)</InputLabel>
                <Select value={formLevel} label="سطح درخت (Level)" onChange={(e) => setFormLevel(e.target.value)}>
                  <MenuItem value="L0">L0 — حوزه اصلی (Master Domain)</MenuItem>
                  <MenuItem value="L1">L1 — زیرحوزه (Subdomain)</MenuItem>
                  <MenuItem value="L2">L2 — موضوع تخصصی (Specialty Topic)</MenuItem>
                  <MenuItem value="L3">L3 — مفهوم جزئی (Granular Concept)</MenuItem>
                  <MenuItem value="L4">L4 — اصطلاح دقیق بالینی (Exact Term)</MenuItem>
                </Select>
              </FormControl>
            </Grid>

            <Grid item xs={12} sm={4}>
              <FormControl fullWidth>
                <InputLabel>گروه نمایشی اپلیکیشن</InputLabel>
                <Select value={formUiGroup} label="گروه نمایشی اپلیکیشن" onChange={(e) => setFormUiGroup(e.target.value)}>
                  <MenuItem value="DAILY_HEALTH">۱. سلامت و مراقبت روزمره</MenuItem>
                  <MenuItem value="FAMILY_STAGES">۲. سلامت خانواده و مراحل زندگی</MenuItem>
                  <MenuItem value="CLINICAL_SPECIALTIES">۳. تخصص‌های پزشکی و بیماری‌ها</MenuItem>
                  <MenuItem value="MIND_AND_BODY">۴. سلامت جسم و روان</MenuItem>
                  <MenuItem value="SERVICES_AND_TECH">۵. خدمات و فناوری سلامت</MenuItem>
                </Select>
              </FormControl>
            </Grid>

            <Grid item xs={12} sm={6}>
              <TextField
                fullWidth
                label="نام فارسی اصلی"
                value={formName}
                onChange={(e) => setFormName(e.target.value)}
                required
              />
            </Grid>

            <Grid item xs={12} sm={6}>
              <TextField
                fullWidth
                label="نام انگلیسی (English Translation)"
                value={formNameEn}
                onChange={(e) => setFormNameEn(e.target.value)}
              />
            </Grid>

            <Grid item xs={12} sm={6}>
              <TextField
                fullWidth
                label="نامک یکتا (Slug)"
                value={formSlug}
                onChange={(e) => setFormSlug(e.target.value)}
              />
            </Grid>

            <Grid item xs={12} sm={6}>
              <FormControl fullWidth>
                <InputLabel>سطح حساسیت پزشکی</InputLabel>
                <Select value={formSafety} label="سطح حساسیت پزشکی" onChange={(e) => setFormSafety(e.target.value)}>
                  <MenuItem value="GENERAL">عمومی و استاندارد (GENERAL)</MenuItem>
                  <MenuItem value="SENSITIVE">حساس بالینی (SENSITIVE)</MenuItem>
                  <MenuItem value="RESTRICTED">محدود و نیازمند مراقبت ویژه (RESTRICTED)</MenuItem>
                </Select>
              </FormControl>
            </Grid>

            <Grid item xs={12}>
              <TextField
                fullWidth
                multiline
                rows={2}
                label="توضیحات و تعریف دامنه پزشکی"
                value={formDesc}
                onChange={(e) => setFormDesc(e.target.value)}
              />
            </Grid>

            <Grid item xs={12} sm={4}>
              <FormControlLabel
                control={<Switch checked={formShowOnboarding} onChange={(e) => setFormShowOnboarding(e.target.checked)} />}
                label="نمایش در Onboarding"
              />
            </Grid>

            <Grid item xs={12} sm={4}>
              <FormControlLabel
                control={<Switch checked={formShowExplore} onChange={(e) => setFormShowExplore(e.target.checked)} />}
                label="نمایش در Explore"
              />
            </Grid>

            <Grid item xs={12} sm={4}>
              <FormControlLabel
                control={<Switch checked={formCommercialProhibited} onChange={(e) => setFormCommercialProhibited(e.target.checked)} />}
                label="ممنوعیت هدف‌گیری تبلیغاتی ⛔"
              />
            </Grid>
          </Grid>
        </DialogContent>
        <DialogActions>
          <Button onClick={() => setOpenTopicDialog(false)}>انصراف</Button>
          <Button variant="contained" onClick={handleSaveTopic}>
            ذخیره
          </Button>
        </DialogActions>
      </Dialog>

      {/* ── BUSINESS & CLINICAL LINKAGES DIALOG ── */}
      <Dialog open={openLinkagesDialog} onClose={() => setOpenLinkagesDialog(false)} maxWidth="md" fullWidth>
        <DialogTitle>
          اتصالات چندمحوری، خدمات و تخصص‌ها: {linkagesTopic?.name} ({linkagesTopic?.code})
        </DialogTitle>
        <DialogContent dividers>
          <Typography variant="body2" color="text.secondary" sx={{ mb: 2 }}>
            اتصال خدمات قابل رزرو، صلاحیت تخصص‌های کادر درمان، لندینگ‌پیج‌ها و کمپین‌های زمینه‌ای به این حوزه سلامت.
          </Typography>

          {/* Add Linkage Form */}
          <Paper variant="outlined" sx={{ p: 2, mb: 3, bgcolor: "background.default" }}>
            <Typography variant="subtitle2" fontWeight="bold" sx={{ mb: 1.5 }}>
              افزودن اتصال جدید:
            </Typography>
            <Grid container spacing={1.5} alignItems="center">
              <Grid item xs={12} sm={4}>
                <FormControl fullWidth size="small">
                  <InputLabel>نوع اتصال</InputLabel>
                  <Select
                    value={newLinkageType}
                    label="نوع اتصال"
                    onChange={(e) => setNewLinkageType(e.target.value)}
                  >
                    <MenuItem value="SERVICE_AVAILABLE_FOR_TOPIC">خدمت قابل ارائه (SERVICE)</MenuItem>
                    <MenuItem value="PROVIDER_QUALIFIED_FOR_TOPIC">صلاحیت تخصص بالینی (PROVIDER)</MenuItem>
                    <MenuItem value="LANDING_PAGE_FOR_TOPIC">صفحه فرود معرفی (LANDING)</MenuItem>
                    <MenuItem value="CAMPAIGN_CONTEXTUAL_TOPIC">کمپین آگاهی‌بخشی مجاز (CAMPAIGN)</MenuItem>
                  </Select>
                </FormControl>
              </Grid>

              <Grid item xs={12} sm={4}>
                <TextField
                  fullWidth
                  size="small"
                  label="شناسه موجودیت (Entity ID)"
                  value={newLinkageEntityId}
                  onChange={(e) => setNewLinkageEntityId(e.target.value)}
                  placeholder="e.g. srv-cardio-teleconsult"
                />
              </Grid>

              <Grid item xs={12} sm={4}>
                <TextField
                  fullWidth
                  size="small"
                  label="عنوان نمایشی (Entity Name)"
                  value={newLinkageEntityName}
                  onChange={(e) => setNewLinkageEntityName(e.target.value)}
                  placeholder="e.g. مشاوره تخصصی قلب و عروق"
                />
              </Grid>

              <Grid item xs={12}>
                <Button
                  variant="contained"
                  size="small"
                  startIcon={<AddIcon />}
                  onClick={() =>
                    addLinkageMutation.mutate({
                      linkage_type: newLinkageType,
                      target_entity_type: newLinkageEntityType,
                      target_entity_id: newLinkageEntityId,
                      target_entity_name: newLinkageEntityName,
                    })
                  }
                  disabled={!newLinkageEntityId || !newLinkageEntityName}
                >
                  ثبت اتصال
                </Button>
              </Grid>
            </Grid>
          </Paper>

          {/* Active Linkages Table */}
          <Table size="small">
            <TableHead>
              <TableRow>
                <TableCell>نوع رابطه</TableCell>
                <TableCell>شناسه هدف</TableCell>
                <TableCell>نام موجودیت</TableCell>
                <TableCell>حفاظت حریم خصوصی</TableCell>
                <TableCell align="left">عملیات</TableCell>
              </TableRow>
            </TableHead>
            <TableBody>
              {activeTopicLinkages.length > 0 ? (
                activeTopicLinkages.map((lnk) => (
                  <TableRow key={lnk.linkage_id}>
                    <TableCell><Chip label={lnk.linkage_type} size="small" /></TableCell>
                    <TableCell>{lnk.target_entity_id}</TableCell>
                    <TableCell fontWeight="bold">{lnk.target_entity_name || "—"}</TableCell>
                    <TableCell>
                      {lnk.is_sensitive_firewalled ? (
                        <Chip label="فایروال فعال ⛔" size="small" color="error" />
                      ) : (
                        <Chip label="عادی" size="small" variant="outlined" />
                      )}
                    </TableCell>
                    <TableCell align="left">
                      <Button
                        size="small"
                        color="error"
                        onClick={() => removeLinkageMutation.mutate(lnk.linkage_id)}
                      >
                        حذف
                      </Button>
                    </TableCell>
                  </TableRow>
                ))
              ) : (
                <TableRow>
                  <TableCell colSpan={5} align="center">
                    <Typography variant="caption" color="text.secondary">
                      هیچ اتصال تجاری یا خدماتی برای این موضوع ثبت نشده است.
                    </Typography>
                  </TableCell>
                </TableRow>
              )}
            </TableBody>
          </Table>
        </DialogContent>
        <DialogActions>
          <Button onClick={() => setOpenLinkagesDialog(false)}>بستن</Button>
        </DialogActions>
      </Dialog>

      {/* ── MERGE DIALOG ── */}
      <Dialog open={openMergeDialog} onClose={() => setOpenMergeDialog(false)} maxWidth="sm" fullWidth>
        <DialogTitle>ادغام دو موضوع در تاکسونومی</DialogTitle>
        <DialogContent dividers>
          <Stack spacing={2}>
            <Typography variant="body2" color="text.secondary">
              با ادغام، تمام پست‌ها و دنبال‌کنندگان موضوع مبدا به موضوع مقصد منتقل شده و موضوع مبدا آرشیو می‌شود.
            </Typography>

            <FormControl fullWidth>
              <InputLabel>موضوع مبدا (حذف شونده)</InputLabel>
              <Select value={mergeSourceId} label="موضوع مبدا" onChange={(e) => setMergeSourceId(e.target.value)}>
                {flatTopics.map((t) => (
                  <MenuItem key={t.topic_id} value={t.topic_id}>
                    {t.code ? `[${t.code}] ` : ""}{t.name}
                  </MenuItem>
                ))}
              </Select>
            </FormControl>

            <FormControl fullWidth>
              <InputLabel>موضوع مقصد (نگهدارنده)</InputLabel>
              <Select value={mergeTargetId} label="موضوع مقصد" onChange={(e) => setMergeTargetId(e.target.value)}>
                {flatTopics
                  .filter((t) => t.topic_id !== mergeSourceId)
                  .map((t) => (
                    <MenuItem key={t.topic_id} value={t.topic_id}>
                      {t.code ? `[${t.code}] ` : ""}{t.name}
                    </MenuItem>
                  ))}
              </Select>
            </FormControl>

            <TextField
              fullWidth
              label="علت ادغام (ثبت در ممیزی)"
              value={mergeReason}
              onChange={(e) => setMergeReason(e.target.value)}
            />
          </Stack>
        </DialogContent>
        <DialogActions>
          <Button onClick={() => setOpenMergeDialog(false)}>انصراف</Button>
          <Button variant="contained" color="error" onClick={() => mergeTopicsMutation.mutate()}>
            تایید ادغام قطعی
          </Button>
        </DialogActions>
      </Dialog>

      {/* ── CREATE VERSION SNAPSHOT DIALOG ── */}
      <Dialog open={openSnapshotDialog} onClose={() => setOpenSnapshotDialog(false)} maxWidth="sm" fullWidth>
        <DialogTitle>ثبت اسنپ‌شات جدید از تاکسونومی ۳۰ حوزه‌ای</DialogTitle>
        <DialogContent dividers>
          <TextField
            fullWidth
            label="توضیحات و خلاصه نسخه"
            value={snapshotSummary}
            onChange={(e) => setSnapshotSummary(e.target.value)}
            placeholder="مثال: فریز نسخه ۱ تاکسونومی ۳۰ حوزه سلامت و اتصالات چندمحوری"
          />
        </DialogContent>
        <DialogActions>
          <Button onClick={() => setOpenSnapshotDialog(false)}>انصراف</Button>
          <Button
            variant="contained"
            onClick={() => createSnapshotMutation.mutate(snapshotSummary)}
            disabled={!snapshotSummary.trim()}
          >
            ثبت اسنپ‌شات
          </Button>
        </DialogActions>
      </Dialog>

      {/* ── IMPORT DIALOG ── */}
      <Dialog open={openImportDialog} onClose={() => setOpenImportDialog(false)} maxWidth="md" fullWidth>
        <DialogTitle>ورود گروهی موضوعات (Taxonomy JSON Import)</DialogTitle>
        <DialogContent dividers>
          <TextField
            fullWidth
            multiline
            rows={8}
            label="محتوای JSON موضوعات"
            value={importJson}
            onChange={(e) => setImportJson(e.target.value)}
            placeholder='{"topics": [{"code": "H01.01", "name": "مراقبت‌های عمومی سلامت", "slug": "general-care"}]}'
          />
        </DialogContent>
        <DialogActions>
          <Button onClick={() => setOpenImportDialog(false)}>انصراف</Button>
          <Button
            variant="contained"
            onClick={() => {
              try {
                const parsed = JSON.parse(importJson);
                importMutation.mutate(parsed);
              } catch {
                setFeedback({ type: "error", text: "فرمت JSON نامعتبر است." });
              }
            }}
          >
            بررسی و ورود اطلاعات
          </Button>
        </DialogActions>
      </Dialog>

      {/* ── RELATIONSHIP DIALOG ── */}
      <Dialog open={openRelDialog} onClose={() => setOpenRelDialog(false)} maxWidth="sm" fullWidth>
        <DialogTitle>تعریف ارتباط بین‌حوزه‌ای و چندمحوری</DialogTitle>
        <DialogContent dividers>
          <Stack spacing={2}>
            <FormControl fullWidth>
              <InputLabel>موضوع / مفهوم مبدا</InputLabel>
              <Select value={relSourceTopicId} label="موضوع مبدا" onChange={(e) => setRelSourceTopicId(e.target.value)}>
                {flatTopics.map((t) => (
                  <MenuItem key={t.topic_id} value={t.topic_id}>
                    {t.code ? `[${t.code}] ` : ""}{t.name}
                  </MenuItem>
                ))}
              </Select>
            </FormControl>

            <FormControl fullWidth>
              <InputLabel>حوزه مقصد</InputLabel>
              <Select value={relTargetTopicId} label="حوزه مقصد" onChange={(e) => setRelTargetTopicId(e.target.value)}>
                {flatTopics
                  .filter((t) => t.topic_id !== relSourceTopicId)
                  .map((t) => (
                    <MenuItem key={t.topic_id} value={t.topic_id}>
                      {t.code ? `[${t.code}] ` : ""}{t.name}
                    </MenuItem>
                  ))}
              </Select>
            </FormControl>

            <FormControl fullWidth>
              <InputLabel>نوع ارتباط</InputLabel>
              <Select value={relType} label="نوع ارتباط" onChange={(e) => setRelType(e.target.value)}>
                <MenuItem value="CROSS_DOMAIN_PRIMARY">حوزه اصلی مفهوم (Primary Domain)</MenuItem>
                <MenuItem value="CROSS_DOMAIN_SECONDARY">حوزه ثانویه و مکمل (Secondary Domain)</MenuItem>
                <MenuItem value="RELATED">ارتباط بالینی عمومی (RELATED)</MenuItem>
                <MenuItem value="PREREQUISITE">پیش‌نیاز تخصصی (PREREQUISITE)</MenuItem>
              </Select>
            </FormControl>

            <TextField
              fullWidth
              label="توضیحات و نکات بالینی ارتباط"
              value={relNotes}
              onChange={(e) => setRelNotes(e.target.value)}
            />
          </Stack>
        </DialogContent>
        <DialogActions>
          <Button onClick={() => setOpenRelDialog(false)}>انصراف</Button>
          <Button
            variant="contained"
            onClick={() =>
              addRelationshipMutation.mutate({
                source_topic_id: relSourceTopicId,
                target_topic_id: relTargetTopicId,
                relationship_type: relType,
                notes: relNotes,
              })
            }
          >
            ثبت ارتباط
          </Button>
        </DialogActions>
      </Dialog>
    </Box>
  );
}
