# Public release and legacy assets

- Source images with identical SHA-256 are consolidated into `assets/images/legacy/projects/` and `assets/images/legacy/interface/`; the active logo stays at its current path.
- `scripts/deployment/legacy-images.json` records every original URL and its canonical image and SHA-256. `public-files.json` is the explicit output allowlist. Add future pages and their resources deliberately; missing HTML routes or local HTML links fail the build.
- `npm run check:public` creates and validates a temporary release and deletes it. `npm run build:public -- --output PATH --version VERSION` creates a new, external release directory, with all legacy image URLs reconstructed as regular files. It does not publish.
- GitHub Pages workflow uploads only the generated artifact. The current CDN runtime is supported; pinned local vendor mode deliberately fails closed until its files are reviewed.
- The unapproved certificate and editable old CV, temporary files, tests, internal documentation and development tools are not in the Pages artifact. Existing old PDF CV URLs are preserved pending review; this is not a guarantee of document privacy. The sensitive documents were removed from the source and rewritten Git history. All 16 remote branches and one tag were updated. The previous Pages publication was unpublished on 10 December 2026; all three affected URLs returned HTTP 404. GitHub Privacy was contacted regarding residual cached content, pull request references and historical artifacts.
- AWS deployment is NOT changed by this migration. Any hosting serving the raw repository would not resolve the consolidated legacy image paths. Do not deploy to AWS until it serves the same generated artifact, and verify the external URLs. Local pages keep their existing references; use the built artifact to test historical direct image URLs.
- Publish only the verified public artifact. Never publish raw repository contents or private backups.

## Preview and HTTP checks

`npm run preview` builds a temporary public artifact and serves it on loopback only (default port 5500). `serve.cmd` uses port 12701. Stop the preview and restart after changing source files. `npm run test:public-http` verifies every allowlisted URL, the legacy image hashes, redirects and rejection of internal paths. Selenium, axe and visual regression tests also use this artifact. This is not a production server and does not change AWS.

## Journey progressive enhancement

The reading journey provides seven bilingual static chapters even without JavaScript. Both static and interactive modes were validated in Chrome on Windows on 10 December 2026.

## Production release verification

After GitHub Pages deployment, the workflow verifies the canonical public routes and selected assets by status, MIME type and SHA-256 against the exact generated artifact. Versioned HTML and CSS imports keep the shared design tokens in sync with the deployed release. The audit checks historical blocked document URLs and CV build paths using HEAD only; it never downloads private document bodies. A failed audit marks the deployment workflow as failed for review; it does not automatically roll back an already-published release. This check covers the selected public and blocked paths, not third-party caches or historical Git references.

## Immersive browser runtime

The separate Immersive Browser Runtime workflow uses Chrome with SwiftShader to exercise actual WebGL2 draws against the generated public artifact, the pinned CDN runtime, astronomy, landmark navigation, environment controls, reading mode and context-loss recovery. It captures screenshots for review and does not opt into geolocation or request real weather. Run locally with `node tests/e2e/immersive-runtime.selenium.mjs`; on a workstation use the environment variable `IMMERSIVE_RENDERER=hardware` to avoid forcing software rendering and open a visible browser. This does not certify physical GPU frame rate, audible sound, or real mobile hardware performance. The software runtime workflow is separate from the existing Pages deployment gate.
