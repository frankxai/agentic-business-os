#!/usr/bin/env node
/**
 * bi-vault.mjs: Zero-dependency validator for Agentic Business OS decision records
 * and compounding business memory (packs/business-intelligence-pack/SKILL.md).
 *
 * Usage:
 *   node scripts/bi-vault.mjs <decision-or-dir...> [--max-age-days 90] [--json]
 */

import { readFileSync, readdirSync, statSync } from 'node:fs'
import path from 'node:path'

const ISO_DATE_RX = /\b(20\d{2}-\d{2}-\d{2})\b/

export function checkDecisionRecord(text, filename = 'decision.md', asOfIso = new Date().toISOString().slice(0, 10), maxAgeDays = 90) {
  const errors = []
  const warnings = []

  if (!/^#\s+\S/m.test(text)) errors.push(`${filename}: missing title heading`)

  const dateMatch = text.match(/\*\*Date:\*\*\s*(20\d{2}-\d{2}-\d{2})/i) || text.match(/^date:\s*(20\d{2}-\d{2}-\d{2})/im) || text.match(ISO_DATE_RX)
  if (!dateMatch) {
    errors.push(`${filename}: missing absolute YYYY-MM-DD date`)
  } else {
    const ageDays = Math.floor((new Date(asOfIso).getTime() - new Date(dateMatch[1]).getTime()) / 86_400_000)
    if (ageDays > maxAgeDays) {
      warnings.push(`${filename}: entry dated ${dateMatch[1]} is ${ageDays}d old (>${maxAgeDays}d review threshold)`)
    }
  }

  if (!/##\s+Decision/i.test(text)) errors.push(`${filename}: missing "## Decision" section`)
  if (!/##\s+(?:Why|Rationale)/i.test(text)) warnings.push(`${filename}: missing "## Why" rationale section`)
  if (/(?:sk_live_|ghp_|AIzaSy|-----BEGIN [A-Z ]+PRIVATE KEY-----)/.test(text)) {
    errors.push(`${filename}: potential secret literal detected (secrets are prohibited in business memory)`)
  }

  return { filename, ok: errors.length === 0, errors, warnings }
}

function isMain() {
  return Boolean(process.argv[1]) && path.basename(process.argv[1]) === 'bi-vault.mjs'
}

if (isMain()) {
  const args = process.argv.slice(2)
  const asJson = args.includes('--json')
  const ageAt = args.indexOf('--max-age-days')
  const maxAgeDays = ageAt === -1 ? 90 : Number(args[ageAt + 1] || NaN)
  const targets = args.filter((a, i) => !a.startsWith('--') && (ageAt === -1 || i !== ageAt + 1))
  if (targets.length === 0 || !(maxAgeDays >= 0)) {
    process.stderr.write('Usage: node scripts/bi-vault.mjs <file-or-dir...> [--max-age-days 90] [--json]\n')
    process.exit(2)
  }

  const files = []
  for (const t of targets) {
    const abs = path.resolve(t)
    const st = statSync(abs)
    if (st.isFile()) files.push(abs)
    else if (st.isDirectory()) {
      for (const e of readdirSync(abs, { withFileTypes: true })) {
        if (e.isFile() && e.name.endsWith('.md')) files.push(path.join(abs, e.name))
      }
    }
  }

  const results = files.map((f) => checkDecisionRecord(readFileSync(f, 'utf8'), path.basename(f), undefined, maxAgeDays))
  const ok = results.every((r) => r.ok)

  if (asJson) {
    process.stdout.write(JSON.stringify({ ok, checked: results.length, results }, null, 2) + '\n')
  } else {
    for (const r of results) {
      process.stdout.write(`${r.ok ? 'PASS' : 'FAIL'}  ${r.filename}\n`)
      for (const e of r.errors) process.stderr.write(`  ERROR: ${e}\n`)
      for (const w of r.warnings) process.stdout.write(`  WARN:  ${w}\n`)
    }
  }
  process.exit(ok ? 0 : 1)
}
