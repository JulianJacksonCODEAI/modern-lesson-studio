# Releasing Lesson Studio to the stores

The team installs Lesson Studio from the stores, which update it on their own:

- **Chrome Web Store** (unlisted, link only): https://chromewebstore.google.com/detail/lesson-studio/jjigiopfcamaecolkchbdnohgaibeifh
- **Firefox Add-ons** (listed): https://addons.mozilla.org/en-US/firefox/addon/lesson-studio/

## How a release goes out

1. Make the change on a branch. Bump `manifest.json`, the "Last updated … (version X.Y.Z)" line in `docs/privacy/index.md` and `CHANGELOG.md`, as `CHANGELOG.md` describes.
2. Merge the pull request after CI passes (merge commit, not squash).
3. Tag the merge commit and push the tag:

   ```powershell
   git tag -a v1.2.3 <merge commit> -m "v1.2.3"
   git push origin v1.2.3
   ```

4. The **Release to stores** workflow (`.github/workflows/release.yml`) then:
   - checks that the tag is `vX.Y.Z`, matches `manifest.json`, and is on `main`;
   - runs the tests, builds, and runs Mozilla's checker on the Firefox build;
   - keeps both store zips with the run (Actions → the run → Artifacts);
   - uploads `lesson-studio-chrome-store-X.Y.Z.zip` to the Chrome Web Store and submits it for review. The listing stays unlisted;
   - submits `build/team-firefox` to Firefox Add-ons as a new listed version. Its release notes link to this version's `CHANGELOG.md` on GitHub, so they never name course units or lessons.
5. Both stores review the version before users get it. Chrome usually takes hours to a few days. Firefox may review it by hand. Watch the developer dashboards and their emails.

To send a tag again (for example after fixing a key), open Actions → **Release to stores** → **Run workflow** and enter the tag.

Each store is skipped, with a notice in the run, until its keys are set up, so tagging is safe before then.

## One-time setup: store keys as repository secrets

Add these in GitHub: the repo → **Settings → Secrets and variables → Actions → New repository secret**. Only the repo's admins can see or change them. Never commit keys to the repo.

### Chrome Web Store (`CWS_CLIENT_ID`, `CWS_CLIENT_SECRET`, `CWS_REFRESH_TOKEN`)

Use the Google account that owns the Lesson Studio item in the Chrome Web Store developer dashboard.

1. In Google Cloud Console, create a project (or use one) and turn on the **Chrome Web Store API**.
2. Under **APIs & Services → OAuth consent screen**, set it up as an internal app, or as an external app in testing with your account added as a test user.
3. Under **Credentials → Create credentials → OAuth client ID**, choose **Desktop app**. Copy the client ID and client secret into `CWS_CLIENT_ID` and `CWS_CLIENT_SECRET`.
4. Get a refresh token for the scope `https://www.googleapis.com/auth/chromewebstore`. The simplest way is the guide in the `chrome-webstore-upload` project (https://github.com/fregante/chrome-webstore-upload-keys), which walks through it in the browser. Put the token in `CWS_REFRESH_TOKEN`.

An external app left "in testing" issues refresh tokens that expire after 7 days. Use an internal app (code.org Workspace), or publish the consent screen, so the token keeps working.

### Firefox Add-ons (`AMO_JWT_ISSUER`, `AMO_JWT_SECRET`)

Use the Firefox account that owns the Lesson Studio add-on.

1. Go to https://addons.mozilla.org/developers/addon/api/key/ and generate credentials.
2. Put the **JWT issuer** in `AMO_JWT_ISSUER` and the **JWT secret** in `AMO_JWT_SECRET`.

## What stays manual

- **Listing text, screenshots and permission justifications** are kept in `CHROMEWEBSTORE.md` and `FIREFOXSTORE.md` and changed in each dashboard by hand.
- **Firefox Notes to Reviewer** aren't sent by the workflow. If a reviewer asks, paste the notes from `FIREFOXSTORE.md`. They must stay under 3,000 characters and name no course units or lessons.
- **The full build** never goes to a store. `build/lesson-studio-full-X.Y.Z.zip` goes to Julian and Angi only.
- **If the workflow can't upload** (a key expired, a store is down), download the zips from the run's Artifacts and upload them in the dashboards, as before.
