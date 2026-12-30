# Claims Guard Pack — product manifest

**Product id (agenticincome catalog):** `claims-guard-pack` · **Version:** 0.2.0 · **Price:** free · **Download:** https://www.agenticincome.ai/downloads/claims-guard-pack.zip

## What it is

The pre-publish gate from the Agentic Business OS, packaged as a standalone runnable product. One skill, one CLI, one job: audit business copy for regulated claim language, uncited assertions, banned phrases, AI-tone, and structural completeness before anything ships. Five gates, worst-of verdict, and Gate 1 (regulated claims) is zero-tolerance — any hit is FAIL, cleared only by a human rewrite.

Works three ways:

1. Run the zero-dependency CLI (`node scripts/claims-guard.mjs <file-or-dir> --strict`) locally or in CI (`ci/claims-guard.yml`).
2. Upload the folder (or `SKILL.md`) to a Claude.ai project — Cowork or Projects.
3. Drop the folder into any repo's skills directory for coding agents.

## Contents (generated from disk)

| File | Purpose |
|---|---|
| `SKILL.md` | Five-gate audit procedure, claims-profile setup interview, report format, CLI quickstart |
| `manifest.json` | Machine-readable id, version (`0.2.0`), CLI entrypoint, tests, fixtures |
| `scripts/claims-guard.mjs` | Zero-dependency 5-gate CLI (`--strict`, `--json`, exit code `0`/`1`) |
| `fixtures/clean-launch-page.md` | Passing launch-page fixture |
| `fixtures/failing-launch-page.md` | Deterministic failing launch-page fixture triggering Gates 1-5 |
| `ci/claims-guard.yml` | GitHub Actions workflow to copy. Expects `claims-guard-pack/` at the top of your repository |
| `tests/claims-guard.test.mjs` | Deterministic `node --test` suite validating all 5 gates |
| `PRODUCT.md` | What the product is and is not |

## Who it's for

Founders and small teams publishing copy in regulated or reputation-sensitive territory — health-adjacent, financial, environmental/green claims — who want a hard gate between "drafted" and "published" instead of a vibe check.

## What it is NOT

- **Not legal or compliance advice.** It catches patterns a human then judges; it does not replace counsel for regulated industries.
- **Not a writer.** It refuses content; it does not generate it.
- **Not exclusive content.** The pack source is MIT-licensed and public in this repository ([frankxai/agentic-business-os](https://github.com/frankxai/agentic-business-os)). The download holds the same files in one zip.
- **No outcome claims.** It cannot guarantee copy is compliant — only that it passed these five gates.

## Packaging note

The zip is built in the agenticincome repository by `scripts/build-free-kits.mjs` from a copy of these files. After a change here, copy the files there and run that script.
