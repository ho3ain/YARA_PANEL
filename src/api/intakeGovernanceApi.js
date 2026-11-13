import { request } from "./http";
import { ENDPOINTS } from "./endpoints";

export const getAiBoundaryStatus = () =>
  request(ENDPOINTS.intakeGovernance.aiBoundaryStatus).then((r) => r.data);

export const getIntakeGovernanceOverview = () =>
  request(ENDPOINTS.intakeGovernance.governanceOverview).then((r) => r.data);

export const listIntakeGovernanceEvents = (query) =>
  request(ENDPOINTS.intakeGovernance.governanceEvents, { query }).then((r) => r.data);

export const listAdminIntakeCountries = () =>
  request(ENDPOINTS.intakeGovernance.listCountries).then((r) => r.data);
export const upsertAdminIntakeCountry = (code, data) =>
  request(ENDPOINTS.intakeGovernance.upsertCountry, { params: { code }, data }).then((r) => r.data);

export const listRetentionPolicies = () =>
  request(ENDPOINTS.intakeGovernance.listRetentionPolicies).then((r) => r.data);
export const upsertRetentionPolicy = (data) =>
  request(ENDPOINTS.intakeGovernance.upsertRetentionPolicy, { data }).then((r) => r.data);
export const approveRetentionPolicy = (id, activate = true) =>
  request(ENDPOINTS.intakeGovernance.approveRetentionPolicy, { params: { id }, data: { activate } }).then((r) => r.data);
export const toggleRetentionPolicy = (id, active) =>
  request(ENDPOINTS.intakeGovernance.toggleRetentionPolicy, { params: { id }, data: { active } }).then((r) => r.data);
export const listRetentionLegalHolds = (query) =>
  request(ENDPOINTS.intakeGovernance.listLegalHolds, { query }).then((r) => r.data);
export const placeRetentionLegalHold = (data) =>
  request(ENDPOINTS.intakeGovernance.placeLegalHold, { data }).then((r) => r.data);
export const releaseRetentionLegalHold = (id, data) =>
  request(ENDPOINTS.intakeGovernance.releaseLegalHold, { params: { id }, data }).then((r) => r.data);
export const executeRetentionSweep = (data) =>
  request(ENDPOINTS.intakeGovernance.executeRetentionSweep, { data }).then((r) => r.data);
export const listRetentionEvents = () =>
  request(ENDPOINTS.intakeGovernance.listRetentionEvents).then((r) => r.data);

export const listIntakeTopics = (query) =>
  request(ENDPOINTS.intakeGovernance.listTopics, { query }).then((r) => r.data);
export const createIntakeTopic = (data) =>
  request(ENDPOINTS.intakeGovernance.createTopic, { data }).then((r) => r.data);
export const updateIntakeTopic = (id, data) =>
  request(ENDPOINTS.intakeGovernance.updateTopic, { params: { id }, data }).then((r) => r.data);
export const newIntakeTopicVersion = (id) =>
  request(ENDPOINTS.intakeGovernance.newTopicVersion, { params: { id }, data: {} }).then((r) => r.data);
export const submitIntakeTopic = (id) =>
  request(ENDPOINTS.intakeGovernance.submitTopic, { params: { id }, data: {} }).then((r) => r.data);
export const publishIntakeTopic = (id, data = {}) =>
  request(ENDPOINTS.intakeGovernance.publishTopic, { params: { id }, data }).then((r) => r.data);
export const deprecateIntakeTopic = (id, data = { reason: "منسوخ‌شده از طریق پنل حاکمیت" }) =>
  request(ENDPOINTS.intakeGovernance.deprecateTopic, { params: { id }, data }).then((r) => r.data);

export const listIntakeQuestions = (query) =>
  request(ENDPOINTS.intakeGovernance.listQuestions, { query }).then((r) => r.data);
export const createIntakeQuestion = (data) =>
  request(ENDPOINTS.intakeGovernance.createQuestion, { data }).then((r) => r.data);
export const updateIntakeQuestion = (id, data) =>
  request(ENDPOINTS.intakeGovernance.updateQuestion, { params: { id }, data }).then((r) => r.data);
export const duplicateIntakeQuestion = (id) =>
  request(ENDPOINTS.intakeGovernance.duplicateQuestion, { params: { id }, data: {} }).then((r) => r.data);
export const newIntakeQuestionVersion = (id) =>
  request(ENDPOINTS.intakeGovernance.newQuestionVersion, { params: { id }, data: {} }).then((r) => r.data);
export const submitIntakeQuestion = (id) =>
  request(ENDPOINTS.intakeGovernance.submitQuestion, { params: { id }, data: {} }).then((r) => r.data);
export const publishIntakeQuestion = (id, data = {}) =>
  request(ENDPOINTS.intakeGovernance.publishQuestion, { params: { id }, data }).then((r) => r.data);
export const deprecateIntakeQuestion = (id, data = { reason: "منسوخ‌شده از طریق پنل حاکمیت" }) =>
  request(ENDPOINTS.intakeGovernance.deprecateQuestion, { params: { id }, data }).then((r) => r.data);

export const listIntakeQuestionnaires = (query) =>
  request(ENDPOINTS.intakeGovernance.listQuestionnaires, { query }).then((r) => r.data);
export const createIntakeQuestionnaire = (data) =>
  request(ENDPOINTS.intakeGovernance.createQuestionnaire, { data }).then((r) => r.data);
export const updateIntakeQuestionnaire = (id, data) =>
  request(ENDPOINTS.intakeGovernance.updateQuestionnaire, { params: { id }, data }).then((r) => r.data);
export const newIntakeQuestionnaireVersion = (id) =>
  request(ENDPOINTS.intakeGovernance.newQuestionnaireVersion, { params: { id }, data: {} }).then((r) => r.data);
export const submitIntakeQuestionnaire = (id) =>
  request(ENDPOINTS.intakeGovernance.submitQuestionnaire, { params: { id }, data: {} }).then((r) => r.data);
export const publishIntakeQuestionnaire = (id, data = {}) =>
  request(ENDPOINTS.intakeGovernance.publishQuestionnaire, { params: { id }, data }).then((r) => r.data);
export const suspendIntakeQuestionnaire = (id, data = { reason: "تعلیق از طریق پنل حاکمیت" }) =>
  request(ENDPOINTS.intakeGovernance.suspendQuestionnaire, { params: { id }, data }).then((r) => r.data);
export const deprecateIntakeQuestionnaire = (id, data = { reason: "منسوخ‌شده از طریق پنل حاکمیت" }) =>
  request(ENDPOINTS.intakeGovernance.deprecateQuestionnaire, { params: { id }, data }).then((r) => r.data);

export const listIntakeRules = (query) =>
  request(ENDPOINTS.intakeGovernance.listRules, { query }).then((r) => r.data);
export const createIntakeRule = (data) =>
  request(ENDPOINTS.intakeGovernance.createRule, { data }).then((r) => r.data);
export const updateIntakeRule = (id, data) =>
  request(ENDPOINTS.intakeGovernance.updateRule, { params: { id }, data }).then((r) => r.data);
export const newIntakeRuleVersion = (id) =>
  request(ENDPOINTS.intakeGovernance.newRuleVersion, { params: { id }, data: {} }).then((r) => r.data);
export const previewIntakeRule = (data) =>
  request(ENDPOINTS.intakeGovernance.previewRule, { data }).then((r) => r.data);
export const submitIntakeRule = (id) =>
  request(ENDPOINTS.intakeGovernance.submitRule, { params: { id }, data: {} }).then((r) => r.data);
export const publishIntakeRule = (id, data = {}) =>
  request(ENDPOINTS.intakeGovernance.publishRule, { params: { id }, data }).then((r) => r.data);
export const suspendIntakeRule = (id, data = { reason: "تعلیق از طریق پنل حاکمیت" }) =>
  request(ENDPOINTS.intakeGovernance.suspendRule, { params: { id }, data }).then((r) => r.data);
export const deprecateIntakeRule = (id, data = { reason: "منسوخ‌شده از طریق پنل حاکمیت" }) =>
  request(ENDPOINTS.intakeGovernance.deprecateRule, { params: { id }, data }).then((r) => r.data);
export const archiveIntakeRule = (id, data = { reason: "بایگانی‌شده از طریق پنل حاکمیت" }) =>
  request(ENDPOINTS.intakeGovernance.archiveRule, { params: { id }, data }).then((r) => r.data);

export const listClinicalReviewQueue = () =>
  request(ENDPOINTS.intakeClinicalReview.queue).then((r) => r.data);
export const listApprovedBankQuestions = () =>
  request(ENDPOINTS.intakeClinicalReview.approvedQuestions).then((r) => r.data);
export const proposeClinicalQuestion = (data) =>
  request(ENDPOINTS.intakeClinicalReview.proposeQuestion, { data }).then((r) => r.data);
export const startClinicalIntakeReview = (entityType, id) =>
  request(ENDPOINTS.intakeClinicalReview.startReview, { params: { entity_type: entityType, id }, data: {} }).then((r) => r.data);
export const decideClinicalIntakeReview = (entityType, id, data) =>
  request(ENDPOINTS.intakeClinicalReview.decideReview, { params: { entity_type: entityType, id }, data }).then((r) => r.data);
