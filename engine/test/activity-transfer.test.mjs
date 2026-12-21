import test from 'node:test';
import assert from 'node:assert/strict';
import {readFileSync} from 'node:fs';
import {createDemo, demoAdapter} from '../dist/demo-transfer.mjs';
import {clone, canonical} from '../dist/transfer-core.mjs';
import {
  prepareTransfer,
  approveTransfer,
  executeTransfer,
} from '../dist/reusable-transfer.mjs';
import {
  runAcceptedNativeRehearsal,
  recoverNativeLevelCheck,
} from '../dist/native-level-verification.mjs';
import {
  verifySavedReadback,
  validateStagedSaveReview,
  saveRequestDigest,
} from '../dist/save-review.mjs';
import {buildCleanupReview} from '../dist/test-link-cleanup.mjs';
const source = JSON.parse(
  readFileSync(new URL('../dist/fixture.json', import.meta.url))
);
function harness() {
  const state = createDemo(source);
  state.server.activities = state.server.activities.slice(0, 1);
  state.server.activities[0].activitySections =
    state.server.activities[0].activitySections.slice(0, 1);
  state.server.activities[0].activitySections[0].tips = [];
  state.editor.saved = clone(state.server);
  state.editor.live.activities = clone(state.server.activities);
  state.editor.protection.bootstrap = clone(state.server);
  state.editor.protection.unmanagedActivities =
    state.editor.protection.unmanagedActivities.slice(0, 1);
  state.editor.protection.unmanagedActivities[0].activitySections =
    state.editor.protection.unmanagedActivities[0].activitySections.slice(0, 1);
  state.editor.protection.unmanagedActivities[0].activitySections[0].tips = [];
  let checkpoint;
  const store = new Map(),
    io = {
      ...demoAdapter(state, () => {}),
      checkpoint: async c => {
        checkpoint = c;
      },
      loadCheckpoint: async () => checkpoint,
      persist: async (k, v) => store.set(k, clone(v)),
      loadReceipt: async k => store.get(k),
    };
  return {state, io};
}
test('full missing activities and existing-section callout rehearse, restore, save once and preserve cleanup structure', async () => {
  const h = harness(),
    before = canonical(h.state.editor),
    job = await prepareTransfer(h.state.pkg, h.io);
  assert.equal(canonical(h.state.editor), before);
  assert.equal(job.review.activityAdditions.length, 2);
  // The first section also holds the callouts of the untitled slides merged into it.
  assert.equal(job.review.calloutAdditions.length, 2);
  assert.equal(job.review.sectionAdditions.length, 4);
  await assert.rejects(executeTransfer(job, h.io), /approval/);
  const receipt = await executeTransfer(await approveTransfer(job), h.io);
  assert.equal(
    receipt.status,
    'saved-and-verified',
    JSON.stringify(receipt.verification)
  );
  assert.equal(h.state.sendCount, 1);
  await executeTransfer(await approveTransfer(job), h.io);
  assert.equal(h.state.sendCount, 1);
  const cleanup = await buildCleanupReview(receipt, await h.io.readSaved());
  assert.equal(cleanup.expectedSaved.activities.length, 3);
  assert.equal(
    cleanup.expectedSaved.activities[0].activitySections[0].tips.length,
    2
  );
});
test('activity and callout review is stable across fresh generated editor keys', async () => {
  const h = harness(),
    a = await prepareTransfer(h.state.pkg, h.io),
    b = await prepareTransfer(h.state.pkg, h.io);
  assert.equal(
    await saveRequestDigest(a.review),
    await saveRequestDigest(b.review)
  );
});
test('new activity identity and callout corruption fail saved verification', async () => {
  const h = harness(),
    job = await prepareTransfer(h.state.pkg, h.io),
    r = await executeTransfer(await approveTransfer(job), h.io);
  assert.equal(r.status, 'saved-and-verified');
  for (const mutate of [
    s => delete s.activities[1].id,
    s => (s.activities[1].id = s.activities[0].id),
    s => (s.activities[2].id = s.activities[1].id),
    s => (s.activities[1].unknown = true),
    s => (s.activities[1].name = 'Outside'),
    s => (s.activities[0].activitySections[0].tips[0].markdown = 'Outside'),
    s => (s.activities[0].activitySections[0].tips[0].extra = true),
  ]) {
    const saved = clone(r.readback);
    mutate(saved);
    assert.equal((await verifySavedReadback(job.review, saved)).passed, false);
  }
});
test('restaging rejects extra activity settings and changed appended callouts', async () => {
  const h = harness(),
    job = await prepareTransfer(h.state.pkg, h.io),
    r = await runAcceptedNativeRehearsal(h.io.bridge, h.state.pkg, {
      leaveStaged: true,
    });
  assert.equal(r.status, 'staged-unsaved', r.error);
  await validateStagedSaveReview(job.review, r.stagedCapture);
  for (const mutate of [
    c => (c.live.activities[1].extra = true),
    c => (c.live.activities[1].id = 44),
    c =>
      (c.live.activities[0].activitySections[0].tips[0].markdown = 'Outside'),
  ]) {
    const c = clone(r.stagedCapture);
    mutate(c);
    await assert.rejects(validateStagedSaveReview(job.review, c));
  }
});
test('recovery refuses outside edits and resumes lost activity or callout removal acknowledgements', async () => {
  for (const action of ['remove-created-activity', 'remove-created-callout']) {
    const h = harness(),
      before = canonical(h.state.editor),
      r = await runAcceptedNativeRehearsal(h.io.bridge, h.state.pkg, {
        leaveStaged: true,
      });
    assert.equal(r.status, 'staged-unsaved', r.error);
    const owned = clone(h.state.editor);
    h.state.editor.live.activities[1].name = 'Outside';
    const outside = canonical(h.state.editor);
    await assert.rejects(recoverNativeLevelCheck(h.io.bridge, r), /Outside/);
    assert.equal(canonical(h.state.editor), outside);
    h.state.editor = owned;
    let lost = false;
    await assert.rejects(
      recoverNativeLevelCheck(async q => {
        const answer = await h.io.bridge(q);
        if (q.action === action && !lost) {
          lost = true;
          throw Error('Lost acknowledgement');
        }
        return answer;
      }, r),
      /Lost/
    );
    await recoverNativeLevelCheck(h.io.bridge, r);
    assert.equal(canonical(h.state.editor), before);
  }
});
test('interruption partway through new activity content restores all owned changes', async () => {
  const h = harness(),
    before = canonical(h.state.editor),
    bridge = h.io.bridge;
  h.io.bridge = async q => {
    if (
      q.action === 'set-scalar' &&
      q.operation.path[1] === 1 &&
      q.operation.path.at(-1) === 'body'
    ) {
      throw Error('Injected interruption');
    }
    return bridge(q);
  };
  await assert.rejects(prepareTransfer(h.state.pkg, h.io), /interruption/);
  assert.equal(canonical(h.state.editor), before);
  assert.equal(h.state.sendCount, 0);
});

test('blank persisted fields and null tips retain their original representation outside reviewed edits', async () => {
  const h = harness();
  h.state.server.activities[0].activitySections[0].tips = null;
  h.state.editor.saved = clone(h.state.server);
  h.state.editor.protection.bootstrap = clone(h.state.server);
  const job = await prepareTransfer(h.state.pkg, h.io),
    receipt = await executeTransfer(await approveTransfer(job), h.io);
  assert.equal(
    receipt.status,
    'saved-and-verified',
    JSON.stringify(receipt.verification)
  );
});
