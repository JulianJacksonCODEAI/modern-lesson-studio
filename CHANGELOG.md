# Changelog

All notable changes to Lesson Studio. Versions follow [Semantic Versioning](https://semver.org/): MAJOR for changes that break how the team works or what gets saved, MINOR for new features, PATCH for fixes. The version lives in `manifest.json`, and both builds report it in `build-info.json`.

Release steps: bump `manifest.json`, update the privacy page (`docs/privacy/index.md`: its "Last updated … (version X.Y.Z)" line, plus its text if what Lesson Studio reads, stores or sends changed; the build fails if the version doesn't match), add a section here, merge the pull request, then tag the merge commit `vX.Y.Z`. Pushing the tag sends the team build to the Chrome Web Store and Firefox Add-ons for review (`RELEASING.md`).

## [Unreleased]

## [1.14.4] - 2026-12-21

### Fixed
- A slide with no heading and no Say, such as "☑️ Do This: Introduce the Question of the Day.", no longer becomes an "Untitled section" of its own. It joins the section before it in the same activity, and its callouts go at the end of that section, where Level Builder shows callouts anyway. Remarks (Say) sections and sections with level links stay separate. From two reports on "AI's Role in Society".
- Adding a new resource or vocabulary word could end with "Adding a resource to Level Builder was not confirmed". Level Builder's search requires every word of the name, and words it can't search ("the", "what", words under three letters, a short last word like "Part 2") match nothing, so a resource that was just created was never found. Searches now use only the words Level Builder can match; matching is still exact. The message now names the item and says whether Level Builder refused it or accepted it but couldn't find it. From a report on "Tracking What Changes".

## [1.14.3] - 2026-12-09

### Fixed
- Vocabulary from a Notion page written as "word - definition" (also with an en dash, em dash or colon) is now split into word and definition. Before, Save → Check resources showed "Can't be added automatically (New vocabulary needs a word and definition.)" for each word, because only "word: definition" was understood. Hyphens inside a word ("if-then") don't split.
- The Notion vocabulary list now ends at the next heading or at a callout or toggle line (">"). Before, the toggles after the list ("Lesson Outline", "Level Progression") were read as vocabulary words. Seen on "Lesson SC2.1 Making Sprites Talk".
- A Notion definition that repeats its word ("A program is a set of instructions …") is shortened to Level Builder style ("A set of instructions …"). Only when "is" or "are" is followed by a, an or the; each change is listed under "Things to look at" in the Check step.
## [1.14.2] - 2026-12-09

### Fixed
- Adding objectives failed on lessons that have levels ("Outside edits appeared while creating the objective"). A new objective row shows one level checkbox per lesson level, and the save engine counted those as outside edits. The engine now leaves the objectives table's controls out of its page-control check; objectives stay protected through their own text and level links, as before. Checked live on sandbox lesson 11.
- Prepare failed on lessons with sections saved without Remarks ("Outside changes prevent level rehearsal cleanup"). Level Builder serializes such a section's remarks as `null` until its checkbox is touched, then `false`; putting the editor back looked like an outside edit. The editor reader now reads `null` as `false`, as the saved-lesson check already did. That cleanup message, and the staged level-link one, now name what differed.
- Live test (2026-12-09, team build 1.14.2, sandbox lesson 11 with 4 levels, AI in Your Program Lesson 1 deck and Notion page): Prepare added the 3 Notion objectives, passed, and put the editor back exactly; nothing was saved.
- When the editor has unsaved changes, the message now says where (counting from 1, as Level Builder does), whether the item is only in the editor or only in the saved lesson, and what to do: save or reload the lesson, then prepare again.

### Changed
- Docs: the README and `CHROMEWEBSTORE.md` point Chrome users to the unlisted Chrome Web Store listing. No change to the extension itself.

### Removed
- The build no longer makes the team share zip (`lesson-studio-team-<version>.zip`) or its install guide (`docs/INSTALL-team.txt`). The team installs from the Chrome Web Store (Chrome, Edge, Brave, Arc, Opera) and Firefox Add-ons, which update on their own. The store zip, the Firefox zip and the full zip are unchanged.

## [1.14.1] - 2026-12-07

### Changed
- The build moves zips from earlier versions into `build/_ARCHIVE`, so `build/` only holds the current version's files.

### Added
- The build also makes `lesson-studio-chrome-store-<version>.zip`: the team build alone, with `manifest.json` at the root, for the Chrome Web Store. The store refused the team share zip ("Files outside directory with manifest lesson-studio/ are not allowed") because its install guide sits next to the extension's folder. No change to the extension itself.

### Fixed
- Firefox: the manifest sets `gecko_android.strict_min_version` to 142.0. Without it, the add-on store's validator applied the desktop minimum (140) to Firefox for Android, which only supports `data_collection_permissions` from 142, and failed the upload. The add-on still isn't offered for Android.

## [1.14.0] - 2026-12-07

### Added
- **View** menu at the top of the panel, on every step, with four layouts for comparing the slides with the lesson:
  - **Lesson**: the Level Builder lesson in front, with the panel beside it.
  - **Slides**: the deck in front, in the lesson's window, with the panel beside it. A deck open in another window moves into this one; a closed deck opens from its link.
  - **Split view**: the deck on the left and the lesson on the right in one window, using Chrome's split view (Chrome 155 and later). The deck takes the lesson tab's tab group and pinned state so the two can be split. Hidden where the browser can't split tabs (Firefox for now).
  - **Two windows**: the deck on the left half of the screen and the lesson and panel on the right, as the 1.12.0 button did.
  Choosing a layout separates any split view first. Only Two windows changes window sizes.

### Changed
- The "Put the slides and lesson side by side" button on the Save step is replaced by the View menu.
- Check no longer warns that slide 1 has no speaker notes: it's the title slide. Other slides without notes are still listed.
- Privacy page: Lesson Studio looks for the imported deck's tab in any window when you choose a layout from View.

## [1.13.0] - 2026-12-06

### Added
- **Put the changes in the editor** (Save step) is now the main way to save. Lesson Studio fills the open Level Builder editor with the reviewed changes and stops. Nothing is saved: compare the editor with the slides, then click Level Builder's own **Save and Keep Editing**, or click **Put the editor back** to undo the fill. **Check my save** then reads the saved lesson and says whether it matches the review, or lists what differs.
- Put the editor back refuses once Level Builder has saved a change to the lesson, and points to Check my save instead.

### Changed
- Lesson Studio's own save moved under "Or let Lesson Studio save for you", with its warning and confirm box. It works as before.
- While the editor is filled, Prepare changes and Lesson Studio's own save are locked, so the fill can't be stacked or saved twice.

## [1.12.0] - 2026-12-04

### Added
- **Put the slides and lesson side by side** (Save step): opens the imported deck in a window on the left half of the screen and the Level Builder lesson on the right, so the slides can be compared with the editor. A deck tab in the lesson's window moves to its own window; a closed deck opens from its link. It only moves and resizes windows, and needs no new permission.

### Changed
- Each section change in the review names the slide it came from ("· slide 4"), for updated sections, added sections and added callouts.

## [1.11.0] - 2026-12-04

### Changed
- Each Say in the speaker notes becomes its own section with **Remarks** ticked, holding only the words the teacher says (no icon, no "Say:" label), as the lesson plan page rule asks. A Say is a line that starts with 🎙️ or with a plain "Say:" label (bold or not); "Say" without a colon is ordinary text. The next tagged or labeled line (☑️ Do This, 💬 Discuss, a plain "Do This:" and so on) starts a new section. The slide's title and minutes stay on its first section, and if the notes open with a Say, the Say fills that titled section. Callouts and level links stay with the slide's last section. Check shows these sections as "Remarks" with "Remarks ticked".
- Sections split off at a Say have no title by design, so they don't count toward the "no Title (N minutes) line" warning.
- Because Level Builder sections are matched by position, importing onto a lesson saved before this version moves section text down where Say sections are added. The review lists every section it updates.

## [1.10.0] - 2026-12-04

### Fixed
- A lesson field the import leaves blank no longer erases what Level Builder has. Importing a deck without its Notion page used to save blank Overview, Student Overview, Purpose, Preparation and Assessment Opportunities over text already typed into the lesson. Now a blank field keeps Level Builder's text, and only fields with imported text can change. The review lists the kept fields.
- "Shared-record search is incomplete" no longer stops the whole resource check. When a resource or vocabulary name matches 40 or more records in the course (a generic name like "Activity Guide"), Lesson Studio can't tell whether it's already there or pick the right one, so that item is marked "Couldn't check" and skipped, and the rest are checked as usual. Skipped items are listed to add by hand after saving.

### Changed
- The review says "Replace Overview" (or Student Overview, Purpose, Preparation, Assessment Opportunities) when saving would put imported text in place of text the lesson already has, and "Add …" when the field was empty. A red box lists the replaced fields, with the current and new text to compare.
- The Save step says saving changes the lesson right away. The "Kept from the lesson" note no longer says Lesson Studio deletes nothing; it says it doesn't delete activities, sections, callouts or level links.
- The Notion field says that without a Notion page, the lesson keeps the overviews, purpose and prep it has in Level Builder.
- Check's "Things to look at" no longer says "teacherOverview is missing. Add or explicitly review this field." It now says the import has no Overview (or Student Overview, Preparation), so the lesson keeps what Level Builder has, and that importing the Notion page fills it in.
- Install guide in the team zip (`docs/INSTALL-team.txt`): Firefox users install from the [Firefox Add-ons store](https://addons.mozilla.org/en-US/firefox/addon/lesson-studio/) instead of a file in the zip, and the Import step describes the link fields from 1.9.0 (paste a link or let Lesson Studio fill it in from an open tab) instead of the old "Import the open …" buttons. No code changes.

## [1.9.1] - 2026-11-29

### Changed
- Firefox: the add-on no longer says it works on Firefox for Android, which has no sidebar.
- Store listing: five 1280×800 screenshots from a made-up sample lesson (`docs/images/store/`, made by `scripts/store-shots/capture.mjs`), Firefox listing text, reviewer note and steps in `FIREFOXSTORE.md`, and a product page with the screenshots on the GitHub Pages site. The preview server's `--sample` option serves the sample lesson and the screenshot frames.

## [1.9.0] - 2026-11-26

### Changed
- One link field for each source. Slides, Notion and Level Builder each have a field you can paste a link into, or Lesson Studio fills it in from a matching tab open in the same window (`Found the open deck: "…" · Use it`). Import reads that tab if it's open, otherwise opens the link in a new tab and reads it there, so you no longer have to switch to the deck or page first. Links match even with `#slide=…`, `?usp=sharing` or a `/u/1/` account path, and a pasted Level Builder link reuses the lesson's open editor tab.
- Each field says what's wrong with a link on the field itself, for example "That's a Google Docs link, not a Slides deck".
- The privacy page says the side panel uses the addresses and titles of open Slides, Notion and Level Builder tabs to fill in links.

## [1.8.0] - 2026-11-25

### Changed
- The build also makes `build/lesson-studio-full-<version>.zip` (the full build under `full/`, checked like the team zip), instead of it being zipped by hand.
- The build (and so CI) fails if the privacy page's "Last updated" version doesn't match `manifest.json`. The page now says 1.7.0 and mentions that level search reads level names from Level Builder.
- Check shows the lesson formatted instead of as raw Markdown: bold, italics, lists and links render, and the speaker-note icons show as the emoji the author typed (🎯 💬 💡 ☑️ 📄 🔁 💻) instead of `<i class="fa-…">` tags. A "Show the Markdown source" switch shows the exact text that will be saved. Rendering builds DOM nodes (no `innerHTML`), and images show as links, so Check makes no requests to image hosts.
- Check groups slides with no "Title (N minutes)" line into one warning ("7 slides … (slides 3, 4, 5, 8, 9, 13, 14)") instead of one line per slide, and tags each of those sections "No title line".
- Resources in Check show as named links instead of bare URLs. The warning box uses a full tinted border instead of a left stripe.
- Check: Report buttons only outline on the item you're on (each keeps its own label for screen readers), callouts sit in a section as tinted blocks instead of cards inside cards, and "Looks right — go to Save" stays in view at the bottom of the page. The AI box is marked Optional.
- Save: the cards are numbered 1 to 3. A "Saving to" line names the lesson, its ID and whether you confirmed it's yours. Check resources and Prepare say why they're disabled. The Save button is full width and says what it saves ("Save 5 changes to …"), and the 10-minute review counts down.
- Clearer wording: the level group title is marked optional and explained, the lesson link field says where to copy the link, the sandbox lessons say which one is for tests, Check's empty state has a Go to Import button, and the header shows which Level Builder lesson the import goes to.
- Type: step titles lead at 1.25× the body text, and Check no longer skips from h1 to h3.
- One primary button at a time on Import, Start over set apart, readable placeholders in dark mode, long links wrap, and the toast stays clear of the action bar.
- Full build: the wide editor's 10–11px text is 12px, and two button colours now meet 4.5:1 contrast with white text.

## [1.7.0] - 2026-11-23

Link existing levels to the lesson. Also includes the changes below that were waiting for a release (one engine home, privacy page, CI, code style).

### Added
- **Levels card** in the Save step, for slides whose speaker notes send students to levels ("Lesson 16, Levels 2-4"). Each level gets its exact Level Builder name from, in order: the Notion page's Levels list (`- Level 2: <name>`), a search of Level Builder's levels (the editor's own Add Levels search, read-only), or typing it. **Check level names** confirms each name with Level Builder before Prepare; Prepare waits until every named level is checked.
- Checked levels are linked into the section's level group when that group is empty, numbered by their position in the whole lesson, then saved and read back like every other change.
- Levels that can't be linked (skipped, not found, or the group in Level Builder already has other levels) are listed after preparing and after saving, with a Copy name button, to add by hand.
- Each slide's levels become one level group (progression) in its section, with an optional **Level group title** (Level Builder's Progression Title).
- A level name given to two levels is flagged, and Prepare waits until each level is used once. Levels already used elsewhere in the unit are still caught by Prepare.
- Search results drop levels already used in the card.
- **Kept from the lesson** warning before saving: lists content the Level Builder lesson keeps that isn't in the import (extra sections and activities, extra callouts, level links), since Lesson Studio never deletes anything. Found in a live test where an earlier test's section stayed in sandbox lesson 11.
- Engine: a read-only `search-levels` action in the editor bridge (lists level names that contain a query; nothing is added and the editor must be unchanged afterwards).

### Changed
- The Check step's note for these slides now points to the Levels card.
- The "Not copied" lists stay visible after the save.

### Also in this release: one home for the engine

The prototype repo `jacksj12/codeai-levelbuilder-prototype` is retired; this repo is now the only place the save engine is fixed and tested.

### Changed
- Engine updated to the prototype's last version, 0.15.5: accessibility changes to the full build's workspace, workflow, transfer, Notion and publish pages (page titles per view, skip link, labelled dialogs, focus returned after saving a flag, larger text and targets that follow the system text size) and a content security policy on the local preview server. No save logic changed.
- The engine's design notes and live acceptance records moved to `docs/engine/`.
- Privacy policy published with GitHub Pages at https://julianjacksoncodeai.github.io/modern-lesson-studio/privacy/ (source `docs/privacy/index.md`, Cayman theme; `PRIVACY.md` links to it). The store listing's privacy and support links point to this repo.

### Added
- Code style from code.org: Prettier (code-dot-org's apps settings) and ESLint (code-dot-org's root rules, allowing `x == null` and bare `catch {}` as the Airbnb guide does). Every JS, CSS and HTML file is reformatted, every block has braces, and dead code ESLint found is removed. CI and `build.ps1` check formatting and lint; `npm run format` and `npm run lint` run them locally.
- CI: a GitHub Actions workflow (`.github/workflows/ci.yml`) runs the unit tests, both builds with their checks, and Mozilla's extension checker on every pull request and every push to `main`.

### Removed
- `_legacy/`, the earlier AntiGrav side panel, popup and engine copy (never shipped; kept in git history).

## [1.6.0] - 2026-11-23

Lesson data is no longer kept on disk, plus accessibility and security audit fixes.

### Changed
- Lesson data (the imported deck and Notion page, the save engine's records and receipts, unsent problem reports, and the studio draft) is kept in `chrome.storage.session`, so it is deleted when the browser closes. Data saved to disk by earlier versions is moved there on first open and deleted from disk. Settings (AI choice, Notion token) stay on disk. Trade-off: a browser restart in the middle of a lesson means importing again, and an unsent report is lost if the browser closes first.
- Store listing notes: the data-usage answer is now "Yes" (email and report content, only when a report is sent); the side panel says imports are kept only until the browser closes or Start over.

### Fixed
- The after-save check no longer reports "A saved teaching field differs from its exact reviewed value" when Level Builder returns the same value in another form the whole-lesson check already accepts (minutes as a digit string, an empty field as null). A real difference now names the field and shows both values.
- Problem reports are filled into the Google Form on the page instead of passed in its link, so report text no longer lands in browser history. The pre-filled link is used only if filling fails. Multi-line fields are joined with " | " (the form's questions are short answers). Answers are also written to the form's submitted fields directly, because Chrome can hold back the page's own copy in a background tab; a question that still doesn't take is named in the error. "Record my email" is ticked in the "Send it in Google Forms" fallback too, and is read from the form's email field, since the box's checked state can lag.
- Side panel: the step tabs always have tab roles and `aria-controls`; the search for a lesson editor waits until the Save step stays open, so arrowing past it doesn't start one; decorative ⚑ and → symbols are hidden from screen readers.
- Studio (full build): icon-only buttons have names (for example "Delete word: model"); the Notion URL field has a label; the lesson title field has a name; the import dialog is a labelled dialog that takes focus, closes on Escape and returns focus; the file drop zone works from the keyboard; focus outlines and reduced motion are supported; decorative emoji are hidden from screen readers; inline styles moved to the stylesheet.
- Studio: deleting an objective, resource, word or activity now uses the button's own index even when the click lands on its icon.
- Studio: the audit score and grade are escaped like other inserted text.

## [1.5.0] - 2026-11-23

Security audit follow-up. AI now runs only on the user's computer; a Code.org-hosted AI relay may come later.

### Removed
- Gemini: the full build's API key setting, the Gemini code path and the `generativelanguage.googleapis.com` host permission. Lesson text is no longer sent to any cloud AI. A Gemini key saved by an earlier version is deleted from the browser the next time the AI settings load.
- The wide editor's old Level Builder staging window. Nothing opened it, but it could write to Level Builder without the "this is my lesson" confirmation. Saving stays in the side panel's Save tab.

### Changed
- AI choices are now Automatic, Chrome built-in AI or Rules only. If built-in AI isn't available, the rules engine runs.
- The Report dialog says that your code.org email is recorded with the report.
- Notion token: a "Forget Notion token" button deletes it, and saving an empty box deletes it instead of storing an empty value.

### Fixed
- Wide editor: activity and section durations show only as whole minutes, resource links open only if they are http(s), and text escaping also covers single quotes, so imported or AI-written text can't add markup to the page.

## [1.4.2] - 2026-11-22

### Fixed
- Firefox builds now need Firefox 140 or later (Firefox for Android 142), the first versions that support the data-collection declaration. Clears Mozilla's two "strict_min_version" warnings on upload.
- Saving a new activity with new sections no longer reports a false mismatch: Level Builder stores those sections' durations as text ("5"), which the check now treats as the reviewed number. Found in a live save to sandbox lesson 11.
- When a new section does fail the check, the message now names each differing field with its saved and reviewed values.

## [1.4.1] - 2026-11-22

### Changed
- New icon: a slide card behind a Level Builder lesson card marked "LB", with a green check badge for the checked save, in the panel's blue. At 16 and 32 px it shows just the LB card so it stays readable. Adds 32 px and 96 px sizes for Windows and Firefox.

## [1.4.0] - 2026-11-22

### Added
- Firefox: `build.ps1` also makes `build/team-firefox` and `build/full-firefox` (same files, Firefox manifest: sidebar instead of side panel, background script, fixed add-on IDs, Firefox 128 or later) and `build/lesson-studio-team-firefox-<version>.zip` for signing on addons.mozilla.org. Mozilla's `web-ext lint` runs in the build: the team build must have no errors or warnings, the full build no errors.
- An "Allow access" banner appears when the browser hasn't granted access to Slides, Notion and Level Builder (Firefox asks after install; Chromium grants it at install, so it never shows there).
- The install guide covers Edge, Brave, Arc, Opera and Firefox.
- The Save tab's lesson field accepts unit and course lesson links (`/s/<unit>/lessons/<n>/edit`, `/courses/<course>/units/<u>/lessons/<n>`): Lesson Studio opens the page, reads the lesson's ID and switches to its editor.

### Changed
- Page reads that Lesson Studio runs inside Level Builder and Google Slides use the page's own `fetch` in Firefox (`content.fetch`) so they carry the user's sign-in. Chromium is unchanged.
- The toolbar icon opens Chrome's side panel in Chromium and toggles the sidebar in Firefox.
- Report a problem: if the direct send is blocked, Lesson Studio opens the pre-filled form in a background tab, ticks "Record my email" (the form collects verified emails), presses Google's own Submit, checks for the confirmation page and closes the tab. This carries the user's Google sign-in in Firefox. If that fails too, the Report window offers "Send it in Google Forms instead", which opens the form with every field filled in for the user to Submit. Waiting reports have the same option in the footer.

### Tested live (Firefox, 2026-11-22)
- Sidebar, Allow access, Import, Check, Prepare, Save and the new lesson links all work.
- Sending a report directly fails in Firefox (no Google sign-in on the request; and since the form collects verified emails, Google returns HTTP 400 without the "Record my email" consent). The background-tab send works: reports arrive with the sender's verified email.

## [1.3.1] - 2026-11-22

### Added
- `build.ps1` also makes `build/lesson-studio-team-<version>.zip` to share with the team: the team build in a `lesson-studio` folder plus "How to install Lesson Studio.txt" (from `docs/INSTALL-team.txt`). The build reads the zip back and fails if a file, checksum, path or version is wrong, or if any Advanced file is inside.

### Tested live
- The team build (`build/team`) loaded on its own in Chrome: Import, Check, Prepare and Report work, with no Advanced tab (2026-11-22).

## [1.3.0] - 2026-11-22

### Changed
- Objectives: Notion objectives that Level Builder doesn't already have are added (matched ignoring quote style, spacing and capitals); existing ones keep their exact text and order. If adding fails, the Save tab offers "Prepare again without adding objectives", which lists them to add by hand.

### Fixed
- Adding an objective now follows Level Builder's real steps: Create New Objective, then the row's Edit button, type, then the green check. The check after typing accepts the text Level Builder shows right away, and allows the one text box the open row adds to the page's controls. Restoring a rehearsal removes the row with its trash button.
- A failed objective check now names what differed (editor path, before → after).

### Tested live (lesson 8898985, 2026-11-22)
- Linking existing resources ("AI Lab", "AI Lab Activity Guide"): saved and checked, 0 mismatches.
- Adding three objectives: rehearsed and restored, then saved and checked, 0 mismatches.

## [1.2.0] - 2026-11-22

### Changed
- Saves can go to any Level Builder lesson the user confirms is theirs. The Save tab shows the lesson's name, unit and ID, and nothing is checked, added or saved until the user ticks "This is my lesson, not an official course lesson". Previously limited to sandbox lessons 10 and 11.
- Objectives: the lesson keeps the objectives Level Builder already has. Notion objectives that aren't there are listed under "Objectives not copied" with a Copy text button.

### Added
- Resources and vocabulary: Check resources looks each one up in the lesson's course. Existing ones can be linked or skipped; missing ones can be added (created once, then checked) or skipped. Skipped ones are listed with a Copy link button.
- Lesson editor link or ID field on the Save tab, with shortcuts to sandbox lessons 10 and 11.
- The Check tab flags slides with no "Title (N minutes)" line, which become sections with no title.

### Fixed
- Readback no longer reports a mismatch when Level Builder saves an empty new section's title, remarks, callouts or level-group name as null (seen on the first live save to lesson 8898985).
- Google `?usp=sharing` tags are removed from Docs and Drive resource links so they match Level Builder's records.
- Prepare and Save switch to the Level Builder tab first, and the engine gives the resource search box focus, so the editor's dropdown opens when Lesson Studio runs from the side panel.
- A stray "null" line under the change summary.

## [1.1.0] - 2026-11-22 (first build loaded for testing, not released)

### Added
- Team side panel: Import (open Slides deck and Notion page) → Check (read-only, ⚑ Report on every item, read-only AI suggestions) → Save (prepare, approve, one save, readback).
- Report a problem: sends a report filled from the current run to the team's Google Form, and keeps unsent reports to retry.
- Two builds from `build.ps1`: `build/team` without the Advanced code, and `build/full` (Julian and Angi) with the Advanced tab.
- The save engine from `jacksj12/codeai-levelbuilder-prototype` 0.15.3, with its 299 tests.

### Removed
- The popup, context menus, the old staging screen and its readback, which had never actually been checked.

## [1.0.0] - 2026-11-21

- First AntiGrav redesign of the prototype's interface (side panel, studio, AI helpers). Kept in `_legacy/` for reference; not shipped.
