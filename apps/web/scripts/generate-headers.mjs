#!/usr/bin/env node
/**
 * Post-build step for `next build` (static export):
 * generates `out/_headers` with a strict Content-Security-Policy:
 *  - script-src: 'self' + SHA-256 hashes of the actual inline bootstrap scripts (no 'unsafe-inline');
 *  - connect-src: 'self' + the exact API origin from NEXT_PUBLIC_API_URL (no wildcard PaaS domains,
 *    no http://localhost in production builds);
 *  - no external image sources.
 * Run automatically via `pnpm --filter @crm/web build`.
 */
import { createHash } from 'node:crypto'
import { existsSync, readFileSync, readdirSync, statSync, writeFileSync } from 'node:fs'
import { dirname, join } from 'node:path'
import { fileURLToPath } from 'node:url'

const projectRoot = join(dirname(fileURLToPath(import.meta.url)), '..')
const outDir = join(projectRoot, 'out')

if (!existsSync(outDir)) {
  console.error('[generate-headers] out/ not found — run `next build` first')
  process.exit(1)
}

const apiUrl = (process.env.NEXT_PUBLIC_API_URL || '').trim()
let apiOrigin = ''
if (apiUrl) {
  try {
    apiOrigin = new URL(apiUrl).origin
  } catch {
    console.error(`[generate-headers] NEXT_PUBLIC_API_URL is not a valid URL: ${apiUrl}`)
    process.exit(1)
  }
}

function collectHtmlFiles(dir) {
  const files = []
  for (const entry of readdirSync(dir)) {
    const full = join(dir, entry)
    if (statSync(full).isDirectory()) files.push(...collectHtmlFiles(full))
    else if (entry.endsWith('.html')) files.push(full)
  }
  return files
}

function collectInlineScriptHashes(htmlFiles) {
  const hashes = new Set()
  const scriptRe = /<script\b([^>]*)>([\s\S]*?)<\/script>/gi
  for (const file of htmlFiles) {
    const html = readFileSync(file, 'utf8')
    let match
    while ((match = scriptRe.exec(html)) !== null) {
      const attrs = match[1] || ''
      const body = match[2] || ''
      if (/\bsrc\s*=/i.test(attrs)) continue
      if (!body) continue
      const digest = createHash('sha256').update(body, 'utf8').digest('base64')
      hashes.add(`'sha256-${digest}'`)
    }
  }
  return [...hashes].sort()
}

const htmlFiles = collectHtmlFiles(outDir)
const scriptHashes = collectInlineScriptHashes(htmlFiles)

const scriptSrc = ["'self'", ...scriptHashes].join(' ')
const connectSrc = ["'self'", apiOrigin].filter(Boolean).join(' ')
const addUpgrade = !apiOrigin || apiOrigin.startsWith('https://')

const csp = [
  "default-src 'self'",
  `script-src ${scriptSrc}`,
  "style-src 'self' 'unsafe-inline' https://fonts.googleapis.com",
  "font-src 'self' https://fonts.gstatic.com data:",
  "img-src 'self' data:",
  `connect-src ${connectSrc}`,
  "object-src 'none'",
  "frame-src 'none'",
  "frame-ancestors 'none'",
  "base-uri 'self'",
  "form-action 'self'",
  "worker-src 'self'",
  "manifest-src 'self'",
  "media-src 'self'",
  ...(addUpgrade ? ["upgrade-insecure-requests"] : []),
].join('; ')

const headers = `/*
  X-Frame-Options: DENY
  X-Content-Type-Options: nosniff
  Referrer-Policy: strict-origin-when-cross-origin
  Permissions-Policy: camera=(), microphone=(), geolocation=(), payment=()
  Strict-Transport-Security: max-age=31536000; includeSubDomains
  X-Robots-Tag: noindex, nofollow, noai, noimageai
  Content-Security-Policy: ${csp}

/_next/static/*
  Cache-Control: public, max-age=31536000, immutable

/
  Cache-Control: no-cache, must-revalidate
`

writeFileSync(join(outDir, '_headers'), headers, 'utf8')
console.log(
  `[generate-headers] wrote out/_headers (inline script hashes: ${scriptHashes.length}, connect-src: ${connectSrc})`,
)
