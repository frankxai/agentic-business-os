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

test('a partner link does not count as its own disclosure', () => {
  const rules = (text) => auditCopy(text).gates.aiSlopAndTrust.findings.map(({ rule }) => rule)
  const link = 'https://example.com/?affiliate=123'
  assert.deepEqual(rules(`# Tool\n\nBuy it: ${link}`), ['undisclosed-affiliate'])
  assert.deepEqual(rules(`# Tool\n\nThis is an affiliate link.\n\nBuy it: ${link}`), [])
})

test('a number needs a source the reader can find', () => {
  const uncited = (line) => auditCopy(`# Page\n\n${line}`).gates.citations.findings.length
  for (const line of ['Our study found a 40% increase in sales.', '40% faster, according to our team.']) assert.equal(uncited(line), 1, line)
  for (const line of ['40% faster, according to Gartner.', 'We measured it in May 2026: 40% faster.']) assert.equal(uncited(line), 0, line)
})
