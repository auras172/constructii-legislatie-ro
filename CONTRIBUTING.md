# Contributing

Thank you for helping build a Git-friendly Romanian construction legislation index.

## Ground rules

- Cite an official or primary source for every legal act update.
- Every change must include a source URL and the date the source was checked.
- Do not present legal interpretation as fact.
- Do not add fake legal articles, invented summaries, or unverified amendments.
- Do not mass-import unverified text.
- Official legislative, administrative, and judicial texts may be included only when sourced from official public sources and when source metadata is recorded.
- Do not include standards, third-party annotations, commentary, commercial database content, or paid/legal publisher material unless reuse rights are explicit.
- If an act number, title, status, source, or reuse right is uncertain, mark it as `TODO: verify official title/source` or `TODO: verify reuse rights`.

## File rules

- Keep one act per file.
- Preserve article numbering when excerpts are later allowed and verified.
- Use Markdown headings consistently.
- Keep metadata in YAML frontmatter for Markdown files.
- Keep machine-readable metadata aligned with `metadata/schema.json`.
- Prefer small commits focused on one act, one source, or one metadata change.

## Source evidence

Each contribution should include:

- official source URL
- official source name
- date checked
- contributor note explaining what changed
- whether the change is metadata-only, excerpt-only, or full official text

Preferred sources are official or primary sources such as legislatie.just.ro, Monitorul Oficial, and relevant authority pages.

## Local validation

Use Node.js 24, as configured by the repository workflows. From the repository root, run the checks relevant to your change:

```bash
git diff --check
node scripts/validate-metadata.mjs
node scripts/check-markdown-hygiene.mjs
node scripts/check-metadata-parity.mjs
node scripts/check-official-text-integrity.mjs
node scripts/repository-health-report.mjs
node scripts/validate-citation-anchors.mjs
node scripts/generate-changelog.mjs
node scripts/generate-manifest.mjs
node scripts/sync-corpus-index.mjs --check
```

Some report and artifact commands write generated files. Review their diffs and include intended generated outputs; do not silently discard changes. If the corpus index check reports drift, run `node scripts/sync-corpus-index.mjs` and review the resulting snapshots.

For changes under `site/`, run `cd site && npm ci && npm run build` when dependencies are available.

## Branches, pull requests, and checks

- Branch from the latest `main`; do not push contribution work directly to `main`.
- If contributing from a fork, push to your fork and open a pull request against `auras172/constructii-legislatie-ro:main`.
- Keep each pull request focused. Describe the source, exact change, local checks and results, risks, and a concrete rollback.
- Check that the pull request head shown by GitHub is the commit you intend to submit.
- Local checks do not replace remote checks. Wait for applicable checks to finish and report failures, pending checks, skipped checks, and checks that are absent accurately. Do not bypass repository rules.
- The repository uses GitHub CodeQL Default Setup; CodeQL may be shown as a security check even though there is no CodeQL workflow file in `.github/workflows`. Rulesets define where its results are required.
- A warning that a CodeQL configuration is unavailable is not by itself proof of a vulnerability. Report the exact warning and ask a maintainer if it blocks the PR.
- Do not merge your own pull request; a repository maintainer makes the merge decision.

## Review expectations

Reviewers should check:

- source URL is reachable and relevant
- metadata fields are complete
- status is not guessed
- text excerpts or full text are official-source-backed and reuse is permitted or clearly outside copyright protection
- notes are factual and not legal advice
- generated artifacts are consistent with their source files
- applicable remote checks have completed successfully

## Prohibited content

Do not add:

- legal advice
- client-specific recommendations
- fake article text
- copied full text from non-official, commercial, annotated, or unclear sources
- private documents or paid database content
- personal data
