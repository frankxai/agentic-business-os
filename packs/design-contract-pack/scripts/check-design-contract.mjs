#!/usr/bin/env node
/**
 * check-design-contract.mjs: Zero-dependency validator for two-file design contracts
 * (design.md + taste.md) per packs/design-contract-pack/SKILL.md.
 *
 * Usage:
 *   node scripts/check-design-contract.mjs <dir-with-design-and-taste> [--json]
 */

import { existsSync, readFileSync } from 'node:fs'
import path from 'node:path'

export function auditDesignContractPair(designText, tasteText) {
  const errors = []
  const warnings = []

  if (!designText || !designText.trim()) {
    errors.push('design.md is empty or missing')
  } else {
    const hasHex = /#[0-9a-fA-F]{3,8}\b/.test(designText)
    const hasHeading = /^#\s+\S/m.test(designText)
    if (!hasHeading) errors.push('design.md must include a top-level title heading')
    if (!hasHex) errors.push('design.md must pin at least one explicit hex color token (#RRGGBB)')
    if (!/(type|font|typography|surface|background|accent)/i.test(designText)) {
      warnings.push('design.md should define typography and surface/accent roles')
    }
    if (/\b(?:TODO|TBD|Lorem ipsum)\b|\[INSERT/i.test(designText)) {
      errors.push('design.md contains unresolved placeholders')
    }
  }

  if (!tasteText || !tasteText.trim()) {
    errors.push('taste.md is empty or missing')
  } else {
    const hasRefusalSection = /^#{1,3}\s+.*(?:refuse|refusal|ban|never|anti-?slop|avoid)/im.test(tasteText)
    const hasRefSection = /(?:reference|north star|already decided|frozen)/i.test(tasteText)
    if (!hasRefusalSection) errors.push('taste.md must declare an explicit refusal list heading')
    if (!hasRefSection) warnings.push('taste.md should document reference examples or frozen decisions')
    if (/\b(?:TODO|TBD|Lorem ipsum)\b|\[INSERT/i.test(tasteText)) {
      errors.push('taste.md contains unresolved placeholders')
    }
  }

  return {
    ok: errors.length === 0,
    errors,
    warnings,
  }
}

function isMain() {
  return Boolean(process.argv[1]) && path.basename(process.argv[1]) === 'check-design-contract.mjs'
}

if (isMain()) {
  const args = process.argv.slice(2)
  const asJson = args.includes('--json')
  const targetDir = path.resolve(args.find((a) => !a.startsWith('--')) || '.')
  const designPath = path.join(targetDir, 'design.md')
  const tastePath = path.join(targetDir, 'taste.md')
  const designText = existsSync(designPath) ? readFileSync(designPath, 'utf8') : ''
  const tasteText = existsSync(tastePath) ? readFileSync(tastePath, 'utf8') : ''
  const report = auditDesignContractPair(designText, tasteText)

  if (asJson) {
    process.stdout.write(JSON.stringify(report, null, 2) + '\n')
  } else {
    process.stdout.write(`Design Contract Check: ${report.ok ? 'PASS' : 'FAIL'}\n`)
    for (const e of report.errors) process.stderr.write(`  ERROR: ${e}\n`)
    for (const w of report.warnings) process.stdout.write(`  WARN:  ${w}\n`)
  }
  process.exit(report.ok ? 0 : 1)
}
