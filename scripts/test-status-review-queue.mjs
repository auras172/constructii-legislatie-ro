#!/usr/bin/env node

import fs from 'node:fs'
import os from 'node:os'
import path from 'node:path'
import { execFileSync } from 'node:child_process'
import { fileURLToPath } from 'node:url'

const repoRoot = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..')
const queueScript = path.join(repoRoot, 'scripts', 'verify-status-review-queue.mjs')
const baselineCommit = '9b7ab18b159d46674ab72bbbbf6896e34c75a8e6'

const metadata = {
  'lege-old': { title: 'Old law', type: 'lege', status: 'unknown', issue_date: '1990-01-01' },
  'lege-alpha': { title: 'Alpha law', type: 'lege', status: 'unknown', issue_date: '2000-01-01' },
  'lege-beta': { title: 'Beta law', type: 'lege', status: 'unknown', issue_date: '2000-01-01' },
  'lege-no-date': { title: 'Undated law', type: 'lege', status: 'unknown' },
  'ordonanta-old': { title: 'Old ordinance', type: 'ordonanta', status: 'unknown', issue_date: '1980-01-01' },
  'hg-confirmed-unknown': { title: 'Reviewed decision', type: 'hotarare', status: 'unknown', issue_date: '2010-01-01' },
  'ordin-review': { title: 'Review order', type: 'ordin', status: 'unknown', issue_date: '2011-01-01' },
  'normativ-unavailable': { title: 'Unavailable norm', type: 'normativ', status: 'unknown', issue_date: '2012-01-01' },
}

const entries = [
  { slug: 'lege-old', baseline_status: 'unknown', review_state: 'pending' },
  { slug: 'lege-alpha', baseline_status: 'unknown', review_state: 'pending' },
  { slug: 'lege-beta', baseline_status: 'unknown', review_state: 'pending' },
  { slug: 'lege-no-date', baseline_status: 'unknown', review_state: 'pending' },
  { slug: 'ordonanta-old', baseline_status: 'unknown', review_state: 'pending' },
  {
    slug: 'hg-confirmed-unknown',
    baseline_status: 'unknown',
    review_state: 'complete',
    conclusion: 'unknown',
    source_url: 'https://legislatie.just.ro/Public/DetaliiDocument/1',
    checked_at_utc: '2026-09-01T10:00:00Z',
    source_reference: 'Portalul nu indică o acțiune ulterioară de abrogare.',
    justification: 'Auditul sursei oficiale nu stabilește un status diferit.',
  },
  {
    slug: 'ordin-review',
    baseline_status: 'unknown',
    review_state: 'needs_review',
    source_urls: ['https://legislatie.just.ro/Public/DetaliiDocument/2', 'https://legislatie.just.ro/Public/DetaliiDocument/3'],
    checked_at_utc: '2026-09-01T10:00:00Z',
    reason: 'Sursele oficiale afișează acțiuni contradictorii.',
  },
  {
    slug: 'normativ-unavailable',
    baseline_status: 'unknown',
    review_state: 'source_unavailable',
    attempted_urls: ['https://legislatie.just.ro/Public/DetaliiDocument/4'],
    checked_at_utc: '2026-09-01T10:00:00Z',
    reason: 'Portalul a răspuns cu eroare pentru toate URL-urile încercate.',
  },
]

function makeFixture() {
  const root = fs.mkdtempSync(path.join(os.tmpdir(), 'status-review-queue-'))
  fs.mkdirSync(path.join(root, 'metadata', 'acts'), { recursive: true })
  fs.mkdirSync(path.join(root, 'status-verification'), { recursive: true })
  for (const [slug, value] of Object.entries(metadata)) {
    fs.writeFileSync(path.join(root, 'metadata', 'acts', `${slug}.json`), `${JSON.stringify(value, null, 2)}\n`)
  }
  const fixtureEntries = structuredClone(entries)
  const fillerCount = 202 - fixtureEntries.length
  for (let index = 0; index < fillerCount; index += 1) {
    const slug = `procedura-fixture-${String(index).padStart(3, '0')}`
    fs.writeFileSync(path.join(root, 'metadata', 'acts', `${slug}.json`), `${JSON.stringify({
      title: `Fixture procedure ${index}`,
      type: 'procedura',
      status: 'unknown',
    })}\n`)
    fixtureEntries.push({ slug, baseline_status: 'unknown', review_state: 'pending' })
  }
  const ledger = {
    schema_version: 1,
    baseline_commit: baselineCommit,
    cohort_size: 202,
    entries: fixtureEntries,
  }
  writeLedger(root, ledger)
  return { root, ledger }
}

function writeLedger(root, ledger) {
  fs.writeFileSync(path.join(root, 'status-verification', 'ledger.json'), `${JSON.stringify(ledger, null, 2)}\n`)
}

function run(root, args = []) {
  return execFileSync(process.execPath, [queueScript, ...args], { cwd: root, encoding: 'utf8' })
}

function expectFailure(root, pattern, args = []) {
  try {
    run(root, args)
  } catch (error) {
    const output = `${error.stdout ?? ''}${error.stderr ?? ''}`
    if (pattern.test(output)) return
    throw new Error(`expected failure matching ${pattern}, got: ${output}`)
  }
  throw new Error(`expected queue script to fail with ${pattern}`)
}

function withFixture(callback) {
  const fixture = makeFixture()
  try {
    callback(fixture)
  } finally {
    fs.rmSync(fixture.root, { recursive: true, force: true })
  }
}

withFixture(({ root }) => {
  const first = run(root, ['--limit=2'])
  const second = run(root, ['--limit=2'])
  if (first !== second) throw new Error('identical inputs must emit byte-identical JSON')

  const output = JSON.parse(first)
  const slugs = output.next_batch.map((item) => item.slug)
  if (slugs.join(',') !== 'lege-old,lege-alpha') throw new Error(`unexpected priority batch: ${slugs.join(',')}`)
  if (output.cohort_size !== 202 || output.review_state_counts.pending !== 199 || output.review_state_counts.complete !== 1) {
    throw new Error('review state progress counts are incorrect')
  }
  if (output.complete_unknown_confirmed !== 1 || output.conclusion_counts.unknown !== 1) {
    throw new Error('a completed unknown conclusion must be counted separately')
  }
  if (output.by_type.lege.total !== 4 || output.untracked_unknown !== 0) {
    throw new Error('category totals or untracked unknown count are incorrect')
  }

  const allPending = JSON.parse(run(root, ['--limit=5'])).next_batch.map((item) => item.slug)
  if (allPending.join(',') !== 'lege-old,lege-alpha,lege-beta,lege-no-date,ordonanta-old') {
    throw new Error(`date, tie-break, or type order is incorrect: ${allPending.join(',')}`)
  }
  const review = JSON.parse(run(root, ['--state=needs_review', '--limit=1'])).next_batch
  if (review.length !== 1 || review[0].slug !== 'ordin-review') {
    throw new Error('state filter must select the requested review state')
  }
  const complete = JSON.parse(run(root, ['--state=complete', '--limit=1'])).next_batch
  if (complete.length !== 1 || complete[0].slug !== 'hg-confirmed-unknown') {
    throw new Error('state filter must select complete entries')
  }
  const unavailable = JSON.parse(run(root, ['--state=source_unavailable', '--limit=1'])).next_batch
  if (unavailable.length !== 1 || unavailable[0].slug !== 'normativ-unavailable') {
    throw new Error('state filter must select source_unavailable entries')
  }
})

withFixture(({ root }) => {
  fs.writeFileSync(path.join(root, 'metadata', 'acts', 'lege-untracked.json'), JSON.stringify({
    title: 'Untracked unknown law',
    type: 'lege',
    status: 'unknown',
    issue_date: '2020-01-01',
  }))
  const output = JSON.parse(run(root, ['--limit=10']))
  if (output.untracked_unknown !== 1) {
    throw new Error(`expected untracked_unknown to be 1, got ${output.untracked_unknown}`)
  }
  if (output.next_batch.some((item) => item.slug === 'lege-untracked')) {
    throw new Error('untracked unknown acts must not appear in the frozen cohort queue')
  }
})

withFixture(({ root, ledger }) => {
  fs.writeFileSync(path.join(root, 'metadata', 'acts', 'lege-old.json'), JSON.stringify({ ...metadata['lege-old'], status: 'active' }))
  expectFailure(root, /drifted from baseline_status/)
})

withFixture(({ root }) => {
  fs.writeFileSync(path.join(root, 'metadata', 'acts', 'hg-confirmed-unknown.json'), JSON.stringify({ ...metadata['hg-confirmed-unknown'], status: 'active' }))
  expectFailure(root, /does not match metadata status/)
})

withFixture(({ root, ledger }) => {
  ledger.entries[1] = structuredClone(ledger.entries[0])
  writeLedger(root, ledger)
  expectFailure(root, /duplicate ledger slug/)
})

withFixture(({ root, ledger }) => {
  ledger.cohort_size = 201
  writeLedger(root, ledger)
  expectFailure(root, /cohort_size must remain 202/)
})

withFixture(({ root, ledger }) => {
  ledger.entries[0].slug = 'missing-slug'
  writeLedger(root, ledger)
  expectFailure(root, /ledger slug has no metadata file/)
})

withFixture(({ root }) => {
  fs.writeFileSync(path.join(root, 'metadata', 'acts', 'lege-old.json'), JSON.stringify({ ...metadata['lege-old'], type: 'law' }))
  expectFailure(root, /unsupported or missing metadata type/)
})

withFixture(({ root }) => {
  fs.writeFileSync(path.join(root, 'metadata', 'acts', 'lege-old.json'), JSON.stringify({ ...metadata['lege-old'], issue_date: '1990' }))
  expectFailure(root, /issue_date must be a real YYYY-MM-DD date or omitted/)
})

withFixture(({ root, ledger }) => {
  ledger.entries[5].checked_at_utc = '2026-02-30T10:00:00Z'
  writeLedger(root, ledger)
  expectFailure(root, /checked_at_utc must be a valid ISO-8601 UTC timestamp/)
})

withFixture(({ root, ledger }) => {
  ledger.entries[5].source_url = 'https://www.monitoruloficial.ro/monitorul-oficial-test'
  writeLedger(root, ledger)
  const output = JSON.parse(run(root, ['--state=complete', '--limit=1']))
  if (output.complete_unknown_confirmed !== 1) {
    throw new Error('approved official authority subdomain must be accepted for complete entries')
  }
})

withFixture(({ root, ledger }) => {
  ledger.entries[5].source_url = 'https://example.com/unofficial'
  writeLedger(root, ledger)
  expectFailure(root, /host is not in the official source allowlist/)
})

withFixture(({ root, ledger }) => {
  ledger.entries[5].source_reference = '   '
  writeLedger(root, ledger)
  expectFailure(root, /source_reference identifier or passage is required/)
})

withFixture(({ root, ledger }) => {
  ledger.entries[6].source_urls = []
  writeLedger(root, ledger)
  expectFailure(root, /at least one URL is required/)
})

withFixture(({ root, ledger }) => {
  ledger.entries[6].source_urls = [
    'https://legislatie.just.ro/Public/DetaliiDocument/2',
    'https://legislatie.just.ro/Public/DetaliiDocument/2',
  ]
  writeLedger(root, ledger)
  expectFailure(root, /duplicate URL/)
})

withFixture(({ root, ledger }) => {
  ledger.entries[6].extra_field = 'unexpected'
  writeLedger(root, ledger)
  expectFailure(root, /expected exactly these fields/)
})

withFixture(({ root, ledger }) => {
  delete ledger.entries[6].reason
  writeLedger(root, ledger)
  expectFailure(root, /expected exactly these fields/)
})

withFixture(({ root, ledger }) => {
  ledger.entries[7].attempted_urls = []
  writeLedger(root, ledger)
  expectFailure(root, /at least one URL is required/)
})

withFixture(({ root, ledger }) => {
  ledger.entries[7].attempted_urls = [
    'https://legislatie.just.ro/Public/DetaliiDocument/4',
    'https://legislatie.just.ro/Public/DetaliiDocument/4',
  ]
  writeLedger(root, ledger)
  expectFailure(root, /duplicate URL/)
})

withFixture(({ root, ledger }) => {
  ledger.entries[7].extra_field = 'unexpected'
  writeLedger(root, ledger)
  expectFailure(root, /expected exactly these fields/)
})

withFixture(({ root, ledger }) => {
  delete ledger.entries[7].reason
  writeLedger(root, ledger)
  expectFailure(root, /expected exactly these fields/)
})

withFixture(({ root, ledger }) => {
  ledger.entries[7].reason = '   '
  writeLedger(root, ledger)
  expectFailure(root, /reason is required/)
})

withFixture(({ root }) => {
  expectFailure(root, /--state must be one of/, ['--state=unknown'])
})

console.log('status review queue fixtures: PASS')
