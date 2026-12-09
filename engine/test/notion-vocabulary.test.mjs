import test from 'node:test';
import assert from 'node:assert/strict';
import {notionMarkdown, vocabularyParts} from '../dist/source-imports.mjs';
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
    'program: A program is a set of instructions that a computer follows.',
    'sprite: A sprite is a character or object in a program that code can control.',
    'event: An event is an action, like a click, that makes the blocks under it run.',
  ]);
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
