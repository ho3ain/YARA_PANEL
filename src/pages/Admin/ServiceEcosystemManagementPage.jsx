import { useState } from "react";
import { useQuery } from "@tanstack/react-query";
import {
  Alert,
  Box,
  Button,
  Card,
  CardContent,
  Checkbox,
  Chip,
  Divider,
  FormControlLabel,
  Grid,
  LinearProgress,
  MenuItem,
  Stack,
  Table,
  TableBody,
  TableCell,
  TableHead,
  TableRow,
  TextField,
  Typography,
} from "@mui/material";
import { usePermission } from "../../auth/access";
import {
  getServiceFullEcosystem,
  linkServiceIntervention,
  linkServiceTopic,
  listInterventions,
  unlinkServiceIntervention,
  unlinkServiceTopic,
  upsertServiceDeliveryMode,
} from "../../api/serviceEcosystemApi";

const channels = [
  { code: "CHANNEL-TEXT", label: "پیام‌رسان متنی غیرهمزمان و ارسال پرونده" },
  { code: "CHANNEL-VOICE", label: "تماس صوتی / تلفنی همزمان" },
  { code: "CHANNEL-VIDEO", label: "ویزیت ویدیویی و تصویری زنده" },
  { code: "CHANNEL-IN_PERSON", label: "مراجعه حضوری و چهره‌به‌چهره" },
  { code: "CHANNEL-DEVICE_SYNC", label: "پایش خودکار از طریق گجت و ابزار متصل" },
];

const settings = [
  { code: "SETTING-CLINIC", label: "مطب / کلینیک درمانی" },
  { code: "SETTING-HOME", label: "منزل بیمار (Home Care)" },
  { code: "SETTING-WORKPLACE", label: "محل کار یا سازمان" },
  { code: "SETTING-LAB_CENTER", label: "مرکز آزمایشگاه / تصویربرداری" },
  { code: "SETTING-VIRTUAL", label: "فضای ابری / دورپزشکی" },
];

const executionModels = [
  { code: "EXEC-DIRECT", label: "ارائه مستقیم و مستقل توسط درمانگر صاحب صلاحیت" },
  { code: "EXEC-SUPERVISED", label: "ارائه توسط رزیدنت/کارآموز تحت نظارت بالینی" },
  { code: "EXEC-DELEGATED", label: "تفویض پروتکل‌محور به کادر پرستاری/پیراپزشکی مجاز" },
  { code: "EXEC-COLLABORATIVE", label: "ارائه مشترک چندرشته‌ای (MDT / Collaborative Care)" },
  { code: "EXEC-ALGORITHMIC", label: "ارزیابی تریاژ هوشمند / پایش خودکار با صحه‌گذاری پزشک" },
];

export default function ServiceEcosystemManagementPage() {
  const allowed = usePermission("service.catalog.manage");
  const [serviceId, setServiceId] = useState("00000000-0000-0000-0000-000000000001");
  const [selectedIntervention, setSelectedIntervention] = useState("");
  const [isMandatory, setIsMandatory] = useState(true);
  const [executionOrder, setExecutionOrder] = useState(1);

  // Delivery Mode Draft
  const [deliveryDraft, setDeliveryDraft] = useState({
    interaction_channel: "CHANNEL-VIDEO",
    care_setting: "SETTING-VIRTUAL",
    execution_model: "EXEC-DIRECT",
    max_duration_minutes: 30,
    min_notice_minutes: 0,
    requires_address: false,
  });

  // Topic Linkage Draft
  const [topicDraft, setTopicDraft] = useState({
    topic_code: "H07.01",
    relevance_weight: 100,
    is_primary: true,
    is_commercial_prohibited: false,
    clinical_indication: "",
  });

  const [busy, setBusy] = useState(false);
  const [notice, setNotice] = useState(null);

  const ecosystemQuery = useQuery({
    queryKey: ["service-ecosystem", serviceId],
    queryFn: () => getServiceFullEcosystem(serviceId),
    enabled: allowed && !!serviceId,
  });

  const interventionsQuery = useQuery({
    queryKey: ["all-interventions"],
    queryFn: listInterventions,
    enabled: allowed,
  });

  const handleLinkIntervention = async () => {
    if (!selectedIntervention) return;
    setBusy(true);
    setNotice(null);
    try {
      await linkServiceIntervention({
        service_type_id: serviceId,
        intervention_id: selectedIntervention,
        is_mandatory: isMandatory,
        execution_order: Number(executionOrder),
      });
      setNotice({ type: "success", text: "اقدام بالینی به خدمت متصل شد." });
      await ecosystemQuery.refetch();
    } catch (e) {
      setNotice({ type: "error", text: e?.message || "خطا در اتصال اقدام" });
    } finally {
      setBusy(false);
    }
  };

  const handleUnlinkIntervention = async (invId) => {
    setBusy(true);
    try {
      await unlinkServiceIntervention(serviceId, invId);
      await ecosystemQuery.refetch();
    } finally {
      setBusy(false);
    }
  };

  const handleSaveDeliveryMode = async () => {
    setBusy(true);
    setNotice(null);
    try {
      await upsertServiceDeliveryMode({
        service_type_id: serviceId,
        ...deliveryDraft,
      });
      setNotice({ type: "success", text: "شیوه ارائه با ابعاد سه‌گانه ذخیره شد." });
      await ecosystemQuery.refetch();
    } catch (e) {
      setNotice({ type: "error", text: e?.message || "خطا در ثبت شیوه ارائه" });
    } finally {
      setBusy(false);
    }
  };

  const handleLinkTopic = async () => {
    setBusy(true);
    setNotice(null);
    try {
      await linkServiceTopic({
        service_type_id: serviceId,
        ...topicDraft,
      });
      setNotice({ type: "success", text: "تاپیک سلامت به خدمت متصل شد." });
      await ecosystemQuery.refetch();
    } catch (e) {
      setNotice({ type: "error", text: e?.message || "خطا در اتصال تاپیک" });
    } finally {
      setBusy(false);
    }
  };

  const handleUnlinkTopic = async (code) => {
    setBusy(true);
    try {
      await unlinkServiceTopic(serviceId, code);
      await ecosystemQuery.refetch();
    } finally {
      setBusy(false);
    }
  };

  if (!allowed) return <Alert severity="error">مجوز مدیریت کاتالوگ خدمات را ندارید.</Alert>;

  return (
    <Box dir="rtl" sx={{ p: { xs: 1, md: 3 } }}>
      <Typography component="h1" variant="h5" sx={{ mb: 1 }}>
        مدیریت چندمحوری اکوسیستم خدمات بالینی (Multi-Axial Service Ecosystem)
      </Typography>
      <Typography variant="body2" color="text.secondary" sx={{ mb: 3 }}>
        اتصال منسجم خدمات به اقدامات بالینی (Interventions)، تفکیک ابعاد سه‌گانه ارائه (Channel x Setting x Execution) و نگاشت به تاپیک‌های ۳۰ گانه مرجع سلامت (H01-H30).
      </Typography>

      <Box sx={{ mb: 3 }}>
        <TextField
          label="شناسه یکتای نوع خدمت (Service Type ID)"
          value={serviceId}
          onChange={(e) => setServiceId(e.target.value)}
          sx={{ minWidth: 380 }}
          helperText="شناسه خدمت مورد نظر را وارد یا انتخاب کنید"
        />
      </Box>

      {notice && <Alert severity={notice.type} sx={{ mb: 2 }}>{notice.text}</Alert>}
      {ecosystemQuery.isLoading && <LinearProgress sx={{ mb: 2 }} />}

      <Grid container spacing={3}>
        {/* Section 1: Clinical Interventions */}
        <Grid item xs={12} lg={6}>
          <Card variant="outlined">
            <CardContent>
              <Typography variant="h6" sx={{ mb: 2 }}>
                ۱. اقدامات بالینی نگاشت‌شده (Clinical Interventions)
              </Typography>
              <Stack spacing={2} sx={{ mb: 2 }}>
                <TextField
                  label="انتخاب اقدام بالینی"
                  select
                  value={selectedIntervention}
                  onChange={(e) => setSelectedIntervention(e.target.value)}
                  fullWidth
                >
                  {(interventionsQuery.data ?? []).map((inv) => (
                    <MenuItem key={inv.intervention_id} value={inv.intervention_id}>
                      {inv.name_fa} ({inv.code})
                    </MenuItem>
                  ))}
                </TextField>
                <Stack direction="row" spacing={2} alignItems="center">
                  <TextField
                    label="ترتیب اجرا"
                    type="number"
                    value={executionOrder}
                    onChange={(e) => setExecutionOrder(e.target.value)}
                    sx={{ width: 100 }}
                  />
                  <FormControlLabel
                    control={
                      <Checkbox
                        checked={isMandatory}
                        onChange={(e) => setIsMandatory(e.target.checked)}
                      />
                    }
                    label="اقدام اجباری است"
                  />
                  <Button variant="contained" onClick={handleLinkIntervention} disabled={busy || !selectedIntervention}>
                    افزودن اقدام
                  </Button>
                </Stack>
              </Stack>
              <Divider sx={{ my: 2 }} />
              <Table size="small">
                <TableHead>
                  <TableRow>
                    <TableCell>ترتیب</TableCell>
                    <TableCell>کد و نام اقدام</TableCell>
                    <TableCell>نوع الزام</TableCell>
                    <TableCell>عملیات</TableCell>
                  </TableRow>
                </TableHead>
                <TableBody>
                  {(ecosystemQuery.data?.interventions ?? []).map((si) => (
                    <TableRow key={si.intervention_id}>
                      <TableCell>{si.execution_order}</TableCell>
                      <TableCell>
                        <Typography variant="body2" fontWeight="bold">
                          {si.intervention?.name_fa}
                        </Typography>
                        <Typography variant="caption" color="text.secondary">
                          {si.intervention?.code}
                        </Typography>
                      </TableCell>
                      <TableCell>
                        <Chip
                          label={si.is_mandatory ? "اجباری" : "اختیاری"}
                          color={si.is_mandatory ? "primary" : "default"}
                          size="small"
                        />
                      </TableCell>
                      <TableCell>
                        <Button
                          color="error"
                          size="small"
                          onClick={() => handleUnlinkIntervention(si.intervention_id)}
                        >
                          حذف
                        </Button>
                      </TableCell>
                    </TableRow>
                  ))}
                </TableBody>
              </Table>
            </CardContent>
          </Card>
        </Grid>

        {/* Section 2: Delivery Modes */}
        <Grid item xs={12} lg={6}>
          <Card variant="outlined">
            <CardContent>
              <Typography variant="h6" sx={{ mb: 2 }}>
                ۲. ابعاد سه‌گانه شیوه ارائه (Channel x Setting x Execution)
              </Typography>
              <Stack spacing={2} sx={{ mb: 2 }}>
                <TextField
                  label="مجرا و کانال تعامل (Interaction Channel)"
                  select
                  value={deliveryDraft.interaction_channel}
                  onChange={(e) =>
                    setDeliveryDraft({ ...deliveryDraft, interaction_channel: e.target.value })
                  }
                >
                  {channels.map((c) => (
                    <MenuItem key={c.code} value={c.code}>
                      {c.label} ({c.code})
                    </MenuItem>
                  ))}
                </TextField>
                <TextField
                  label="مکان و بستر ارائه (Care Setting)"
                  select
                  value={deliveryDraft.care_setting}
                  onChange={(e) =>
                    setDeliveryDraft({ ...deliveryDraft, care_setting: e.target.value })
                  }
                >
                  {settings.map((s) => (
                    <MenuItem key={s.code} value={s.code}>
                      {s.label} ({s.code})
                    </MenuItem>
                  ))}
                </TextField>
                <TextField
                  label="مدل اجرایی (Execution Model)"
                  select
                  value={deliveryDraft.execution_model}
                  onChange={(e) =>
                    setDeliveryDraft({ ...deliveryDraft, execution_model: e.target.value })
                  }
                >
                  {executionModels.map((m) => (
                    <MenuItem key={m.code} value={m.code}>
                      {m.label} ({m.code})
                    </MenuItem>
                  ))}
                </TextField>
                <Button variant="contained" onClick={handleSaveDeliveryMode} disabled={busy}>
                  پیکربندی شیوه ارائه
                </Button>
              </Stack>
              <Divider sx={{ my: 2 }} />
              <Table size="small">
                <TableHead>
                  <TableRow>
                    <TableCell>کانال</TableCell>
                    <TableCell>مکان</TableCell>
                    <TableCell>مدل اجرا</TableCell>
                  </TableRow>
                </TableHead>
                <TableBody>
                  {(ecosystemQuery.data?.delivery_modes ?? []).map((dm) => (
                    <TableRow key={dm.delivery_mode_id}>
                      <TableCell>{dm.interaction_channel}</TableCell>
                      <TableCell>{dm.care_setting}</TableCell>
                      <TableCell>{dm.execution_model}</TableCell>
                    </TableRow>
                  ))}
                </TableBody>
              </Table>
            </CardContent>
          </Card>
        </Grid>

        {/* Section 3: Topic Linkages */}
        <Grid item xs={12}>
          <Card variant="outlined">
            <CardContent>
              <Typography variant="h6" sx={{ mb: 2 }}>
                ۳. نگاشت به تاپیک‌های ۳۰ گانه مرجع سلامت (H01-H30) و مرزهای حریم خصوصی
              </Typography>
              <Grid container spacing={2} sx={{ mb: 2 }}>
                <Grid item xs={12} md={3}>
                  <TextField
                    label="کد تاپیک مرجع (Topic Code)"
                    value={topicDraft.topic_code}
                    onChange={(e) => setTopicDraft({ ...topicDraft, topic_code: e.target.value })}
                    fullWidth
                    helperText="مثال: H07.01 (سلامت روان), H11.01 (دیابت و غدد)"
                  />
                </Grid>
                <Grid item xs={12} md={2}>
                  <TextField
                    label="وزن ارتباط (۱-۱۰۰)"
                    type="number"
                    value={topicDraft.relevance_weight}
                    onChange={(e) =>
                      setTopicDraft({ ...topicDraft, relevance_weight: Number(e.target.value) })
                    }
                    fullWidth
                  />
                </Grid>
                <Grid item xs={12} md={4}>
                  <TextField
                    label="اندیکاسیون بالینی"
                    value={topicDraft.clinical_indication}
                    onChange={(e) =>
                      setTopicDraft({ ...topicDraft, clinical_indication: e.target.value })
                    }
                    fullWidth
                  />
                </Grid>
                <Grid item xs={12} md={3}>
                  <FormControlLabel
                    control={
                      <Checkbox
                        checked={topicDraft.is_commercial_prohibited}
                        onChange={(e) =>
                          setTopicDraft({
                            ...topicDraft,
                            is_commercial_prohibited: e.target.checked,
                          })
                        }
                      />
                    }
                    label="ممنوعیت ریتارگتینگ و تبلیغات (حریم خصوصی)"
                  />
                </Grid>
                <Grid item xs={12}>
                  <Button variant="contained" onClick={handleLinkTopic} disabled={busy}>
                    اتصال تاپیک به خدمت
                  </Button>
                </Grid>
              </Grid>
              <Table size="small">
                <TableHead>
                  <TableRow>
                    <TableCell>کد تاپیک سلامت</TableCell>
                    <TableCell>وزن</TableCell>
                    <TableCell>اندیکاسیون بالینی</TableCell>
                    <TableCell>حفاظت تبلیغاتی</TableCell>
                    <TableCell>عملیات</TableCell>
                  </TableRow>
                </TableHead>
                <TableBody>
                  {(ecosystemQuery.data?.topic_linkages ?? []).map((tl) => (
                    <TableRow key={tl.linkage_id}>
                      <TableCell fontWeight="bold">{tl.topic_code}</TableCell>
                      <TableCell>{tl.relevance_weight}%</TableCell>
                      <TableCell>{tl.clinical_indication || "—"}</TableCell>
                      <TableCell>
                        <Chip
                          label={tl.is_commercial_prohibited ? "ممنوعیت تبلیغات فعال" : "عادی"}
                          color={tl.is_commercial_prohibited ? "error" : "success"}
                          size="small"
                        />
                      </TableCell>
                      <TableCell>
                        <Button
                          color="error"
                          size="small"
                          onClick={() => handleUnlinkTopic(tl.topic_code)}
                        >
                          حذف
                        </Button>
                      </TableCell>
                    </TableRow>
                  ))}
                </TableBody>
              </Table>
            </CardContent>
          </Card>
        </Grid>
      </Grid>
    </Box>
  );
}
