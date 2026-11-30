// Captions and panel states for the store screenshots (frame.html?shot=…). Sample lesson only.
import {renderReview} from '/shared/lesson-view.mjs';

const LESSON = 'Planning a School Garden';
const SHOTS = {
  import: {
    step: 'Step 1 · Import',
    headline: 'Paste a link, or use the tab that’s open',
    sub: 'Bring in the lesson’s Google Slides deck and Notion page. Lesson Studio fills in links from your open tabs.',
    stage: async ({click}) => click('tab-import'),
  },
  check: {
    step: 'Step 2 · Check',
    headline: 'See exactly what will go into Level Builder',
    sub: 'Speaker notes become formatted sections, with their icons, timing, callouts and levels.',
    stage: async ({scrollTo}) => scrollTo('Section: Sort the Plants'),
  },
  save: {
    step: 'Step 3 · Save',
    headline: 'Save only to a lesson you confirm is yours',
    sub: 'Choose the lesson, then check its resources and vocabulary against the course.',
    stage: async ctx => {
      ctx.click('tab-save');
      await ctx.wait(500);
      stageLesson(ctx);
    },
  },
  review: {
    step: 'Step 3 · Save',
    headline: 'Approve the list, then save once',
    sub: 'Every change is tried first and listed. After one save, the lesson is read back and checked.',
    stage: async ctx => {
      ctx.click('tab-save');
      await ctx.wait(500);
      stageLesson(ctx);
      stageReview(ctx);
      ctx.d.getElementById('review-h').scrollIntoView({block: 'start'});
      ctx.w.scrollBy(0, -112);
    },
  },
  report: {
    step: 'Built-in feedback',
    headline: 'Report a problem from any item',
    sub: 'The report fills in the lesson, links, item and step for you, so the team can follow up.',
    stage: async ctx => {
      ctx.scrollTo('Objectives');
      ctx.flagFor('Objectives').click();
      await ctx.wait(600);
      const note = ctx.d.getElementById('report-note');
      note.value =
        'The second objective should say the plan is checked with a partner.';
    },
  },
};

function stageLesson({d, el}) {
  d.getElementById('dest-status').textContent = '';
  d.getElementById('dest-open').hidden = true;
  d.getElementById('dest-found').hidden = false;
  d.getElementById('dest-info').replaceChildren(
    ...[
      ['Lesson', LESSON],
      ['Unit or course', 'Sample Course'],
      ['Lesson ID', '1234567'],
    ].flatMap(([k, v]) => [el('dt', k), el('dd', v)])
  );
  d.getElementById('own-lesson').checked = true;
  const check = d.getElementById('btn-check-shared');
  check.disabled = false;
  check.textContent = 'Check resources again';
  d.getElementById('shared-hint').hidden = true;
  const item = (name, url) => {
    const li = el('li');
    li.append(
      el('p', name, 'shared-name'),
      el('p', url, 'shared-url'),
      el('p', '✓ Already in Level Builder.', 'ok-text')
    );
    return li;
  };
  const ul = el('ul', null, 'shared-list');
  ul.append(
    item(
      'Resource: Planning a School Garden',
      'https://docs.google.com/presentation/d/sample-garden-deck/edit'
    ),
    item(
      'Resource: Garden Planning Sheet',
      'https://docs.google.com/document/d/sample-garden-sheet/edit'
    ),
    item(
      'Vocabulary: Criteria',
      'The rules you use to decide if something works.'
    )
  );
  d.getElementById('shared-out').replaceChildren(ul);
  const prepare = d.getElementById('btn-prepare');
  prepare.disabled = false;
  prepare.textContent = 'Prepare changes';
  d.getElementById('prepare-hint').hidden = true;
  const target = d.getElementById('save-target');
  target.textContent = `Saving to: ${LESSON} (ID 1234567) · confirmed as your lesson`;
  target.hidden = false;
}

function stageReview({d}) {
  renderReview(d.getElementById('review-out'), {
    baseline: {name: LESSON},
    expectedCounts: {activities: 3, sections: 6, callouts: 6, levels: 2},
    fieldChanges: [{label: 'Teacher overview'}, {label: 'Student overview'}],
    activityAdditions: [{activity: {name: 'Wrap Up'}}],
    changes: [{addLevels: [1, 2], section: 'Plan Your Bed'}],
    objectiveAdditions: [
      {
        objective: {
          description:
            'Sort plants into groups using sunlight and water needs.',
        },
      },
    ],
    sharedAdditions: [
      {kind: 'resources', record: {name: 'Garden Planning Sheet'}},
    ],
  });
  d.getElementById('approve-box').hidden = false;
  d.getElementById('approve').checked = true;
  const save = d.getElementById('btn-save');
  save.disabled = false;
  save.textContent = `Save 6 changes to ${LESSON}`;
  d.getElementById('expiry').textContent =
    'This review expires in 9 minutes. After that, prepare the changes again.';
  const msg = d.getElementById('save-msg');
  msg.textContent =
    'Ready. The editor was put back exactly as it was. Nothing is saved to the lesson yet.';
  msg.dataset.kind = 'ok';
}

const name = new URLSearchParams(location.search).get('shot') || 'check';
const shot = SHOTS[name];
document.getElementById('step').textContent = shot.step;
document.getElementById('headline').textContent = shot.headline;
document.getElementById('sub').textContent = shot.sub;

const frame = document.getElementById('panel');
frame.addEventListener('load', async () => {
  const w = frame.contentWindow,
    d = frame.contentDocument;
  const wait = ms => new Promise(r => setTimeout(r, ms));
  await wait(900);
  const heading = text =>
    [...d.querySelectorAll('h3, h4, h5')].find(h => h.textContent === text);
  const ctx = {
    w,
    d,
    wait,
    click: id => d.getElementById(id).click(),
    el: (tag, text, className) =>
      Object.assign(d.createElement(tag), {
        ...(text != null && {textContent: text}),
        ...(className && {className}),
      }),
    scrollTo: text => {
      const h = heading(text);
      w.scrollTo(0, h.getBoundingClientRect().top + w.scrollY - 124);
    },
    flagFor: text =>
      heading(text).closest('.lesson-item').querySelector('.flag-btn'),
  };
  await shot.stage(ctx);
  document.documentElement.dataset.ready = 'true';
});
frame.src = `/sidepanel/sidepanel.html?shot=${name}`;
