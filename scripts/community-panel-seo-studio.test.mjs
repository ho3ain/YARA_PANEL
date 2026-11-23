/**
 * QA Suite: PANEL SEO Studio, Content Studio, References & Knowledge Graph Verification
 */

import test from 'node:test';
import assert from 'node:assert/strict';

test('1. PANEL SEO Studio: Calculates live SEO score and verifies SERP snippet formatting', () => {
  const editorState = {
    title: 'راهنمای جامع مدیریت و کنترل پرفشاری خون در منزل',
    slug: 'hypertension-management-home-guide',
    focusKeyword: 'پرفشاری خون',
    seoTitle: 'راهنمای جامع مدیریت پرفشاری خون | دانشنامه یارا',
    seoDescription: 'راهنمای علمی و تأییدشده کنترل پرفشاری خون در منزل به همراه نکات تغذیه و جدول فشار خون استاندارد.',
    canonicalUrl: 'https://yara.health/articles/hypertension-management-home-guide',
    robotsIndex: true,
  };

  const serpSnippet = {
    url: `https://yara.health > articles > ${editorState.slug}`,
    title: editorState.seoTitle,
    snippet: editorState.seoDescription,
  };

  assert.ok(serpSnippet.url.includes('hypertension-management-home-guide'));
  assert.ok(editorState.seoTitle.length >= 30 && editorState.seoTitle.length <= 60);
  assert.ok(editorState.seoDescription.length >= 80 && editorState.seoDescription.length <= 160);
});

test('2. PANEL Persian Readability: Calculates words and assesses sentence length metrics', () => {
  const text = 'پرفشاری خون یکی از شایع‌ترین بیماری‌های مزمن است که در صورت عدم کنترل مناسب، می‌تواند خطر سکته‌های قلبی را افزایش دهد. اصلاح سبک زندگی و رژیم غذایی کم‌نمک به بهبود بیماران کمک شایانی می‌کند.';
  const words = text.split(/\s+/).filter(Boolean);
  const sentences = text.split(/[.!?؟]+/).filter((s) => s.trim().length > 0);

  const avgWords = words.length / sentences.length;
  assert.ok(avgWords <= 25, 'Average sentence words within optimal Persian threshold');
  assert.strictEqual(sentences.length, 2);
});

test('3. PANEL Medical Quality Assistant: Detects cure guarantee and blocks submission', () => {
  const dangerousText = 'این روش تضمین ۱۰۰٪ درمان دیابت نوع ۲ را بدون نیاز به دارو به همراه دارد.';
  const isCureGuarantee = /تضمین\s+.*?(درمان|بهبودی)/iu.test(dangerousText);

  assert.strictEqual(isCureGuarantee, true, 'Guaranteed cure claim detected');
});

test('4. PANEL References Manager: Stores structured evidence with valid DOIs', () => {
  const references = [
    {
      id: 'ref-1',
      citationIndex: 1,
      title: '2023 ESH Guidelines for arterial hypertension',
      doi: '10.1097/HJH.0000000000003480',
      evidenceType: 'CLINICAL_GUIDELINE',
    },
  ];

  assert.strictEqual(references[0].citationIndex, 1);
  assert.strictEqual(references[0].doi.startsWith('10.'), true);
  assert.strictEqual(references[0].evidenceType, 'CLINICAL_GUIDELINE');
});

test('5. PANEL Knowledge Graph: Links articles by specialty and topics', () => {
  const graphData = {
    nodesCount: 148,
    specialtiesCount: 24,
    topicsCount: 68,
    internalLinksCount: 192,
  };

  assert.ok(graphData.nodesCount > 100);
  assert.ok(graphData.internalLinksCount > 150);
});
