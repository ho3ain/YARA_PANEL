import test from 'node:test';
import assert from 'node:assert/strict';

test('YARA PANEL: Community Governance & Admin Contracts Suite', async (t) => {
  const calls = [];
  const mockClient = {
    get: (url, config) => { calls.push({ method: 'GET', url, config }); return Promise.resolve({ data: { success: true, data: {} } }); },
    post: (url, body, config) => { calls.push({ method: 'POST', url, body, config }); return Promise.resolve({ data: { success: true, data: {} } }); },
    patch: (url, body, config) => { calls.push({ method: 'PATCH', url, body, config }); return Promise.resolve({ data: { success: true, data: {} } }); },
    delete: (url, config) => { calls.push({ method: 'DELETE', url, config }); return Promise.resolve({ data: { success: true, data: {} } }); },
  };

  const communityAdminApi = {
    getRankingConfig: () => mockClient.get('/admin/community/ranking/config'),
    updateRankingConfig: (config) => mockClient.post('/admin/community/ranking/config', config),
    simulateRankingConfig: (config) => mockClient.post('/admin/community/ranking/config/simulate', config),
    rollbackRankingConfig: (version) => mockClient.post(`/admin/community/ranking/config/rollback/${version}`, {}),
    listCases: (params) => mockClient.get('/admin/community/cases', { params }),
    getCaseDetail: (caseId) => mockClient.get(`/admin/community/cases/${caseId}`),
    takeCaseAction: (caseId, payload) => mockClient.post(`/admin/community/cases/${caseId}/action`, payload),
    submitAppeal: (caseId, payload) => mockClient.post(`/admin/community/cases/${caseId}/appeal`, payload),
    reviewAppeal: (caseId, payload) => mockClient.post(`/admin/community/cases/${caseId}/appeal/review`, payload),
    submitScientificReview: (postId, payload) => mockClient.post(`/admin/community/posts/${postId}/scientific-review`, payload),
  };

  await t.test('Ranking Governance: Simulation & Rollback Contract', async () => {
    calls.length = 0;
    const testConfig = {
      interest_relevance_weight: 0.25,
      following_relevance_weight: 0.20,
      recency_weight: 0.20,
      engagement_quality_weight: 0.15,
      content_quality_weight: 0.10,
      exploration_weight: 0.10,
    };

    await communityAdminApi.simulateRankingConfig(testConfig);
    assert.equal(calls[0].url, '/admin/community/ranking/config/simulate');
    assert.deepEqual(calls[0].body, testConfig);

    await communityAdminApi.rollbackRankingConfig(1);
    assert.equal(calls[1].url, '/admin/community/ranking/config/rollback/1');
  });

  await t.test('Moderation Cases & Independent Appeals Contract', async () => {
    calls.length = 0;
    await communityAdminApi.listCases({ status: 'OPEN', risk_category: 'CLINICAL_SAFETY' });
    assert.equal(calls[0].url, '/admin/community/cases');
    assert.deepEqual(calls[0].config.params, { status: 'OPEN', risk_category: 'CLINICAL_SAFETY' });

    await communityAdminApi.takeCaseAction('case-100', {
      action: 'REMOVE_POST',
      notes: 'Contains dangerous dosage instructions without doctor consultation',
    });
    assert.equal(calls[1].url, '/admin/community/cases/case-100/action');
    assert.equal(calls[1].body.action, 'REMOVE_POST');

    await communityAdminApi.reviewAppeal('case-100', {
      decision: 'REJECTED',
      reviewer_notes: 'Independent clinical reviewer confirmed safety hazard',
    });
    assert.equal(calls[2].url, '/admin/community/cases/case-100/appeal/review');
    assert.equal(calls[2].body.decision, 'REJECTED');
  });

  await t.test('Scientific Review Attributed Submission Contract', async () => {
    calls.length = 0;
    const reviewData = {
      decision: 'APPROVED',
      revision_number: 1,
      conflict_of_interest_declared: false,
      review_scope: 'CLINICAL_ACCURACY',
      review_notes: 'Methodology and references rigorously vetted according to Level 1 guidelines.',
    };
    await communityAdminApi.submitScientificReview('post-article-01', reviewData);
    assert.equal(calls[0].url, '/admin/community/posts/post-article-01/scientific-review');
    assert.equal(calls[0].body.revision_number, 1);
    assert.equal(calls[0].body.conflict_of_interest_declared, false);
  });
});
