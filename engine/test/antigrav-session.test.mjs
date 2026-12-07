import test from 'node:test';
import assert from 'node:assert/strict';
import {readFileSync} from 'node:fs';
import {
  destinationFromTab,
  editorUrlFromInput,
  lessonPageFromInput,
  reviewPackageFor,
} from '../session.mjs';
import {
  sharedCandidates,
  withoutCandidates,
  sameIntent,
  keepSavedObjectives,
  keepSavedFrontMatter,
  noteCrowdedSearches,
  normalizeObjective,
} from '../shared-choices.mjs';
import {assertWritableLesson} from '../dist/destination.mjs';
import {generate} from '../dist/core.mjs';
import {packageProblems} from '../dist/transfer-core.mjs';
import {sharedIntent} from '../dist/shared-records.mjs';

const source = JSON.parse(
  readFileSync(new URL('../dist/fixture.json', import.meta.url))
);
const dest = {
  id: 8898985,
  url: 'https://levelbuilder-studio.code.org/lessons/8898985/edit',
};

test('any lesson editor tab is a destination; other pages are not', () => {
  assert.deepEqual(
    destinationFromTab({
      url: 'https://levelbuilder-studio.code.org/lessons/123/edit#x',
    }),
    {id: 123, url: 'https://levelbuilder-studio.code.org/lessons/123/edit'}
  );
  for (const url of [
    'https://levelbuilder-studio.code.org/s/csp-unit1-dev-27-28/lessons/16/edit',
    'https://levelbuilder-studio.code.org/courses/csp-dev-2027/units/1/lessons/16',
    'https://levelbuilder-studio.code.org/lessons/123/edit?x=1',
    'https://docs.google.com/presentation/d/x/edit',
    undefined,
  ]) {
    assert.equal(destinationFromTab({url}), null, String(url));
  }
});

test('pasted lesson links and IDs become the canonical editor URL', () => {
  for (const input of [
    'https://levelbuilder-studio.code.org/lessons/42/edit',
    'levelbuilder-studio.code.org/lessons/42',
    '  42 ',
  ]) {
    assert.equal(
      editorUrlFromInput(input),
      'https://levelbuilder-studio.code.org/lessons/42/edit'
    );
  }
  for (const input of [
    'https://levelbuilder-studio.code.org/s/x/lessons/3/edit',
    'abc',
    '',
  ]) {
    assert.equal(editorUrlFromInput(input), null);
  }
});

test('saving needs the user to confirm the lesson is theirs; lesson 10 is flagged', () => {
  assert.throws(
    () =>
      assertWritableLesson(
        {id: 123, url: 'https://levelbuilder-studio.code.org/lessons/123/edit'},
        false
      ),
    /Confirm that this is your lesson/
  );
  assert.equal(
    assertWritableLesson(
      {id: 123, url: 'https://levelbuilder-studio.code.org/lessons/123/edit'},
      true
    ).protected,
    false
  );
  assert.equal(
    assertWritableLesson(
      {
        id: 8898984,
        url: 'https://levelbuilder-studio.code.org/lessons/8898984/edit',
      },
      true
    ).protected,
    true
  );
  assert.throws(
    () =>
      assertWritableLesson(
        {id: 1, url: 'https://example.org/lessons/1/edit'},
        true
      ),
    /editor page/
  );
});

test('an imported draft becomes an engine-valid review package', () => {
  const pkg = reviewPackageFor(source, generate(source), dest);
  assert.deepEqual(packageProblems(pkg), []);
});

test('skipped resources and vocabulary leave the draft and baseline together, so the package stays valid', () => {
  const lesson = generate(source);
  lesson.resources = [
    {
      key: 'import-0',
      name: 'AI Lab',
      type: 'Slides',
      audience: 'Student',
      url: 'https://docs.google.com/presentation/d/a/edit',
    },
    {
      key: 'import-1',
      name: 'AI Lab Activity Guide',
      type: 'Activity Guide',
      audience: 'Student',
      url: 'https://docs.google.com/document/d/b/edit',
    },
  ];
  lesson.frontMatter.vocabulary = [
    'Accuracy: how often the answers are right',
    'bad-entry-without-definition',
  ];
  const pkg = reviewPackageFor(source, lesson, dest);
  const candidates = sharedCandidates(pkg.lesson);
  assert.deepEqual(
    candidates.map(c => [c.kind, c.label, Boolean(c.problem)]),
    [
      ['resources', 'AI Lab', false],
      ['resources', 'AI Lab Activity Guide', false],
      ['vocabularies', 'Accuracy', false],
      ['vocabularies', 'bad-entry-without-definition', true],
    ]
  );
  const reduced = withoutCandidates(pkg, [candidates[1], candidates[3]]);
  assert.deepEqual(
    reduced.lesson.resources.map(r => r.name),
    ['AI Lab']
  );
  assert.deepEqual(reduced.lesson.frontMatter.vocabulary, [
    'Accuracy: how often the answers are right',
  ]);
  assert.deepEqual(reduced.baseline.resources, reduced.lesson.resources);
  assert.deepEqual(packageProblems(reduced), []);
  assert.equal(
    pkg.lesson.resources.length,
    2,
    'original package is not changed'
  );
  assert.ok(
    sameIntent(candidates[0], {
      kind: 'resources',
      intent: sharedIntent('resources', lesson.resources[0]),
    })
  );
  assert.ok(
    !sameIntent(candidates[0], {
      kind: 'resources',
      intent: sharedIntent('resources', lesson.resources[1]),
    })
  );
});

test("objectives: Level Builder's are kept exactly; Notion-only ones are listed, ignoring quote style, spacing and case", () => {
  const lesson = generate(source);
  lesson.frontMatter.objectives = [
    "Define criteria for evaluating whether an AI chatbot's responses are accurate.",
    '  test an AI chatbot against your own criteria ',
    'Explain who is affected by AI mistakes.',
  ];
  const pkg = reviewPackageFor(source, lesson, dest);
  const saved = [
    'Define criteria for evaluating whether an AI chatbot’s responses are accurate',
    'Test an AI chatbot against your own criteria.',
    'Evaluate whether an AI system needs human oversight.',
  ];
  const r = keepSavedObjectives(pkg, saved);
  assert.deepEqual(r.notCopied, ['Explain who is affected by AI mistakes.']);
  assert.equal(r.alreadyThere, 2);
  assert.deepEqual(r.pkg.lesson.frontMatter.objectives, saved);
  assert.deepEqual(r.pkg.baseline.frontMatter.objectives, saved);
  assert.deepEqual(packageProblems(r.pkg), []);
  assert.equal(normalizeObjective('A  “B” ’c’.'), 'a "b" \'c\'');
  assert.deepEqual(keepSavedObjectives(pkg, []).notCopied.length, 3);
});
test('objectives: with addMissing, only Notion objectives Level Builder lacks are appended, once each', () => {
  const lesson = generate(source);
  lesson.frontMatter.objectives = [
    'Test an AI chatbot against your own criteria.',
    'Explain who is affected by AI mistakes.',
    'explain who is affected by AI mistakes',
    '  ',
  ];
  const pkg = reviewPackageFor(source, lesson, dest);
  const saved = [
    'Test an AI chatbot against your own criteria',
    'Evaluate whether an AI system needs human oversight.',
  ];
  const r = keepSavedObjectives(pkg, saved, {addMissing: true});
  assert.deepEqual(r.added, ['Explain who is affected by AI mistakes.']);
  assert.deepEqual(r.notCopied, []);
  assert.deepEqual(r.pkg.lesson.frontMatter.objectives, [
    ...saved,
    'Explain who is affected by AI mistakes.',
  ]);
  assert.deepEqual(
    r.pkg.baseline.frontMatter.objectives,
    r.pkg.lesson.frontMatter.objectives
  );
  assert.deepEqual(packageProblems(r.pkg), []);
  const none = keepSavedObjectives(
    pkg,
    [...saved, 'EXPLAIN who is affected by AI mistakes'],
    {addMissing: true}
  );
  assert.deepEqual(
    none.added,
    [],
    'nothing is added when every Notion objective is already there'
  );
});
test('front matter: a field the import leaves blank keeps the text Level Builder has; imported text still wins', () => {
  const lesson = generate(source);
  Object.assign(lesson.frontMatter, {
    teacherOverview: '',
    studentOverview: '   ',
    purpose: 'Imported purpose.',
    preparation: '',
    assessmentOpportunities: '',
  });
  const pkg = reviewPackageFor(source, lesson, dest);
  const saved = {
    overview: 'Overview typed in Level Builder.',
    studentOverview: 'Students build an app.',
    purpose: 'Saved purpose.',
    preparation: '- Print the guide',
    assessmentOpportunities: null,
  };
  const r = keepSavedFrontMatter(pkg, saved);
  assert.deepEqual(r.kept, ['Overview', 'Student Overview', 'Preparation']);
  assert.equal(r.pkg.lesson.frontMatter.teacherOverview, saved.overview);
  assert.equal(r.pkg.lesson.frontMatter.studentOverview, saved.studentOverview);
  assert.equal(r.pkg.lesson.frontMatter.purpose, 'Imported purpose.');
  assert.equal(r.pkg.lesson.frontMatter.preparation, saved.preparation);
  assert.equal(r.pkg.lesson.frontMatter.assessmentOpportunities, '');
  assert.deepEqual(r.pkg.baseline.frontMatter, r.pkg.lesson.frontMatter);
  assert.deepEqual(packageProblems(r.pkg), []);
  assert.equal(pkg.lesson.frontMatter.teacherOverview, '', 'input unchanged');
  assert.deepEqual(keepSavedFrontMatter(pkg, {}).kept, []);
});
test('resource check: a name that fills the 40-record search is noted and skipped; other errors still stop', async () => {
  const crowded = [],
    intent = sharedIntent('resources', {
      key: 'import-0',
      name: 'Activity Guide',
      type: 'Activity Guide',
      audience: 'Student',
      url: 'https://docs.google.com/document/d/b/edit',
    });
  const full = noteCrowdedSearches(async () => {
    throw Error(
      'Shared-record search is incomplete. Use a more specific name.'
    );
  }, crowded);
  assert.deepEqual(await full('resources', intent, {}), []);
  assert.deepEqual(crowded, [{kind: 'resources', intent}]);
  const rows = [{id: 1}];
  assert.equal(
    await noteCrowdedSearches(async () => rows, crowded)('resources', intent),
    rows
  );
  await assert.rejects(
    noteCrowdedSearches(async () => {
      throw Error('Shared-record search failed.');
    }, crowded)('resources', intent),
    /search failed/
  );
  assert.equal(crowded.length, 1);
});
test('unit and course lesson links are opened as editor pages so their real ID can be read', () => {
  assert.equal(
    lessonPageFromInput(
      'https://levelbuilder-studio.code.org/s/scottsdale-levelbuilder-exploration/lessons/10/edit'
    ),
    'https://levelbuilder-studio.code.org/s/scottsdale-levelbuilder-exploration/lessons/10/edit'
  );
  assert.equal(
    lessonPageFromInput(
      'levelbuilder-studio.code.org/s/csp-unit1-dev-27-28/lessons/16'
    ),
    'https://levelbuilder-studio.code.org/s/csp-unit1-dev-27-28/lessons/16/edit'
  );
  assert.equal(
    lessonPageFromInput(
      'https://levelbuilder-studio.code.org/courses/6-12-dev-playground/units/16/lessons/11/'
    ),
    'https://levelbuilder-studio.code.org/courses/6-12-dev-playground/units/16/lessons/11/edit'
  );
  for (const bad of [
    'https://studio.code.org/s/csp1/lessons/3/edit',
    'http://levelbuilder-studio.code.org/s/x/lessons/3/edit',
    'https://levelbuilder-studio.code.org/s/x/levels/3',
    'https://levelbuilder-studio.code.org/lessons/42/edit',
    'abc',
    '',
  ]) {
    assert.equal(lessonPageFromInput(bad), null, bad);
  }
});
