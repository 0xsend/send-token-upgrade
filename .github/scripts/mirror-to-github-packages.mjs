#!/usr/bin/env node
/**
 * Mirror this package from npmjs to GitHub Packages.
 *
 * Copies the EXACT published npmjs tarball (npm pack -> npm publish), NOT a
 * local rebuild — so GitHub Packages only ever receives a version that actually
 * exists on npmjs, byte-for-byte. (A rebuild keyed off the working-tree version
 * can publish a phantom version that diverges from npmjs.)
 *
 * Auth: GITHUB_TOKEN (packages: read+write) via the .npmrc //npm.pkg.github.com/
 * line the workflow writes. npmjs reads are public. DRY_RUN=1 (or --dry-run)
 * packs from npmjs and runs `npm publish --dry-run` without uploading.
 * See 0xsend/send-token-upgrade#1.
 */
import { execFileSync } from 'node:child_process'
import { mkdtempSync, readdirSync, readFileSync } from 'node:fs'
import { tmpdir } from 'node:os'
import { dirname, join, resolve } from 'node:path'
import { fileURLToPath } from 'node:url'

const ROOT = resolve(dirname(fileURLToPath(import.meta.url)), '..', '..')
const NPM_REGISTRY = 'https://registry.npmjs.org'
const GH_REGISTRY = 'https://npm.pkg.github.com'
const DRY_RUN = process.env.DRY_RUN === '1' || process.argv.includes('--dry-run')

const NAME = JSON.parse(readFileSync(join(ROOT, 'package.json'), 'utf-8')).name

function npmjsLatest(name) {
  const out = execFileSync('npm', ['view', name, 'version', '--registry', NPM_REGISTRY, '--json'], {
    encoding: 'utf-8',
  })
  return JSON.parse(out)
}

function githubVersions(name) {
  // Needs GitHub Packages read auth (.npmrc). A missing package (E404) or a
  // missing token (local dry-run) yields [], so the caller falls through to the
  // publish attempt — its conflict handling is the real idempotency guard.
  try {
    const out = execFileSync('npm', ['view', name, 'versions', '--registry', GH_REGISTRY, '--json'], {
      encoding: 'utf-8',
      stdio: ['ignore', 'pipe', 'pipe'],
    })
    const parsed = JSON.parse(out)
    return Array.isArray(parsed) ? parsed : [parsed]
  } catch {
    return []
  }
}

function mirror(name, version) {
  const spec = `${name}@${version}`
  const dir = mkdtempSync(join(tmpdir(), 'mirror-'))
  execFileSync('npm', ['pack', spec, '--registry', NPM_REGISTRY], { cwd: dir, encoding: 'utf-8' })
  const tgz = readdirSync(dir).find((f) => f.endsWith('.tgz'))
  if (!tgz) throw new Error(`npm pack produced no tarball for ${spec}`)
  const args = ['publish', join(dir, tgz), '--registry', GH_REGISTRY, '--access', 'restricted']
  if (DRY_RUN) args.push('--dry-run')
  try {
    process.stdout.write(
      execFileSync('npm', args, {
        encoding: 'utf-8',
        env: { ...process.env, NODE_AUTH_TOKEN: process.env.GITHUB_TOKEN ?? '' },
      }),
    )
    return DRY_RUN ? 'dry-run' : 'published'
  } catch (err) {
    const combined = `${err.stdout ?? ''}${err.stderr ?? ''}`
    process.stdout.write(combined)
    if (/cannot publish over|already exists|EPUBLISHCONFLICT|\b409\b/i.test(combined)) {
      return 'already-present'
    }
    throw err
  }
}

const version = npmjsLatest(NAME)
if (githubVersions(NAME).includes(version)) {
  console.log(`✓ ${NAME}@${version} already on GitHub Packages — skipping`)
} else {
  console.log(`→ mirroring ${NAME}@${version} npmjs → GitHub Packages${DRY_RUN ? ' (dry-run)' : ''}`)
  console.log(`mirror result: ${NAME}@${version}=${mirror(NAME, version)}`)
}
