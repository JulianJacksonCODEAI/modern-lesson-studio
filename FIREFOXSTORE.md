# Firefox Add-ons listing: Lesson Studio

> Last updated: 2026-12-21, for version 1.14.4. Live listing: https://addons.mozilla.org/en-US/firefox/addon/lesson-studio/
> New versions go out automatically when a version tag is pushed (`RELEASING.md`), once the store secrets are in the repo. Until then the release run skips the upload (as it did for v1.14.2 to v1.14.4), so upload by hand. To upload by hand, use `build/lesson-studio-team-firefox-<version>.zip` only. Never upload `full-firefox`.
> Listing text and release notes never name a course, unit or lesson. The screenshots use a made-up sample lesson.

## Where each piece goes

Sign in at https://addons.mozilla.org/developers/, open **Lesson Studio**, then use **Edit Product Page**. Each section below names its field. Save each panel before moving on: the page saves one panel at a time.

1. **Describe Add-on** panel: Name, Add-on URL, Summary, Description, Categories, Tags.
2. **Additional Details** panel: Homepage, Support email, Support website, Contributions URL (leave empty).
3. **Media** panel: Icon (already set) and the five screenshots, each with its caption.
4. **Technical Details** panel: License, Privacy Policy.
5. **Manage Status & Versions** → the 1.9.1 version → **Compatibility**: tick **Firefox** only and untick **Firefox for Android**. 1.9.1's manifest no longer lists Android, but versions already on the site keep the Android badge until it's unticked there.
6. Upload a new version: **Upload New Version** → choose the zip → paste the release notes from `CHANGELOG.md` and the reviewer note below. Choose **On this site** (listed).

There is no video field on Firefox Add-ons. The tour video goes in the description as a link (see "Video" below).

## Describe Add-on

**Name**
Lesson Studio

**Add-on URL**
lesson-studio (keep it; changing it breaks links)

**Summary** (250 characters at most; this one is 217)
For Code.org curriculum writers: copy a lesson's Google Slides speaker notes and Notion page into a Level Builder lesson you own. Check exactly what will go in, approve the changes, then save once and have it checked.

**Description** (paste as is; Firefox allows simple HTML such as links and lists, and plain text works)

```text
Lesson Studio is for Code.org curriculum writers. It turns a lesson's Google Slides deck and Notion page into a Level Builder lesson plan, so you don't copy speaker notes, objectives and resources by hand.

Watch the 2-minute tour: VIDEO-LINK

It works in three steps in the Firefox sidebar:

1. Import. Paste the lesson's Slides and Notion links, or open them in the same window and Lesson Studio fills the links in. It only reads them: nothing in Slides or Notion changes.
2. Check. See exactly what will go into Level Builder: overviews, objectives, activities, sections with their timing, teaching tips and other callouts, levels, resources and vocabulary, formatted the way Level Builder shows them. Slides missing a title line are flagged. If something looks wrong, use Report on that item.
3. Save. Open your lesson in Level Builder and confirm it's yours. Lesson Studio looks up each resource and vocabulary word in the lesson's course, and you choose whether to add the missing ones. It tries the changes in the editor, puts the editor back exactly as it was and lists every change. After you approve the list, it saves once with Level Builder's own Save, then reads the lesson back and checks every field against what you approved. It never sends a save twice.

Also included:
- Report a problem from any item. The report fills in the lesson, links, item and step for you.
- Keyboard and screen reader support, and a dark theme that follows your system setting.

Who it's for: Code.org staff and contractors with edit access to Level Builder. Saving needs a Level Builder account; importing and checking work with any Google Slides deck that has speaker notes.

Privacy: what you import is kept only until you close the browser or choose Start over. Nothing is sent anywhere except the changes you approve to Level Builder, and a problem report when you choose to send one. Full policy: https://julianjacksoncodeai.github.io/modern-lesson-studio/privacy/

Source code: https://github.com/JulianJacksonCODEAI/modern-lesson-studio
```

**Categories**
Other. Firefox's extension categories have no education, productivity or workflow category, so Other is the honest fit. Leave the second category empty rather than pick one that doesn't match.

**Tags**
Choose from the tags Firefox offers. Add a work, productivity or education tag only if the list has one; skip tags that don't describe it.

## Additional Details

| Field | Value |
|---|---|
| Homepage | https://julianjacksoncodeai.github.io/modern-lesson-studio/ |
| Support email | (keep the one already set) |
| Support website | https://github.com/JulianJacksonCODEAI/modern-lesson-studio/issues |

## Media: screenshots

Upload in this order from `docs/images/store/`. Each is 1280×800 PNG and shows the real side panel with the made-up "Planning a School Garden" sample lesson. Rebuild them after UI changes with `node scripts/build.mjs && node scripts/store-shots/capture.mjs` (see `scripts/store-shots/README.md`).

| # | File | Caption |
|---|---|---|
| 1 | `01-import.png` | Paste the Slides and Notion links, or use the tabs you already have open. |
| 2 | `02-check.png` | Check shows exactly what will go into Level Builder, formatted the way it will show there. |
| 3 | `03-save.png` | Save only to a lesson you confirm is yours, and check its resources against the course. |
| 4 | `04-review.png` | Approve the list of changes, then save once. The lesson is read back and checked. |
| 5 | `05-report.png` | Report a problem from any item. The details of your run are filled in for you. |

## Technical Details

**License**
Currently "All Rights Reserved", which matches the repo (it has no license file). Changing it is a decision for Code.org, not a listing fix; leave it unless that's decided.

**Privacy Policy**
Paste the text of `docs/privacy/index.md` from "Lesson Studio is a browser extension…" to the end (leave out the front matter and the "Last updated" line), or use the field's link option if it offers one: https://julianjacksoncodeai.github.io/modern-lesson-studio/privacy/

## Video

The launch video is in Drive: "Lesson Studio Plugin Launch 2026-11-26 00.12.mp4" (shared with anyone who has the link). Before putting its link in the description, watch it for anything that shouldn't be public: course, unit or lesson names, students' or colleagues' names, internal links. If any appear, re-record it with sample content first. For a public listing, an unlisted YouTube upload plays more reliably than a Drive link. Replace VIDEO-LINK in the description with the link, or delete that line.

## Release notes (1.14.4, paste with the upload)

```text
Fixes since 1.14.1:
- Slides with no title line and no "Say" (for example a single "Do This" line) join the section before them instead of each becoming an untitled section. Their callouts go at the end of that section. Remarks sections and sections that link levels stay separate.
- Adding a new resource or vocabulary word no longer ends with "Adding a resource was not confirmed" when its name has common words like "what" or "the" or short words like "Part 2". If an add can't be confirmed, the message now names the item and says what happened.
- Objectives now add correctly on lessons that already have levels.
- Cleanup no longer fails on sections saved without Remarks.
- Notion vocabulary written as "word - definition" (dash, en dash, em dash or colon) is split into word and definition. Toggles after the list are no longer read as words. Definitions that repeat the word are shortened to Level Builder style, and each change is listed for review.
```

## Source code question (asked with each upload)
"Do you use code generators or minifiers, tools that combine files (such as webpack), template engines, or any other tool that generates code for the extension?" Answer **No**. The JavaScript, HTML and CSS ship as written; `scripts/build.mjs` only copies them and writes two JSON data files (`manifest.json` from the Chrome manifest, and `build-info.json`). If AMO asks for source anyway, link the repo at the version's tag.

## Notes to Reviewer (paste with each new version; keep it under 3,000 characters)

```text
Lesson Studio is a tool for the Code.org curriculum team. It reads a lesson's Google Slides speaker notes and Notion page and saves them into a Code.org Level Builder lesson the user owns.

Changed since 1.14.1: bug fixes only. No new permissions, hosts or data collection. Level Builder searches for resources and vocabulary now send only the words its search can match; the requests and endpoints are unchanged.

Source: https://github.com/JulianJacksonCODEAI/modern-lesson-studio (tag v1.14.4). Plain JavaScript modules copied as written: no bundler, transpiler or minifier. scripts/build.mjs copies the imported files and writes the Firefox manifest (scripts/firefox-manifest.mjs). Long lines come from long regular expressions and strings. To rebuild: npm install, then node scripts/build.mjs. Output: build/team-firefox.

No remote code: no eval or new Function, no scripts loaded from the network. fetch() only reads packaged files (shared/report-form.json, build-info.json).

Permissions:
- tabs: reads tab addresses and titles in the current window to fill in a Slides, Notion or Level Builder link and find the open lesson editor. For a View menu layout it also finds the imported deck's tab in other windows to move it. It doesn't read those pages.
- scripting: read-only scripts in the imported Slides deck and Notion page, and in the Level Builder lesson editor to read and save the lesson.
- storage: import and save records in session storage only (cleared when the browser closes).
- Host permissions: docs.google.com/presentation (deck), *.notion.so, *.notion.site and app.notion.com (page), levelbuilder-studio.code.org (read and save the lesson), docs.google.com/forms (problem report, only when the user sends one).

Data collection: websiteContent (required). Content is read only from the deck, page and lesson the user chooses, and saved only to their Level Builder lesson after they approve the change list. A report goes to the team's Google Form only when the user sends it. Privacy policy: https://julianjacksoncodeai.github.io/modern-lesson-studio/privacy/

Testing: saving needs a Level Builder account with edit access to a lesson, which reviewers won't have. Import and Check work with any Google Slides deck that has speaker notes: open the sidebar, paste the deck's link (or have the deck open in another tab), click Import, then open the Check tab. Without an open Level Builder lesson, the View menu's layouts are greyed out with a note saying why.
```
