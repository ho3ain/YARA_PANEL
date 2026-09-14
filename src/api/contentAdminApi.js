import { request } from "./http";
import { ENDPOINTS } from "./endpoints";

/**
 * OPS-090 — admin article workspace over the EXISTING content platform.
 *
 * Every function maps 1:1 to a documented backend route (openapi-v1.yaml,
 * `content-admin` tag). Nothing here invents fields: the article form
 * vocabulary is exactly `CreateArticleDto`/`UpdateArticleDto` and the
 * lifecycle payloads are `ChangeArticleStatusDto`/`ScheduleArticleDto`.
 * The backend remains the ONLY decision maker for status transitions.
 *
 * Authorization truth: the backend guards the whole `content/admin` surface
 * with `@Roles(ADMIN)` — the repository defines NO `content.*` permission
 * codes, so there is nothing to send and nothing to assume here; a non-admin
 * simply receives the server's 403 and the pages render it truthfully.
 */

/** Build ONLY the contracted list filters (status/topic/language/search + sort/page/limit). */
export function buildAdminArticleListParams({
  status,
  topicId,
  language,
  search,
  sort,
  order,
  page = 1,
  limit = 20,
} = {}) {
  return {
    page,
    limit: Math.min(Math.max(limit, 1), 50), // service clamps limit to 50
    ...(status ? { status } : {}),
    ...(topicId ? { topic_id: topicId } : {}),
    ...(language ? { language } : {}),
    ...(search ? { search: String(search).slice(0, 64) } : {}),
    ...(sort ? { sort } : {}),
    ...(order ? { order } : {}),
  };
}

/** GET /content/admin/articles — {items,page,limit,total}, server-side filters. */
export function listAdminArticles(params = {}) {
  return request(ENDPOINTS.contentAdmin.articlesList, {
    query: buildAdminArticleListParams(params),
  });
}

/** GET /content/admin/articles/{id} — assembled article + links + sources. */
export function getAdminArticle(id) {
  return request(ENDPOINTS.contentAdmin.articleDetail, { params: { id } });
}

/** POST /content/admin/articles — create a DRAFT (CreateArticleDto). */
export function createAdminArticle(dto) {
  return request(ENDPOINTS.contentAdmin.articleCreate, { data: dto });
}

/** POST /content/admin/articles/{id} — update (UpdateArticleDto; body locked while live). */
export function updateAdminArticle(id, dto) {
  return request(ENDPOINTS.contentAdmin.articleUpdate, {
    params: { id },
    data: dto,
  });
}

/** POST …/{id}/status — server-enforced transition (ChangeArticleStatusDto). */
export function changeAdminArticleStatus(id, { to, note, safety_review }) {
  return request(ENDPOINTS.contentAdmin.articleStatus, {
    params: { id },
    data: {
      to,
      ...(note ? { note } : {}),
      ...(safety_review === true ? { safety_review: true } : {}),
    },
  });
}

/** POST …/{id}/schedule — queue publication time (ScheduleArticleDto). */
export function scheduleAdminArticle(id, { scheduled_at, safety_review }) {
  return request(ENDPOINTS.contentAdmin.articleSchedule, {
    params: { id },
    data: { scheduled_at, ...(safety_review === true ? { safety_review: true } : {}) },
  });
}

/** POST …/{id}/quality-gate — dry-run the publish gate (no state change). */
export function runAdminArticleQualityGate(id) {
  return request(ENDPOINTS.contentAdmin.articleQualityGate, { params: { id } });
}

/**
 * GET …/{id}/audit — OPS-090's only additive backend surface: the article's
 * existing AuditService rows (no new entity, no panel-side audit writes).
 */
export function getAdminArticleAudit(id) {
  return request(ENDPOINTS.contentAdmin.articleAudit, { params: { id } });
}

/** GET /content/admin/topics — the topic filter/picker options. */
export function listAdminTopics() {
  return request(ENDPOINTS.contentAdmin.topicsList);
}

/** GET /content/admin/tags — the tag picker options. */
export function listAdminTags() {
  return request(ENDPOINTS.contentAdmin.tagsList);
}

// ---------------------------------------------------------------------------
// OPS-091 — taxonomy admin over the EXISTING routes (no schema change, no
// parallel API). The backend exposes update ONLY for topics; tags, health
// goals and treatment stages are create+list by contract, and the panel must
// not pretend otherwise (no dead edit/delete affordances).
// ---------------------------------------------------------------------------

/** GET /content/admin/taxonomy/limits — rule budgets + supported facts. */
export function getAdminTaxonomyLimits() {
  return request(ENDPOINTS.contentAdmin.taxonomyLimits);
}

/** POST /content/admin/topics — {slug<=128, name<=120, description?, parent_id?}. */
export function createAdminTopic(dto) {
  return request(ENDPOINTS.contentAdmin.topicCreate, { data: dto });
}

/** POST /content/admin/topics/{id} — {name?, description?, parent_id?, enabled?} (slug is NOT updatable). */
export function updateAdminTopic(id, dto) {
  return request(ENDPOINTS.contentAdmin.topicUpdate, {
    params: { id },
    data: dto,
  });
}

/**
 * DELETE /content/admin/topics/{id} — the server REFUSES system topics and
 * topics still referenced by articles; the refusal body ({deleted:false,
 * reason}) is surfaced truthfully instead of being hidden.
 */
export function deleteAdminTopic(id) {
  return request(ENDPOINTS.contentAdmin.topicDelete, { params: { id } });
}

/** POST /content/admin/tags — {slug<=128, name<=120}. */
export function createAdminTag(dto) {
  return request(ENDPOINTS.contentAdmin.tagCreate, { data: dto });
}

/** GET /content/admin/health-goals. */
export function listAdminHealthGoals() {
  return request(ENDPOINTS.contentAdmin.healthGoalsList);
}

/** POST /content/admin/health-goals — {code UPPER_SNAKE <=48, name<=120, description?}. */
export function createAdminHealthGoal(dto) {
  return request(ENDPOINTS.contentAdmin.healthGoalCreate, { data: dto });
}

/** GET /content/admin/treatment-stages. */
export function listAdminTreatmentStages() {
  return request(ENDPOINTS.contentAdmin.treatmentStagesList);
}

/** POST /content/admin/treatment-stages — {code<=48, name<=120, sequence?}. */
export function createAdminTreatmentStage(dto) {
  return request(ENDPOINTS.contentAdmin.treatmentStageCreate, { data: dto });
}

// ---------------------------------------------------------------------------
// OPS-092 — segments / journeys / campaigns admin. The panel SERIALIZES the
// backend's audience DSL (op AND/OR/NOT tree over leaf {fact,value} nodes);
// it never evaluates, counts or validates eligibility client-side — the
// server's /audience-rules/validate, /estimate and activation gate are the
// only decision makers, and estimates are displayed verbatim, never recomputed.
// ---------------------------------------------------------------------------

/** GET /content/admin/segments?enabled_only&page&per_page (server pagination). */
export function listAdminSegments({ enabledOnly, page = 1, perPage = 20 } = {}) {
  return request(ENDPOINTS.contentAdmin.segmentsList, {
    query: {
      page,
      per_page: Math.min(Math.max(perPage, 1), 100),
      ...(enabledOnly === true ? { enabled_only: "true" } : {}),
    },
  });
}

/**
 * POST /content/admin/segments — upsert (UpsertSegmentDto). rule is sent
 * EXACTLY as serialized by the builder; the backend validates the DSL.
 */
export function upsertAdminSegment(dto) {
  return request(ENDPOINTS.contentAdmin.segmentUpsert, { data: dto });
}

/** GET /content/admin/segments/{id} — {segment, estimate, usage}. */
export function getAdminSegment(id) {
  return request(ENDPOINTS.contentAdmin.segmentDetail, { params: { id } });
}

/** POST /content/admin/segments/{id}/estimate — authoritative recount (throttled). */
export function estimateAdminSegment(id) {
  return request(ENDPOINTS.contentAdmin.segmentEstimate, { params: { id } });
}

/** DELETE /content/admin/segments/{id} — refused while referenced ({deleted:false,reason}). */
export function deleteAdminSegment(id) {
  return request(ENDPOINTS.contentAdmin.segmentDelete, { params: { id } });
}

/** GET /content/admin/journeys — newest ≤100 (server-capped list). */
export function listAdminJourneys() {
  return request(ENDPOINTS.contentAdmin.journeysList);
}

/** POST /content/admin/journeys — create DRAFT (CreateJourneyDto). */
export function createAdminJourney(dto) {
  return request(ENDPOINTS.contentAdmin.journeyCreate, { data: dto });
}

/** GET /content/admin/journeys/{id} — {journey, steps}. */
export function getAdminJourney(id) {
  return request(ENDPOINTS.contentAdmin.journeyDetail, { params: { id } });
}

/** POST /content/admin/journeys/{id}/steps — CreateJourneyStepDto. */
export function addAdminJourneyStep(id, dto) {
  return request(ENDPOINTS.contentAdmin.journeyStepAdd, {
    params: { id },
    data: dto,
  });
}

/** POST /content/admin/journeys/{id}/publish — server refuses with <1 step. */
export function publishAdminJourney(id) {
  return request(ENDPOINTS.contentAdmin.journeyPublish, { params: { id } });
}

/** GET /content/admin/campaigns?status&placement&page&per_page. */
export function listAdminCampaigns({ status, placement, page = 1, perPage = 20 } = {}) {
  return request(ENDPOINTS.contentAdmin.campaignsList, {
    query: {
      page,
      per_page: Math.min(Math.max(perPage, 1), 100),
      ...(status ? { status } : {}),
      ...(placement ? { placement } : {}),
    },
  });
}

/** POST /content/admin/campaigns — created as DRAFT (status refused by the server). */
export function createAdminCampaign(dto) {
  return request(ENDPOINTS.contentAdmin.campaignCreate, { data: dto });
}

/** GET /content/admin/campaigns/{id} — {campaign, audience, estimate, activation}. */
export function getAdminCampaign(id) {
  return request(ENDPOINTS.contentAdmin.campaignDetail, { params: { id } });
}

/** POST /content/admin/campaigns/{id} — UpdateCampaignDto. */
export function updateAdminCampaign(id, dto) {
  return request(ENDPOINTS.contentAdmin.campaignUpdate, {
    params: { id },
    data: dto,
  });
}

/** POST /content/admin/campaigns/{id}/schedule — ScheduleCampaignDto. */
export function scheduleAdminCampaign(id, dto) {
  return request(ENDPOINTS.contentAdmin.campaignSchedule, {
    params: { id },
    data: dto,
  });
}

/** POST /content/admin/campaigns/{id}/status — the ONLY path to ACTIVE (server gate). */
export function changeAdminCampaignStatus(id, { status, note }) {
  return request(ENDPOINTS.contentAdmin.campaignStatus, {
    params: { id },
    data: { status, ...(note ? { note } : {}) },
  });
}

/** GET /content/admin/campaigns/{id}/analytics — REAL telemetry, displayed as-is. */
export function getAdminCampaignAnalytics(id) {
  return request(ENDPOINTS.contentAdmin.campaignAnalytics, { params: { id } });
}

/** POST /content/admin/campaigns/activation/run — run the activation sweep now. */
export function runAdminCampaignActivation() {
  return request(ENDPOINTS.contentAdmin.campaignActivationRun, { data: {} });
}
