#!/usr/bin/env node
/**
 * weekly-rhythm.mjs: Enforces the Weekly Rhythm cap (max 3 items per Monday plan,
 * concrete exit evidence, and Friday review reflection completeness).
 *
 * Usage:
 *   node scripts/weekly-rhythm.mjs <weekly-plan-or-review.md> [--json]
 */

import { readFileSync } from 'node:fs'
import path from 'node:path'

export function checkWeeklyNote(text, filename = 'weekly.md') {
  const errors = []
  const warnings = []
  const normalized = text.replace(/\r\n/g, '\n')

  if (!/^#\s+\S/m.test(normalized)) {
    errors.push(`${filename}: missing title heading`)
  }

  const isReview = /\breview\b/i.test(filename) || /##\s+.*(?:What moved|Shipped|Stalled|Learned)/im.test(normalized)
  const items = normalized
    .split('\n')
    .filter((l) => /^\s*(?:[-*]|\d+\.)\s+(?:\[[ xX]\]\s+)?\S/.test(l))

  if (!isReview) {
    if (items.length === 0) errors.push(`${filename}: Monday plan must list 1 to 3 concrete outcomes`)
    if (items.length > 3) errors.push(`${filename}: Monday plan lists ${items.length} items (maximum 3 allowed to prevent theater)`)
    const missingEvidence = items.filter((item) => !/(?:done when|evidence:|->|=>|http|pr|commit|test|metric)/i.test(item))
    if (missingEvidence.length > 0) {
      warnings.push(`${filename}: ${missingEvidence.length} item(s) lack an explicit done-when condition or evidence link`)
    }
  } else {
    const hasMoved = /(?:moved|shipped)/i.test(normalized)
    const hasStalled = /(?:stalled|blocker)/i.test(normalized)
    const hasLearned = /(?:learned|market|customer)/i.test(normalized)
    if (!hasMoved) errors.push(`${filename}: Friday review missing "what moved / shipped" section`)
    if (!hasStalled) errors.push(`${filename}: Friday review missing "what stalled / blocker" section`)
    if (!hasLearned) errors.push(`${filename}: Friday review missing "what we learned" section`)
  }

  return { filename, mode: isReview ? 'friday-review' : 'monday-plan', itemCount: items.length, ok: errors.length === 0, errors, warnings }
}

function isMain() {
  return Boolean(process.argv[1]) && path.basename(process.argv[1]) === 'weekly-rhythm.mjs'
}

if (isMain()) {
  const args = process.argv.slice(2)
  const asJson = args.includes('--json')
  const target = args.find((a) => !a.startsWith('--'))
  if (!target) {
    process.stderr.write('Usage: node scripts/weekly-rhythm.mjs <weekly-note.md> [--json]\n')
    process.exit(2)
  }
  const report = checkWeeklyNote(readFileSync(path.resolve(target), 'utf8'), path.basename(target))
  if (asJson) {
    process.stdout.write(JSON.stringify(report, null, 2) + '\n')
  } else {
    process.stdout.write(`Weekly Rhythm (${report.mode}): ${report.ok ? 'PASS' : 'FAIL'} (${report.itemCount} items)\n`)
    for (const e of report.errors) process.stderr.write(`  ERROR: ${e}\n`)
    for (const w of report.warnings) process.stdout.write(`  WARN:  ${w}\n`)
  }
  process.exit(report.ok ? 0 : 1)
}
