# Combined release candidate (draft, no deployment)

This branch is based on Portfolio PR #8 at `796d6fbac140d0ffb7f2b81909b460a1b9879286` and copies the exact changed files from the independently validated immersive/dependency stack at `58adafbaf659c71b2785753d644ec9a67c79f8fb`, with reviewed reconciliation of test/deployment workflow and public staging. Neither original branch is modified. This is a review candidate, not an instruction to merge.

The public staging policy uses exact paths for immersive and reading runtime modules, including the public profile facts module. Draft demo requests, admin tooling, tests, private files and arbitrary new immersive assets remain excluded. Static and literal relative module imports are checked; dynamic browser behavior and remote CDN availability still need review.

Both dependency audit and staged site validation must pass. Preserve the PR #8 security boundary. Do not publish without approval, review of the final candidate and verification of mobile/WebGL behavior. No changes to AWS or Firebase.

During preparation, the base PR #8 advanced to `6cc49c40095f65f4178770603ba1e5a518a3e977`. Its validated deployment policy (same-repository main push and current-main guards) is preserved verbatim in the candidate. The original source heads remain recorded above; use the combined PR checks against the current base.
