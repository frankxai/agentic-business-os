#!/usr/bin/env node
/**
 * abos-check.mjs: Integrity verifier and manifest generator for Agentic Business OS packs.
 *
 * Usage:
 *   node packs/scripts/abos-check.mjs --verify-manifest
 *   node packs/scripts/abos-check.mjs --build-manifest
 */

import { createHash } from 'node:crypto'
import { existsSync, readFileSync, readdirSync, statSync, writeFileSync } from 'node:fs'
import path from 'node:path'

const PACKS_DIR = path.resolve(import.meta.dirname, '..')

function walkFiles(dir, prefix = '') {
  const out = []
  for (const entry of readdirSync(dir, { withFileTypes: true }).sort((a, b) => a.name.localeCompare(b.name))) {
    if (entry.name === 'MANIFEST.json' && prefix === '') continue
    const rel = prefix ? `${prefix}/${entry.name}` : entry.name
    const full = path.join(dir, entry.name)
    if (entry.isDirectory()) {
      out.push(...walkFiles(full, rel))
    } else if (entry.isFile()) {
      out.push({ rel, full })
    }
  }
  return out
}

function lineCount(text) {
  const lines = text.split('\n')
  if (lines.length > 1 && lines[lines.length - 1] === '') lines.pop()
  return lines.length
}

export function buildManifestData() {
  const entries = walkFiles(PACKS_DIR)
  const files = entries.map(({ rel, full }) => {
    const raw = readFileSync(full)
    const text = raw.toString('utf8')
    return {
      filename: rel,
      bytes: raw.length,
      lines: lineCount(text),
      sha256: createHash('sha256').update(raw).digest('hex'),
    }
  })
  return {
    productId: 'abos-pack-bundle',
    version: '0.2.0',
    releasedAt: '2026-12-04',
    fileCount: files.length,
    files,
  }
}

export function verifyManifest(manifestPath = path.join(PACKS_DIR, 'MANIFEST.json')) {
  if (!existsSync(manifestPath)) {
    return { ok: false, checked: 0, failures: 1, results: [{ filename: 'MANIFEST.json', ok: false, issues: ['missing MANIFEST.json'] }] }
  }
  const manifest = JSON.parse(readFileSync(manifestPath, 'utf8'))
  const results = []
  let failures = 0

  for (const entry of manifest.files) {
    const full = path.join(PACKS_DIR, entry.filename)
    if (!existsSync(full)) {
      failures += 1
      results.push({ filename: entry.filename, ok: false, issues: ['missing file'] })
      continue
    }
    const raw = readFileSync(full)
    const text = raw.toString('utf8')
    const issues = []
    if (text.includes('\r\n')) issues.push('contains CRLF')
    if (statSync(full).size !== entry.bytes) issues.push(`bytes ${statSync(full).size} !== ${entry.bytes}`)
    if (lineCount(text) !== entry.lines) issues.push(`lines ${lineCount(text)} !== ${entry.lines}`)
    const sha = createHash('sha256').update(raw).digest('hex')
    if (sha !== entry.sha256) issues.push('sha256 mismatch')
    const ok = issues.length === 0
    if (!ok) failures += 1
    results.push({ filename: entry.filename, ok, sha256: sha, bytes: raw.length, lines: lineCount(text), issues })
  }

  return { ok: failures === 0, version: manifest.version, checked: results.length, failures, results }
}

function isMain() {
  return Boolean(process.argv[1]) && path.basename(process.argv[1]) === 'abos-check.mjs'
}

if (isMain()) {
  const args = process.argv.slice(2)
  if (args.includes('--build-manifest')) {
    const data = buildManifestData()
    writeFileSync(path.join(PACKS_DIR, 'MANIFEST.json'), JSON.stringify(data, null, 2) + '\n', 'utf8')
    process.stdout.write(`Built packs/MANIFEST.json with ${data.fileCount} files (v${data.version}).\n`)
    process.exit(0)
  }

  const report = verifyManifest()
  for (const row of report.results) {
    if (row.ok) {
      process.stdout.write(`OK    ${row.sha256.slice(0, 12)}  ${row.filename} (${row.bytes} B, ${row.lines} L)\n`)
    } else {
      process.stderr.write(`FAIL  ${row.filename}: ${row.issues.join('; ')}\n`)
    }
  }
  process.stdout.write(`\n${report.ok ? 'PASS' : 'FAIL'}: ${report.checked - report.failures}/${report.checked} pack files verified (v${report.version}).\n`)
  process.exit(report.ok ? 0 : 1)
}
