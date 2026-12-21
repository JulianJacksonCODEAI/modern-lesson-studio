export const SANDBOX =
  'https://levelbuilder-studio.code.org/courses/6-12-dev-playground/units/16/lessons/11';
export const canWrite = () => false;
// Speaker-note emoji → Level Builder icon class. Also used by the side panel's Check view.
export const icons = [
  ['🎯', 'fa-solid fa-bullseye-arrow'],
  ['💬', 'fa fa-comments'],
  ['💡', 'fa fa-lightbulb-o'],
  ['☑', 'fa fa-check-square-o'],
  ['📄', 'fa fa-file-text-o'],
  ['🔁', 'fa fa-refresh'],
  ['💻', 'fa fa-desktop'],
];
export function convertNotes(input) {
  let text = input.replace(/\r\n/g, '\n');
  const changes = [];
  for (const [symbol, cls] of icons) {
    text = text.replace(new RegExp(symbol + '\\uFE0F?', 'gu'), () => {
      changes.push({kind: 'icon', from: symbol, to: cls});
      return `<i class="${cls}" aria-hidden="true"></i>`;
    });
  }
  text = text.replace(
    /\p{Extended_Pictographic}(?:\uFE0F|\u200D\p{Extended_Pictographic})*/gu,
    s => {
      changes.push({kind: 'removed', from: s, to: ''});
      return '';
    }
  );
  text = text.replace(
    /(<i[^>]*><\/i>\s*)(Goal of this activity|Discussion Goal|Do This|Discuss|Distribute|Circulate|Transition):/g,
    '$1**$2:**'
  );
  text = text.replace(/^(Level \d+:)(.*)$/gm, '- **$1**$2');
  return {text: text.trim(), changes};
}
// Splits a slide's notes at each Say: a line that starts with 🎙️ (with or without "Say:") or with a plain "Say:"
// label (tester feedback, 2026-12-06: decks write "Say:" without the icon). A Say runs until the next line that
// starts with a speaker-note tag (🎯 💬 💡 ☑️ 📄 🔁 💻, or a plain "Do This:", "Discuss:" and so on) or another Say.
// Its text drops the icon and the "Say:" label. "Say" without a colon is ordinary text.
const TAG_LINE =
    /^\s*(?:🎯|💬|💡|☑|📄|🔁|💻|🎙|🎤|(?:\*\*)?(?:Goal of this activity|Discussion Goal|Do This|Discuss|Distribute|Circulate|Transition)(?:\*\*)?\s*:)/iu,
  SAY_LINE =
    /^\s*(?:(?:🎙|🎤)️?\s*(?:(?:\*\*)?Say\b(?:\*\*)?\s*:?(?:\*\*)?)?|(?:\*\*)?Say(?:\*\*)?\s*:(?:\*\*)?)\s*/iu;
const LEVEL_MENTION = /Lesson\s+\d+,?\s+Levels?\s+\d/i;
export function splitSay(text) {
  const parts = [];
  let current = null;
  const close = () => {
    if (current) {
      current.text = current.lines.join('\n').trim();
      delete current.lines;
      if (current.text) {
        parts.push(current);
      }
    }
    current = null;
  };
  for (const line of String(text || '')
    .replace(/\r\n/g, '\n')
    .split('\n')) {
    const say = line.match(SAY_LINE);
    if (say) {
      close();
      current = {say: true, lines: [line.slice(say[0].length)]};
    } else if (current?.say && TAG_LINE.test(line)) {
      close();
      current = {say: false, lines: [line]};
    } else {
      current ??= {say: false, lines: []};
      current.lines.push(line);
    }
  }
  close();
  return parts;
}
export function validateSource(x) {
  if (!x || typeof x.title !== 'string' || !x.title.trim()) {
    throw Error('Provide a lesson title.');
  }
  if (!Array.isArray(x.slides) || !x.slides.length) {
    throw Error('Provide at least one slide with speaker notes.');
  }
  if (
    x.importWarnings !== undefined &&
    (!Array.isArray(x.importWarnings) ||
      x.importWarnings.some(w => typeof w !== 'string'))
  ) {
    throw Error('Import warnings must be a list of text.');
  }
  const ids = new Set();
  for (const s of x.slides) {
    if (typeof s.id !== 'string' || !s.id || ids.has(s.id)) {
      throw Error('Each slide needs a unique stable id.');
    }
    ids.add(s.id);
    if (typeof s.notes !== 'string' || !Number.isInteger(s.number)) {
      throw Error('Each slide needs a number and notes text.');
    }
  }
  for (const k of [
    'teacherOverview',
    'studentOverview',
    'preparation',
    'purpose',
    'assessmentOpportunities',
  ]) {
    if (x[k] !== undefined && typeof x[k] !== 'string') {
      throw Error(`${k} must be text.`);
    }
  }
  for (const k of ['objectives', 'vocabulary', 'resources']) {
    if (x[k] !== undefined && !Array.isArray(x[k])) {
      throw Error(`${k} must be a list.`);
    }
  }
  if (x.objectives?.some(o => typeof o !== 'string')) {
    throw Error('Objectives must contain text.');
  }
  for (const r of x.resources || []) {
    if (!r.name || !r.type || !r.audience) {
      throw Error('Resources need name, type, and audience.');
    }
    let u;
    try {
      u = new URL(r.url);
    } catch {
      throw Error('Resource URL must use https.');
    }
    if (u.protocol !== 'https:') {
      throw Error('Resource URL must use https.');
    }
    if (r.type === 'Answer Key' && r.audience === 'Student') {
      throw Error('Answer Key resources cannot have Student audience.');
    }
  }
  return x;
}
export function generate(source) {
  validateSource(source);
  const activities = [],
    sections = [],
    warnings = [...(source.importWarnings || [])];
  let current;
  const ensureActivity = () => {
    if (!current) {
      current = {id: 'unassigned', title: 'Unassigned activity', duration: 0};
      activities.push(current);
      warnings.push(
        'No activity heading found before the first content slide. Review grouping and timing.'
      );
    }
  };
  for (const slide of source.slides) {
    let notes = slide.notes.trim();
    if (!notes) {
      continue;
    }
    const heading = notes.match(
      /^([^\n]+?)\s*\((\d+)\s*min(?:ute)?s?\)\s*(?:\n|$)/i
    );
    if (heading && notes.slice(heading[0].length).trim() === '') {
      current = {
        id: slide.id,
        title: heading[1].trim(),
        duration: Number(heading[2]),
      };
      activities.push(current);
      continue;
    }
    ensureActivity();
    let title = '',
      duration = null;
    if (heading) {
      title = heading[1].trim();
      duration = Number(heading[2]);
      notes = notes.slice(heading[0].length).trim();
    }
    const pieces = notes.split(
      /^(Teaching Tip|Content Corner|Discussion Goal|Assessment Opportunity|Ethics Opportunity)\s*$/m
    );
    const callouts = [],
      calloutChanges = [];
    for (let i = 1; i < pieces.length; i += 2) {
      const c = convertNotes(pieces[i + 1] || '');
      callouts.push({type: pieces[i], body: c.text});
      calloutChanges.push(...c.changes);
    }
    const progression = structuredClone(
      source.levelAssociations?.[slide.id] || null
    );
    if (LEVEL_MENTION.test(notes) && !progression) {
      warnings.push(
        `Slide ${slide.number}: transition text needs confirmed level associations.`
      );
    }
    // A 🎙️ Say becomes its own section with Remarks ticked, holding only the words (levelbuilder-speaker-notes
    // rule, 2026-10-27). The slide's title and minutes go on its first section; if the notes open with a Say,
    // the Say fills that titled section. Callouts and level links stay with the slide's last section.
    const parts = splitSay(pieces[0]);
    if (!parts.length) {
      parts.push({say: false, text: ''});
    }
    const made = parts.map((part, i) => {
      const converted = convertNotes(part.text);
      return {
        id: i ? `${slide.id}#${i + 1}` : slide.id,
        activityId: current.id,
        slide: slide.number,
        part: i,
        title: i ? '' : title,
        duration: i ? null : duration,
        body: converted.text,
        remarks: part.say,
        callouts: [],
        progression: null,
        sourceNotes: part.text,
        changes: converted.changes,
      };
    });
    const last = made.at(-1);
    last.callouts = callouts;
    last.progression = progression;
    last.changes.push(...calloutChanges);
    // Level-link requests read the notes of the section that holds the links: the whole slide's notes.
    last.sourceNotes = slide.notes;
    // A slide with no heading and no Say joins the section before it in the same activity, so a one-line
    // "Do This" slide doesn't become an untitled section of its own (Julian's reports, 2026-12-14/15).
    // Level Builder shows callouts at the end of their section, so the callouts are combined. Remarks
    // sections and sections with level links (or notes that name levels) stay separate.
    const previous = sections.at(-1),
      namesLevels = text => LEVEL_MENTION.test(String(text || ''));
    if (
      made.length === 1 &&
      !heading &&
      !last.remarks &&
      previous &&
      previous.activityId === current.id &&
      !previous.remarks &&
      !previous.progression &&
      !last.progression &&
      !namesLevels(previous.sourceNotes) &&
      !namesLevels(slide.notes)
    ) {
      previous.body = [previous.body, last.body].filter(Boolean).join('\n\n');
      previous.callouts.push(...last.callouts);
      previous.changes.push(...last.changes);
      previous.sourceNotes = [previous.sourceNotes, slide.notes]
        .filter(Boolean)
        .join('\n\n');
      continue;
    }
    sections.push(...made);
  }
  for (const a of activities) {
    const subtotal = sections
      .filter(s => s.activityId === a.id)
      .reduce((n, s) => n + s.duration, 0);
    if (subtotal > a.duration) {
      warnings.push(`${a.title}: section timing exceeds activity timing.`);
    }
  }
  // A blank lesson field keeps what Level Builder has (keepSavedFrontMatter), so this is a note, not a gap to fill.
  const blank = [
    ['teacherOverview', 'Overview'],
    ['studentOverview', 'Student Overview'],
    ['preparation', 'Preparation'],
  ]
    .filter(([k]) => !source[k]?.trim())
    .map(([, label]) => label);
  if (blank.length) {
    const list =
      blank.length > 1
        ? blank.slice(0, -1).join(', ') + ' or ' + blank.at(-1)
        : blank[0];
    warnings.push(
      `The import has no ${list}, so the lesson keeps what Level Builder has for ${blank.length > 1 ? 'them' : 'it'}. Import the Notion page to fill ${blank.length > 1 ? 'them' : 'it'} in.`
    );
  }
  if (!source.objectives?.length) {
    warnings.push('No objectives supplied.');
  }
  if (!source.resources?.length) {
    warnings.push('No resource records supplied.');
  }
  return {
    schemaVersion: 1,
    title: source.title,
    course: source.course || '',
    frontMatter: {
      teacherOverview: source.teacherOverview || '',
      studentOverview: source.studentOverview || '',
      objectives: source.objectives || [],
      preparation: source.preparation || '',
      vocabulary: source.vocabulary || [],
      purpose: source.purpose || '',
      assessmentOpportunities: source.assessmentOpportunities || '',
    },
    resources: structuredClone(source.resources || []),
    activities,
    sections,
    duration: activities.reduce((n, a) => n + a.duration, 0),
    warnings,
  };
}
export function objectivesEqual(a, b) {
  return (
    Array.isArray(a) &&
    Array.isArray(b) &&
    JSON.stringify([...a].sort()) === JSON.stringify([...b].sort())
  );
}
export function reconcileObjectives(base, current, incoming) {
  if (objectivesEqual(current, incoming)) {
    return {value: current, status: 'unchanged'};
  }
  if (objectivesEqual(base, incoming)) {
    return {value: current, status: 'kept'};
  }
  // Count occurrences: losing a duplicate still requires an explicit decision.
  const remaining = [...(incoming || [])];
  for (const objective of base || []) {
    const i = remaining.indexOf(objective);
    if (i < 0) {
      return {value: current, status: 'conflict'};
    }
    remaining.splice(i, 1);
  }
  if (objectivesEqual(base, current)) {
    return {value: incoming, status: 'updated'};
  }
  return {value: current, status: 'conflict'};
}
export function reconcile(base, current, incoming) {
  const eq = (a, b) => JSON.stringify(a) === JSON.stringify(b);
  if (eq(current, incoming)) {
    return {value: current, status: 'unchanged'};
  }
  if (eq(base, incoming)) {
    return {value: current, status: 'kept'};
  }
  if (incoming == null && current != null) {
    return {value: current, status: 'conflict'};
  }
  if (
    Array.isArray(base) &&
    Array.isArray(incoming) &&
    base.some(old => !incoming.some(next => eq(old, next)))
  ) {
    return {value: current, status: 'conflict'};
  }
  if (eq(base, current)) {
    return {value: incoming, status: 'updated'};
  }
  return {value: current, status: 'conflict'};
}
export function exportMarkdown(p) {
  const f = p.frontMatter;
  let out = `# ${p.title}\n\nReview export — not a Level Builder import or published lesson.\n\n## Teacher overview\n${f.teacherOverview}\n\n## Student overview\n${f.studentOverview}\n\n## Objectives\n${f.objectives.map(o => '- ' + o).join('\n')}\n\n## Preparation\n${f.preparation}\n\n## Vocabulary\n${f.vocabulary.length ? f.vocabulary.map(v => (typeof v === 'string' ? '- ' + v : `- ${v.word}: ${v.definition}`)).join('\n') : 'None supplied'}\n\n## Purpose\n${f.purpose || 'Not supplied'}\n\n## Assessment opportunities\n${f.assessmentOpportunities || 'Not supplied'}\n\n## Resources\n`;
  for (const r of p.resources) {
    out += `- ${r.name} | ${r.type} | ${r.audience} | ${r.url}\n`;
  }
  out += '\n## Teaching Guide\n';
  for (const a of p.activities) {
    out += `\n### ${a.title} (${a.duration} minutes)\n`;
    for (const s of p.sections.filter(s => s.activityId === a.id)) {
      out += `\n#### ${s.title || 'Untitled section'}${s.duration ? ` (${s.duration} minutes)` : ''}\n${s.origin === 'local' ? 'Source: added locally' : 'Source slide: ' + s.slide}; Remarks: ${s.remarks ? 'yes' : 'no'}\n\n${s.body}\n`;
      for (const c of s.callouts) {
        out += `\n**${c.type}**\n${c.body}\n`;
      }
      if (s.progression) {
        out += `\nProgression: ${s.progression.title}\n${s.progression.levels.map(l => `- Level ${l.number}: ${l.key}${l.url ? ' | ' + l.url : ''}${l.assessment ? ' | Assessment' : ''}${l.mappingStatus === 'unverified' ? ' | Destination verification needed' : ''}`).join('\n')}\n`;
      }
    }
  }
  return out;
}
