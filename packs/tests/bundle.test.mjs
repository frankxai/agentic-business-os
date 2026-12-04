import assert from 'node:assert/strict'
import path from 'node:path'
import test from 'node:test'

import { auditDesignContractPair } from '../design-contract-pack/scripts/check-design-contract.mjs'
import { checkDecisionRecord } from '../business-intelligence-pack/scripts/bi-vault.mjs'
import { checkWeeklyNote } from '../weekly-rhythm-pack/scripts/weekly-rhythm.mjs'
import { verifyManifest } from '../scripts/abos-check.mjs'

test('design contract validator requires hex tokens, heading, and explicit refusal list', () => {
  const bad = auditDesignContractPair('Colors: blue and white', 'Make it sleek')
  assert.equal(bad.ok, false)
  assert.ok(bad.errors.length >= 2)

  const good = auditDesignContractPair(
    '# Studio Design\n- Surface: #0a0a0b\n- Accent: #10b981\n- Font: Inter & JetBrains Mono',
    '# Taste\n## Reference brands\nLinear, Stripe.\n## What we refuse\nNo rainbow gradients.'
  )
  assert.equal(good.ok, true, JSON.stringify(good.errors))
})

test('bi-vault validates decision structure, detects staleness, and blocks leaked secrets', () => {
  const valid = checkDecisionRecord(
    '# 0001 - Use Polar as Merchant of Record\n**Date:** 2026-11-28 · **Status:** Ratified\n\n## Decision\nRoute EU tax through Polar.\n\n## Why\nReduces billing compliance burden.',
    '0001.md',
    '2026-12-04'
  )
  assert.equal(valid.ok, true)
  assert.equal(valid.warnings.length, 0)

  const stale = checkDecisionRecord(
    '# 0000 - Old Note\n**Date:** 2026-01-01\n\n## Decision\nTest.\n\n## Why\nOld.',
    '0000.md',
    '2026-12-04',
    90
  )
  assert.equal(stale.ok, true)
  assert.equal(stale.warnings.length, 1)

  const secretLeak = checkDecisionRecord(
    '# 0002 - Bad\n**Date:** 2026-12-04\n\n## Decision\nsk_live_1234567890abcdef',
    '0002.md',
    '2026-12-04'
  )
  assert.equal(secretLeak.ok, false)
})

test('weekly-rhythm enforces max 3 Monday items and checks Friday review structure', () => {
  const fourItems = checkWeeklyNote(
    '# Week 49 Plan\n- One\n- Two\n- Three\n- Four',
    '2026-W49-plan.md'
  )
  assert.equal(fourItems.ok, false)

  const threeGood = checkWeeklyNote(
    '# Week 49 Plan\n- Ship claims-guard CLI (done when tests pass)\n- Post waitlist PR\n- Audit conversion copy (evidence: PR link)',
    '2026-W49-plan.md'
  )
  assert.equal(threeGood.ok, true)

  const review = checkWeeklyNote(
    '# Week 49 Review\n## What moved\nMerged 10 PRs.\n## Stalled\nWaiting on Polar approval.\n## What we learned\nBuyers need runnable CLIs.',
    '2026-W49-review.md'
  )
  assert.equal(review.ok, true)
  assert.equal(review.mode, 'friday-review')
})

test('abos-check verifies packs/MANIFEST.json integrity cleanly', () => {
  const report = verifyManifest(path.resolve(import.meta.dirname, '..', 'MANIFEST.json'))
  assert.equal(report.ok, true, JSON.stringify(report.results.filter((r) => !r.ok)))
  assert.ok(report.checked >= 18)
})
