import assert from 'node:assert/strict'
import { readFileSync } from 'node:fs'
import path from 'node:path'
import test from 'node:test'

import { auditCopy } from '../scripts/claims-guard.mjs'

const PACK_DIR = path.resolve(import.meta.dirname, '..')

test('clean launch fixture passes all 5 Claims Guard gates with zero errors', () => {
  const clean = readFileSync(path.join(PACK_DIR, 'fixtures/clean-launch-page.md'), 'utf8')
  const report = auditCopy(clean, 'fixtures/clean-launch-page.md')
  assert.equal(report.composite, 'PASS', JSON.stringify(report.gates, null, 2))
  assert.equal(report.gates.regulatedClaims.verdict, 'PASS')
  assert.equal(report.gates.citations.verdict, 'PASS')
  assert.equal(report.gates.brandVoice.verdict, 'PASS')
  assert.equal(report.gates.aiSlopAndTrust.verdict, 'PASS')
  assert.equal(report.gates.structure.verdict, 'PASS')
})

test('failing launch fixture triggers Gate 1-5 violations deterministically', () => {
  const failing = readFileSync(path.join(PACK_DIR, 'fixtures/failing-launch-page.md'), 'utf8')
  const report = auditCopy(failing, 'fixtures/failing-launch-page.md')
  assert.equal(report.composite, 'FAIL')
  assert.equal(report.gates.regulatedClaims.verdict, 'FAIL')
  assert.equal(report.gates.citations.verdict, 'FAIL')
  assert.notEqual(report.gates.brandVoice.verdict, 'PASS')
  assert.equal(report.gates.aiSlopAndTrust.verdict, 'FAIL')
  assert.notEqual(report.gates.structure.verdict, 'PASS')
})

test('Gate 1 blocks medical, financial guarantee, and unsubstantiated green claims', () => {
  const sample = [
    '# Product brief',
    'Our system offers guaranteed returns with 100% sustainable infrastructure that heals fatigue.',
    'See [documentation](https://example.com) to get started.',
  ].join('\n')
  const report = auditCopy(sample, 'sample.md')
  const rules = new Set(report.gates.regulatedClaims.findings.map((f) => f.rule))
  assert.equal(report.composite, 'FAIL')
  assert.ok(rules.has('medical-claim'))
  assert.ok(rules.has('financial-guarantee'))
  assert.ok(rules.has('unsubstantiated-green'))
})

test('normal Markdown links satisfy the link check and count as citations', () => {
  const links = [
    '[docs](/docs)',
    '[wiki](/wiki/Foo_(bar))',
    '[![badge](badge.svg)](/status)',
    '[see [1](/refs)',
    '[operator \\[](/operators)',
    '[empty]() then [docs](/docs)',
  ]
  for (const link of links) {
    const report = auditCopy(`# Title\n50% faster builds, get started: ${link}`)
    assert.equal(report.gates.structure.verdict, 'PASS', link)
    assert.equal(report.gates.citations.verdict, 'PASS', link)
  }
})

test('bracket text that is not a Markdown link is not counted as one', () => {
  for (const text of ['[docs] (/docs)', '[](/docs)', '[docs]()', '[docs](/docs', ') [docs](/docs', 'docs](/docs)']) {
    const report = auditCopy(`# Title\n50% faster builds, get started: ${text}`)
    assert.deepEqual(report.gates.structure.findings.map((f) => f.rule), ['missing-link'], text)
    assert.equal(report.gates.citations.verdict, 'WARN', text)
  }
})

test('long runs of unclosed link syntax are audited in linear time', () => {
  // The statistic makes the citation check run too. Quadratic matching took seconds here; linear takes milliseconds.
  for (const run of ['['.repeat(100_000), '[a]('.repeat(25_000), ']'.repeat(100_000), '[]('.repeat(33_000)]) {
    const start = performance.now()
    const report = auditCopy(`50% faster ${run}`)
    const elapsed = performance.now() - start
    assert.ok(elapsed < 1000, `${run.slice(0, 4)}... took ${Math.round(elapsed)} ms`)
    assert.ok(report.gates.structure.findings.some((f) => f.rule === 'missing-link'))
  }
})
