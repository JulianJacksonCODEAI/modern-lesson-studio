# Chrome Web Store listing: Lesson Studio

> Last updated: 2026-12-21, for version 1.14.4. New versions go out automatically when a version tag is pushed (`RELEASING.md`), once the store secrets are in the repo. Until then the release run skips the upload (as it did for v1.14.2 to v1.14.4), so upload by hand. To upload by hand, use `build/lesson-studio-chrome-store-<version>.zip` only: the team build with `manifest.json` at the root. The store refuses a zip with files outside the extension's folder. `build/full` and the full zip must never be uploaded.

## Store listing

**Extension name**
Lesson Studio

(The same as `name` in `manifest.json`. The store shows the manifest's name, so change both together.)

**Short description** (132 characters at most; this is `description` in `manifest.json`)
Copies a lesson's Google Slides speaker notes and Notion page into a Code.org Level Builder lesson, with a checked save.

**Detailed description**

Lesson Studio is for Code.org curriculum writers. It turns a lesson's Google Slides deck and Notion page into a Level Builder lesson plan, so you don't copy speaker notes, objectives and resources by hand.

It works in three steps in Chrome's side panel:

1. Import. Open the lesson's Slides deck and import it, then do the same with its Notion page. Lesson Studio only reads them; nothing in Slides or Notion changes.
2. Check. See exactly what will go into Level Builder: overviews, objectives, activities, sections with their timing, teaching tips and other callouts, resources and vocabulary. Nothing can be edited here. If something looks wrong, use Report on that item.
3. Save. Open the lesson in Level Builder and confirm it's yours. Lesson Studio looks up each resource and vocabulary word in the lesson's course, and you choose whether to add the missing ones. It then tries the changes in the editor, puts the editor back exactly as it was and lists every change. After you approve the list, it saves once, using Level Builder's own Save, then reads the lesson back and checks every saved field against what you approved. It never sends a save twice.

Also included:
- Read-only AI suggestions (a quality check and vocabulary definitions) using Chrome's built-in AI, which runs on your computer. Suggestions are never added to the lesson.
- Report a problem, which sends the details of your run to the CodeAI team.
- Keyboard and screen reader support, and a dark theme that follows your system setting.

Privacy: the lesson you import is kept only until you close the browser or choose Start over. AI runs on your computer. Nothing is sent anywhere except the changes you approve to Level Builder, and a problem report when you choose to send one (it goes to the CodeAI team's Google Form with your code.org email address). Full policy: https://julianjacksoncodeai.github.io/modern-lesson-studio/privacy/

Questions and issue reports: https://github.com/JulianJacksonCODEAI/modern-lesson-studio/issues

**Category**
Productivity (Workflow & Planning). Earlier drafts used Developer Tools; curriculum writers are the audience.

**Single purpose**
Copies a lesson's content from Google Slides and Notion into a Code.org Level Builder lesson the user chooses, and checks the save.

**Primary language**
English

## Graphics and assets

| Asset | Size | Status | File |
|-------|------|--------|------|
| Store icon | 128×128 PNG | ✅ Ready | `icons/icon-128.png` |
| Screenshots 1–5 | 1280×800 | ✅ Ready | `docs/images/store/1.14.0/01-import.png`, `02-split-view.png`, `03-check.png`, `04-teaching-guide.png`, `05-review-save.png` |
| Small promo tile | 440×280 | ⬜ Not made (optional) | `promo/tile-small.png` |
| Marquee promo tile | 1400×560 | ⬜ Not made (optional) | `promo/tile-marquee.png` |

### Screenshots
From 1.14.0 the Chrome listing uses `docs/images/store/1.14.0/`: Julian's captures of a real CSP lesson (U1L7 AI Lab) in his sandbox lesson, captioned, with his profile photo pixelated. Fine for a code.org-private listing; switch back to the sample-lesson set if the listing goes public. The older five (made from a made-up sample lesson by `scripts/store-shots/capture.mjs`, captions in `FIREFOXSTORE.md`) stay for the Firefox listing. The Chrome Web Store takes up to five.

## Permissions justification

> Updated 2026-11-23 for version 1.6.0.

| Permission | Type | Justification |
|------------|------|---------------|
| `scripting` | permissions | Runs the read-only exporter in the open Google Slides or Notion tab when the user clicks Import, and runs the lesson reader and save control in the Level Builder lesson the user chose, after the user approves a save. |
| `storage` | permissions | Keeps the imported lesson, save records and unsent problem reports for the browser session (`chrome.storage.session`, cleared when the browser closes) so work survives closing the panel. Settings (the AI choice) are kept in `chrome.storage.local`. |
| `tabs` | permissions | Finds the open Level Builder lesson editor by its address, and checks the tab is still that lesson before every read or save. |
| `sidePanel` | permissions | Shows Lesson Studio in Chrome's side panel next to Slides, Notion and Level Builder. |
| `https://docs.google.com/presentation/*` | host_permissions | Reads the open Slides deck's speaker notes when the user clicks "Import the open Slides deck". |
| `https://docs.google.com/forms/*` | host_permissions | Fills in and sends the CodeAI team's "Report a problem" Google Form when the user sends a report. |
| `https://levelbuilder-studio.code.org/*` | host_permissions | Reads the lesson the user chose and confirmed is theirs, adds any resources or vocabulary they chose to add to its course, and saves the approved changes to it. |
| `https://*.notion.so/*`, `https://*.notion.site/*`, `https://app.notion.com/*` | host_permissions | Reads the open Notion lesson page when the user clicks "Import the open Notion page". |

Remote code: none. All code ships in the package.

## Privacy and data use

### Data collection

**Does the extension collect user data?** Yes, only when the user sends a problem report.

In the dashboard's data-usage form, tick:
- **Personally identifiable information:** the user's code.org email address, recorded by the team's Google Form with each report.
- **Website content:** the report's lesson title and links, Slides and Notion links, the flagged item's text and the user's note.

Leave every other category unticked.

Everything else stays in the user's browser. The imported lesson, save records and unsent reports are kept in memory for the browser session (`chrome.storage.session`) and are deleted when the browser closes, when the user chooses "Start over", or when the report is sent. Nothing from a lesson is written to disk. AI features use Chrome's on-device model, so curriculum text is not sent to any AI service. Reports are filled into the Google Form on the page, not passed in its link, so report text does not land in browser history. No third-party telemetry or tracking exists.

### Data use certification
- [x] Data is NOT sold to third parties
- [x] Data is NOT used for purposes unrelated to the extension's core functionality
- [x] Data is NOT used for creditworthiness or lending purposes

## Privacy policy

**Privacy policy URL**
https://julianjacksoncodeai.github.io/modern-lesson-studio/privacy/

> Published with GitHub Pages from `docs/privacy/index.md` on `main` (Cayman theme). Update its "Last updated" line whenever what Lesson Studio reads, stores or sends changes.

## Distribution

**Visibility:** **Unlisted** (live 2026-12-08). Only people with the link can find it: https://chromewebstore.google.com/detail/lesson-studio/jjigiopfcamaecolkchbdnohgaibeifh (item ID `jjigiopfcamaecolkchbdnohgaibeifh`). Only code.org staff can use Level Builder, so a public listing would offer the extension to people who can't use it. A private listing limited to the code.org Google Workspace domain needs a developer account in that domain.
**Regions:** All regions

## Developer info

**Publisher name**
CodeAI Curriculum Team

**Contact email**
developer@code.org (confirm this inbox is monitored before submitting)

**Support URL**
https://github.com/JulianJacksonCODEAI/modern-lesson-studio/issues

## Version history

| Version | Date | Changes | Store status |
|---------|------|---------|--------------|
| 1.0.0 | 2026-11-21 | First AntiGrav interface: side panel, AI copilot, studio, staging. | Draft, not submitted |
| 1.1.0 | 2026-11-22 | Team build: Import → read-only Check → Save, with the prototype's tested save and readback; Report a problem. | Draft, not submitted |
| 1.5.0 | 2026-11-23 | AI runs only on the user's computer (Gemini removed); security audit fixes. | Not submitted |
| 1.6.0 | 2026-11-23 | Lesson data kept only for the browser session; reports filled on the form's page; accessibility and security audit fixes; save check accepts Level Builder's equivalent values. | Ready to submit after screenshots |
| 1.14.0 | 2026-12-07 | View menu (Lesson, Slides, Split view, Two windows); fill the editor and let the author save; Say sections with Remarks ticked; front matter kept without a Notion page. First upload, as `lesson-studio-chrome-store-1.14.0.zip`. | Submitted 2026-12-07; listing live (unlisted) 2026-12-08 |
| 1.14.4 | 2026-12-21 | Fixes from 1.14.1 to 1.14.4 (see "What's new" below). No new permissions. | Tagged 2026-12-21; release run skipped the upload (no secrets), upload by hand |

## What's new (1.14.4)
Paste into the "What's new" field when submitting the new package.

```text
Fixes:
- Slides with no title line and no "Say" (for example a single "Do This" line) join the section before them instead of each becoming an untitled section. Their callouts go at the end of that section. Remarks sections and sections that link levels stay separate.
- Adding a new resource or vocabulary word no longer ends with "Adding a resource was not confirmed" when its name has common words like "what" or "the" or short words like "Part 2". If an add can't be confirmed, the message now names the item and says what happened.
- Objectives now add correctly on lessons that already have levels.
- Cleanup no longer fails on sections saved without Remarks.
- Notion vocabulary written as "word - definition" (dash, en dash, em dash or colon) is split into word and definition. Toggles after the list are no longer read as words. Definitions that repeat the word are shortened to Level Builder style, and each change is listed for review.
```

## Review notes

### Notes for the reviewer
Updated for 1.14.4. Paste into the dashboard's test instructions.

```text
Lesson Studio is an internal tool for Code.org curriculum staff. It copies a lesson's Google Slides speaker notes and Notion page into a Code.org Level Builder lesson the user owns, then checks the save.

Changed since 1.14.0: bug fixes only. No new permissions, hosts or data use.

Testing: saving needs a Code.org Level Builder account with edit access to a lesson (staff only). Without one, Import and Check work with any Google Slides deck that has speaker notes: click the toolbar icon to open the side panel, paste the deck's link (or open the deck in another tab) and click Import, then open the Check tab. The View menu needs an open Level Builder lesson, so without one its layouts are greyed out with a note saying so.

Permissions: tabs finds the open deck, Notion page and Level Builder lesson by address; when the user picks a layout from the View menu, it moves the deck and lesson tabs or their windows (Split view uses chrome.tabs.createSplit, Chrome 155 and later). scripting runs read-only exporters in the deck and Notion page the user imports, and reads, fills and saves the Level Builder lesson the user confirmed is theirs. storage keeps the import in session storage only. sidePanel shows the panel.

No remote code: everything ships in the package, with no eval and no scripts loaded from the network.

Source: https://github.com/JulianJacksonCODEAI/modern-lesson-studio (tag v1.14.4). Privacy policy: https://julianjacksoncodeai.github.io/modern-lesson-studio/privacy/
```

### Known limits
- Saves go to any lesson the user confirms is theirs (shown with its name, unit and ID). Lesson Studio can't tell an official lesson from a draft by its link, so the confirmation is the safeguard. The review team may ask about this.
- Levels named in slide text ("Lesson 7, Levels 1–5") are linked only into empty level groups, and only after each name is checked in Level Builder; the rest are listed to add by hand.
- Before submitting: take the three screenshots, decide the visibility, and confirm the contact email.
