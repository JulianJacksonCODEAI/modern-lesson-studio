# Firefox Add-ons listing: Lesson Studio

> Last updated: 2026-11-29, for version 1.9.1. Live listing: https://addons.mozilla.org/en-US/firefox/addon/lesson-studio/
> Upload `build/lesson-studio-team-firefox-<version>.zip` only. Never upload `full-firefox`.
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

## Release notes (1.14.1, paste with the upload)

```text
New since 1.9.1:
- View menu at the top of the sidebar: show the lesson, the slides, or both in two windows, to compare the slides with the lesson.
- Put the changes in the editor: Lesson Studio fills the open Level Builder editor with the reviewed changes and stops. Check the editor, click Level Builder's own Save, then use Check my save to confirm it. Put the editor back undoes the fill. Lesson Studio can still save for you.
- Each "Say" in the speaker notes becomes its own section with Remarks ticked, with or without the microphone icon.
- Importing without a Notion page no longer erases the lesson's overviews, purpose and preparation. The review says Replace or Add for each field it would change.
- A resource or vocabulary name shared by many records (such as "Activity Guide") is skipped and listed to add by hand, instead of stopping the check.
- Each change in the review names the slide it came from. The title slide no longer needs speaker notes.
```

## Notes to Reviewer (paste with each new version)

```text
Lesson Studio is a tool for the Code.org curriculum team. It reads a lesson's Google Slides speaker notes and Notion page and saves them into a Code.org Level Builder lesson the user owns.

What changed for review since 1.9.1: no new permissions. The View menu moves the deck and lesson tabs between windows and resizes windows (tabs.move, windows.create, windows.update). "Put the changes in the editor" uses the same scripting in the Level Builder editor as before, but fills the form without saving.

Source: https://github.com/JulianJacksonCODEAI/modern-lesson-studio (tag for this version, for example v1.14.1). The add-on is plain JavaScript modules copied as written. There is no bundler, transpiler or minifier: scripts/build.mjs only copies the files the sidebar and background script import, then writes a Firefox manifest (scripts/firefox-manifest.mjs). A few files have long lines because of long regular expressions and strings, not minification. To rebuild: npm install, then node scripts/build.mjs. Output: build/team-firefox.

No remote code. There is no eval or new Function, and no scripts are loaded from the network. The only fetch() calls read files packaged with the add-on (shared/report-form.json, build-info.json).

Permissions:
- tabs: reads the addresses and titles of tabs in the current window, so it can fill in a Slides, Notion or Level Builder link and find the open lesson editor. Only those three sites' addresses are used. When the user picks a layout from the View menu, it also looks for the imported deck's tab in other windows, so it can move that tab. It doesn't read those pages.
- scripting: runs read-only scripts in the Slides deck and Notion page the user imports, and in the Level Builder lesson editor to read and save the lesson.
- storage: keeps the import and save records in session storage only (cleared when the browser closes).
- Host permissions: docs.google.com/presentation (read the deck), *.notion.so, *.notion.site and app.notion.com (read the page), levelbuilder-studio.code.org (read and save the lesson), docs.google.com/forms (send a problem report only when the user chooses Report a problem).

Data collection: websiteContent (required). Page content is read only from the deck, page and lesson the user chooses. It is saved only to that user's Level Builder lesson after they approve the change list. A report goes to the team's Google Form only when the user sends it. Privacy policy: https://julianjacksoncodeai.github.io/modern-lesson-studio/privacy/

Testing: saving needs a Code.org Level Builder account with edit access to a lesson, which reviewers won't have. Importing and Check can be tried with any Google Slides deck that has speaker notes. Open the sidebar, paste the deck's link (or have the deck open in another tab) and click Import, then open the Check tab. The View menu needs an open Level Builder lesson, so without one its layouts are greyed out with a note saying so.
```
