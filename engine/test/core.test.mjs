import {test} from 'node:test';
import assert from 'node:assert/strict';
import {readFileSync} from 'node:fs';
import {
  generate,
  convertNotes,
  reconcile,
  exportMarkdown,
  validateSource,
  canWrite,
  splitSay,
} from '../dist/core.mjs';
const fixture = JSON.parse(
  readFileSync(new URL('../dist/fixture.json', import.meta.url))
);
test('B1/B2 complete front matter with corrected resource audience and URL', () => {
  const p = generate(fixture);
  assert.equal(p.frontMatter.objectives.length, 3);
  assert.notEqual(p.frontMatter.teacherOverview, p.frontMatter.studentOverview);
  assert.deepEqual(p.frontMatter.vocabulary, []);
  assert.equal(p.resources.length, 3);
  assert.match(
    p.resources.find(r => r.type === 'Slides').url,
    /presentation\/d\//
  );
  assert.equal(
    p.resources.find(r => r.type === 'Answer Key').audience,
    'Verified Teacher'
  );
});
test('A3/B3 14 slides become 3 activities and 5 sections without lost notes', () => {
  const p = generate(fixture);
  assert.deepEqual(
    p.activities.map(a => [a.title, a.duration]),
    [
      ['Warm Up', 5],
      ['Activity', 35],
      ['Wrap Up', 5],
    ]
  );
  // Untitled Do This slides (4, 5, 8, 9, 14) join the section before them.
  assert.equal(p.sections.length, 5);
  assert.deepEqual(
    p.sections.map(s => s.slide),
    [3, 7, 10, 11, 13]
  );
  assert.equal(p.duration, 45);
  assert.deepEqual(
    p.sections.filter(s => s.duration).map(s => s.duration),
    [20, 10, 5]
  );
  assert.match(p.sections.at(-1).body, /real consequences/);
});
test('B4/B6 callouts stay attached, levels remain structured', () => {
  const p = generate(fixture);
  const c = p.sections.flatMap(s => s.callouts);
  assert.equal(c.filter(c => c.type === 'Teaching Tip').length, 4);
  assert.equal(c.filter(c => c.type === 'Assessment Opportunity').length, 2);
  assert.equal(
    p.sections.find(s => s.slide === 10).progression.levels[0].key,
    'csp-unit1-lesson16-library-chatbot_27_28'
  );
  assert.deepEqual(
    p.sections.find(s => s.slide === 11).progression.levels.map(l => l.number),
    [2, 3, 4]
  );
  assert.ok(p.sections.every(s => !s.body.includes('Teaching Tip\n')));
});
test('A1/A2/A4 marker conversion preserves prose and emphasis; unsupported emoji logged', () => {
  const r = convertNotes(
    '☑️ Do This: Keep **this**.\n\n🦄 Keep this instruction.\n💬 Discuss: Why?'
  );
  assert.match(r.text, /fa-check-square-o/);
  assert.match(r.text, /\*\*this\*\*/);
  assert.match(r.text, /Keep this instruction/);
  assert.ok(!r.text.includes('🦄'));
  assert.ok(r.changes.some(c => c.kind === 'removed'));
});
test('B9 three-way merge retains local edits and flags conflicting updates or deletions', () => {
  assert.deepEqual(reconcile('old', 'local', 'old'), {
    value: 'local',
    status: 'kept',
  });
  assert.deepEqual(reconcile('old', 'old', 'new'), {
    value: 'new',
    status: 'updated',
  });
  assert.equal(reconcile('old', 'local', 'new').status, 'conflict');
  assert.equal(reconcile('old', 'old', null).status, 'conflict');
  assert.equal(reconcile(['approved'], ['approved'], []).status, 'conflict');
});
test('B10 repeat unchanged generation is stable', () =>
  assert.deepEqual(generate(fixture), generate(fixture)));
test('B11 this prototype cannot write even to its sandbox', () => {
  for (const u of [
    'https://levelbuilder-studio.code.org/courses/6-12-dev-playground/units/16/lessons/11',
    'https://levelbuilder-studio.code.org/courses/csp-dev-2027/units/1/lessons/16',
    'https://levelbuilder-studio.code.org/s/csp-unit1-dev-27-28/lessons/16/edit',
  ]) {
    assert.equal(canWrite(u), false);
  }
});
test('B12 invalid input and teacher answer key in student resources are rejected', () => {
  assert.throws(() => validateSource({}), /title/);
  const bad = structuredClone(fixture);
  bad.resources[1].audience = 'Student';
  assert.throws(() => validateSource(bad), /Answer Key/);
  bad.resources[1].audience = 'Verified Teacher';
  bad.resources[0].url = 'javascript:alert(1)';
  assert.throws(() => validateSource(bad), /https/);
});
test('export includes whole lesson and is explicitly a review artifact', () => {
  const out = exportMarkdown(generate(fixture));
  for (const t of [
    'Student overview',
    'Objectives',
    'Preparation',
    'Resources',
    'Teaching Guide',
    'Assessment Opportunity',
    'Wrap Up',
    'csp-unit1-lesson16-cfu3_27_28',
  ]) {
    assert.ok(out.includes(t), t);
  }
});

test('each Say becomes its own Remarks section with the words only; callouts and level links stay on the last', () => {
  const mic = '\u{1F399}\uFE0F',
    check = '\u2611\uFE0F',
    goal = '\u{1F3AF}';
  const source = {
    title: 'Say test',
    slides: [
      {id: 'a', number: 1, notes: 'Warm Up (5 minutes)'},
      {
        id: 'b',
        number: 2,
        notes: `Meet Maya (5 minutes)\n${goal} Goal of this activity: Students plan an app.\n\n${mic} Say: Meet Maya. She's 15.\nShe wants a mood app.\n\n${check} Do This: Click through the slide.\n\nTeaching Tip\nPause on frame 2.`,
      },
      {
        id: 'c',
        number: 3,
        notes: `Plan (10 minutes)\n${mic} **Say:** Now plan with your partner.\n${check} Do This: Go to Lesson 2, Level 3.`,
      },
    ],
  };
  const p = generate(source);
  assert.deepEqual(
    p.sections.map(s => [s.id, s.slide, s.part, s.title, s.remarks]),
    [
      ['b', 2, 0, 'Meet Maya', false],
      ['b#2', 2, 1, '', true],
      ['b#3', 2, 2, '', false],
      ['c', 3, 0, 'Plan', true],
      ['c#2', 3, 1, '', false],
    ]
  );
  assert.equal(
    p.sections[1].body,
    "Meet Maya. She's 15.\nShe wants a mood app."
  );
  assert.equal(p.sections[3].body, 'Now plan with your partner.');
  assert.doesNotMatch(p.sections[1].body, /Say|fa-/);
  assert.match(p.sections[0].body, /Goal of this activity/);
  assert.match(p.sections[2].body, /\*\*Do This:\*\*/);
  assert.deepEqual(p.sections[2].callouts, [
    {type: 'Teaching Tip', body: 'Pause on frame 2.'},
  ]);
  assert.deepEqual(
    p.sections.filter(s => s.callouts.length).map(s => s.id),
    ['b#3']
  );
  assert.equal(p.sections[4].sourceNotes, source.slides[2].notes);
  assert.equal(p.duration, 5);
  assert.deepEqual(splitSay(''), []);
  assert.deepEqual(splitSay('plain notes'), [
    {say: false, text: 'plain notes'},
  ]);
  assert.deepEqual(splitSay(`${mic} **Say**: Hi.`), [{say: true, text: 'Hi.'}]);
});

test('blank lesson text is noted as kept from Level Builder, not as missing', () => {
  const none = generate({
    ...fixture,
    teacherOverview: '',
    studentOverview: '',
    preparation: '',
  });
  assert.ok(
    none.warnings.includes(
      'The import has no Overview, Student Overview or Preparation, so the lesson keeps what Level Builder has for them. Import the Notion page to fill them in.'
    )
  );
  assert.ok(!none.warnings.some(w => /is missing|explicitly review/.test(w)));
  const one = generate({...fixture, preparation: ''});
  assert.ok(
    one.warnings.includes(
      'The import has no Preparation, so the lesson keeps what Level Builder has for it. Import the Notion page to fill it in.'
    )
  );
  assert.ok(
    !generate(fixture).warnings.some(w => w.startsWith('The import has no'))
  );
});

test('a plain "Say:" line (no microphone icon) also starts a Remarks section', () => {
  const check = '\u2611\uFE0F';
  // Slide 15 of the U1L7 AI Lab deck, as written: the Say has no icon.
  const notes = `${check} Do This: Teachers and students should complete the end of lesson survey.\n\nSay: This is just a test\n`;
  assert.deepEqual(splitSay(notes), [
    {
      say: false,
      text: `${check} Do This: Teachers and students should complete the end of lesson survey.`,
    },
    {say: true, text: 'This is just a test'},
  ]);
  const p = generate({
    title: 'Plain Say',
    slides: [
      {id: 'a', number: 1, notes: 'Wrap Up (5 minutes)'},
      {id: 'b', number: 2, notes},
    ],
  });
  assert.deepEqual(
    p.sections.map(s => [s.id, s.remarks, s.body]),
    [
      ['b', false, p.sections[0].body],
      ['b#2', true, 'This is just a test'],
    ]
  );
  assert.deepEqual(splitSay('**Say:** Hi.'), [{say: true, text: 'Hi.'}]);
  assert.deepEqual(splitSay('**Say**: Hi.'), [{say: true, text: 'Hi.'}]);
  // A plain label ends the Say, the same as a tagged line.
  assert.deepEqual(splitSay('Say: Hi.\nMore words.\nDo This: Click.'), [
    {say: true, text: 'Hi.\nMore words.'},
    {say: false, text: 'Do This: Click.'},
  ]);
  // "Say" without a colon is ordinary text.
  assert.deepEqual(splitSay('Say hello to your partner.'), [
    {say: false, text: 'Say hello to your partner.'},
  ]);
});

test('an untitled slide with no Say joins the section before it (callout-only slides too)', () => {
  const check = '\u2611\uFE0F';
  const p = generate({
    title: 'Merging',
    slides: [
      {id: 'w', number: 1, notes: 'Warm Up (5 minutes)'},
      {
        id: 'a',
        number: 2,
        notes: `${check} Do This: Introduce the scenario.\n\nTeaching Tip\nKeep it brisk.`,
      },
      {
        id: 'b',
        number: 3,
        notes: `${check} Do This: Introduce the Question of the Day.`,
      },
      {
        id: 'c',
        number: 4,
        notes: 'Assessment Opportunity\nListen for specifics.',
      },
      {id: 'd', number: 5, notes: 'Say: Welcome back.'},
      {
        id: 'e',
        number: 6,
        notes: `${check} Do This: After a Say, stays separate.`,
      },
      {
        id: 'f',
        number: 7,
        notes: 'Explore (10 minutes)\nDirect students to Lesson 9, Level 1.',
      },
      {
        id: 'g',
        number: 8,
        notes: `${check} Do This: Next to level links, stays separate.`,
      },
      {id: 'x', number: 9, notes: 'Wrap Up (5 minutes)'},
      {
        id: 'h',
        number: 10,
        notes: `${check} Do This: New activity, new section.`,
      },
    ],
  });
  assert.deepEqual(
    p.sections.map(s => s.id),
    ['a', 'd', 'e', 'f', 'g', 'h']
  );
  const a = p.sections[0];
  assert.match(a.body, /scenario[\s\S]*Question of the Day/);
  assert.deepEqual(
    a.callouts.map(c => c.type),
    ['Teaching Tip', 'Assessment Opportunity']
  );
  assert.match(
    a.sourceNotes,
    /Introduce the scenario[\s\S]*Question of the Day/
  );
});
