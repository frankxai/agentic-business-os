#!/usr/bin/env node
/**
 * claims-guard.mjs: Zero-dependency 5-gate pre-publish compliance & anti-slop CLI
 * for Agentic Business OS (v0.2.0).
 *
 * Implements the 5 gates from packs/claims-guard-pack/SKILL.md:
 *   Gate 1: Regulated claims (BLOCKING — any match fails)
 *   Gate 2: Citation audit (0 -> PASS, 1 -> WARN, 2+ -> FAIL)
 *   Gate 3: Brand voice banned phrases & header hype
 *   Gate 4: AI-slop, placeholders & undisclosed affiliate/urgency patterns
 *   Gate 5: Page structure (title/H1, internal or destination link, CTA)
 *
 * Usage:
 *   node scripts/claims-guard.mjs <file-or-dir...> [--json] [--strict]
 */

import { readFileSync, readdirSync, statSync } from 'node:fs'
import path from 'node:path'

const REGULATED_PATTERNS = [
  { id: 'medical-claim', rx: /\b(cures?|treats?|prevents?|heals?|clinically proven|doctor recommended|diagnos(?:e|es|ing))\b/i, hint: 'Replace with approved framing such as "designed around the research on..." and cite source.' },
  { id: 'financial-guarantee', rx: /\b(guaranteed (?:returns?|income|profit|results?)|risk-free (?:returns?|profit|income)|passive income overnight)\b/i, hint: 'Remove outcome guarantee; document scenario assumptions and explicit limits.' },
  { id: 'unsubstantiated-green', rx: /\b(100%\s*sustainable|climate neutral|carbon zero|planet positive|eco-friendly)\b/i, hint: 'Under EU Green Claims rules, substantiate exact scope and lifecycle methodology or remove.' },
]

const VOICE_PHRASES = [
  'delve',
  'dive into',
  "it's worth noting",
  'unlock your',
  'unleash',
  'elevate your',
  'game-changer',
  "in today's fast-paced world",
]

const PLACEHOLDER_RX = /(\b(?:TODO|TBD|FIXME)\b|\[INSERT[^\]]*\]|Lorem ipsum)/i
const AFFILIATE_QUERY_RX = /https?:\/\/[^\s)>]+(?:\?|\&)(?:via|ref|aff|affiliate)=[^\s)>]+/i
const URGENCY_RX = /\b(only \d+ (?:spots?|seats?|copies) left|expires in \d+ (?:hours?|minutes?)|act now before it is gone)\b/i
const NOT_JUST_RX = /\bit(?:'s| is) not just [^.\n]+,\s*it(?:'s| is)\b/i
const UNEXPLAINED_STAT_RX = /\b(\d{1,3}(?:,\d{3})*|\d+(?:\.\d+)?)%\s+(?:increase|boost|faster|more|better|higher|growth)\b/i

function collectMarkdownFiles(targets) {
  const files = []
  for (const target of targets) {
    const abs = path.resolve(target)
    const st = statSync(abs)
    if (st.isFile()) {
      files.push(abs)
    } else if (st.isDirectory()) {
      for (const entry of readdirSync(abs, { withFileTypes: true })) {
        const child = path.join(abs, entry.name)
        if (entry.isDirectory() && entry.name !== 'node_modules' && !entry.name.startsWith('.')) {
          files.push(...collectMarkdownFiles([child]))
        } else if (entry.isFile() && /\.(md|mdx|txt)$/i.test(entry.name)) {
          files.push(child)
        }
      }
    }
  }
  return files
}

/**
 * True when text holds an inline Markdown link: [label](target).
 * Same result as /\[[^\]]+\]\([^)]+\)/, but linear on hostile input. Each label is tried once,
 * from the first "[" after the previous "]", so a run of "[" is not rescanned. Only text before
 * the last ")" is searched, so an unclosed "(" never triggers a scan to the end.
 */
function hasMarkdownLink(text) {
  const lastClose = text.lastIndexOf(')')
  return lastClose !== -1 && /(?:^|\])[^\[\]]*\[[^\]]+\]\([^)]/.test(text.slice(0, lastClose))
}

function hasCitationInSection(line, nextLine = '') {
  const combined = `${line} ${nextLine}`
  return hasMarkdownLink(combined) || /https?:\/\/|\b(source:|according to|study|measured \d{4})/i.test(combined)
}

export function auditCopy(text, label = 'input.md') {
  const lines = text.replace(/\r\n/g, '\n').split('\n')
  const gate1 = []
  const gate2 = []
  const gate3 = []
  const gate4 = []
  const gate5 = []

  const lowerText = text.toLowerCase()
  const words = text.trim().split(/\s+/).filter(Boolean).length || 1
  const emDashCount = (text.match(/\u2014/g) || []).length
  const emDashPer200 = (emDashCount / words) * 200

  let hasH1 = false
  let hasLink = false
  let hasCta = false

  for (let i = 0; i < lines.length; i += 1) {
    const line = lines[i]
    const nextLine = lines[i + 1] || ''
    const lineNo = i + 1

    if (/^#\s+\S/.test(line.trim())) hasH1 = true
    if (hasMarkdownLink(line) || /https?:\/\//.test(line)) hasLink = true
    if (/\b(get|start|download|request access|join waitlist|read the guide|try now|run the|buy)\b/i.test(line)) hasCta = true

    // Gate 1: Regulated claims (BLOCKING)
    for (const rule of REGULATED_PATTERNS) {
      const m = line.match(rule.rx)
      if (m) {
        gate1.push({ line: lineNo, rule: rule.id, match: m[0], hint: rule.hint })
      }
    }

    // Gate 2: Citations
    if (UNEXPLAINED_STAT_RX.test(line) && !hasCitationInSection(line, nextLine)) {
      const m = line.match(UNEXPLAINED_STAT_RX)
      gate2.push({ line: lineNo, rule: 'uncited-statistic', match: m[0], hint: 'Add primary source URL or dated measurement in the same section.' })
    }

    // Gate 3: Brand voice
    for (const phrase of VOICE_PHRASES) {
      if (line.toLowerCase().includes(phrase)) {
        gate3.push({ line: lineNo, rule: 'banned-phrase', match: phrase })
      }
    }
    if (/^#{1,6}\s+.*!/.test(line.trim())) {
      gate3.push({ line: lineNo, rule: 'header-exclamation', match: line.trim() })
    }

    // Gate 4: AI-slop, placeholders, undisclosed affiliate, false urgency
    const ph = line.match(PLACEHOLDER_RX)
    if (ph) gate4.push({ line: lineNo, rule: 'unresolved-placeholder', match: ph[0] })
    const urg = line.match(URGENCY_RX)
    if (urg) gate4.push({ line: lineNo, rule: 'fake-urgency', match: urg[0] })
    if (NOT_JUST_RX.test(line)) gate4.push({ line: lineNo, rule: 'contrasting-formula', match: line.trim().slice(0, 80) })
    if (AFFILIATE_QUERY_RX.test(line) && !lowerText.includes('affiliate') && !lowerText.includes('commission')) {
      gate4.push({ line: lineNo, rule: 'undisclosed-affiliate', match: 'referral query parameter without disclosure' })
    }
  }

  if (emDashPer200 > 1.5 && emDashCount > 1) {
    gate4.push({ line: 1, rule: 'em-dash-density', match: `${emDashCount} em-dashes in ${words} words` })
  }

  // Gate 5: Structure
  if (!hasH1) gate5.push({ line: 1, rule: 'missing-h1', match: 'Document has no top-level "# Title"' })
  if (!hasLink) gate5.push({ line: 1, rule: 'missing-link', match: 'Document has no internal or reference link' })
  if (!hasCta) gate5.push({ line: 1, rule: 'missing-cta', match: 'Document has no explicit next action / CTA' })

  const g1Verdict = gate1.length > 0 ? 'FAIL' : 'PASS'
  const g2Verdict = gate2.length >= 2 ? 'FAIL' : gate2.length === 1 ? 'WARN' : 'PASS'
  const g3Verdict = gate3.length >= 4 ? 'FAIL' : gate3.length >= 1 ? 'WARN' : 'PASS'
  const g4Verdict = gate4.length >= 3 ? 'FAIL' : gate4.length >= 1 ? 'WARN' : 'PASS'
  const g5Verdict = gate5.length >= 2 ? 'FAIL' : gate5.length === 1 ? 'WARN' : 'PASS'

  const allVerdicts = [g1Verdict, g2Verdict, g3Verdict, g4Verdict, g5Verdict]
  const composite = allVerdicts.includes('FAIL') ? 'FAIL' : allVerdicts.includes('WARN') ? 'WARN' : 'PASS'

  return {
    target: label,
    composite,
    gates: {
      regulatedClaims: { verdict: g1Verdict, findings: gate1 },
      citations: { verdict: g2Verdict, findings: gate2 },
      brandVoice: { verdict: g3Verdict, findings: gate3 },
      aiSlopAndTrust: { verdict: g4Verdict, findings: gate4 },
      structure: { verdict: g5Verdict, findings: gate5 },
    },
  }
}

function isMain() {
  if (!process.argv[1]) return false
  return path.basename(process.argv[1]) === 'claims-guard.mjs'
}

if (isMain()) {
  const args = process.argv.slice(2)
  const asJson = args.includes('--json')
  const strict = args.includes('--strict')
  const paths = args.filter((a) => !a.startsWith('--'))

  if (paths.length === 0) {
    process.stderr.write('Usage: node scripts/claims-guard.mjs <file-or-dir...> [--json] [--strict]\n')
    process.exit(2)
  }

  const files = collectMarkdownFiles(paths)
  const reports = files.map((filePath) => {
    const content = readFileSync(filePath, 'utf8')
    return auditCopy(content, path.relative(process.cwd(), filePath) || filePath)
  })

  const failed = reports.filter((r) => r.composite === 'FAIL' || (strict && r.composite === 'WARN'))

  if (asJson) {
    process.stdout.write(JSON.stringify({ ok: failed.length === 0, strict, checked: reports.length, reports }, null, 2) + '\n')
  } else {
    for (const r of reports) {
      process.stdout.write(`\n# Claims Report: ${r.target}\nComposite verdict: ${r.composite}\n`)
      for (const [gateName, g] of Object.entries(r.gates)) {
        process.stdout.write(`  - ${gateName}: ${g.verdict} (${g.findings.length} finding(s))\n`)
        for (const f of g.findings) {
          process.stdout.write(`      L${f.line} [${f.rule}] ${f.match}\n`)
        }
      }
    }
  }
  process.exit(failed.length === 0 ? 0 : 1)
}
