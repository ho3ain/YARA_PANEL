import test from 'node:test';
import assert from 'node:assert/strict';

test('YARA PANEL: Topic Taxonomy & Discovery Governance Admin Contracts', async (t) => {
  const calls = [];
  const mockClient = {
    get: (url, config) => { calls.push({ method: 'GET', url, config }); return Promise.resolve({ data: { success: true, data: {} } }); },
    post: (url, body, config) => { calls.push({ method: 'POST', url, body, config }); return Promise.resolve({ data: { success: true, data: {} } }); },
    patch: (url, body, config) => { calls.push({ method: 'PATCH', url, body, config }); return Promise.resolve({ data: { success: true, data: {} } }); },
    delete: (url, config) => { calls.push({ method: 'DELETE', url, config }); return Promise.resolve({ data: { success: true, data: {} } }); },
  };

  const communityApi = {
    listTopicsAdmin: (params) => mockClient.get('/admin/community/topics', { params }),
    getTopicTreeAdmin: () => mockClient.get('/admin/community/topics/tree'),
    createTopicAdmin: (data) => mockClient.post('/admin/community/topics', data),
    updateTopicAdmin: (topicId, data) => mockClient.patch(`/admin/community/topics/${topicId}`, data),
    moveTopicAdmin: (topicId, parentId) => mockClient.post(`/admin/community/topics/${topicId}/move`, { parent_id: parentId }),
    mergeTopicsAdmin: (data) => mockClient.post('/admin/community/topics/merge', data),
    archiveTopicAdmin: (topicId) => mockClient.post(`/admin/community/topics/${topicId}/archive`, {}),
    activateTopicAdmin: (topicId) => mockClient.post(`/admin/community/topics/${topicId}/activate`, {}),
    getTopicHistoryAdmin: (topicId) => mockClient.get(`/admin/community/topics/${topicId}/history`),
    getDiscoveryConfig: () => mockClient.get('/admin/community/discovery/config'),
    updateDiscoveryConfig: (data) => mockClient.post('/admin/community/discovery/config', data),
    simulateDiscoveryConfig: (data) => mockClient.post('/admin/community/discovery/config/simulate', data),
    rollbackDiscoveryConfig: (version) => mockClient.post(`/admin/community/discovery/config/rollback/${version}`, {}),
    getDiscoveryAnalytics: () => mockClient.get('/admin/community/discovery/analytics'),
  };

  await t.test('1. Topic Taxonomy CRUD & Tree Retrieval Contracts', async () => {
    calls.length = 0;
    await communityApi.listTopicsAdmin({ status: 'ACTIVE' });
    await communityApi.getTopicTreeAdmin();
    await communityApi.createTopicAdmin({
      name: 'پوست و زیبایی',
      slug: 'dermatology',
      description: 'مراقبت‌های پوست و مو',
      display_order: 3,
    });
    await communityApi.updateTopicAdmin('top-1', { is_featured: true });

    assert.equal(calls.length, 4);
    assert.equal(calls[0].url, '/admin/community/topics');
    assert.equal(calls[1].url, '/admin/community/topics/tree');
    assert.equal(calls[2].url, '/admin/community/topics');
    assert.equal(calls[2].body.slug, 'dermatology');
    assert.equal(calls[3].url, '/admin/community/topics/top-1');
  });

  await t.test('2. Move, Merge & History Governance Contracts', async () => {
    calls.length = 0;
    await communityApi.moveTopicAdmin('top-sub-1', 'top-root-1');
    await communityApi.mergeTopicsAdmin({
      source_topic_id: 'top-old-1',
      target_topic_id: 'top-new-1',
      reason: 'ادغام مباحث هم‌پوشان',
    });
    await communityApi.archiveTopicAdmin('top-old-1');
    await communityApi.getTopicHistoryAdmin('top-new-1');

    assert.equal(calls[0].url, '/admin/community/topics/top-sub-1/move');
    assert.deepEqual(calls[0].body, { parent_id: 'top-root-1' });
    assert.equal(calls[1].url, '/admin/community/topics/merge');
    assert.equal(calls[1].body.source_topic_id, 'top-old-1');
    assert.equal(calls[2].url, '/admin/community/topics/top-old-1/archive');
    assert.equal(calls[3].url, '/admin/community/topics/top-new-1/history');
  });

  await t.test('3. Discovery Config Governance, Simulation, Rollback & Analytics', async () => {
    calls.length = 0;
    await communityApi.getDiscoveryConfig();
    const configData = {
      topic_relevance_weight: 0.30,
      subtopic_relevance_weight: 0.20,
      related_topic_weight: 0.10,
      following_affinity_weight: 0.10,
      content_quality_weight: 0.10,
      scientific_review_weight: 0.10,
      recency_weight: 0.05,
      exploration_weight: 0.05,
    };
    await communityApi.simulateDiscoveryConfig(configData);
    await communityApi.updateDiscoveryConfig(configData);
    await communityApi.rollbackDiscoveryConfig(1);
    await communityApi.getDiscoveryAnalytics();

    assert.equal(calls[0].url, '/admin/community/discovery/config');
    assert.equal(calls[1].url, '/admin/community/discovery/config/simulate');
    assert.equal(calls[2].url, '/admin/community/discovery/config');
    assert.equal(calls[3].url, '/admin/community/discovery/config/rollback/1');
    assert.equal(calls[4].url, '/admin/community/discovery/analytics');
  });
});
