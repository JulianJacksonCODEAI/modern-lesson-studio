# Store screenshots

Makes the five 1280×800 screenshots in `docs/images/store/` used by the Firefox Add-ons listing (`FIREFOXSTORE.md`), the Chrome Web Store listing and the GitHub Pages product page.

```powershell
node scripts/build.mjs
node scripts/store-shots/capture.mjs
```

- `sample-lesson.json` is a made-up lesson ("Planning a School Garden"). Screenshots never show a real course, unit or lesson.
- `frame.html` puts a caption beside the real team-build side panel. `shots.mjs` holds each shot's caption and panel state.
- `capture.mjs` starts `scripts/preview-server.mjs team 5190 --sample`, opens each `/__store/frame.html?shot=…` in headless Edge or Chrome in the light theme, and saves the PNGs.
- The Save and review shots can't reach those states without a real Level Builder tab, so `shots.mjs` fills them in with the panel's own markup and wording (`renderReview` for the change list). Keep that wording in step with the panel when the Save step changes.
- To look at a shot in a browser: `node scripts/preview-server.mjs team 5190 --sample`, then open http://localhost:5190/__store/frame.html?shot=review.
