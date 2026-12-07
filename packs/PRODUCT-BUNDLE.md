# Agentic Business OS Pack Bundle — product manifest

**Product id (agenticincome catalog):** `abos-pack-bundle` · **Version:** 0.2.0 (pack versions per `registry.json` & `MANIFEST.json`) · **Sold via:** Polar (agenticincome.ai) · **Status:** gated, not yet on sale

## What it is

All four Agentic Business OS skill packs plus their zero-dependency Node CLIs, fixtures, CI workflow template, and tests in one verified package. Each pack works standalone in Claude.ai or locally on Node 20+, and they compose cleanly: copy passes Claims Guard, decisions land in Business Intelligence, visuals obey Design Contract, and Weekly Rhythm keeps the loop moving.

## Contents (verified in `MANIFEST.json`)

| Pack / Directory | Key Artifacts | Kind | One line |
|---|---|---|---|
| `claims-guard-pack/` | `SKILL.md`, `manifest.json`, `PRODUCT.md`, `scripts/claims-guard.mjs`, `fixtures/`, `ci/claims-guard.yml`, `tests/claims-guard.test.mjs` | gate | Zero-tolerance 5-gate pre-publish CLI + skill |
| `business-intelligence-pack/` | `SKILL.md`, `manifest.json`, `scripts/bi-vault.mjs` | memory | File-based business memory + decision freshness/secret CLI |
| `design-contract-pack/` | `SKILL.md`, `manifest.json`, `scripts/check-design-contract.mjs` | authoring | Two-file `design.md` + `taste.md` contract + validator CLI |
| `weekly-rhythm-pack/` | `SKILL.md`, `manifest.json`, `scripts/weekly-rhythm.mjs` | workflow | Founder weekly loop + 3-item cap / reflection CLI |
| bundle root | `registry.json`, `MANIFEST.json`, `README.md`, `PRODUCT-BUNDLE.md`, `scripts/abos-check.mjs`, `tests/bundle.test.mjs` | index & verify | Pack index, SHA-256 manifest, integrity verifier & suite |

## Quick verification

```bash
node packs/scripts/abos-check.mjs --verify-manifest
node --test packs/claims-guard-pack/tests/claims-guard.test.mjs packs/tests/bundle.test.mjs
```

## Who it's for

A founder running a real business through AI sessions who wants runnable operating discipline out of the box without third-party runtime bloat.

## What it is NOT

- **Not a hosted SaaS app.** All CLIs run locally on standard Node.js (`>=20`) with zero external dependencies, paired with agent skill prompts.
- **Not exclusive content.** Every pack is MIT-licensed and public in this repository ([frankxai/agentic-business-os](https://github.com/frankxai/agentic-business-os)). The paid bundle is the packaged, versioned edition delivered through checkout; buying it supports development. MIT terms apply either way.
- **No business-outcome claims.** The packs impose discipline; they do not promise revenue.

## Packaging note (for the operator, not the buyer)

At sale time, zip the `packs/` directory as `abos-pack-bundle-v0.2.0.zip` and upload to the Polar product's File Downloads benefit. The agenticincome catalog entry stays status-gated until that upload exists.
