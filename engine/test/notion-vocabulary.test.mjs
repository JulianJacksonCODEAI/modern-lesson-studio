import test from 'node:test';
import assert from 'node:assert/strict';
import {
  notionMarkdown,
  shortDefinition,
  vocabularyParts,
} from '../dist/source-imports.mjs';
import {sharedIntent} from '../dist/shared-records.mjs';

// The page export of "Lesson SC2.1 Making Sprites Talk" (2026-12-09): a dash between word and
// definition, and two callout toggles right after the list.
const sc2 = [
  '# Making Sprites Talk',
  '',
  '#### Vocabulary',
  '',
  '- program - A program is a set of instructions that a computer follows.',
  '- sprite - A sprite is a character or object in a program that code can control.',
  '- event - An event is an action, like a click, that makes the blocks under it run.',
  '> Lesson Outline',
  '',
  '> Level Progression',
  '',
  '- Level 1 - Meet the sprite',
].join('\n');

test('Notion vocabulary written "word - definition" becomes "word: definition"', () => {
  assert.deepEqual(notionMarkdown(sc2).fields.vocabulary, [
    'program: A set of instructions that a computer follows.',
    'sprite: A character or object in a program that code can control.',
    'event: An action, like a click, that makes the blocks under it run.',
  ]);
});

test('a definition that repeats the word is shortened, with a note', () => {
  const brief = notionMarkdown(sc2);
  assert.ok(
    brief.warnings.includes(
      'Vocabulary "program": definition shortened to "A set of instructions that a computer follows." to match Level Builder style.'
    )
  );
  assert.equal(
    brief.warnings.filter(w => /definition shortened/.test(w)).length,
    3
  );
  for (const [word, definition, expected] of [
    [
      'Sprites',
      'Sprites are the characters in a program.',
      'The characters in a program.',
    ],
    ['loop', 'The loop is a block that repeats.', 'A block that repeats.'],
    ['C++', 'C++ is a programming language.', 'A programming language.'],
    // Kept: already Level Builder style, or "is" isn't followed by a, an or the.
    ['loop', 'A block that repeats code.', 'A block that repeats code.'],
    [
      'event',
      'An event is when something happens.',
      'An event is when something happens.',
    ],
    [
      'data',
      'A database is a store of data.',
      'A database is a store of data.',
    ],
  ]) {
    assert.equal(shortDefinition(word, definition), expected, definition);
  }
  const plain = notionMarkdown('## Vocabulary\n- loop: A block that repeats.');
  assert.deepEqual(plain.warnings, []);
});

test('Notion vocabulary stops at a callout or toggle line', () => {
  const vocabulary = notionMarkdown(sc2).fields.vocabulary;
  assert.equal(vocabulary.length, 3);
  assert.ok(
    !vocabulary.some(v => /Lesson Outline|Level Progression|Level 1/.test(v))
  );
});

test('Notion vocabulary stops at any later heading, deeper ones included', () => {
  const brief = notionMarkdown(
    '## Vocabulary\n- loop: Code that repeats.\n### Lesson Outline\n- Warm-up\n## Objectives\n- Explain loops'
  );
  assert.deepEqual(brief.fields.vocabulary, ['loop: Code that repeats.']);
  assert.deepEqual(brief.fields.objectives, ['Explain loops']);
  assert.ok(brief.warnings.includes('Unmapped brief heading: Lesson Outline'));
});

test('vocabulary splits at a colon, hyphen, en dash or em dash, and keeps hyphenated words', () => {
  const expected = {word: 'event', definition: 'An action that runs code.'};
  for (const line of [
    'event: An action that runs code.',
    'event - An action that runs code.',
    'event – An action that runs code.',
    'event — An action that runs code.',
    'event—An action that runs code.',
    '**event** - An action that runs code.',
    '**event:** An action that runs code.',
  ]) {
    assert.deepEqual(vocabularyParts(line), expected, line);
  }
  assert.deepEqual(vocabularyParts('if-then: A rule - with a dash inside.'), {
    word: 'if-then',
    definition: 'A rule - with a dash inside.',
  });
  assert.equal(vocabularyParts('program'), null);
  assert.equal(vocabularyParts('program -'), null);
});

test('new shared vocabulary accepts the dash form and still rejects a bare word', () => {
  assert.deepEqual(
    sharedIntent(
      'vocabularies',
      'program - A program is a set of instructions that a computer follows.'
    ),
    {
      word: 'program',
      definition: 'A program is a set of instructions that a computer follows.',
      commonSenseMedia: false,
    }
  );
  assert.throws(
    () => sharedIntent('vocabularies', 'program'),
    /needs a word and definition/
  );
});
