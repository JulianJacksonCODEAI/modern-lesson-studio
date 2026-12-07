// Read-only view of the imported lesson, in the order Level Builder shows it.
// Every item carries a ⚑ Report button; onReport receives {label, content}.
// Text is shown formatted (.md) and as its Markdown source (.source); the
// "Show Markdown source" switch on #lesson-view picks which one is visible.
import {inlineNodes, markdownBlock} from './markdown-view.mjs';

const el = (tag, props = {}, ...children) => {
  const n = Object.assign(document.createElement(tag), props);
  n.append(...children.filter(c => c != null && c !== false));
  return n;
};

function item(
  label,
  content,
  onReport,
  {
    heading = 'h3',
    className = '',
    meta = '',
    tag = '',
    resources = [],
    plain = false,
  } = {}
) {
  const text = Array.isArray(content)
    ? content.join('\n')
    : String(content ?? '');
  const report = el('button', {
    type: 'button',
    className: 'flag-btn',
    textContent: '⚑ Report',
  });
  report.setAttribute('aria-label', 'Report a problem with ' + label);
  report.addEventListener('click', () => onReport({label, content: text}));
  const head = el(
    'div',
    {className: 'item-head'},
    el(heading, {textContent: label}),
    report
  );
  const empty = () =>
    el('p', {
      className: 'empty',
      textContent: 'Nothing imported for this field.',
    });
  let body;
  if (Array.isArray(content)) {
    body = content.length
      ? el(
          'ul',
          {},
          ...content.map(c =>
            el('li', {}, ...(plain ? [c] : inlineNodes(c, resources)))
          )
        )
      : empty();
  } else if (!text.trim()) {
    body = empty();
  } else if (plain) {
    body = el('p', {className: 'body-text', textContent: text});
  } else {
    body = el(
      'div',
      {className: 'item-body'},
      markdownBlock(text, resources),
      el('pre', {className: 'source', textContent: text})
    );
  }
  const metaLine =
    meta || tag
      ? el(
          'p',
          {className: 'meta'},
          meta,
          tag ? el('span', {className: 'item-tag', textContent: tag}) : null
        )
      : null;
  return el(
    'article',
    {className: 'lesson-item ' + className},
    head,
    metaLine,
    body
  );
}

export function renderLesson(container, lesson, onReport) {
  const fm = lesson.frontMatter || {};
  const vocab = (fm.vocabulary || []).map(v =>
    typeof v === 'string'
      ? v
      : [v.word, v.definition].filter(Boolean).join(': ')
  );
  const records = lesson.resources || [];
  const resources = records.map(
    r => `[${r.name}](${r.url}) (${r.type}, ${r.audience})`
  );
  const fields = [
    ['Lesson title', lesson.title, {plain: true}],
    ['Teacher overview', fm.teacherOverview],
    ['Student overview', fm.studentOverview],
    ['Purpose', fm.purpose],
    ['Preparation', fm.preparation],
    ['Assessment opportunities', fm.assessmentOpportunities],
    ['Objectives', fm.objectives || []],
    ['Vocabulary', vocab],
    ['Resources', resources],
  ];
  const front = el(
    'section',
    {className: 'lesson-group'},
    el('h2', {textContent: 'Lesson plan fields'}),
    ...fields.map(([label, content, opts]) =>
      item(label, content, onReport, {resources: records, ...opts})
    )
  );
  const guide = el(
    'section',
    {className: 'lesson-group'},
    el('h2', {textContent: 'Teaching guide'})
  );
  for (const activity of lesson.activities || []) {
    const sections = (lesson.sections || []).filter(
      s => s.activityId === activity.id
    );
    const block = el(
      'div',
      {className: 'activity'},
      item(
        `Activity: ${activity.title}`,
        `${activity.duration} minutes · ${sections.length} section${sections.length === 1 ? '' : 's'}`,
        onReport,
        {heading: 'h3', className: 'activity-head', plain: true}
      )
    );
    for (const s of sections) {
      const label = `Section: ${s.title || (s.remarks ? 'Remarks' : 'Untitled section')}`;
      const meta = [
        `Slide ${s.slide}`,
        s.duration != null ? `${s.duration} minutes` : null,
        s.remarks ? 'Remarks ticked' : null,
      ]
        .filter(Boolean)
        .join(' · ');
      const node = item(label, s.body, onReport, {
        heading: 'h4',
        className: 'section',
        meta,
        // Matches the grouped "no Title (N minutes) line" warning above the lesson. Sections split off at a
        // Say line have no title by design.
        tag: s.part || String(s.title || '').trim() ? '' : 'No title line',
        resources: records,
      });
      for (const c of s.callouts || []) {
        node.append(
          item(
            `${c.type} (in “${s.title || 'Untitled section'}”)`,
            c.body,
            onReport,
            {heading: 'h5', className: 'callout', resources: records}
          )
        );
      }
      if (s.progression) {
        node.append(
          item(
            `Levels: ${s.progression.title || 'Untitled level group'}`,
            s.progression.levels.map(
              l =>
                `Level ${l.number}: ${l.key}${l.assessment ? ' (assessment)' : ''}`
            ),
            onReport,
            {heading: 'h5', className: 'levels', plain: true}
          )
        );
      }
      block.append(node);
    }
    guide.append(block);
  }
  container.replaceChildren(front, guide);
}

// Plain-language list of what the save will change, from the engine's save review.
// leftover: from leftoverContent(), what the lesson keeps that isn't in the import.
// Level Builder's lesson text fields, as its editor labels them.
const LESSON_TEXT_LABELS = {
  name: 'Lesson title',
  overview: 'Overview',
  studentOverview: 'Student Overview',
  purpose: 'Purpose',
  preparation: 'Preparation',
  assessmentOpportunities: 'Assessment Opportunities',
};
const beforeAfter = ({field, before, after}) =>
  el(
    'details',
    {},
    el('summary', {textContent: field}),
    el('p', {className: 'muted', textContent: 'Now in Level Builder:'}),
    el('p', {className: 'replaced-text', textContent: String(before ?? '')}),
    el('p', {className: 'muted', textContent: 'After saving:'}),
    el('p', {className: 'replaced-text', textContent: String(after ?? '')})
  );

// (activity index, section index) → the slide that section came from. Level Builder sections are matched to the
// draft's by position, so a review change at that position comes from this slide.
export function slideFinder(lesson) {
  const at = new Map();
  (lesson?.activities || []).forEach((activity, ai) =>
    (lesson.sections || [])
      .filter(s => s.activityId === activity.id)
      .forEach((s, si) => at.set(ai + ':' + si, s.slide))
  );
  return (ai, si) => at.get(ai + ':' + si) ?? null;
}

export function renderReview(
  container,
  review,
  {protectedLesson = false, leftover = [], kept = [], slideAt = () => null} = {}
) {
  const counts = review.expectedCounts || {};
  const lines = [],
    replaced = [];
  const fromSlide = (ai, si) => {
    const slide =
      Number.isInteger(ai) && Number.isInteger(si) ? slideAt(ai, si) : null;
    return slide == null ? '' : ` · slide ${slide}`;
  };
  for (const c of review.fieldChanges || []) {
    const field =
      c.path?.length === 1 ? LESSON_TEXT_LABELS[c.path[0]] : undefined;
    if (!field) {
      const p = c.path || [];
      lines.push(
        `Update ${c.label || p.join(' / ') || 'a lesson field'}` +
          (p[0] === 'activities' && p[2] === 'activitySections'
            ? fromSlide(p[1], p[3])
            : '')
      );
    } else if (String(c.before ?? '').trim()) {
      lines.push(`Replace ${field}`);
      replaced.push({field, before: c.before, after: c.after});
    } else {
      lines.push(`Add ${field}`);
    }
  }
  for (const c of review.activityAdditions || []) {
    lines.push(`Add activity “${c.activity?.name}”`);
  }
  for (const c of review.sectionAdditions || []) {
    lines.push(
      `Add section “${c.section?.name || 'Untitled'}” (${c.label}${fromSlide(c.activityIndex, c.sectionIndex)})`
    );
  }
  for (const c of review.calloutAdditions || []) {
    lines.push(
      `Add ${c.tip?.type || 'callout'} (${c.label}${fromSlide(c.activityIndex, c.sectionIndex)})`
    );
  }
  for (const c of review.changes || []) {
    if (c.addLevels?.length) {
      lines.push(
        `Link ${c.addLevels.length} existing level${c.addLevels.length === 1 ? '' : 's'} to “${c.section || c.activity}”`
      );
    }
  }
  for (const c of review.objectiveAdditions || []) {
    lines.push(`Add objective: ${c.objective?.description}`);
  }
  for (const c of review.sharedAdditions || []) {
    lines.push(
      `Link ${c.kind === 'resources' ? 'resource' : 'vocabulary word'} “${c.record?.name || c.record?.word}”`
    );
  }
  const summary = el('p', {
    className: 'review-summary',
    textContent: `After saving, the lesson will have ${counts.activities ?? '?'} activities, ${counts.sections ?? '?'} sections, ${counts.callouts ?? '?'} callouts and ${counts.levels ?? '?'} level links. Everything not listed stays as it is.`,
  });
  const list = lines.length
    ? el(
        'ul',
        {className: 'change-list'},
        ...lines.map(t => el('li', {textContent: t}))
      )
    : el('p', {
        textContent:
          'No changes: the lesson already matches the imported content.',
      });
  container.replaceChildren(
    ...[
      el('h3', {
        textContent: `${lines.length} change${lines.length === 1 ? '' : 's'} to ${review.baseline?.name || 'the lesson'}`,
      }),
      list,
      summary,
      replaced.length
        ? el(
            'div',
            {className: 'warnbox replaced'},
            el('h4', {
              textContent: `Replaces text already in Level Builder: ${replaced.map(r => r.field).join(', ')}`,
            }),
            el('p', {
              textContent:
                'Saving puts the imported text in place of what the lesson has now. Open each one to compare.',
            }),
            ...replaced.map(beforeAfter)
          )
        : null,
      kept.length
        ? el('p', {
            className: 'muted',
            textContent: `Kept as they are in Level Builder, because the import has no text for them: ${kept.join(', ')}.`,
          })
        : null,
      leftover.length
        ? el(
            'div',
            {className: 'warnbox leftover'},
            el('h4', {
              textContent: `Kept from the lesson: ${leftover.length} item${leftover.length === 1 ? '' : 's'} not in your import`,
            }),
            el('p', {
              textContent:
                "Lesson Studio doesn't delete activities, sections, callouts or level links, so this content from the Level Builder lesson stays after saving. If it's from an earlier version or another lesson, delete it in Level Builder.",
            }),
            el(
              'ul',
              {},
              ...leftover.map(item => el('li', {textContent: item.text}))
            )
          )
        : null,
      protectedLesson
        ? el('p', {
            className: 'warn',
            textContent:
              '⚠ Sandbox lesson 10 holds the accepted AI Lab save. Saving here changes that lesson. Use lesson 11 for tests.',
          })
        : null,
    ].filter(Boolean)
  );
  return lines.length;
}
