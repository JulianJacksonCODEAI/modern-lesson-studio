// Fill and stop (tester feedback, 2026-12-04): put the prepared changes in the open Level Builder editor and stop,
// so the author compares them there and saves with Level Builder's own Save and Keep Editing button, or puts the
// editor back. Lesson Studio's own save (runApprovedSave, transport native-editor) stages the same way and then
// clicks that button; here the author clicks it instead, and Lesson Studio only reads the saved lesson back.
// Nothing in this file sends a save.
import {clone} from './dist/transfer-core.mjs';
import {
  validateSaveReview,
  validateStagedSaveReview,
  verifySavedReadback,
} from './dist/save-review.mjs';
import {assertCleanSavedBaseline} from './dist/reusable-transfer.mjs';
import {
  runAcceptedNativeRehearsal,
  recoverNativeLevelCheck,
} from './dist/native-level-verification.mjs';

// The same checks runApprovedSave makes before staging: the review is current, the saved lesson hasn't changed
// since it was prepared, its levels aren't used elsewhere in the unit, and the editor has no unsaved edits.
export async function fillEditor(job, io) {
  const {review} = job;
  await validateSaveReview(review);
  const fresh = await io.readSaved();
  await validateSaveReview(review, {freshSaved: fresh.lesson});
  const usage = await io.checkUsage(review);
  if (usage.passed !== true) {
    throw Error(
      'These levels are already used in this unit: ' +
        usage.conflicts.map(c => c.name).join(', ') +
        '. Nothing was put in the editor.'
    );
  }
  const editor = await io.bridge({action: 'read'});
  assertCleanSavedBaseline(editor, fresh.lesson);
  await io.checkpoint({
    status: 'before-staging',
    review,
    initialCapture: clone(editor),
  });
  const staged = await runAcceptedNativeRehearsal(io.bridge, job.pkg, {
    leaveStaged: true,
    onProgress: io.onProgress,
    onCheckpoint: point => io.checkpoint({status: 'staging', stage: point}),
  });
  // The checkpoint keeps the staged run, so the editor can be put back later (needsRecovery follows it).
  await io.checkpoint({status: staged.status, review, stage: staged});
  if (staged.status !== 'staged-unsaved' || !staged.checksPassed) {
    throw Error(
      (staged.error || 'The changes could not be put in the editor.') +
        (staged.restored ? ' The editor was put back as it was.' : '')
    );
  }
  await validateStagedSaveReview(review, await io.bridge({action: 'read'}));
  return {
    status: 'filled-unsaved',
    reviewId: review.id,
    filledAt: new Date().toISOString(),
  };
}

// Readback only. "not-saved-yet" while the saved lesson is still the one the review started from.
export async function checkUserSave(job, io) {
  const fresh = await io.readSaved(),
    verification = await verifySavedReadback(job.review, fresh.lesson);
  if (verification.baselineUnchanged) {
    return {status: 'not-saved-yet', verification};
  }
  return {
    kind: 'user-save-check',
    attempted: true,
    savedBy: 'author',
    status: verification.passed ? 'saved-and-verified' : 'user-save-differs',
    verification,
    readback: fresh.lesson,
    checkedAt: new Date().toISOString(),
  };
}

// Puts the editor back as it was before the fill, only while nothing has been saved since the review.
export async function putEditorBack(job, stage, io) {
  if (!stage?.leftStaged) {
    throw Error('Lesson Studio has no record of filling the editor.');
  }
  const fresh = await io.readSaved();
  try {
    await validateSaveReview(job.review, {
      freshSaved: fresh.lesson,
      checkExpiry: false,
    });
  } catch {
    throw Error(
      'Level Builder already saved a change to this lesson, so the editor was not put back. Use Check my save.'
    );
  }
  await recoverNativeLevelCheck(io.bridge, stage);
}
