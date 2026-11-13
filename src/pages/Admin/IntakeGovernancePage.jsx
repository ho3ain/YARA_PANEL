import { useMemo, useState } from "react";
import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import {
  Alert,
  Box,
  Button,
  Checkbox,
  Chip,
  FormControlLabel,
  LinearProgress,
  MenuItem,
  Paper,
  Stack,
  Tab,
  Table,
  TableBody,
  TableCell,
  TableContainer,
  TableHead,
  TableRow,
  Tabs,
  TextField,
  Typography,
} from "@mui/material";

import { usePermission } from "../../auth/access";
import {
  approveRetentionPolicy,
  archiveIntakeRule,
  createIntakeQuestion,
  createIntakeQuestionnaire,
  createIntakeRule,
  createIntakeTopic,
  deprecateIntakeQuestion,
  deprecateIntakeQuestionnaire,
  deprecateIntakeRule,
  deprecateIntakeTopic,
  duplicateIntakeQuestion,
  executeRetentionSweep,
  getAiBoundaryStatus,
  getIntakeGovernanceOverview,
  listAdminIntakeCountries,
  listIntakeGovernanceEvents,
  listIntakeQuestionnaires,
  listIntakeQuestions,
  listIntakeRules,
  listIntakeTopics,
  listRetentionEvents,
  listRetentionLegalHolds,
  listRetentionPolicies,
  newIntakeQuestionVersion,
  newIntakeQuestionnaireVersion,
  newIntakeRuleVersion,
  newIntakeTopicVersion,
  placeRetentionLegalHold,
  previewIntakeRule,
  publishIntakeQuestion,
  publishIntakeQuestionnaire,
  publishIntakeRule,
  publishIntakeTopic,
  releaseRetentionLegalHold,
  submitIntakeQuestion,
  submitIntakeQuestionnaire,
  submitIntakeRule,
  submitIntakeTopic,
  suspendIntakeQuestionnaire,
  suspendIntakeRule,
  toggleRetentionPolicy,
  updateIntakeQuestion,
  updateIntakeQuestionnaire,
  updateIntakeRule,
  updateIntakeTopic,
  upsertAdminIntakeCountry,
  upsertRetentionPolicy,
} from "../../api/intakeGovernanceApi";
import {
  GovernanceApprovalDashboard,
  PatientIntakePreviewDialog,
  VisualRuleBuilder,
  analyzeRuleGraphClient,
} from "./intakeGovernanceHelpers";
import {
  CountryAvailabilityPanel,
  RetentionGovernancePanel,
} from "./intakeCountryRetentionPanels";

const QUESTION_TYPES = [
  "SINGLE_SELECT",
  "MULTI_SELECT",
  "BOOLEAN",
  "NUMBER",
  "SCALE",
  "DATE",
  "DATETIME",
  "DURATION",
  "SHORT_TEXT",
  "LONG_TEXT",
  "STRUCTURED_GROUP",
  "FILE_DOCUMENT_REFERENCE",
];

const RULE_TYPES = [
  "VISIBILITY",
  "REQUIRED_OVERRIDE",
  "SAFETY_FLAG",
  "EMERGENCY_REDIRECT",
  "PROVIDER_ELIGIBILITY",
  "DOCUMENT_REQUIREMENT",
  "COMPATIBILITY_CHECK",
  "TRIAGE_ADVICE",
];

const SENSITIVITY_LEVELS = ["standard", "sensitive", "restricted"];

const STATUS_LABELS = {
  DRAFT: "پیش‌نویس",
  SUBMITTED_FOR_REVIEW: "ارسال‌شده برای بررسی",
  CLINICAL_REVIEW: "در حال بازبینی بالینی",
  APPROVED: "تأیید بالینی‌شده",
  PUBLISHED: "منتشرشده",
  DEPRECATED: "منسوخ",
  REJECTED: "ردشده",
  CHANGES_REQUESTED: "نیازمند اصلاح",
  SUSPENDED: "معلق",
  ARCHIVED: "بایگانی",
};

function apiErrorMessage(err) {
  const code = err?.response?.data?.message || err?.message || "";
  if (err?.status === 403 || err?.response?.status === 403) {
    if (String(code).includes("SELF_APPROVAL")) {
      return "تفکیک وظایف: سازنده یا بررسی‌کننده نمی‌تواند اثر خود را تأیید یا منتشر کند (۴۰۳).";
    }
    return `دسترسی رد شد (۴۰۳): ${code || "مجوز این عملیات وجود ندارد."}`;
  }
  if (err?.status === 409 || err?.response?.status === 409) {
    return `تعارض نسخه یا وضعیت (۴۰۹): ${code}`;
  }
  if (err?.status === 400 || err?.response?.status === 400) {
    if (String(code).includes("CIRCULAR_RULE_DEPENDENCY")) {
      return "خطای منطقی (۴۰۰): وابستگی چرخه‌ای در قوانین نمایش سوالات شناسایی شد.";
    }
    if (String(code).includes("RULE_CONFLICT_DETECTED")) {
      return "خطای منطقی (۴۰۰): تعارض متناقض بین دو قانون هم‌شرط روی یک سوال هدف شناسایی شد.";
    }
    if (String(code).includes("RULE_REFERENCES_UNKNOWN_QUESTION")) {
      return "خطای منطقی (۴۰۰): قانون به کلید سوالی ارجاع داده است که در بانک سوالات موجود نیست.";
    }
    return `درخواست نامعتبر (۴۰۰): ${Array.isArray(code) ? code.join("، ") : code}`;
  }
  return String(code || "خطا در ارتباط با سرور");
}

function emptyTopic() {
  return {
    domain: "pharmacist_services",
    key: "",
    name_fa: "",
    name_en: "",
    description_fa: "",
    topic_scope: "GENERAL",
    service_type_keys_csv: "pharmacist_services/text_consultation",
    required_provider_types_csv: "pharmacist",
    linked_questionnaire_id: "",
    allowed_document_types_csv: "lab_report,prescription_image",
    emergency_notice_fa: "در صورت علائم خطر فوری، بلافاصله با ۱۱۵ تماس بگیرید.",
    emergency_notice_en: "If experiencing red-flag symptoms, seek emergency care immediately.",
    requires_clinical_intake: true,
    out_of_scope: false,
    expected_row_version: 1,
    submit_for_review: false,
  };
}

function emptyQuestion() {
  return {
    question_key: "",
    label_fa: "",
    label_en: "",
    help_text_fa: "",
    question_type: "SINGLE_SELECT",
    options_json: JSON.stringify(
      [
        { key: "mild", label_fa: "خفیف", label_en: "Mild" },
        { key: "severe", label_fa: "شدید", label_en: "Severe" },
      ],
      null,
      2,
    ),
    validation_rules_json: "{}",
    visibility_rule_json: "",
    clinical_domain: "medication_safety",
    sensitivity_level: "standard",
    supports_unknown: true,
    supports_none_of_above: true,
    supports_decline: false,
    requires_clinical_review: true,
    expected_row_version: 1,
    submit_for_review: false,
  };
}

function emptyQuestionnaire() {
  return {
    questionnaire_key: "",
    title_fa: "",
    title_en: "",
    service_domain: "pharmacist_services",
    topic_id: "",
    items: [],
    expected_row_version: 1,
    submit_for_review: false,
  };
}

function emptyRule() {
  return {
    rule_key: "",
    name_fa: "",
    name_en: "",
    rule_type: "SAFETY_FLAG",
    topic_id: "",
    questionnaire_id: "",
    priority: 100,
    condition_ast_json: JSON.stringify(
      { op: "EQ", field: "sample_symptom", value: "severe" },
      null,
      2,
    ),
    action_payload_json: JSON.stringify(
      {
        severity: "high",
        message_fa: "نیاز به بررسی فوری داروساز یا پزشک",
        message_en: "Requires prompt clinical attention",
      },
      null,
      2,
    ),
    expected_row_version: 1,
    submit_for_review: false,
  };
}

export default function IntakeGovernancePage() {
  const canReadTopics = usePermission("intake.topic.manage");
  const canManageQuestions = usePermission("intake.question.manage");
  const canManageForms = usePermission("intake.questionnaire.manage");
  const canManageRules = usePermission("intake.rule.manage");
  const canPublish = usePermission("intake.governance.publish");
  const canAudit = usePermission("intake.audit.read");
  const canManageRetention = usePermission("intake.retention.manage");
  const queryClient = useQueryClient();

  const [tab, setTab] = useState(0);
  const [feedback, setFeedback] = useState(null);

  const [editingTopicId, setEditingTopicId] = useState(null);
  const [topicForm, setTopicForm] = useState(emptyTopic);

  const [editingQuestionId, setEditingQuestionId] = useState(null);
  const [questionForm, setQuestionForm] = useState(emptyQuestion);
  const [questionFilter, setQuestionFilter] = useState({
    search: "",
    status: "",
    question_type: "",
    sensitivity_level: "",
    clinical_category: "",
  });

  const [editingFormId, setEditingFormId] = useState(null);
  const [qnForm, setQnForm] = useState(emptyQuestionnaire);
  const [patientPreviewOpen, setPatientPreviewOpen] = useState(false);
  const [draggedBuilderIdx, setDraggedBuilderIdx] = useState(null);
  const [dragOverBuilderIdx, setDragOverBuilderIdx] = useState(null);

  const [editingRuleId, setEditingRuleId] = useState(null);
  const [ruleForm, setRuleForm] = useState(emptyRule);
  const [advancedJsonMode, setAdvancedJsonMode] = useState(false);
  const [previewAnswersJson, setPreviewAnswersJson] = useState('{"sample_symptom":"severe"}');
  const [previewResult, setPreviewResult] = useState(null);
  const [retentionSweepResult, setRetentionSweepResult] = useState(null);

  const aiBoundary = useQuery({
    queryKey: ["intake-ai-boundary"],
    queryFn: getAiBoundaryStatus,
    enabled: canManageRules || canReadTopics,
    retry: false,
  });

  const topicsQuery = useQuery({
    queryKey: ["intake-admin-topics"],
    queryFn: () => listIntakeTopics(),
    enabled: canReadTopics,
    retry: false,
  });

  const activeQFilter = useMemo(() => {
    const out = {};
    if (questionFilter.search.trim()) out.search = questionFilter.search.trim();
    if (questionFilter.status) out.status = questionFilter.status;
    if (questionFilter.question_type) out.question_type = questionFilter.question_type;
    if (questionFilter.sensitivity_level) out.sensitivity_level = questionFilter.sensitivity_level;
    if (questionFilter.clinical_category.trim()) {
      out.clinical_category = questionFilter.clinical_category.trim();
    }
    return Object.keys(out).length ? out : undefined;
  }, [questionFilter]);

  const questionsQuery = useQuery({
    queryKey: ["intake-admin-questions", activeQFilter ?? "all"],
    queryFn: () => listIntakeQuestions(activeQFilter),
    enabled: canManageQuestions || canManageForms || canManageRules,
    retry: false,
  });

  const questionsById = useMemo(() => {
    const m = new Map();
    for (const q of questionsQuery.data ?? []) {
      m.set(q.question_id, q);
    }
    return m;
  }, [questionsQuery.data]);

  const formsQuery = useQuery({
    queryKey: ["intake-admin-questionnaires"],
    queryFn: () => listIntakeQuestionnaires(),
    enabled: canManageForms || canReadTopics || canManageRules,
    retry: false,
  });

  const rulesQuery = useQuery({
    queryKey: ["intake-admin-rules"],
    queryFn: () => listIntakeRules(),
    enabled: canManageRules,
    retry: false,
  });

  const eventsQuery = useQuery({
    queryKey: ["intake-admin-events"],
    queryFn: () => listIntakeGovernanceEvents(),
    enabled: canAudit,
    retry: false,
  });

  const overviewQuery = useQuery({
    queryKey: ["intake-admin-overview"],
    queryFn: () => getIntakeGovernanceOverview(),
    enabled: canAudit && tab === 5,
    retry: false,
  });

  const countriesQuery = useQuery({
    queryKey: ["intake-admin-countries"],
    queryFn: () => listAdminIntakeCountries(),
    enabled: canReadTopics && tab === 6,
    retry: false,
  });

  const retentionPoliciesQuery = useQuery({
    queryKey: ["intake-retention-policies"],
    queryFn: () => listRetentionPolicies(),
    enabled: canManageRetention && tab === 7,
    retry: false,
  });

  const retentionHoldsQuery = useQuery({
    queryKey: ["intake-retention-holds"],
    queryFn: () => listRetentionLegalHolds(),
    enabled: canManageRetention && tab === 7,
    retry: false,
  });

  const retentionEventsQuery = useQuery({
    queryKey: ["intake-retention-events"],
    queryFn: () => listRetentionEvents(),
    enabled: canManageRetention && tab === 7,
    retry: false,
  });

  const invalidateAll = () => {
    queryClient.invalidateQueries({ queryKey: ["intake-admin-topics"] });
    queryClient.invalidateQueries({ queryKey: ["intake-admin-questions"] });
    queryClient.invalidateQueries({ queryKey: ["intake-admin-questionnaires"] });
    queryClient.invalidateQueries({ queryKey: ["intake-admin-rules"] });
    queryClient.invalidateQueries({ queryKey: ["intake-admin-events"] });
    queryClient.invalidateQueries({ queryKey: ["intake-admin-overview"] });
    queryClient.invalidateQueries({ queryKey: ["intake-admin-countries"] });
    queryClient.invalidateQueries({ queryKey: ["intake-retention-policies"] });
    queryClient.invalidateQueries({ queryKey: ["intake-retention-holds"] });
    queryClient.invalidateQueries({ queryKey: ["intake-retention-events"] });
  };

  const runAction = useMutation({
    mutationFn: ({ fn }) => fn(),
    onSuccess: (res, vars) => {
      setFeedback({ severity: "success", message: vars.successMessage || "عملیات در سرور ثبت شد." });
      invalidateAll();
      if (vars.onDone) vars.onDone(res);
    },
    onError: (err) => {
      setFeedback({ severity: "error", message: apiErrorMessage(err) });
    },
  });

  function saveTopic(e) {
    e.preventDefault();
    const shouldSubmit = Boolean(topicForm.submit_for_review);
    const nameEn = topicForm.name_en.trim() || topicForm.name_fa.trim();
    const sharedFields = {
      name_fa: topicForm.name_fa.trim(),
      name_en: nameEn,
      description_fa: topicForm.description_fa.trim() || undefined,
      topic_scope: topicForm.topic_scope,
      service_type_keys: topicForm.service_type_keys_csv
        .split(",")
        .map((s) => s.trim())
        .filter(Boolean),
      required_provider_types: topicForm.required_provider_types_csv
        .split(",")
        .map((s) => s.trim())
        .filter(Boolean),
      linked_questionnaire_id: topicForm.linked_questionnaire_id || undefined,
      allowed_document_types: topicForm.allowed_document_types_csv
        .split(",")
        .map((s) => s.trim())
        .filter(Boolean),
      safety_rule_config: {
        emergency_notice_fa: topicForm.emergency_notice_fa.trim(),
        emergency_notice_en: topicForm.emergency_notice_en.trim(),
      },
      requires_clinical_intake: topicForm.requires_clinical_intake,
      out_of_scope: topicForm.out_of_scope,
    };
    if (editingTopicId) {
      runAction.mutate({
        fn: async () => {
          const updated = await updateIntakeTopic(editingTopicId, sharedFields);
          if (shouldSubmit) await submitIntakeTopic(editingTopicId);
          return updated;
        },
        successMessage: "موضوع بالینی به‌روزرسانی شد.",
        onDone: (res) => {
          setTopicForm((f) => ({ ...f, expected_row_version: res.row_version ?? f.expected_row_version + 1 }));
        },
      });
    } else {
      runAction.mutate({
        fn: async () => {
          const created = await createIntakeTopic({
            domain: topicForm.domain,
            key: topicForm.key.trim(),
            ...sharedFields,
          });
          if (shouldSubmit && created?.topic_id) await submitIntakeTopic(created.topic_id);
          return created;
        },
        successMessage: "پیش‌نویس موضوع جدید ایجاد شد.",
        onDone: (res) => {
          setEditingTopicId(res.topic_id);
          setTopicForm((f) => ({ ...f, expected_row_version: res.row_version ?? 1 }));
        },
      });
    }
  }

  function saveQuestion(e) {
    e.preventDefault();
    try {
      const options = questionForm.options_json.trim()
        ? JSON.parse(questionForm.options_json)
        : [];
      const validation_rules = questionForm.validation_rules_json.trim()
        ? JSON.parse(questionForm.validation_rules_json)
        : {};
      const shouldSubmit = Boolean(questionForm.submit_for_review);
      const sharedFields = {
        label_fa: questionForm.label_fa.trim(),
        label_en: questionForm.label_en.trim() || questionForm.label_fa.trim(),
        help_text_fa: questionForm.help_text_fa.trim() || undefined,
        question_type: questionForm.question_type,
        options,
        special_options: {
          unknown: Boolean(questionForm.supports_unknown),
          none_of_the_above: Boolean(questionForm.supports_none_of_above),
          declined: Boolean(questionForm.supports_decline),
        },
        validation_rules,
        clinical_category: questionForm.clinical_domain.trim() || undefined,
        sensitivity_level: questionForm.sensitivity_level,
      };
      if (editingQuestionId) {
        runAction.mutate({
          fn: async () => {
            const updated = await updateIntakeQuestion(editingQuestionId, {
              ...sharedFields,
              expected_row_version: questionForm.expected_row_version,
            });
            if (shouldSubmit) await submitIntakeQuestion(editingQuestionId);
            return updated;
          },
          successMessage: "سوال بالینی ویرایش شد.",
          onDone: (res) => {
            setQuestionForm((f) => ({ ...f, expected_row_version: res.row_version ?? f.expected_row_version + 1 }));
          },
        });
      } else {
        runAction.mutate({
          fn: () =>
            createIntakeQuestion({
              question_key: questionForm.question_key.trim(),
              ...sharedFields,
              submit_for_review: shouldSubmit,
            }),
          successMessage: "پیش‌نویس سوال به بانک اضافه شد.",
          onDone: (res) => {
            setEditingQuestionId(res.question_id);
            setQuestionForm((f) => ({ ...f, expected_row_version: res.row_version ?? 1 }));
          },
        });
      }
    } catch (parseErr) {
      setFeedback({ severity: "error", message: `JSON نامعتبر در فیلدهای سوال: ${parseErr.message}` });
    }
  }

  function reorderBuilderItem(fromIndex, toIndex) {
    if (
      fromIndex === null ||
      toIndex === null ||
      fromIndex === toIndex ||
      fromIndex < 0 ||
      toIndex < 0
    ) {
      return;
    }
    setQnForm((prev) => {
      if (fromIndex >= prev.items.length || toIndex >= prev.items.length) return prev;
      const copy = [...prev.items];
      const [moved] = copy.splice(fromIndex, 1);
      copy.splice(toIndex, 0, moved);
      return {
        ...prev,
        items: copy.map((it, i) => ({ ...it, sort_order: i + 1 })),
      };
    });
  }

  function moveBuilderItem(index, delta) {
    reorderBuilderItem(index, index + delta);
  }

  function addQuestionToBuilder(q) {
    setQnForm((prev) => {
      if (prev.items.some((i) => i.question_id === q.question_id)) return prev;
      return {
        ...prev,
        items: [
          ...prev.items,
          {
            question_id: q.question_id,
            question_key: q.question_key,
            label_fa: q.label_fa,
            section_key: "clinical_details",
            sort_order: prev.items.length + 1,
            required: false,
            visibility_rule_text: "",
          },
        ],
      };
    });
  }

  function saveQuestionnaire(e) {
    e.preventDefault();
    try {
      const shouldSubmit = Boolean(qnForm.submit_for_review);
      const items = qnForm.items.map((item, idx) => ({
        question_id: item.question_id,
        section_key: item.section_key || "general",
        sort_order: Number(item.sort_order ?? idx + 1),
        required: Boolean(item.required),
        visibility_rule: item.visibility_rule_text?.trim()
          ? JSON.parse(item.visibility_rule_text)
          : undefined,
      }));
      const sharedFields = {
        title_fa: qnForm.title_fa.trim(),
        title_en: qnForm.title_en.trim() || qnForm.title_fa.trim(),
        topic_id: qnForm.topic_id || undefined,
        items,
      };
      if (editingFormId) {
        runAction.mutate({
          fn: async () => {
            const updated = await updateIntakeQuestionnaire(editingFormId, {
              ...sharedFields,
              expected_row_version: qnForm.expected_row_version,
            });
            if (shouldSubmit) await submitIntakeQuestionnaire(editingFormId);
            return updated;
          },
          successMessage: "پرسشنامه بالینی به‌روزرسانی شد.",
          onDone: (res) => {
            setQnForm((f) => ({ ...f, expected_row_version: res.row_version ?? f.expected_row_version + 1 }));
          },
        });
      } else {
        runAction.mutate({
          fn: async () => {
            const created = await createIntakeQuestionnaire({
              questionnaire_key: qnForm.questionnaire_key.trim(),
              service_domain: qnForm.service_domain.trim() || undefined,
              ...sharedFields,
            });
            if (shouldSubmit && created?.questionnaire_id) {
              await submitIntakeQuestionnaire(created.questionnaire_id);
            }
            return created;
          },
          successMessage: "پیش‌نویس پرسشنامه بالینی ساخته شد.",
          onDone: (res) => {
            setEditingFormId(res.questionnaire_id);
            setQnForm((f) => ({ ...f, expected_row_version: res.row_version ?? 1 }));
          },
        });
      }
    } catch (parseErr) {
      setFeedback({ severity: "error", message: `JSON نامعتبر در قانون نمایش آیتم: ${parseErr.message}` });
    }
  }

  function saveRule(e) {
    e.preventDefault();
    try {
      const shouldSubmit = Boolean(ruleForm.submit_for_review);
      const condition_ast = JSON.parse(ruleForm.condition_ast_json);
      const effect_payload = JSON.parse(ruleForm.action_payload_json);
      const staticCheck = analyzeRuleGraphClient({
        candidateRule: {
          rule_id: editingRuleId || undefined,
          rule_key: ruleForm.rule_key.trim(),
          rule_type: ruleForm.rule_type,
          condition_ast,
          effect_payload,
        },
        existingRules: rulesQuery.data ?? [],
        questions: questionsQuery.data ?? [],
      });
      if (staticCheck.circular_dependencies.length > 0) {
        setFeedback({
          severity: "error",
          message: `وابستگی چرخه‌ای در قوانین شناسایی شد: ${staticCheck.circular_dependencies[0]}`,
        });
        return;
      }
      if (staticCheck.conflicts.length > 0) {
        setFeedback({
          severity: "error",
          message: `تعارض متناقض با قانون موجود (${staticCheck.conflicts.join(", ")}) شناسایی شد.`,
        });
        return;
      }
      const sharedFields = {
        name_fa: ruleForm.name_fa.trim(),
        name_en: ruleForm.name_en.trim() || ruleForm.name_fa.trim(),
        rule_type: ruleForm.rule_type,
        priority: Number(ruleForm.priority) || 100,
        condition_ast,
        effect_payload,
      };
      if (editingRuleId) {
        runAction.mutate({
          fn: async () => {
            const updated = await updateIntakeRule(editingRuleId, {
              ...sharedFields,
              expected_row_version: ruleForm.expected_row_version,
            });
            if (shouldSubmit) await submitIntakeRule(editingRuleId);
            return updated;
          },
          successMessage: "قانون قطعی به‌روزرسانی شد.",
        });
      } else {
        runAction.mutate({
          fn: async () => {
            const created = await createIntakeRule({
              rule_key: ruleForm.rule_key.trim(),
              topic_id: ruleForm.topic_id || undefined,
              questionnaire_id: ruleForm.questionnaire_id || undefined,
              ...sharedFields,
            });
            if (shouldSubmit && created?.rule_id) {
              await submitIntakeRule(created.rule_id);
            }
            return created;
          },
          successMessage: "پیش‌نویس قانون قطعی ایجاد شد.",
          onDone: (res) => setEditingRuleId(res.rule_id),
        });
      }
    } catch (parseErr) {
      setFeedback({ severity: "error", message: `JSON نامعتبر در AST قانون: ${parseErr.message}` });
    }
  }

  async function runRulePreview() {
    try {
      const condition_ast = JSON.parse(ruleForm.condition_ast_json);
      const effect_payload = JSON.parse(ruleForm.action_payload_json || "{}");
      const rawSamples = JSON.parse(previewAnswersJson || "{}");
      const sample_answers = Object.fromEntries(
        Object.entries(rawSamples).map(([k, v]) => [
          k,
          v && typeof v === "object" && "answer_status" in v
            ? v
            : { answer_status: "ANSWERED", value: v },
        ]),
      );
      const res = await previewIntakeRule({
        condition_ast,
        rule_id: editingRuleId || undefined,
        rule_key: ruleForm.rule_key.trim() || undefined,
        rule_type: ruleForm.rule_type,
        questionnaire_id: ruleForm.questionnaire_id || undefined,
        effect_payload,
        sample_answers,
      });
      setPreviewResult(res);
      setFeedback({
        severity: res?.valid === false ? "error" : "info",
        message:
          res?.valid === false
            ? "خطا در تحلیل گراف قوانین: چرخه یا تعارض شناسایی شد."
            : "پیش‌نمایش قطعی قانون با موفقیت اجرا شد.",
      });
    } catch (err) {
      setFeedback({ severity: "error", message: apiErrorMessage(err) });
    }
  }

  if (
    !canReadTopics &&
    !canManageQuestions &&
    !canManageForms &&
    !canManageRules &&
    !canAudit &&
    !canManageRetention
  ) {
    return (
      <Alert severity="error">
        مجوز مدیریت حاکمیت شرح‌حال بالینی برای حساب شما فعال نیست.
      </Alert>
    );
  }

  return (
    <Box dir="rtl" sx={{ p: { xs: 1, md: 3 } }}>
      <Typography component="h1" variant="h5" gutterBottom>
        حاکمیت شرح‌حال، بانک سوالات و قوانین بالینی (فاز ۲)
      </Typography>
      <Alert severity="info" sx={{ mb: 2 }}>
        تمامی موضوعات، بانک سوالات، فرم‌ها و قوانین با تفکیک وظایف (پیش‌نویس → بررسی متخصص بالینی → انتشار ادمین) مدیریت می‌شوند.{" "}
        {aiBoundary.data
          ? `وضعیت موتور هوش مصنوعی: ${aiBoundary.data.enabled ? "فعال" : "غیرفعال (موتور قطعی قوانین فعال است)"}`
          : ""}
      </Alert>

      {feedback && (
        <Alert severity={feedback.severity} sx={{ mb: 2 }} onClose={() => setFeedback(null)}>
          {feedback.message}
        </Alert>
      )}
      {runAction.isPending && <LinearProgress sx={{ mb: 2 }} />}

      <Tabs value={tab} onChange={(_, v) => setTab(v)} variant="scrollable" scrollButtons="auto" sx={{ mb: 2 }}>
        <Tab label="۱. موضوعات مشاوره" />
        <Tab label="۲. بانک سوالات بالینی" />
        <Tab label="۳. فرم‌ساز پرسشنامه" />
        <Tab label="۴. قوانین قطعی و ایمنی" />
        <Tab label="۵. حسابرسی و تاریخچه حاکمیت" />
        <Tab label="۶. داشبورد تأیید و وضعیت نسخه‌ها" />
        <Tab label="۷. مدیریت کشورها و قوانین منطقه‌ای" />
        <Tab label="۸. نگهداری داده و توقف قانونی" />
      </Tabs>

      {tab === 0 && (
        <Stack direction={{ xs: "column", lg: "row" }} spacing={3}>
          <Box sx={{ flex: 1.2, overflowX: "auto" }}>
            <Typography variant="h6" gutterBottom>فهرست موضوعات</Typography>
            <TableContainer component={Paper} variant="outlined">
              <Table size="small">
                <TableHead>
                  <TableRow>
                    <TableCell>کلید</TableCell>
                    <TableCell>عنوان فارسی</TableCell>
                    <TableCell>دامنه</TableCell>
                    <TableCell>نسخه</TableCell>
                    <TableCell>وضعیت</TableCell>
                    <TableCell>اقدامات</TableCell>
                  </TableRow>
                </TableHead>
                <TableBody>
                  {(topicsQuery.data ?? []).map((t) => (
                    <TableRow key={t.topic_id}>
                      <TableCell>{t.key}</TableCell>
                      <TableCell>{t.name_fa}</TableCell>
                      <TableCell>{t.domain}</TableCell>
                      <TableCell>v{t.version}</TableCell>
                      <TableCell>
                        <Chip size="small" label={STATUS_LABELS[t.governance_status] || t.governance_status} />
                      </TableCell>
                      <TableCell>
                        <Stack direction="row" spacing={0.5} flexWrap="wrap">
                          <Button
                            size="small"
                            onClick={() => {
                              setEditingTopicId(t.topic_id);
                              setTopicForm({
                                domain: t.domain,
                                key: t.key,
                                name_fa: t.name_fa,
                                name_en: t.name_en || "",
                                description_fa: t.description_fa || "",
                                topic_scope: t.topic_scope || "GENERAL",
                                service_type_keys_csv: (t.service_type_keys || []).join(","),
                                required_provider_types_csv: (t.required_provider_types || []).join(","),
                                linked_questionnaire_id: t.linked_questionnaire_id || "",
                                allowed_document_types_csv: (t.allowed_document_types || []).join(","),
                                emergency_notice_fa: t.safety_rule_config?.emergency_notice_fa || "",
                                emergency_notice_en: t.safety_rule_config?.emergency_notice_en || "",
                                requires_clinical_intake: Boolean(t.requires_clinical_intake),
                                out_of_scope: Boolean(t.out_of_scope),
                                expected_row_version: t.row_version ?? 1,
                                submit_for_review: false,
                              });
                            }}
                          >
                            ویرایش
                          </Button>
                          {t.governance_status === "DRAFT" && (
                            <Button
                              size="small"
                              onClick={() =>
                                runAction.mutate({
                                  fn: () => submitIntakeTopic(t.topic_id),
                                  successMessage: "موضوع برای بررسی بالینی ارسال شد.",
                                })
                              }
                            >
                              ارسال بررسی
                            </Button>
                          )}
                          {canPublish && t.governance_status === "APPROVED" && (
                            <Button
                              size="small"
                              variant="contained"
                              onClick={() =>
                                runAction.mutate({
                                  fn: () => publishIntakeTopic(t.topic_id, {}),
                                  successMessage: "موضوع منتشر و فعال شد.",
                                })
                              }
                            >
                              انتشار
                            </Button>
                          )}
                          {t.governance_status === "PUBLISHED" && (
                            <>
                              <Button
                                size="small"
                                onClick={() =>
                                  runAction.mutate({
                                    fn: () => newIntakeTopicVersion(t.topic_id),
                                    successMessage: "نسخه پیش‌نویس جدید ایجاد شد.",
                                  })
                                }
                              >
                                نسخه جدید
                              </Button>
                              {canPublish && (
                                <Button
                                  size="small"
                                  color="warning"
                                  onClick={() =>
                                    runAction.mutate({
                                      fn: () => deprecateIntakeTopic(t.topic_id),
                                      successMessage: "موضوع منسوخ شد.",
                                    })
                                  }
                                >
                                  منسوخ
                                </Button>
                              )}
                            </>
                          )}
                        </Stack>
                      </TableCell>
                    </TableRow>
                  ))}
                </TableBody>
              </Table>
            </TableContainer>
          </Box>
          <Paper component="form" onSubmit={saveTopic} variant="outlined" sx={{ flex: 1, p: 2 }}>
            <Stack spacing={1.5}>
              <Stack direction="row" justifyContent="space-between" alignItems="center">
                <Typography variant="h6">{editingTopicId ? "ویرایش موضوع" : "ایجاد موضوع جدید"}</Typography>
                <Button size="small" onClick={() => { setEditingTopicId(null); setTopicForm(emptyTopic()); }}>
                  پاک‌کردن فرم
                </Button>
              </Stack>
              <TextField
                label="دامنه خدمت"
                select
                size="small"
                value={topicForm.domain}
                disabled={Boolean(editingTopicId)}
                onChange={(e) => setTopicForm((f) => ({ ...f, domain: e.target.value }))}
              >
                <MenuItem value="pharmacist_services">pharmacist_services</MenuItem>
                <MenuItem value="medical_services">medical_services</MenuItem>
              </TextField>
              <TextField
                label="کلید موضوع"
                required
                size="small"
                value={topicForm.key}
                disabled={Boolean(editingTopicId)}
                onChange={(e) => setTopicForm((f) => ({ ...f, key: e.target.value }))}
              />
              <TextField
                label="عنوان فارسی"
                required
                size="small"
                value={topicForm.name_fa}
                onChange={(e) => setTopicForm((f) => ({ ...f, name_fa: e.target.value }))}
              />
              <TextField
                label="عنوان انگلیسی"
                size="small"
                value={topicForm.name_en}
                onChange={(e) => setTopicForm((f) => ({ ...f, name_en: e.target.value }))}
              />
              <TextField
                label="کلیدهای کاتالوگ خدمت (با کاما)"
                size="small"
                value={topicForm.service_type_keys_csv}
                onChange={(e) => setTopicForm((f) => ({ ...f, service_type_keys_csv: e.target.value }))}
              />
              <TextField
                label="نقش‌های متخصص مجاز (با کاما)"
                size="small"
                value={topicForm.required_provider_types_csv}
                onChange={(e) => setTopicForm((f) => ({ ...f, required_provider_types_csv: e.target.value }))}
              />
              <TextField
                label="پرسشنامه متصل"
                select
                size="small"
                value={topicForm.linked_questionnaire_id}
                onChange={(e) => setTopicForm((f) => ({ ...f, linked_questionnaire_id: e.target.value }))}
              >
                <MenuItem value="">بدون اتصال مستقیم</MenuItem>
                {(formsQuery.data ?? []).map((q) => (
                  <MenuItem key={q.questionnaire_id} value={q.questionnaire_id}>
                    {q.title_fa} (v{q.version} — {STATUS_LABELS[q.governance_status] || q.governance_status})
                  </MenuItem>
                ))}
              </TextField>
              <TextField
                label="انواع مدرک مجاز (با کاما)"
                size="small"
                value={topicForm.allowed_document_types_csv}
                onChange={(e) => setTopicForm((f) => ({ ...f, allowed_document_types_csv: e.target.value }))}
              />
              <TextField
                label="هشدار اورژانس فارسی"
                size="small"
                multiline
                rows={2}
                value={topicForm.emergency_notice_fa}
                onChange={(e) => setTopicForm((f) => ({ ...f, emergency_notice_fa: e.target.value }))}
              />
              <FormControlLabel
                control={
                  <Checkbox
                    checked={topicForm.requires_clinical_intake}
                    onChange={(e) => setTopicForm((f) => ({ ...f, requires_clinical_intake: e.target.checked }))}
                  />
                }
                label="نیازمند شرح‌حال بالینی"
              />
              <FormControlLabel
                control={
                  <Checkbox
                    checked={topicForm.out_of_scope}
                    onChange={(e) => setTopicForm((f) => ({ ...f, out_of_scope: e.target.checked }))}
                  />
                }
                label="خارج از حیطه خدمت پلتفرم"
              />
              <FormControlLabel
                control={
                  <Checkbox
                    checked={topicForm.submit_for_review}
                    onChange={(e) => setTopicForm((f) => ({ ...f, submit_for_review: e.target.checked }))}
                  />
                }
                label="ارسال همزمان برای بازبینی بالینی"
              />
              <Button type="submit" variant="contained">
                {editingTopicId ? "ذخیره ویرایش موضوع" : "ثبت موضوع"}
              </Button>
            </Stack>
          </Paper>
        </Stack>
      )}

      {tab === 1 && (
        <Stack direction={{ xs: "column", lg: "row" }} spacing={3}>
          <Box sx={{ flex: 1.3, overflowX: "auto" }}>
            <Typography variant="h6" gutterBottom>بانک سوالات بالینی ({questionsQuery.data?.length ?? 0})</Typography>
            <Paper variant="outlined" sx={{ p: 1.5, mb: 1.5 }}>
              <Stack direction={{ xs: "column", md: "row" }} spacing={1} alignItems="center">
                <TextField
                  size="small"
                  label="جستجو در بانک سوالات"
                  placeholder="کلید یا عنوان..."
                  value={questionFilter.search}
                  onChange={(e) => setQuestionFilter((f) => ({ ...f, search: e.target.value }))}
                  sx={{ minWidth: 160, flex: 1 }}
                />
                <TextField
                  select
                  size="small"
                  label="وضعیت"
                  value={questionFilter.status}
                  onChange={(e) => setQuestionFilter((f) => ({ ...f, status: e.target.value }))}
                  sx={{ minWidth: 130 }}
                >
                  <MenuItem value="">همه</MenuItem>
                  {Object.entries(STATUS_LABELS).map(([k, lbl]) => (
                    <MenuItem key={k} value={k}>{lbl}</MenuItem>
                  ))}
                </TextField>
                <TextField
                  select
                  size="small"
                  label="نوع پاسخ"
                  value={questionFilter.question_type}
                  onChange={(e) => setQuestionFilter((f) => ({ ...f, question_type: e.target.value }))}
                  sx={{ minWidth: 130 }}
                >
                  <MenuItem value="">همه</MenuItem>
                  {QUESTION_TYPES.map((qt) => (
                    <MenuItem key={qt} value={qt}>{qt}</MenuItem>
                  ))}
                </TextField>
                <TextField
                  select
                  size="small"
                  label="حساسیت"
                  value={questionFilter.sensitivity_level}
                  onChange={(e) => setQuestionFilter((f) => ({ ...f, sensitivity_level: e.target.value }))}
                  sx={{ minWidth: 110 }}
                >
                  <MenuItem value="">همه</MenuItem>
                  {SENSITIVITY_LEVELS.map((lv) => (
                    <MenuItem key={lv} value={lv}>{lv}</MenuItem>
                  ))}
                </TextField>
                <Button
                  size="small"
                  onClick={() =>
                    setQuestionFilter({
                      search: "",
                      status: "",
                      question_type: "",
                      sensitivity_level: "",
                      clinical_category: "",
                    })
                  }
                >
                  پاک‌کردن فیلترها
                </Button>
              </Stack>
            </Paper>
            <TableContainer component={Paper} variant="outlined">
              <Table size="small">
                <TableHead>
                  <TableRow>
                    <TableCell>کلید</TableCell>
                    <TableCell>متن فارسی</TableCell>
                    <TableCell>نوع پاسخ</TableCell>
                    <TableCell>نسخه</TableCell>
                    <TableCell>وضعیت</TableCell>
                    <TableCell>اقدامات</TableCell>
                  </TableRow>
                </TableHead>
                <TableBody>
                  {(questionsQuery.data ?? []).map((q) => (
                    <TableRow key={q.question_id}>
                      <TableCell>{q.question_key}</TableCell>
                      <TableCell>{q.label_fa}</TableCell>
                      <TableCell>{q.question_type}</TableCell>
                      <TableCell>v{q.version}</TableCell>
                      <TableCell>
                        <Chip size="small" label={STATUS_LABELS[q.governance_status] || q.governance_status} />
                      </TableCell>
                      <TableCell>
                        <Stack direction="row" spacing={0.5} flexWrap="wrap">
                          <Button
                            size="small"
                            onClick={() => {
                              setEditingQuestionId(q.question_id);
                              setQuestionForm({
                                question_key: q.question_key,
                                label_fa: q.label_fa,
                                label_en: q.label_en || "",
                                help_text_fa: q.help_text_fa || "",
                                question_type: q.question_type,
                                options_json: JSON.stringify(q.options || [], null, 2),
                                validation_rules_json: JSON.stringify(q.validation_rules || {}, null, 2),
                                visibility_rule_json: q.visibility_rule ? JSON.stringify(q.visibility_rule, null, 2) : "",
                                clinical_domain: q.clinical_category || q.clinical_domain || "",
                                sensitivity_level: q.sensitivity_level || "standard",
                                supports_unknown: q.special_options?.unknown !== false,
                                supports_none_of_above: q.special_options?.none_of_the_above !== false,
                                supports_decline: Boolean(q.special_options?.declined),
                                requires_clinical_review: true,
                                expected_row_version: q.row_version ?? 1,
                                submit_for_review: false,
                              });
                            }}
                          >
                            ویرایش
                          </Button>
                          <Button
                            size="small"
                            onClick={() =>
                              runAction.mutate({
                                fn: () => duplicateIntakeQuestion(q.question_id),
                                successMessage: "کپی پیش‌نویس سوال ساخته شد.",
                              })
                            }
                          >
                            کپی
                          </Button>
                          {q.governance_status === "DRAFT" && (
                            <Button
                              size="small"
                              onClick={() =>
                                runAction.mutate({
                                  fn: () => submitIntakeQuestion(q.question_id),
                                  successMessage: "سوال برای بازبینی بالینی ارسال شد.",
                                })
                              }
                            >
                              ارسال بررسی
                            </Button>
                          )}
                          {canPublish && q.governance_status === "APPROVED" && (
                            <Button
                              size="small"
                              variant="contained"
                              onClick={() =>
                                runAction.mutate({
                                  fn: () => publishIntakeQuestion(q.question_id, {}),
                                  successMessage: "سوال در بانک منتشر شد.",
                                })
                              }
                            >
                              انتشار
                            </Button>
                          )}
                          {q.governance_status === "PUBLISHED" && (
                            <>
                              <Button
                                size="small"
                                onClick={() =>
                                  runAction.mutate({
                                    fn: () => newIntakeQuestionVersion(q.question_id),
                                    successMessage: "نسخه جدید سوال در وضعیت پیش‌نویس ساخته شد.",
                                  })
                                }
                              >
                                نسخه جدید
                              </Button>
                              {canPublish && (
                                <Button
                                  size="small"
                                  color="warning"
                                  onClick={() =>
                                    runAction.mutate({
                                      fn: () => deprecateIntakeQuestion(q.question_id),
                                      successMessage: "سوال منسوخ شد.",
                                    })
                                  }
                                >
                                  منسوخ
                                </Button>
                              )}
                            </>
                          )}
                        </Stack>
                      </TableCell>
                    </TableRow>
                  ))}
                </TableBody>
              </Table>
            </TableContainer>
          </Box>
          <Paper component="form" onSubmit={saveQuestion} variant="outlined" sx={{ flex: 1, p: 2 }}>
            <Stack spacing={1.5}>
              <Stack direction="row" justifyContent="space-between" alignItems="center">
                <Typography variant="h6">{editingQuestionId ? "ویرایش سوال" : "افزودن سوال به بانک"}</Typography>
                <Button size="small" onClick={() => { setEditingQuestionId(null); setQuestionForm(emptyQuestion()); }}>
                  سوال جدید
                </Button>
              </Stack>
              <TextField
                label="کلید سوال (question_key)"
                required
                size="small"
                disabled={Boolean(editingQuestionId)}
                value={questionForm.question_key}
                onChange={(e) => setQuestionForm((f) => ({ ...f, question_key: e.target.value }))}
              />
              <TextField
                label="عنوان فارسی سوال"
                required
                size="small"
                value={questionForm.label_fa}
                onChange={(e) => setQuestionForm((f) => ({ ...f, label_fa: e.target.value }))}
              />
              <TextField
                label="عنوان انگلیسی"
                size="small"
                value={questionForm.label_en}
                onChange={(e) => setQuestionForm((f) => ({ ...f, label_en: e.target.value }))}
              />
              <TextField
                label="نوع سوال"
                select
                size="small"
                value={questionForm.question_type}
                onChange={(e) => setQuestionForm((f) => ({ ...f, question_type: e.target.value }))}
              >
                {QUESTION_TYPES.map((qt) => (
                  <MenuItem key={qt} value={qt}>{qt}</MenuItem>
                ))}
              </TextField>
              <TextField
                label="سطح حساسیت بالینی"
                select
                size="small"
                value={questionForm.sensitivity_level}
                onChange={(e) => setQuestionForm((f) => ({ ...f, sensitivity_level: e.target.value }))}
              >
                {SENSITIVITY_LEVELS.map((lv) => (
                  <MenuItem key={lv} value={lv}>{lv}</MenuItem>
                ))}
              </TextField>
              <TextField
                label="حوزه بالینی"
                size="small"
                value={questionForm.clinical_domain}
                onChange={(e) => setQuestionForm((f) => ({ ...f, clinical_domain: e.target.value }))}
              />
              <TextField
                label="گزینه‌ها (JSON)"
                size="small"
                multiline
                rows={4}
                value={questionForm.options_json}
                onChange={(e) => setQuestionForm((f) => ({ ...f, options_json: e.target.value }))}
              />
              <TextField
                label="قواعد اعتبارسنجی (JSON)"
                size="small"
                multiline
                rows={2}
                value={questionForm.validation_rules_json}
                onChange={(e) => setQuestionForm((f) => ({ ...f, validation_rules_json: e.target.value }))}
              />
              <Stack direction="row" flexWrap="wrap">
                <FormControlLabel
                  control={<Checkbox checked={questionForm.supports_unknown} onChange={(e) => setQuestionForm((f) => ({ ...f, supports_unknown: e.target.checked }))} />}
                  label="پشتیبانی «نمی‌دانم»"
                />
                <FormControlLabel
                  control={<Checkbox checked={questionForm.supports_none_of_above} onChange={(e) => setQuestionForm((f) => ({ ...f, supports_none_of_above: e.target.checked }))} />}
                  label="پشتیبانی «هیچ‌کدام»"
                />
                <FormControlLabel
                  control={<Checkbox checked={questionForm.supports_decline} onChange={(e) => setQuestionForm((f) => ({ ...f, supports_decline: e.target.checked }))} />}
                  label="پشتیبانی «عدم تمایل به پاسخ»"
                />
                <FormControlLabel
                  control={<Checkbox checked={questionForm.submit_for_review} onChange={(e) => setQuestionForm((f) => ({ ...f, submit_for_review: e.target.checked }))} />}
                  label="ارسال مستقیم برای بررسی"
                />
              </Stack>
              <Button type="submit" variant="contained">
                {editingQuestionId ? "ذخیره سوال" : "ثبت سوال در بانک"}
              </Button>
            </Stack>
          </Paper>
        </Stack>
      )}

      {tab === 2 && (
        <Stack direction={{ xs: "column", lg: "row" }} spacing={3}>
          <Box sx={{ flex: 1.1, overflowX: "auto" }}>
            <Typography variant="h6" gutterBottom>پرسشنامه‌های بالینی</Typography>
            <TableContainer component={Paper} variant="outlined" sx={{ mb: 2 }}>
              <Table size="small">
                <TableHead>
                  <TableRow>
                    <TableCell>کلید</TableCell>
                    <TableCell>عنوان</TableCell>
                    <TableCell>نسخه</TableCell>
                    <TableCell>وضعیت</TableCell>
                    <TableCell>اقدامات</TableCell>
                  </TableRow>
                </TableHead>
                <TableBody>
                  {(formsQuery.data ?? []).map((qn) => (
                    <TableRow key={qn.questionnaire_id}>
                      <TableCell>{qn.questionnaire_key}</TableCell>
                      <TableCell>{qn.title_fa}</TableCell>
                      <TableCell>v{qn.version}</TableCell>
                      <TableCell>
                        <Chip size="small" label={STATUS_LABELS[qn.governance_status] || qn.governance_status} />
                      </TableCell>
                      <TableCell>
                        <Stack direction="row" spacing={0.5} flexWrap="wrap">
                          <Button
                            size="small"
                            onClick={() => {
                              setEditingFormId(qn.questionnaire_id);
                              setQnForm({
                                questionnaire_key: qn.questionnaire_key,
                                title_fa: qn.title_fa,
                                title_en: qn.title_en || "",
                                service_domain: qn.service_domain || "pharmacist_services",
                                topic_id: qn.topic_id || "",
                                expected_row_version: qn.row_version ?? 1,
                                submit_for_review: false,
                                items: (qn.items || []).map((it) => ({
                                  question_id: it.question_id,
                                  question_key: it.question?.question_key || it.question_id,
                                  label_fa: it.question?.label_fa || "",
                                  section_key: it.section_key || "general",
                                  sort_order: it.sort_order,
                                  required: Boolean(it.required),
                                  visibility_rule_text: it.visibility_rule ? JSON.stringify(it.visibility_rule) : "",
                                })),
                              });
                            }}
                          >
                            ویرایش
                          </Button>
                          {qn.governance_status === "DRAFT" && (
                            <Button size="small" onClick={() => runAction.mutate({ fn: () => submitIntakeQuestionnaire(qn.questionnaire_id), successMessage: "پرسشنامه ارسال شد." })}>
                              ارسال بررسی
                            </Button>
                          )}
                          {canPublish && qn.governance_status === "APPROVED" && (
                            <Button size="small" variant="contained" onClick={() => runAction.mutate({ fn: () => publishIntakeQuestionnaire(qn.questionnaire_id, {}), successMessage: "پرسشنامه منتشر شد." })}>
                              انتشار
                            </Button>
                          )}
                          {qn.governance_status === "PUBLISHED" && (
                            <>
                              <Button size="small" onClick={() => runAction.mutate({ fn: () => newIntakeQuestionnaireVersion(qn.questionnaire_id), successMessage: "نسخه جدید فرم ساخته شد." })}>
                                نسخه جدید
                              </Button>
                              {canPublish && (
                                <>
                                  <Button size="small" color="warning" onClick={() => runAction.mutate({ fn: () => suspendIntakeQuestionnaire(qn.questionnaire_id), successMessage: "پرسشنامه معلق شد." })}>
                                    تعلیق
                                  </Button>
                                  <Button size="small" color="error" onClick={() => runAction.mutate({ fn: () => deprecateIntakeQuestionnaire(qn.questionnaire_id), successMessage: "پرسشنامه منسوخ شد." })}>
                                    منسوخ
                                  </Button>
                                </>
                              )}
                            </>
                          )}
                        </Stack>
                      </TableCell>
                    </TableRow>
                  ))}
                </TableBody>
              </Table>
            </TableContainer>
            <Typography variant="subtitle2" gutterBottom>انتخاب از بانک سوالات برای افزودن به فرم:</Typography>
            <Stack direction="row" spacing={1} flexWrap="wrap" gap={1}>
              {(questionsQuery.data ?? []).map((q) => (
                <Button key={q.question_id} size="small" variant="outlined" onClick={() => addQuestionToBuilder(q)}>
                  + {q.label_fa} ({q.question_key})
                </Button>
              ))}
            </Stack>
          </Box>
          <Paper component="form" onSubmit={saveQuestionnaire} variant="outlined" sx={{ flex: 1, p: 2 }}>
            <Stack spacing={1.5}>
              <Stack direction="row" justifyContent="space-between" alignItems="center">
                <Typography variant="h6">{editingFormId ? "ویرایش پرسشنامه" : "ساخت پرسشنامه جدید"}</Typography>
                <Button size="small" onClick={() => { setEditingFormId(null); setQnForm(emptyQuestionnaire()); }}>
                  فرم جدید
                </Button>
              </Stack>
              <TextField
                label="کلید پرسشنامه"
                required
                size="small"
                disabled={Boolean(editingFormId)}
                value={qnForm.questionnaire_key}
                onChange={(e) => setQnForm((f) => ({ ...f, questionnaire_key: e.target.value }))}
              />
              <TextField
                label="عنوان فارسی فرم"
                required
                size="small"
                value={qnForm.title_fa}
                onChange={(e) => setQnForm((f) => ({ ...f, title_fa: e.target.value }))}
              />
              <TextField
                label="موضوع متصل"
                select
                size="small"
                value={qnForm.topic_id}
                onChange={(e) => setQnForm((f) => ({ ...f, topic_id: e.target.value }))}
              >
                <MenuItem value="">بدون موضوع خاص</MenuItem>
                {(topicsQuery.data ?? []).map((t) => (
                  <MenuItem key={t.topic_id} value={t.topic_id}>{t.name_fa} (v{t.version})</MenuItem>
                ))}
              </TextField>
              <Stack direction="row" justifyContent="space-between" alignItems="center">
                <Typography variant="subtitle2">آیتم‌های فرم ({qnForm.items.length})</Typography>
                <Button
                  size="small"
                  variant="outlined"
                  onClick={() => setPatientPreviewOpen(true)}
                >
                  پیش‌نمایش نمای بیمار
                </Button>
              </Stack>
              {qnForm.items.map((item, idx) => (
                <Paper
                  key={item.question_id}
                  data-testid={`builder-item-${item.question_key || item.question_id}`}
                  draggable
                  onDragStart={(e) => {
                    setDraggedBuilderIdx(idx);
                    if (e.dataTransfer) {
                      e.dataTransfer.effectAllowed = "move";
                      e.dataTransfer.setData("text/plain", String(idx));
                    }
                  }}
                  onDragOver={(e) => {
                    e.preventDefault();
                    if (dragOverBuilderIdx !== idx) setDragOverBuilderIdx(idx);
                  }}
                  onDrop={(e) => {
                    e.preventDefault();
                    const fromTransfer = Number(e.dataTransfer?.getData("text/plain"));
                    const fromIdx =
                      draggedBuilderIdx !== null
                        ? draggedBuilderIdx
                        : Number.isInteger(fromTransfer)
                          ? fromTransfer
                          : null;
                    reorderBuilderItem(fromIdx, idx);
                    setDraggedBuilderIdx(null);
                    setDragOverBuilderIdx(null);
                  }}
                  onDragEnd={() => {
                    setDraggedBuilderIdx(null);
                    setDragOverBuilderIdx(null);
                  }}
                  variant="outlined"
                  sx={{
                    p: 1,
                    cursor: "grab",
                    borderStyle: dragOverBuilderIdx === idx ? "dashed" : "solid",
                    borderColor: dragOverBuilderIdx === idx ? "primary.main" : undefined,
                    bgcolor: draggedBuilderIdx === idx ? "action.selected" : undefined,
                  }}
                >
                  <Stack spacing={1}>
                    <Stack direction="row" justifyContent="space-between" alignItems="center">
                      <Typography variant="body2" fontWeight={700}>
                        <span aria-label="کشیدن برای مرتب‌سازی" style={{ marginInlineEnd: 6, opacity: 0.65 }}>
                          ⋮⋮
                        </span>
                        {item.sort_order}. {item.label_fa || item.question_key}
                      </Typography>
                      <Stack direction="row" spacing={0.5}>
                        <Button
                          size="small"
                          disabled={idx === 0}
                          onClick={() => moveBuilderItem(idx, -1)}
                        >
                          ↑ بالا
                        </Button>
                        <Button
                          size="small"
                          disabled={idx === qnForm.items.length - 1}
                          onClick={() => moveBuilderItem(idx, 1)}
                        >
                          ↓ پایین
                        </Button>
                        <Button
                          size="small"
                          color="error"
                          onClick={() =>
                            setQnForm((f) => ({
                              ...f,
                              items: f.items
                                .filter((_, i) => i !== idx)
                                .map((it, i) => ({ ...it, sort_order: i + 1 })),
                            }))
                          }
                        >
                          حذف
                        </Button>
                      </Stack>
                    </Stack>
                    <Stack direction="row" spacing={1}>
                      <TextField
                        label="بخش"
                        size="small"
                        value={item.section_key}
                        onChange={(e) =>
                          setQnForm((f) => ({
                            ...f,
                            items: f.items.map((it, i) => (i === idx ? { ...it, section_key: e.target.value } : it)),
                          }))
                        }
                      />
                      <TextField
                        label="ترتیب"
                        type="number"
                        size="small"
                        sx={{ width: 90 }}
                        value={item.sort_order}
                        onChange={(e) =>
                          setQnForm((f) => ({
                            ...f,
                            items: f.items.map((it, i) => (i === idx ? { ...it, sort_order: Number(e.target.value) } : it)),
                          }))
                        }
                      />
                      <FormControlLabel
                        control={
                          <Checkbox
                            checked={item.required}
                            onChange={(e) =>
                              setQnForm((f) => ({
                                ...f,
                                items: f.items.map((it, i) => (i === idx ? { ...it, required: e.target.checked } : it)),
                              }))
                            }
                          />
                        }
                        label="اجباری"
                      />
                    </Stack>
                    <TextField
                      label="شرط نمایش قطعی (JSON اختیاری)"
                      size="small"
                      value={item.visibility_rule_text || ""}
                      onChange={(e) =>
                        setQnForm((f) => ({
                          ...f,
                          items: f.items.map((it, i) => (i === idx ? { ...it, visibility_rule_text: e.target.value } : it)),
                        }))
                      }
                    />
                  </Stack>
                </Paper>
              ))}
              <FormControlLabel
                control={<Checkbox checked={qnForm.submit_for_review} onChange={(e) => setQnForm((f) => ({ ...f, submit_for_review: e.target.checked }))} />}
                label="ارسال همزمان برای بررسی بالینی"
              />
              <Button type="submit" variant="contained">
                {editingFormId ? "ذخیره ویرایش پرسشنامه" : "ثبت پرسشنامه"}
              </Button>
            </Stack>
          </Paper>
        </Stack>
      )}

      {tab === 3 && (
        <Stack direction={{ xs: "column", lg: "row" }} spacing={3}>
          <Box sx={{ flex: 1.1, overflowX: "auto" }}>
            <Typography variant="h6" gutterBottom>قوانین قطعی و ایمنی ثبت‌شده</Typography>
            <TableContainer component={Paper} variant="outlined">
              <Table size="small">
                <TableHead>
                  <TableRow>
                    <TableCell>کلید</TableCell>
                    <TableCell>عنوان</TableCell>
                    <TableCell>نوع قانون</TableCell>
                    <TableCell>وضعیت</TableCell>
                    <TableCell>اقدامات</TableCell>
                  </TableRow>
                </TableHead>
                <TableBody>
                  {(rulesQuery.data ?? []).map((r) => (
                    <TableRow key={r.rule_id}>
                      <TableCell>{r.rule_key}</TableCell>
                      <TableCell>{r.name_fa}</TableCell>
                      <TableCell>{r.rule_type}</TableCell>
                      <TableCell>
                        <Chip size="small" label={STATUS_LABELS[r.governance_status] || r.governance_status} />
                      </TableCell>
                      <TableCell>
                        <Stack direction="row" spacing={0.5} flexWrap="wrap">
                          <Button
                            size="small"
                            onClick={() => {
                              setEditingRuleId(r.rule_id);
                              setRuleForm({
                                rule_key: r.rule_key,
                                name_fa: r.name_fa,
                                name_en: r.name_en || "",
                                rule_type: r.rule_type,
                                topic_id: r.topic_id || "",
                                questionnaire_id: r.questionnaire_id || "",
                                priority: r.priority ?? 100,
                                condition_ast_json: JSON.stringify(r.condition_ast || {}, null, 2),
                                action_payload_json: JSON.stringify(r.effect_payload || r.action_payload || {}, null, 2),
                                expected_row_version: r.row_version ?? 1,
                                submit_for_review: false,
                              });
                            }}
                          >
                            ویرایش
                          </Button>
                          {r.governance_status === "DRAFT" && (
                            <Button size="small" onClick={() => runAction.mutate({ fn: () => submitIntakeRule(r.rule_id), successMessage: "قانون ارسال شد." })}>
                              ارسال بررسی
                            </Button>
                          )}
                          {canPublish && r.governance_status === "APPROVED" && (
                            <Button size="small" variant="contained" onClick={() => runAction.mutate({ fn: () => publishIntakeRule(r.rule_id, {}), successMessage: "قانون منتشر شد." })}>
                              انتشار
                            </Button>
                          )}
                          {(r.governance_status === "PUBLISHED" ||
                            r.governance_status === "APPROVED" ||
                            r.governance_status === "SUSPENDED" ||
                            r.governance_status === "DEPRECATED") && (
                            <Button
                              size="small"
                              onClick={() =>
                                runAction.mutate({
                                  fn: () => newIntakeRuleVersion(r.rule_id),
                                  successMessage: "نسخه پیش‌نویس جدید قانون ساخته شد.",
                                })
                              }
                            >
                              نسخه جدید
                            </Button>
                          )}
                          {canPublish && r.governance_status === "PUBLISHED" && (
                            <>
                              <Button size="small" color="warning" onClick={() => runAction.mutate({ fn: () => suspendIntakeRule(r.rule_id), successMessage: "قانون معلق شد." })}>
                                تعلیق
                              </Button>
                              <Button size="small" color="error" onClick={() => runAction.mutate({ fn: () => deprecateIntakeRule(r.rule_id), successMessage: "قانون منسوخ شد." })}>
                                منسوخ
                              </Button>
                            </>
                          )}
                          {canPublish && (r.governance_status === "SUSPENDED" || r.governance_status === "DEPRECATED" || r.governance_status === "REJECTED") && (
                            <Button size="small" onClick={() => runAction.mutate({ fn: () => archiveIntakeRule(r.rule_id), successMessage: "قانون بایگانی شد." })}>
                              بایگانی
                            </Button>
                          )}
                        </Stack>
                      </TableCell>
                    </TableRow>
                  ))}
                </TableBody>
              </Table>
            </TableContainer>
          </Box>
          <Paper component="form" onSubmit={saveRule} variant="outlined" sx={{ flex: 1, p: 2 }}>
            <Stack spacing={1.5}>
              <Stack direction="row" justifyContent="space-between" alignItems="center">
                <Typography variant="h6">{editingRuleId ? "ویرایش قانون" : "ایجاد قانون قطعی جدید"}</Typography>
                <Button size="small" onClick={() => { setEditingRuleId(null); setRuleForm(emptyRule()); setPreviewResult(null); }}>
                  قانون جدید
                </Button>
              </Stack>
              <TextField
                label="کلید قانون"
                required
                size="small"
                disabled={Boolean(editingRuleId)}
                value={ruleForm.rule_key}
                onChange={(e) => setRuleForm((f) => ({ ...f, rule_key: e.target.value }))}
              />
              <TextField
                label="نام فارسی قانون"
                required
                size="small"
                value={ruleForm.name_fa}
                onChange={(e) => setRuleForm((f) => ({ ...f, name_fa: e.target.value }))}
              />
              <TextField
                label="نوع قانون"
                select
                size="small"
                value={ruleForm.rule_type}
                onChange={(e) => setRuleForm((f) => ({ ...f, rule_type: e.target.value }))}
              >
                {RULE_TYPES.map((rt) => (
                  <MenuItem key={rt} value={rt}>{rt}</MenuItem>
                ))}
              </TextField>
              <TextField
                label="موضوع هدف (اختیاری)"
                select
                size="small"
                value={ruleForm.topic_id}
                onChange={(e) => setRuleForm((f) => ({ ...f, topic_id: e.target.value }))}
              >
                <MenuItem value="">سراسری</MenuItem>
                {(topicsQuery.data ?? []).map((t) => (
                  <MenuItem key={t.topic_id} value={t.topic_id}>{t.name_fa}</MenuItem>
                ))}
              </TextField>
              <VisualRuleBuilder
                questions={questionsQuery.data ?? []}
                ruleForm={ruleForm}
                setRuleForm={setRuleForm}
                advancedJsonMode={advancedJsonMode}
                setAdvancedJsonMode={setAdvancedJsonMode}
                existingRules={rulesQuery.data ?? []}
                editingRuleId={editingRuleId}
              />
              {advancedJsonMode && (
                <>
                  <TextField
                    label="درخت شرط قطعی AST (JSON)"
                    required
                    size="small"
                    multiline
                    rows={4}
                    value={ruleForm.condition_ast_json}
                    onChange={(e) => setRuleForm((f) => ({ ...f, condition_ast_json: e.target.value }))}
                  />
                  <TextField
                    label="خروجی / اقدام قانون (JSON)"
                    required
                    size="small"
                    multiline
                    rows={3}
                    value={ruleForm.action_payload_json}
                    onChange={(e) => setRuleForm((f) => ({ ...f, action_payload_json: e.target.value }))}
                  />
                </>
              )}
              <TextField
                label="پاسخ‌های نمونه برای تست زنده (JSON)"
                size="small"
                multiline
                rows={2}
                value={previewAnswersJson}
                onChange={(e) => setPreviewAnswersJson(e.target.value)}
              />
              <Stack direction="row" spacing={1}>
                <Button variant="outlined" onClick={runRulePreview}>
                  پیش‌نمایش و اعتبارسنجی AST
                </Button>
                <Button type="submit" variant="contained">
                  {editingRuleId ? "ذخیره قانون" : "ثبت قانون"}
                </Button>
              </Stack>
              {previewResult && (
                <Alert
                  severity={
                    previewResult.valid === false
                      ? "error"
                      : previewResult.matched
                        ? "warning"
                        : "info"
                  }
                >
                  تطابق: {previewResult.matched ? "بله" : "خیر"} | فیلدهای ارجاعی:{" "}
                  {(previewResult.referenced_fields || []).join(", ") || "—"} | نتیجه:{" "}
                  {JSON.stringify(previewResult.evaluation ?? { valid: previewResult.valid })}
                  {(previewResult.circular_dependencies?.length > 0 ||
                    previewResult.conflicts?.length > 0) && (
                    <div>
                      {previewResult.circular_dependencies?.length > 0
                        ? ` چرخه‌ها: ${previewResult.circular_dependencies.join("، ")}`
                        : ""}
                      {previewResult.conflicts?.length > 0
                        ? ` تعارض‌ها: ${previewResult.conflicts.join("، ")}`
                        : ""}
                    </div>
                  )}
                </Alert>
              )}
            </Stack>
          </Paper>
        </Stack>
      )}

      {tab === 4 && (
        <Box sx={{ overflowX: "auto" }}>
          <Typography variant="h6" gutterBottom>گزارش ممیزی و تغییرات نسخه‌های حاکمیتی</Typography>
          <TableContainer component={Paper} variant="outlined">
            <Table size="small">
              <TableHead>
                <TableRow>
                  <TableCell>زمان</TableCell>
                  <TableCell>نوع موجودیت</TableCell>
                  <TableCell>کلید</TableCell>
                  <TableCell>نسخه</TableCell>
                  <TableCell>انتقال وضعیت</TableCell>
                  <TableCell>انجام‌دهنده</TableCell>
                  <TableCell>دلیل / یادداشت</TableCell>
                </TableRow>
              </TableHead>
              <TableBody>
                {(eventsQuery.data ?? []).map((ev) => (
                  <TableRow key={ev.event_id}>
                    <TableCell>{ev.created_at ? new Date(ev.created_at).toLocaleString("fa-IR") : "—"}</TableCell>
                    <TableCell>{ev.entity_type}</TableCell>
                    <TableCell>{ev.entity_key}</TableCell>
                    <TableCell>v{ev.entity_version}</TableCell>
                    <TableCell>
                      {ev.from_status || "—"} ← {ev.to_status}
                    </TableCell>
                    <TableCell>{ev.actor_role} ({ev.actor_user_id})</TableCell>
                    <TableCell>{ev.reason || "—"}</TableCell>
                  </TableRow>
                ))}
              </TableBody>
            </Table>
          </TableContainer>
        </Box>
      )}

      {tab === 5 && (
        <GovernanceApprovalDashboard
          overview={overviewQuery.data}
          canPublish={canPublish}
          statusLabels={STATUS_LABELS}
          onJumpToTab={(entityType) => {
            if (entityType === "TOPIC") setTab(0);
            else if (entityType === "QUESTION") setTab(1);
            else if (entityType === "QUESTIONNAIRE") setTab(2);
            else if (entityType === "RULE") setTab(3);
          }}
          onPublish={(entityType, entityId) => {
            const fn =
              entityType === "TOPIC"
                ? () => publishIntakeTopic(entityId, {})
                : entityType === "QUESTION"
                  ? () => publishIntakeQuestion(entityId, {})
                  : entityType === "QUESTIONNAIRE"
                    ? () => publishIntakeQuestionnaire(entityId, {})
                    : () => publishIntakeRule(entityId, {});
            runAction.mutate({ fn, successMessage: "موجودیت با موفقیت منتشر شد." });
          }}
        />
      )}

      {tab === 6 && (
        <CountryAvailabilityPanel
          countries={countriesQuery.data ?? []}
          onSaveCountry={(code, payload) =>
            runAction.mutate({
              fn: () => upsertAdminIntakeCountry(code, payload),
              successMessage: `تنظیمات کشور ${code} ذخیره شد.`,
            })
          }
          onToggleCountry={(code, payload) =>
            runAction.mutate({
              fn: () => upsertAdminIntakeCountry(code, payload),
              successMessage: `وضعیت ارائه خدمت کشور ${code} به‌روزرسانی شد.`,
            })
          }
        />
      )}

      {tab === 7 && (
        <RetentionGovernancePanel
          canManageRetention={canManageRetention}
          policies={retentionPoliciesQuery.data ?? []}
          legalHolds={retentionHoldsQuery.data ?? []}
          retentionEvents={retentionEventsQuery.data ?? []}
          sweepResult={retentionSweepResult}
          onSavePolicy={(payload) =>
            runAction.mutate({
              fn: () => upsertRetentionPolicy(payload),
              successMessage: "پیش‌نویس سیاست نگهداری ثبت شد (نیازمند تأیید مستقل).",
            })
          }
          onApprovePolicy={(policyId) =>
            runAction.mutate({
              fn: () => approveRetentionPolicy(policyId, true),
              successMessage: "سیاست نگهداری با تفکیک وظایف تأیید و فعال شد.",
            })
          }
          onTogglePolicy={(policyId, active) =>
            runAction.mutate({
              fn: () => toggleRetentionPolicy(policyId, active),
              successMessage: active ? "سیاست فعال شد." : "سیاست متوقف شد.",
            })
          }
          onPlaceHold={(payload) =>
            runAction.mutate({
              fn: () => placeRetentionLegalHold(payload),
              successMessage: "توقف قانونی ثبت شد.",
            })
          }
          onReleaseHold={(holdId, reason) =>
            runAction.mutate({
              fn: () => releaseRetentionLegalHold(holdId, { release_reason: reason }),
              successMessage: "توقف قانونی آزاد شد.",
            })
          }
          onRunSweep={(dryRun) =>
            runAction.mutate({
              fn: () => executeRetentionSweep({ dry_run: dryRun }),
              successMessage: dryRun
                ? "شبیه‌سازی سیاست‌های نگهداری تکمیل شد."
                : "اجرای کنترل‌شده سیاست‌های نگهداری انجام شد.",
              onDone: (res) => setRetentionSweepResult(res),
            })
          }
        />
      )}

      <PatientIntakePreviewDialog
        open={patientPreviewOpen}
        onClose={() => setPatientPreviewOpen(false)}
        questionnaire={qnForm}
        questionsById={questionsById}
      />
    </Box>
  );
}
