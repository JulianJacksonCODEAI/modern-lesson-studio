import test from 'node:test';
import assert from 'node:assert/strict';
import {readFileSync} from 'node:fs';
import {createDemo, demoAdapter} from '../dist/demo-transfer.mjs';
import {
  prepareTransfer,
  approveTransfer,
  executeTransfer,
} from '../dist/reusable-transfer.mjs';
import {clone, canonical} from '../dist/transfer-core.mjs';
import {fillEditor, checkUserSave, putEditorBack} from '../fill-and-stop.mjs';
const source = JSON.parse(
  readFileSync(new URL('../dist/fixture.json', import.meta.url))
);
function harness() {
  const state = createDemo(source);
  state.pkg.lesson.frontMatter.preparation = 'Prepare a follow-up discussion.';
  state.pkg.lesson.sections.push({
    id: 'new-0',
    activityId: state.pkg.lesson.activities[0].id,
    title: 'Reflection',
    body: 'Explain your evidence.',
    duration: 4,
    remarks: true,
    callouts: [],
    progression: null,
  });
  state.pkg.baseline = clone(state.pkg.lesson);
  const points = [];
  const io = {
    ...demoAdapter(state, () => {}),
    checkpoint: async p => {
      points.push(clone(p));
    },
    persist: async () => {},
    loadReceipt: async () => undefined,
  };
  return {state, io, points, last: () => points.at(-1)};
}
// What Level Builder holds after a save of exactly the reviewed changes, from a twin run of Lesson Studio's own save.
async function savedTwin() {
  const twin = harness(),
    job = await prepareTransfer(twin.state.pkg, twin.io);
  await executeTransfer(await approveTransfer(job), twin.io);
  return twin.state.server;
}

test('fill leaves the reviewed changes in the editor and sends no save', async () => {
  const h = harness(),
    before = canonical(h.state.editor),
    job = await prepareTransfer(h.state.pkg, h.io),
    filled = await fillEditor(job, h.io);
  assert.equal(filled.status, 'filled-unsaved');
  assert.equal(filled.reviewId, job.review.id);
  assert.equal(h.state.sendCount, 0);
  assert.notEqual(canonical(h.state.editor), before);
  assert.equal(h.last().stage.leftStaged, true);
  // Left staged on purpose: the session clears needsRecovery after a fill.
  assert.equal(h.last().stage.restored, false);
});

test('fill refuses an editor with unsaved edits and levels used elsewhere', async () => {
  const h = harness(),
    job = await prepareTransfer(h.state.pkg, h.io);
  h.state.editor.live.activities[0].name = 'Typed by hand';
  await assert.rejects(fillEditor(job, h.io));
  const u = harness(),
    used = await prepareTransfer(u.state.pkg, u.io);
  u.io.checkUsage = async () => ({passed: false, conflicts: [{name: 'L1'}]});
  await assert.rejects(fillEditor(used, u.io), /already used.*L1/);
  assert.equal(u.state.sendCount, 0);
});

test('check my save waits for a save, then verifies it', async () => {
  const h = harness(),
    job = await prepareTransfer(h.state.pkg, h.io);
  await fillEditor(job, h.io);
  assert.equal((await checkUserSave(job, h.io)).status, 'not-saved-yet');
  h.state.server = await savedTwin();
  const checked = await checkUserSave(job, h.io);
  assert.equal(checked.status, 'saved-and-verified');
  assert.equal(checked.attempted, true);
  assert.equal(checked.savedBy, 'author');
});

test('check my save flags a save that differs from the review', async () => {
  const h = harness(),
    job = await prepareTransfer(h.state.pkg, h.io);
  await fillEditor(job, h.io);
  h.state.server = await savedTwin();
  h.state.server.activities[0].activitySections.at(-1).description =
    'Changed before saving';
  const checked = await checkUserSave(job, h.io);
  assert.equal(checked.status, 'user-save-differs');
  assert.equal(checked.verification.passed, false);
});

test('put back restores the editor, and refuses once Level Builder saved', async () => {
  const h = harness(),
    before = canonical(h.state.editor),
    job = await prepareTransfer(h.state.pkg, h.io);
  await fillEditor(job, h.io);
  await putEditorBack(job, h.last().stage, h.io);
  assert.equal(canonical(h.state.editor), before);
  await assert.rejects(putEditorBack(job, undefined, h.io), /no record/);

  const s = harness(),
    saved = await prepareTransfer(s.state.pkg, s.io);
  await fillEditor(saved, s.io);
  s.state.server = await savedTwin();
  await assert.rejects(
    putEditorBack(saved, s.last().stage, s.io),
    /already saved/
  );
});
