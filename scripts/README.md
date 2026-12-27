# Scripts

Validation scripts for local use and CI. Run from the repository root with Node 24+.

## import-fulltext-scan.py

```sh
python3 scripts/import-fulltext-scan.py --help
```

Builds a staging-only review bundle from an official local DOCX or PDF. DOCX
files are extracted with Python's standard library. Text PDFs use `pdftotext`;
scanned PDFs require an explicit `--allow-ocr` plus `ocrmypdf` and Tesseract.
The command never writes canonical repository files. OCR bundles are marked
`NEEDS_HUMAN_REVIEW`; see [`docs/fulltext-scan-pipeline.md`](../docs/fulltext-scan-pipeline.md).

## validate-metadata.mjs

```sh
node scripts/validate-metadata.mjs
```

Validates every JSON file under `metadata/acts/` against `metadata/schema.json`:

- required fields present
- no unknown fields
- enum values match schema
- `last_checked` in `YYYY-MM-DD` format
- `tags` array non-empty with non-empty strings
- structured `relationships[]` target slugs, confidence values, evidence fields,
  duplicate records, and contradictory `confirmed` + `evidence_type: inferred`
  combinations

Exits with code 1 if any check fails.

## check-markdown-hygiene.mjs

```sh
node scripts/check-markdown-hygiene.mjs
```

Walks all `.md` files in the repository (skips `.git` and `node_modules`) and checks:

- trailing newline present
- no trailing whitespace on any line
- headings have a space after `#`

Exits with code 1 if any check fails.

## check-official-text-integrity.mjs

```sh
node scripts/check-official-text-integrity.mjs
```

For every JSON file under `metadata/acts/`, skips acts with `import_method: "metadata-only"` and verifies that all full-text imported acts have: a corresponding `legi/<slug>.md` file, exactly one `OFFICIAL_TEXT_START` and one `OFFICIAL_TEXT_END` marker in the correct order, and a non-empty import log file under `import-log/` matching the slug.

The script also computes a SHA-256 hash for the Markdown official text block after normalizing line endings to LF. If a recorded hash is present in metadata or the matching import log, the script validates it and fails on mismatch. Existing full-text acts without recorded hashes warn only in the first rollout so CI remains backward compatible while hashes are backfilled.

Exits with code 1 if a hard integrity check fails — for example missing markers, missing import log, or recorded-hash mismatch.

## hash-official-text.mjs

```sh
node scripts/hash-official-text.mjs --report
node scripts/hash-official-text.mjs --report lege-50-1991
node scripts/hash-official-text.mjs --check
```

Computes SHA-256 hashes for the content between `OFFICIAL_TEXT_START` and `OFFICIAL_TEXT_END` markers in full-text `legi/*.md` files. Line endings are normalized to LF before hashing. The default/report mode prints `slug hash`; check mode verifies that the blocks can be hashed and prints a summary. The helper does not fetch official sources, does not parse source HTML/PDF, and does not certify legal accuracy.

## audit-source-url.mjs

```sh
node scripts/audit-source-url.mjs <slug>
node scripts/audit-source-url.mjs <slug> --official-detail
```

Reads one metadata file from `metadata/acts/<slug>.json`, fetches its `source_url`
(or `official_detail_url` with `--official-detail`), and prints a small audit
record: slug, title, URL, HTTP status, content type, byte size, SHA-256 hash, and
whether the URL belongs to Portal Legislativ, Monitorul Oficial, MDLPA, ISCIR,
ANRE, IGSU, ASRO, Ministerul Mediului, ANAP, ISC, or another source.

Fetched bodies are saved only under `/tmp/constructii-source-audit/<slug>/`.
The script never writes to `legi/`, `metadata/`, or `import-log/`, and it does
not parse official text into Markdown.

Warning: this helper does not import official text and does not certify legal
accuracy. It only records fetch-level evidence for a single source URL.

See [`docs/source-audit-workflow.md`](../docs/source-audit-workflow.md) for
when to run this helper before source-backed import work, what to record in
the PR/import-log, how the pull request automation uses it for changed
metadata files, and its full boundaries and non-goals.

## repository-health-report.mjs

```sh
node scripts/repository-health-report.mjs
```

Generates `reports/repository-health.json` and `reports/repository-health.md` with:

- **Summary**: counts of metadata entries, full-text acts, metadata-only acts, import logs, relationship links, unique domains, and unique issuers
- **Coverage matrix**: per-act status for full text, metadata, import log, official markers, relationships, and provenance
- **Statistics**: breakdowns by domain, issuer kind, publication year, and import method
- **Health score**: deterministic 0–100 score across five weighted dimensions (see formula in the script)
- **Warnings**: missing import logs, missing markdown files, missing relationships, missing official markers, incomplete metadata, duplicate slugs, orphan metadata, orphan markdown

Exits with code 0 always — warnings are collected and reported but never fail the script.
Runs in the CI validate workflow after `check-official-text-integrity`.

## detect-cross-references.mjs

```sh
node scripts/detect-cross-references.mjs
```
Scans all full-text `legi/<slug>.md` files (between `OFFICIAL_TEXT_START` and `OFFICIAL_TEXT_END` markers) for references to other Romanian legal acts and generates suggestion files for human review. Skips metadata-only acts. Does not modify any metadata or text files.
Detects patterns like `Legea nr. 50/1991`, `HG 343/2017`, `OUG nr. 195/2005`, `Ordinul nr. 839/2009`, and article-level references (`art. 7 alin. (1)`) on the same line as an act citation. Resolves references to known slugs via `metadata/acts/`.
Outputs (all in `cross-references/`):
- `cross-references-raw.json` — every individual reference match with source line, matched text, resolved slug, and status
- `relationships-auto.json` — aggregated per-source-act view with resolved/unresolved sets and article-level references
- `relationships-diff.md` — human-readable diff comparing detected references against existing `related_acts` in metadata
Not in CI — this is a generation script. See `cross-references/README.md` for usage instructions.
## generate-changelog.mjs
node scripts/generate-changelog.mjs
Reads the full git log of the `main` branch, classifies each commit by type
(legislation import, infrastructure, documentation, fix, misc), and
cross-references `metadata/acts/` for act details (short title, domain,
import method). Generates two output files:
- `CHANGELOG.md` — human-readable changelog grouped by month, with legislation
  entries marked ✅ `[full-text]` or 📋 `[metadata-only]`
- `reports/changelog.json` — machine-readable equivalent with per-month arrays
  and summary totals
The script is idempotent: running it twice produces the same output.
The generated `CHANGELOG.md` contains a `<!-- do not edit manually -->` comment.
Exits with code 0 always. Integrated into the CI validate workflow.
## add-article-anchors.mjs
node scripts/add-article-anchors.mjs
One-time modification script. Adds `{#art-N}` anchors to article headings within `<!-- OFFICIAL_TEXT_START -->`/`<!-- OFFICIAL_TEXT_END -->` blocks in all full-text `legi/*.md` files. Skips metadata-only acts. Idempotent — running it twice produces the same result. Handles duplicate article numbers (e.g. acts with two document sections) by appending `-b`, `-c`, etc.
Do **not** add this to CI — it is a one-time modifier, not a validator.
## generate-citation-index.mjs
node scripts/generate-citation-index.mjs
Reads all anchored full-text `legi/*.md` files and produces `citations/citation-index.json` — a machine-readable registry mapping every act's articles to their canonical anchors and line numbers. AI agents and RAG systems can use this index to resolve citations like "Legea 50/1991 art. 7" → `legi/lege-50-1991.md#art-7` at line N.
Re-run this script after any import or anchor update.
## validate-citation-anchors.mjs
node scripts/validate-citation-anchors.mjs
Validates that:
- `citations/citation-index.json` exists and is non-empty
- All full-text acts have at least 1 `{#art-N}` anchor within their `OFFICIAL_TEXT` block
- Anchors match the `{#art-N}` format (`art-` followed by lowercase alphanumeric/hyphens)
- No duplicate anchors appear within the same file
Exits with code 1 if any check fails. Added to CI after `repository-health-report`.

## generate-manifest.mjs

```sh
node scripts/generate-manifest.mjs
```

Reads all `metadata/acts/*.json`, `citations/citation-index.json`, `cross-references/relationships-auto.json`, and `reports/repository-health.json` to produce:

- `ocki-manifest.json` — machine-readable repository entry point for AI agents and external tools. Contains content statistics (acts total, full-text vs metadata-only, article anchors, domains, act types), relationship counts including confirmed structured relationship records, infrastructure inventory, per-act index, and AI guidance (citation format, read order, do-not list).
- `reports/manifest-summary.md` — human-readable one-pager with tables for content stats, acts index, and AI guidance.

Repository-level fields (name, owner, URL) are hardcoded — they don't change.
Idempotent. Exits 0 always. Integrated into the CI validate workflow (runs last).

## sync-corpus-index.mjs

```sh
node scripts/sync-corpus-index.mjs
node scripts/sync-corpus-index.mjs --check
```

Reconciles the README snapshot, `INDEX.md`, and `docs/act-inventory.md` from the
current metadata, official-text markers, manifest, health report, and graph.
Full-text counts are based on the presence of both official-text markers and
must match the generated manifest and health report. `--check` does not write
files and exits non-zero if any generated snapshot has drifted. The validate
workflow runs this check after generating the manifest.

## verify-status-review-queue.mjs

```sh
node scripts/test-status-review-queue.mjs
node scripts/verify-status-review-queue.mjs --limit=10
node scripts/verify-status-review-queue.mjs --state=needs_review --limit=10
```

Reads `status-verification/ledger.json` and `metadata/acts/` only. It does not
write files or access the network. The ledger freezes the initial cohort and
baseline commit `9b7ab18b159d46674ab72bbbbf6896e34c75a8e6`; the first cohort
contains 202 acts whose metadata status was `unknown` at that baseline.
The script validates that pinned registry and its consistency with current
metadata; it does not reconstruct the cohort from the historical Git commit.
For `complete` entries, `source_url` must also match the shared official-source
authority allowlist in `scripts/official-source-authorities.mjs` (the same rules
used by `scripts/audit-source-url.mjs`: `legislatie.just.ro`,
`monitoruloficial.ro`, `mdlpa.ro`, `iscir.ro`, `anre.ro`, `igsu.ro`, `asro.ro`,
`mmediu.ro`, `anap.gov.ro`, and `isc.gov.ro`). A human auditor must still confirm
the exact page and passage establish the recorded status; this tool does not
independently fetch or certify legal provenance.

The default batch contains only `pending` entries. `--state` can select
`pending`, `complete`, `needs_review`, or `source_unavailable`; `--limit` must
be a positive integer. Priority is by metadata type (`lege`, `ordonanta`,
`hotarare`, `ordin`, `normativ`, `ghid`, `procedura`), then by `issue_date`
oldest first (missing dates last), then by slug. Dates must be complete valid
`YYYY-MM-DD` dates; partial dates are rejected.

Ledger entries record `baseline_status` separately from `review_state`:

- `pending` has no conclusion or evidence fields.
- `complete` requires a conclusion matching the current metadata status, an
  official absolute HTTP(S) source URL, an ISO-8601 UTC check time, a
  `source_reference` identifier or passage, and a short justification. A
  completed conclusion of `unknown`
  means the official-source review was completed and did not establish another
  status; it is not the same as `pending`.
- `needs_review` requires source URLs, a UTC check time, and a reason. It has no
  conclusion and must leave metadata at its baseline status.
- `source_unavailable` requires attempted URLs, a UTC check time, and a reason.
  It has no conclusion and must leave metadata at its baseline status.

The script fails on duplicate or missing slugs, malformed entries, invalid
types or dates, and status drift in either direction. It reports review-state
and conclusion counts separately, current metadata counts, per-type progress,
untracked `unknown` acts outside the frozen cohort, and the selected next batch.
The queue is organizational only: its priority order is not legal evidence, and
the script does not determine legal status.

## generate-graph.mjs

```sh
node scripts/generate-graph.mjs
```

Generates `graph/graph.json` and `graph/graph.mmd` from metadata relationship fields and
auto-detected cross-references. Confirmed metadata edges are marked `confirmed`;
auto-detected edges are marked `needs_review`. Run after updating metadata or cross-references.

- Nodes: one per act in `metadata/acts/*.json`
- Confirmed edges: from `related_acts` in each metadata JSON and structured
  `relationships[]` records with `confidence: "confirmed"`
- Structured review edges: from `relationships[]` records with
  `confidence: "suggested"` or `"inferred"`; emitted as `needs_review`
- Auto-detected edges: from `cross-references/relationships-auto.json` where both source
  and target slugs resolve to known acts; unresolved references are skipped
- Deduplication: if the same source→target pair appears in metadata and
  auto-detected sources, the metadata edge is kept and the auto-detected one is
  dropped
- Output is deterministic and idempotent — sort order is fixed, no timestamps in content

## Rules

Scripts must not scrape websites unless explicitly approved and legally permitted.
Scripts must not import or install third-party packages without a documented justification.
