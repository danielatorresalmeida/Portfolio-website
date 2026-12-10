# Repository structure

- `index.html`, `home/`, `journey/`, `immersive/`, `resume-site-only/`, `projects/`, `tictactoe/`: public entrypoints, preserved in place.
- `assets/`: existing public asset URLs, kept stable.
- `resume/`: shared facts, rendering and archived-route configuration.
- `scripts/build/`: profile, CV and home generators and PDF export.
- `scripts/deployment/`: DNS and asset versioning.
- `scripts/validation/`: browser, accessibility and local-link verification.
- `scripts/capture/`: project screenshot capture.
- `tests/contracts/`, `tests/interactions/`, `tests/deployment/`, `tests/e2e/`, `tests/visual/`: test suites by responsibility.
- `immersive/tools/`: release, vendor, integration and test-runner utilities.
- `immersive/tests/browser/`: optional Python smoke fixtures.
- `docs/architecture/`, `docs/portfolio/`, `docs/deployment/`: documentation by subject.

## Working with the repository

Run commands from the repository root. The npm script names are unchanged:

```sh
npm run check:home
npm run check:resumes
npm test
npm run validate:links
```

Public routes and existing asset URLs have not been renamed. Legacy candidature routes remain in place as redirects. The asset duplication and historical personal documents require a separate publication/privacy review. Do not copy a certificate with personal identifiers into a new public directory.
