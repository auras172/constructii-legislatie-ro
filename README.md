# Legislație Construcții România

**O bază de cunoștințe open-source pentru legislația și reglementările tehnice din construcții, construită pentru oameni, Git, căutare și AI.**

[![Validate](https://github.com/auras172/constructii-legislatie-ro/actions/workflows/validate.yml/badge.svg)](https://github.com/auras172/constructii-legislatie-ro/actions/workflows/validate.yml)
[![Site build](https://github.com/auras172/constructii-legislatie-ro/actions/workflows/site-build.yml/badge.svg)](https://github.com/auras172/constructii-legislatie-ro/actions/workflows/site-build.yml)
[![License](https://img.shields.io/badge/license-MIT-2ea44f.svg)](./LICENSE)

[Index legislație](./INDEX.md) · [Inventar complet](./docs/act-inventory.md) · [Manifest OCKI](./ocki-manifest.json) · [Roadmap](./ROADMAP.md) · [Contribuie](./CONTRIBUTING.md) · [Issues](https://github.com/auras172/constructii-legislatie-ro/issues)

`constructii-legislatie-ro` is a provenance-first knowledge repository for Romanian construction-related legislation, technical norms, metadata, relationships, citations, and validation artifacts. It is designed to be readable by humans, reviewable through Git, and usable by search systems, RAG pipelines, and AI agents without treating generated output as legal authority.

See [INDEX.md](./INDEX.md) for the current corpus snapshot and navigation to the complete act inventory. International contributors can start with the short [English overview](./docs/overview.en.md).

<!-- CORPUS_SNAPSHOT_START -->
| Acts | Full-text | Metadata-only | Health | License | OCKI |
|------|-----------|---------------|--------|---------|------|
| [306](./INDEX.md) | 81 | 225 | [100/100](./reports/repository-health.md) | [MIT](./ocki-manifest.json) | [v1](./ocki-manifest.json) |

> Metadata records 207 acts as `unknown`. Health measures repository integrity and artifact consistency; it does not certify legal validity.
> Graph: 306 nodes, 599 confirmed relationships, 48 auto-detected references, 0 unresolved.
<!-- CORPUS_SNAPSHOT_END -->

## Why this project

Romanian construction legislation is spread across laws, government decisions, ministerial orders, technical norms, methodologies, authority publications and the Monitorul Oficial. The hard part is not only finding a document: it is knowing which source was checked, how an act relates to another act, and whether a text is official, generated or still awaiting review.

This project turns that scattered material into a **reviewable, source-backed and machine-readable corpus**. Every meaningful addition should be traceable to an official source and inspectable in Git.

## See what is inside

| Need | Start here |
|------|------------|
| Browse the current corpus | [INDEX.md](./INDEX.md) and [complete act inventory](./docs/act-inventory.md) |
| Read an act | [legi/](./legi/) |
| Query structured metadata | [metadata/acts/](./metadata/acts/) |
| Follow relationships | [graph/graph.json](./graph/graph.json) |
| Cite articles and provisions | [citations/](./citations/) and [anchor convention](./docs/anchor-convention.md) |
| Understand provenance | [import-log/](./import-log/) |
| Consume the machine contract | [ocki-manifest.json](./ocki-manifest.json) |

## Quick start

```bash
git clone https://github.com/auras172/constructii-legislatie-ro.git
cd constructii-legislatie-ro
```

Then open [INDEX.md](./INDEX.md) for the corpus overview, or inspect `ocki-manifest.json` first when consuming the repository programmatically. The [static site](./site/) is a browsing layer over the same repository artifacts; it is not a second source of truth.

## The Problem

Romanian construction legislation is difficult to use in technical workflows because the relevant material is spread across laws, government decisions, ministerial orders, norms, methodologies, authority pages, and official publications. These documents change over time, often reference each other, and are usually consumed as web pages, PDFs, DOCX files, or fragmented excerpts.

That creates practical problems:

- it is hard to know which source was checked, when, and by whom;
- it is hard to compare versions and review changes;
- references between acts are difficult to trace mechanically;
- text, metadata, provenance, and contributor notes are often mixed together;
- AI systems can easily confuse official excerpts, community notes, and generated summaries if the boundary is not explicit.

This repository exists to make the material more inspectable, source-backed, and machine-readable without replacing official sources or professional legal review.

## What This Repository Is

This repository is a Git-based knowledge source for construction legislation and related technical regulation in Romania.

It provides:

- **structured Markdown** for imported acts and documentation;
- **versioned history** through Git commits, pull requests, and diffs;
- **provenance records** for official-source imports;
- **metadata** in JSON for machine-readable indexing;
- **relationships** between acts, including related, implementing, amending, and amended-by links where verified;
- **citation anchors** for stable article-, provision-, and annex-level references;
- **validation scripts and CI checks** for metadata, Markdown hygiene, parity, official-text markers, citation anchors, and manifest consistency;
- **GitHub collaboration workflows** for human and AI-assisted contributions.

The project follows these operating principles:

- Knowledge before AI.
- Official before Community.
- Evidence before Opinion.
- Artifacts before Conversation.
- Verification before Merge.
- Receipts before Trust.
- Version before Memory.
- Review before Automation.

## What This Repository Is Not

This repository is not:

- legal advice;
- an official government source;
- a law website that replaces official publication systems;
- a chatbot;
- a document dump;
- a commercial legal database;
- an authority for deciding what the law means.

Official sources remain authoritative. Generated output, summaries, classifications, and contributor notes must never be treated as official legal text.

## Part of OCKI

`constructii-legislatie-ro` is the first Knowledge Source in the **Open Construction Knowledge Infrastructure Romania (OCKI)** ecosystem.

OCKI is an infrastructure pattern for building reviewable, source-backed knowledge layers around construction regulation. The goal is not to centralize trust in one application, but to make legal and technical knowledge easier to verify, cite, diff, and reuse responsibly.

```mermaid
flowchart LR
    A["Official sources<br/>Portal Legislativ, Monitorul Oficial, authorities"] --> B["constructii-legislatie-ro<br/>Knowledge Source"]
    B --> C["Git history<br/>diffs, reviews, provenance"]
    B --> D["Machine-readable layer<br/>metadata, citations, relationships, manifest"]
    D --> E["Search and RAG systems"]
    D --> F["AI agents"]
    D --> G["Applications such as Radar Meseriasi"]
    C --> H["Human contributors<br/>engineers, lawyers, architects, researchers"]
```

The repository-level OCKI artifacts include:

- `ocki-manifest.json` — machine-readable repository entry point;
- [docs/ai-contract.md](./docs/ai-contract.md) — rules for AI agent behavior;
- [docs/metadata-model.md](./docs/metadata-model.md) — metadata model documentation;
- [docs/taxonomy.md](./docs/taxonomy.md) — construction legislation domain taxonomy;
- [docs/glossary.md](./docs/glossary.md) — glossary of repository terms for contributors and AI agents;
- [docs/anchor-convention.md](./docs/anchor-convention.md) — citation anchor convention;
- [templates/repository-template/](./templates/repository-template/) — reusable bootstrap template for future repositories.

## Repository Capabilities

Instead of being organized around one reading interface, this repository is organized around capabilities.

### Official-source imports

Imported acts are stored as Markdown and bounded by `OFFICIAL_TEXT_START` / `OFFICIAL_TEXT_END` markers. The repository preserves article numbering and records source provenance for each full-text import.

### Provenance

Import logs in [import-log/](./import-log/) record source URLs, access dates, import method, scope notes, and verification caveats. Provenance is part of the data model, not an afterthought.

### Metadata

Act metadata lives in [metadata/acts/](./metadata/acts/) and is validated against [metadata/schema.json](./metadata/schema.json). Metadata supports filtering, indexing, status tracking, relationship mapping, and future automation.

### Relationship graph

Relationship fields and generated cross-reference artifacts help identify how acts refer to, implement, amend, or depend on each other. Suggested relationships still require human review before becoming canonical metadata.

### Knowledge graph

- `graph/graph.json` — node/edge graph; `confirmed` edges are sourced from reviewed metadata. Auto-detected references remain separate from confirmed graph edges. Current counts are in the generated snapshot above.
- `graph/graph.mmd` — Mermaid diagram; `-->` confirmed, `-.->` needs\_review
- Regenerate: `node scripts/generate-graph.mjs`
- Specification: [docs/knowledge-graph-specification.md](./docs/knowledge-graph-specification.md)
- Human overview: [docs/graph-overview.md](./docs/graph-overview.md)

### Citations

Citation anchors allow direct references to article-level sections such as `legi/lege-50-1991.md#art-7` and technical provisions such as `#pct-1-1`. Citation artifacts live in [citations/](./citations/) where generated.

### Validation

Scripts in [scripts/](./scripts/) check metadata validity, Markdown hygiene, metadata/frontmatter parity, official text integrity, citation anchors, cross-references, changelog artifacts, health reports, and manifest consistency.

### Static website

A small static website under [site/](./site/) makes the repository easier to browse. The website is a presentation layer over repository artifacts, not a separate source of truth.

### Wiki and Discussions

The repository's canonical workflow is documented in [docs/housekeeping-procedure.md](./docs/housekeeping-procedure.md). The public GitHub Wiki is enabled and maintained as an orientation layer; versioned Git documentation remains canonical. Discussions and the Project board are coordination surfaces; canonical corpus state remains in `origin/main`, `ocki-manifest.json`, and `reports/repository-health.json`.

### Pull Requests

Every meaningful change should be reviewable as a focused pull request with source evidence, validation output, and a rollback plan. The repository prefers small, inspectable changes over broad updates.

## AI Readiness

This repository is useful for AI workflows because it is structured around files, metadata, citations, and validation instead of conversational memory.

AI agents can:

- clone the repository;
- read `ocki-manifest.json` first when present;
- inspect [INDEX.md](./INDEX.md) for current status;
- use JSON metadata to locate relevant acts;
- cite Markdown article anchors;
- distinguish imported official text from generated or community-authored notes;
- run validation scripts before proposing changes.

For search and RAG workflows, the repository provides a safer foundation than unstructured document scraping because it separates:

- verified excerpts;
- metadata;
- provenance;
- relationships;
- generated output;
- human review status.

AI-generated output is never authoritative. If an answer cannot be grounded in a verified excerpt and source reference, it must be treated as unverified and routed to manual review.

### Run locally

The [offline RAG and optional MiniGPT tools](./tools/ocki-local/README.md)
provide free local retrieval and experimental generation. Retrieval needs only
Python; MiniGPT training additionally needs PyTorch. No hosted model service is
required.

## Integration with Radar Meseriasi

Applications such as [Radar Meseriasi](https://radarmeseriasi.ro) can consume this repository as a versioned, reviewable technical knowledge layer.

Radar is not the owner of legal truth, and this repository is not a substitute for official legal sources. The repository provides structured artifacts that applications can use for search, citation, compliance support, and assisted workflows, while official sources and qualified professional review remain authoritative.

## Contributing

Contributions are welcome from engineers, lawyers, architects, AI researchers, public-sector specialists, founders, and construction professionals.

Start here:

- [CONTRIBUTING.md](./CONTRIBUTING.md) — contribution rules and source-backed workflow;
- [AGENTS.md](./AGENTS.md) — rules for human + AI-assisted repository work;
- [PROMPTS.md](./PROMPTS.md) — reusable prompts for AI-assisted contributions;
- [docs/contributor-examples.md](./docs/contributor-examples.md) — examples of good PR scope and common anti-patterns;
- [docs/source-drift-runbook.md](./docs/source-drift-runbook.md) — source drift and compromise response runbook;
- [docs/ai-contributor-onboarding.md](./docs/ai-contributor-onboarding.md) — first AI-assisted pull request guide.
- [docs/housekeeping-procedure.md](./docs/housekeeping-procedure.md) — local/GitHub housekeeping and import handoff procedure.

Good contributions include:

- verifying official source URLs;
- improving metadata;
- adding or reviewing import logs;
- checking relationships between acts;
- reporting source gaps;
- improving validation scripts;
- documenting caveats clearly.

Do not mass-import unverified text. Do not add legal interpretation as fact. Do not copy commercial legal database content.

## Working with Forks

Contributors and autonomous agents should fork the repository rather than maintaining detached clones. Forks make it easier to synchronize with upstream changes, preserve Git history, simplify pull requests, and keep metadata, graph, validation scripts, and documentation current. Detached clones drift quickly as the corpus grows.

### Recommended workflow

1. Fork `auras172/constructii-legislatie-ro` on GitHub.
2. Clone your fork locally.
3. Add the canonical repository as `upstream`.
4. Fetch upstream before each task.
5. Create one branch per change.
6. Run validations before opening a pull request.
7. Open the pull request back to `auras172/constructii-legislatie-ro`.

```bash
git clone https://github.com/<your-user>/constructii-legislatie-ro.git
cd constructii-legislatie-ro

git remote add upstream https://github.com/auras172/constructii-legislatie-ro.git

git fetch upstream

git checkout -b add/example upstream/main
```

> **Note for AI agents:** Before creating branches or opening pull requests, verify that the remote is `auras172/constructii-legislatie-ro`. Never open pull requests against unrelated repositories. If repository identity cannot be confirmed, stop and report before proceeding.

## Disclaimer

This repository is not legal advice and is not an official government source.

Always verify against official or primary sources before relying on any information here. Relevant sources may include:

- [Portal Legislativ](https://legislatie.just.ro);
- Monitorul Oficial;
- ministries and authorities with legal publication duties;
- ISC, ANRE, ISCIR, IGSU, MDLPA or successor authority pages when applicable.

Imported texts include provenance where available, but completeness, consolidation status, and reuse rights must still be checked for each act. Generated output, summaries, classifications, and AI responses are never authoritative and must not be cited as primary sources.

## License and Reuse

The repository structure, original documentation, scripts, templates, schemas, and tooling are provided under the [MIT License](./LICENSE), unless a file states otherwise.

Imported official texts and source excerpts are handled separately:

- they remain tied to their official source and recorded provenance;
- they may have source-specific reuse constraints;
- commercial database annotations, commentary, and third-party enriched text must not be imported unless reuse rights are explicit.

When reuse rights are unclear, keep only metadata, source links, relationships, and TODO placeholders until the source policy is verified.

## Project Links

- [Current legislation index](./INDEX.md)
- [Vision](./VISION.md)
- [Roadmap](./ROADMAP.md)
- [Import log](./import-log/README.md)
- [Copyright and reuse notes](./COPYRIGHT_NOTES.md)
- [Disclaimer](./DISCLAIMER.md)
- [Housekeeping procedure](./docs/housekeeping-procedure.md)

Contact: contact@radarmeseriasi.ro
