#!/usr/bin/env node

import fs from 'node:fs'
import path from 'node:path'
import { isOfficialSourceUrl } from './official-source-authorities.mjs'

const REVIEW_STATES = ['pending', 'complete', 'needs_review', 'source_unavailable']
const STATUSES = ['active', 'repealed', 'partially_repealed', 'unknown']
const ACT_TYPES = ['lege', 'ordonanta', 'hotarare', 'ordin', 'normativ', 'ghid', 'procedura']
const EXPECTED_BASELINE_COMMIT = '9b7ab18b159d46674ab72bbbbf6896e34c75a8e6'
const EXPECTED_COHORT_SIZE = 202
const TYPE_ORDER = new Map(ACT_TYPES.map((type, index) => [type, index]))
const STATUS_COUNTS = Object.fromEntries(STATUSES.map((status) => [status, 0]))

function parseArgs(args) {
  const options = {
    limit: 10,
    state: 'pending',
    ledger: 'status-verification/ledger.json',
    metadataDir: 'metadata/acts',
  }

  for (const arg of args) {
    if (arg === '--help') {
      console.log('Usage: node scripts/verify-status-review-queue.mjs [--limit=N] [--state=STATE] [--ledger=PATH] [--metadata-dir=PATH]')
      process.exit(0)
    }

    const match = /^--(limit|state|ledger|metadata-dir)=(.+)$/.exec(arg)
    if (!match) throw new Error(`unknown or malformed argument: ${arg}`)

    const [, key, value] = match
    if (key === 'limit') {
      if (!/^[1-9]\d*$/.test(value)) throw new Error('--limit must be a positive integer')
      options.limit = Number(value)
      if (!Number.isSafeInteger(options.limit)) throw new Error('--limit is too large')
    } else if (key === 'state') {
      if (!REVIEW_STATES.includes(value)) throw new Error(`--state must be one of: ${REVIEW_STATES.join(', ')}`)
      options.state = value
    } else if (key === 'ledger') {
      options.ledger = value
    } else {
      options.metadataDir = value
    }
  }

  return options
}

function fail(message) {
  throw new Error(message)
}

function exactKeys(value, expected, label) {
  const actual = Object.keys(value).sort()
  const wanted = [...expected].sort()
  if (actual.length !== wanted.length || actual.some((key, index) => key !== wanted[index])) {
    fail(`${label}: expected exactly these fields: ${wanted.join(', ')}`)
  }
}

function isNonEmptyString(value) {
  return typeof value === 'string' && value.trim().length > 0
}

function isValidDate(value) {
  if (typeof value !== 'string' || !/^\d{4}-\d{2}-\d{2}$/.test(value)) return false
  const [year, month, day] = value.split('-').map(Number)
  const parsed = new Date(Date.UTC(year, month - 1, day))
  return parsed.getUTCFullYear() === year && parsed.getUTCMonth() === month - 1 && parsed.getUTCDate() === day
}

function isValidUtcTimestamp(value) {
  if (typeof value !== 'string' || !/^\d{4}-\d{2}-\d{2}T\d{2}:\d{2}:\d{2}(?:\.\d{3})?Z$/.test(value)) return false
  const parsed = new Date(value)
  if (Number.isNaN(parsed.getTime())) return false
  return parsed.toISOString() === (value.includes('.') ? value : value.replace('Z', '.000Z'))
}

function validateUrl(value, label) {
  if (!isNonEmptyString(value)) fail(`${label}: URL is required`)
  let url
  try {
    url = new URL(value)
  } catch {
    fail(`${label}: invalid URL`)
  }
  if (!['http:', 'https:'].includes(url.protocol) || !url.hostname || url.username || url.password) {
    fail(`${label}: URL must be an absolute HTTP(S) URL without embedded credentials`)
  }
}

function validateUrlList(value, label) {
  if (!Array.isArray(value) || value.length === 0) fail(`${label}: at least one URL is required`)
  const seen = new Set()
  value.forEach((url, index) => {
    validateUrl(url, `${label}[${index}]`)
    if (seen.has(url)) fail(`${label}: duplicate URL ${url}`)
    seen.add(url)
  })
}

function readJson(filePath, label) {
  try {
    return JSON.parse(fs.readFileSync(filePath, 'utf8'))
  } catch (error) {
    fail(`${label}: cannot read valid JSON (${error.message})`)
  }
}

function validateEntry(entry, index) {
  const label = `ledger entry ${index + 1}`
  if (!entry || typeof entry !== 'object' || Array.isArray(entry)) fail(`${label}: expected an object`)
  if (!/^[a-z0-9]+(?:-[a-z0-9]+)*$/.test(entry.slug ?? '')) fail(`${label}: invalid slug`)
  if (entry.baseline_status !== 'unknown') fail(`${label} (${entry.slug}): baseline_status must be unknown`)
  if (!REVIEW_STATES.includes(entry.review_state)) fail(`${label} (${entry.slug}): invalid review_state`)

  if (entry.review_state === 'pending') {
    exactKeys(entry, ['slug', 'baseline_status', 'review_state'], label)
    return
  }

  if (entry.review_state === 'complete') {
    exactKeys(entry, ['slug', 'baseline_status', 'review_state', 'conclusion', 'source_url', 'checked_at_utc', 'source_reference', 'justification'], label)
    if (!STATUSES.includes(entry.conclusion)) fail(`${label} (${entry.slug}): invalid conclusion`)
    validateUrl(entry.source_url, `${label} (${entry.slug}).source_url`)
    if (!isOfficialSourceUrl(entry.source_url)) {
      fail(`${label} (${entry.slug}).source_url: host is not in the official source allowlist`)
    }
    if (!isValidUtcTimestamp(entry.checked_at_utc)) fail(`${label} (${entry.slug}): checked_at_utc must be a valid ISO-8601 UTC timestamp ending in Z`)
    if (!isNonEmptyString(entry.source_reference)) fail(`${label} (${entry.slug}): source_reference identifier or passage is required`)
    if (!isNonEmptyString(entry.justification)) fail(`${label} (${entry.slug}): justification is required`)
    return
  }

  if (entry.review_state === 'needs_review') {
    exactKeys(entry, ['slug', 'baseline_status', 'review_state', 'source_urls', 'checked_at_utc', 'reason'], label)
  } else {
    exactKeys(entry, ['slug', 'baseline_status', 'review_state', 'attempted_urls', 'checked_at_utc', 'reason'], label)
  }

  const urls = entry.review_state === 'needs_review' ? entry.source_urls : entry.attempted_urls
  validateUrlList(urls, `${label} (${entry.slug}).${entry.review_state === 'needs_review' ? 'source_urls' : 'attempted_urls'}`)
  if (!isValidUtcTimestamp(entry.checked_at_utc)) fail(`${label} (${entry.slug}): checked_at_utc must be a valid ISO-8601 UTC timestamp ending in Z`)
  if (!isNonEmptyString(entry.reason)) fail(`${label} (${entry.slug}): reason is required`)
}

function compareSlugs(left, right) {
  if (left < right) return -1
  if (left > right) return 1
  return 0
}

function compareQueueItems(left, right) {
  const typeDifference = TYPE_ORDER.get(left.metadata.type) - TYPE_ORDER.get(right.metadata.type)
  if (typeDifference !== 0) return typeDifference

  const leftDate = left.metadata.issue_date ?? null
  const rightDate = right.metadata.issue_date ?? null
  if (leftDate === null && rightDate !== null) return 1
  if (leftDate !== null && rightDate === null) return -1
  if (leftDate !== rightDate) return leftDate < rightDate ? -1 : 1
  return compareSlugs(left.entry.slug, right.entry.slug)
}

async function loadMetadata(metadataDir, files) {
  const records = []
  for (let offset = 0; offset < files.length; offset += 16) {
    const batch = await Promise.all(files.slice(offset, offset + 16).map(async (file) => {
      const filePath = path.join(metadataDir, file)
      try {
        return [file.slice(0, -5), JSON.parse(await fs.promises.readFile(filePath, 'utf8'))]
      } catch (error) {
        fail(`metadata/${file}: cannot read valid JSON (${error.message})`)
      }
    }))
    records.push(...batch)
  }
  return records
}

async function main() {
  const options = parseArgs(process.argv.slice(2))
  const root = process.cwd()
  const ledgerPath = path.resolve(root, options.ledger)
  const metadataDir = path.resolve(root, options.metadataDir)
  const ledger = readJson(ledgerPath, 'status ledger')

  if (!ledger || typeof ledger !== 'object' || Array.isArray(ledger)) fail('status ledger: expected an object')
  exactKeys(ledger, ['schema_version', 'baseline_commit', 'cohort_size', 'entries'], 'status ledger')
  if (ledger.schema_version !== 1) fail('status ledger: schema_version must be 1')
  if (!/^[0-9a-f]{40}$/.test(ledger.baseline_commit ?? '')) fail('status ledger: baseline_commit must be a full lowercase Git SHA-1')
  if (ledger.baseline_commit !== EXPECTED_BASELINE_COMMIT) fail('status ledger: baseline_commit does not match the frozen cohort baseline')
  if (!Number.isSafeInteger(ledger.cohort_size) || ledger.cohort_size < 1) fail('status ledger: cohort_size must be a positive integer')
  if (ledger.cohort_size !== EXPECTED_COHORT_SIZE) fail(`status ledger: cohort_size must remain ${EXPECTED_COHORT_SIZE}`)
  if (!Array.isArray(ledger.entries) || ledger.entries.length !== ledger.cohort_size) fail('status ledger: cohort_size must equal entries.length')
  if (!fs.statSync(metadataDir).isDirectory()) fail('metadata directory is not a directory')

  const files = fs.readdirSync(metadataDir).filter((file) => file.endsWith('.json')).sort(compareSlugs)
  const metadataBySlug = new Map()
  const metadataStatusCounts = { ...STATUS_COUNTS }
  for (const [slug, metadata] of await loadMetadata(metadataDir, files)) {
    if (!STATUSES.includes(metadata.status)) fail(`metadata/${slug}.json: invalid status`)
    metadataStatusCounts[metadata.status] += 1
    metadataBySlug.set(slug, metadata)
  }

  const seenSlugs = new Set()
  const typedEntries = []
  const reviewStateCounts = Object.fromEntries(REVIEW_STATES.map((state) => [state, 0]))
  const conclusionCounts = { ...STATUS_COUNTS }
  const byType = Object.fromEntries(ACT_TYPES.map((type) => [type, {
    total: 0,
    pending: 0,
    complete: 0,
    needs_review: 0,
    source_unavailable: 0,
  }]))

  for (let index = 0; index < ledger.entries.length; index += 1) {
    const entry = ledger.entries[index]
    validateEntry(entry, index)
    if (seenSlugs.has(entry.slug)) fail(`duplicate ledger slug: ${entry.slug}`)
    seenSlugs.add(entry.slug)

    const metadata = metadataBySlug.get(entry.slug)
    if (!metadata) fail(`ledger slug has no metadata file: ${entry.slug}`)
    if (!ACT_TYPES.includes(metadata.type)) fail(`${entry.slug}: unsupported or missing metadata type '${metadata.type}'`)
    if (metadata.issue_date !== undefined && !isValidDate(metadata.issue_date)) {
      fail(`${entry.slug}: issue_date must be a real YYYY-MM-DD date or omitted`)
    }

    if (entry.review_state === 'complete') {
      if (metadata.status !== entry.conclusion) fail(`${entry.slug}: complete conclusion '${entry.conclusion}' does not match metadata status '${metadata.status}'`)
      conclusionCounts[entry.conclusion] += 1
    } else if (metadata.status !== entry.baseline_status) {
      fail(`${entry.slug}: metadata status drifted from baseline_status '${entry.baseline_status}' while review_state is '${entry.review_state}'`)
    }

    reviewStateCounts[entry.review_state] += 1
    byType[metadata.type].total += 1
    byType[metadata.type][entry.review_state] += 1
    typedEntries.push({ entry, metadata })
  }

  const untrackedUnknown = [...metadataBySlug.entries()]
    .filter(([slug, metadata]) => metadata.status === 'unknown' && !seenSlugs.has(slug)).length
  const selected = typedEntries
    .filter(({ entry }) => entry.review_state === options.state)
    .sort(compareQueueItems)
    .slice(0, options.limit)

  const output = {
    baseline_commit: ledger.baseline_commit,
    cohort_size: ledger.cohort_size,
    review_state_counts: reviewStateCounts,
    conclusion_counts: conclusionCounts,
    complete_unknown_confirmed: conclusionCounts.unknown,
    metadata_status_counts: metadataStatusCounts,
    untracked_unknown: untrackedUnknown,
    by_type: byType,
    selection: { state: options.state, limit: options.limit },
    next_batch: selected.map(({ entry, metadata }) => ({
      slug: entry.slug,
      title: metadata.title,
      type: metadata.type,
      issue_date: metadata.issue_date ?? null,
      source_url: metadata.source_url ?? null,
    })),
  }

  console.log(JSON.stringify(output, null, 2))
}

main().catch((error) => {
  console.error(`status review queue: ${error.message}`)
  process.exitCode = 1
})
