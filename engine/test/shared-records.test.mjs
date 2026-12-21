import test from 'node:test';
import assert from 'node:assert/strict';
import {createDemo, demoAdapter} from '../dist/demo-transfer.mjs';
import {
  prepareSharedReview,
  executeSharedReview,
  bindSharedRecords,
  sharedMatches,
} from '../dist/shared-records.mjs';
import {
  prepareTransfer,
  approveTransfer,
  executeTransfer,
} from '../dist/reusable-transfer.mjs';
import {verifySavedReadback} from '../dist/save-review.mjs';
import {canonical} from '../dist/transfer-core.mjs';
const clone = structuredClone;
function harness() {
  const state = createDemo({
    title: 'Shared records',
    objectives: ['Explain'],
    resources: [],
    slides: [
      {id: 'a', number: 1, notes: 'Activity (5 minutes)'},
      {id: 's', number: 2, notes: 'Discuss evidence'},
    ],
  });
  state.pkg.lesson = clone(state.pkg.lesson);
  state.pkg.lesson.resources.push({
    key: 'source-guide',
    name: 'Evidence guide',
    type: 'Handout',
    audience: 'Student',
    url: 'https://example.org/guide',
  });
  state.pkg.lesson.frontMatter.teacherOverview = 'Read [r source-guide].';
  state.pkg.lesson.frontMatter.vocabulary.push({
    word: 'Evidence',
    definition: 'Observations supporting a claim.',
  });
  state.pkg.baseline = clone(state.pkg.lesson);
  const catalog = {resources: [], vocabularies: []},
    attempts = new Map();
  let sends = 0,
    hide = false,
    failPersist = false,
    lose = false;
  const shared = {
    context: async () => ({
      destination: state.destination,
      courseVersionId: 77,
      saved: clone(state.server),
    }),
    search: async kind => (hide ? [] : clone(catalog[kind])),
    load: async k => clone(attempts.get(k)),
    persist: async (k, v) => {
      if (failPersist) {
        throw Error('Storage unavailable');
      }
      attempts.set(k, clone(v));
    },
    create: async (review, item) => {
      sends++;
      const record = {
        id: 800 + sends,
        key: item.kind + '-' + sends,
        markdownKey: item.kind + '-' + sends + '/course/version',
        ...clone(item.intent),
        ...(item.kind === 'resources' ? {isRollup: false} : {}),
      };
      catalog[item.kind].push(record);
      if (lose) {
        throw Error('Reply lost');
      }
      return {outcome: 'response-received', record: clone(record)};
    },
  };
  return {
    state,
    catalog,
    attempts,
    shared,
    get sends() {
      return sends;
    },
    set hide(v) {
      hide = v;
    },
    set failPersist(v) {
      failPersist = v;
    },
    set lose(v) {
      lose = v;
    },
  };
}
test('shared creation persists attempts, independently verifies records, and never saves the lesson', async () => {
  const h = harness(),
    before = canonical(h.state.server),
    review = await prepareSharedReview(h.state.pkg, h.shared);
  assert.deepEqual(
    review.items.map(i => i.action),
    ['create', 'create']
  );
  const receipt = await executeSharedReview(
    review,
    {approved: true, reviewId: review.id},
    h.shared
  );
  assert.equal(receipt.status, 'shared-records-verified');
  assert.equal(receipt.lessonSaved, false);
  assert.equal(h.sends, 2);
  assert.equal(canonical(h.state.server), before);
  await executeSharedReview(
    review,
    {approved: true, reviewId: review.id},
    h.shared
  );
  assert.equal(h.sends, 2);
});
test('uncertain creation is read back without resend across reviews, including after lost response', async () => {
  const h = harness();
  h.lose = true;
  const review = await prepareSharedReview(h.state.pkg, h.shared),
    receipt = await executeSharedReview(
      review,
      {approved: true, reviewId: review.id},
      h.shared
    );
  assert.equal(receipt.status, 'shared-records-verified');
  assert.equal(h.sends, 2);
  h.hide = true;
  const unknown = await executeSharedReview(
    review,
    {approved: true, reviewId: review.id},
    h.shared
  );
  assert.equal(unknown.status, 'creation-not-confirmed');
  const newReview = await prepareSharedReview(h.state.pkg, h.shared);
  await executeSharedReview(
    newReview,
    {approved: true, reviewId: newReview.id},
    h.shared
  );
  assert.equal(h.sends, 2);
  h.hide = false;
  assert.equal(
    (
      await executeSharedReview(
        newReview,
        {approved: true, reviewId: newReview.id},
        h.shared
      )
    ).status,
    'shared-records-verified'
  );
  assert.equal(h.sends, 2);
});
test('storage failure, stale baseline and tampered approval stop before creation', async () => {
  for (const failure of ['storage', 'baseline', 'approval']) {
    const h = harness(),
      review = await prepareSharedReview(h.state.pkg, h.shared);
    if (failure === 'storage') {
      h.failPersist = true;
    }
    if (failure === 'baseline') {
      h.state.server.overview = 'Outside edit';
    }
    await assert.rejects(
      executeSharedReview(
        review,
        {
          approved: true,
          reviewId: failure === 'approval' ? 'wrong' : review.id,
        },
        h.shared
      )
    );
    assert.equal(h.sends, 0);
  }
});
test('existing exact records are reused with metadata retained; changed or incomplete catalogs are refused', async () => {
  const h = harness(),
    first = await prepareSharedReview(h.state.pkg, h.shared);
  await executeSharedReview(
    first,
    {approved: true, reviewId: first.id},
    h.shared
  );
  const review = await prepareSharedReview(h.state.pkg, h.shared);
  assert.deepEqual(
    review.items.map(i => i.action),
    ['reuse', 'reuse']
  );
  await executeSharedReview(
    review,
    {approved: true, reviewId: review.id},
    h.shared
  );
  assert.equal(h.sends, 2);
  h.catalog.resources[0].includeInPdf = true;
  await assert.rejects(
    executeSharedReview(
      review,
      {approved: true, reviewId: review.id},
      h.shared
    ),
    /changed/
  );
  assert.throws(
    () =>
      sharedMatches(
        'resources',
        review.items[0].intent,
        Array(40).fill(h.catalog.resources[0])
      ),
    /incomplete/
  );
  assert.throws(
    () =>
      sharedMatches('resources', review.items[0].intent, [
        h.catalog.resources[0],
        h.catalog.resources[0],
      ]),
    /Multiple/
  );
});
test('verified shared records associate through restored rehearsal and one independently verified lesson save', async () => {
  const h = harness(),
    original = canonical(h.state.editor),
    review = await prepareSharedReview(h.state.pkg, h.shared),
    sharedReceipt = await executeSharedReview(
      review,
      {approved: true, reviewId: review.id},
      h.shared
    ),
    pkg = await bindSharedRecords(h.state.pkg, sharedReceipt);
  assert.equal(pkg.schemaVersion, 4);
  h.state.sharedRecords = clone(h.catalog);
  const receipts = new Map();
  let checkpoint;
  const io = {
    ...demoAdapter(h.state, () => {}),
    checkpoint: async c => (checkpoint = clone(c)),
    loadCheckpoint: async () => checkpoint,
    persist: async (k, v) => receipts.set(k, clone(v)),
    loadReceipt: async k => receipts.get(k),
  };
  const job = await prepareTransfer(pkg, io);
  assert.equal(canonical(h.state.editor), original);
  assert.equal(job.review.sharedAdditions.length, 2);
  const receipt = await executeTransfer(await approveTransfer(job), io);
  assert.equal(receipt.status, 'saved-and-verified');
  assert.equal(h.state.server.resources[0].id, h.catalog.resources[0].id);
  assert.equal(h.state.server.vocabularies[0].id, h.catalog.vocabularies[0].id);
  assert.match(h.state.server.overview, /resources-1\/course\/version/);
  await executeTransfer(await approveTransfer(job), io);
  assert.equal(h.state.sendCount, 1);
  for (const mutate of [
    s => (s.resources[0].id = 999),
    s => (s.resources[0].audience = 'Teacher'),
    s => (s.vocabularies[0].definition = 'Changed'),
    s => (s.vocabularies[0].commonSenseMedia = true),
  ]) {
    const bad = clone(receipt.readback);
    mutate(bad);
    assert.equal((await verifySavedReadback(job.review, bad)).passed, false);
  }
});

test('read-only rechecks cannot create unattempted records and altered receipts cannot bind a package', async () => {
  const h = harness(),
    review = await prepareSharedReview(h.state.pkg, h.shared),
    approval = {approved: true, reviewId: review.id};
  assert.equal(
    (await executeSharedReview(review, approval, h.shared, {readOnly: true}))
      .status,
    'creation-not-confirmed'
  );
  assert.equal(h.sends, 0);
  const receipt = await executeSharedReview(review, approval, h.shared);
  for (const mutate of [
    r => r.items.pop(),
    r => (r.items[0].record.name = 'Other resource'),
    r => (r.items[1] = clone(r.items[0])),
  ]) {
    const bad = clone(receipt);
    mutate(bad);
    await assert.rejects(bindSharedRecords(h.state.pkg, bad));
  }
});
test('newly created shared metadata must match every reviewed default', async () => {
  const h = harness(),
    create = h.shared.create;
  h.shared.create = async (...args) => {
    const response = await create(...args);
    h.catalog.resources[0].includeInPdf = true;
    return response;
  };
  const review = await prepareSharedReview(h.state.pkg, h.shared);
  await assert.rejects(
    executeSharedReview(
      review,
      {approved: true, reviewId: review.id},
      h.shared
    ),
    /settings differ/
  );
  assert.equal(h.sends, 1);
});

test('searches use only the words Level Builder full-text search can match', async () => {
  const {sharedSearchQuery} = await import('../dist/shared-records.mjs');
  const r = name => sharedSearchQuery('resources', {name});
  assert.equal(r('Tracking What Changes - Slides'), 'Tracking Changes Slides');
  assert.equal(
    r('The Lesson 7 Activity Guide Part 2'),
    'Lesson Activity Guide Part'
  );
  assert.equal(r("AI's Role in Society"), 'Role Society');
  assert.equal(
    sharedSearchQuery('vocabularies', {word: 'variable'}),
    'variable'
  );
  // Nothing indexable: keep the name as it was.
  assert.equal(r('AI 2 Go'), 'AI 2 Go');
});
