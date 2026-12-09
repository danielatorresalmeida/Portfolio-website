# Public release and legacy assets

- Source images with identical SHA-256 are consolidated into `assets/images/legacy/projects/` and `assets/images/legacy/interface/`; the active logo stays at its current path.
- `scripts/deployment/legacy-images.json` records every original URL and its canonical image and SHA-256. `public-files.json` is the explicit output allowlist. Add future pages and their resources deliberately; missing HTML routes or local HTML links fail the build.
- `npm run check:public` creates and validates a temporary release and deletes it. `npm run build:public -- --output PATH --version VERSION` creates a new, external release directory, with all legacy image URLs reconstructed as regular files. It does not publish.
- GitHub Pages workflow uploads only the generated artifact. The current CDN runtime is supported; pinned local vendor mode deliberately fails closed until its files are reviewed.
- The unapproved certificate and editable old CV, temporary files, tests, internal documentation and development tools are not in the Pages artifact. Existing old PDF CV URLs are preserved pending review; this is not a guarantee of document privacy. The original certificate remains in the source tree and potentially in Git history or prior deployments. Moving or unpublishing it requires a separate privacy review.
- AWS deployment is NOT changed by this migration. Any hosting serving the raw repository would not resolve the consolidated legacy image paths. Do not deploy to AWS until it serves the same generated artifact, and verify the external URLs. Local pages keep their existing references; use the built artifact to test historical direct image URLs.
- No commits, pushes or deployment are performed by the migration.

## Preview and HTTP checks

`npm run preview` builds a temporary public artifact and serves it on loopback only (default port 5500). `serve.cmd` uses port 12701. Stop the preview and restart after changing source files. `npm run test:public-http` verifies every allowlisted URL, the legacy image hashes, redirects and rejection of internal paths. Selenium, axe and visual regression tests also use this artifact. This is not a production server and does not change AWS.
