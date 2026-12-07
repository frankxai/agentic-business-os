# agentic-business-os — Agent Instructions

> Operating contract for automated agents contributing to `frankxai/agentic-business-os`. See `HARNESS.md`, `GUIDE.md`, and `packs/README.md` for full pack and harness conventions.

## Rules

1. **Branch and PR protocol:** Never push directly to `main`. Work on `agent/<harness>/<scope>` and open a draft pull request referencing the tracking issue.
2. **Money fails closed:** Never alter product pricing, live Polar/Whop checkout flags, or legal/licensing terms without explicit human approval.
3. **No secrets:** Never commit tokens, credentials, or `.env` files.
4. **Verify before pushing:** When touching `packs/`, run both:
   - `node packs/scripts/abos-check.mjs --verify-manifest`
   - `node --test packs/claims-guard-pack/tests/claims-guard.test.mjs packs/tests/bundle.test.mjs`
5. **Pack standards:** Keep packs standalone, MIT-licensed unless specified otherwise, free of unverified claims, and compatible with standard Node.js (`>=20`).
