import { readFile, mkdir, writeFile } from 'node:fs/promises'
import { execFileSync } from 'node:child_process'
import { pathToFileURL } from 'node:url'

const origin = 'https://www.leleycamp.com'
const key = '2b80fb05157a44308ac6248c5e44ab7c'
const keyLocation = origin + '/' + key + '.txt'
const statePath = '.indexnow-state/sitemap.json'
const sleep = ms => new Promise(resolve => setTimeout(resolve, ms))
const git = (...args) => execFileSync('git', args, { encoding: 'utf8' }).trim()

export function parseSitemap(xml) {
  if (!/<urlset(?:\s|>)/i.test(xml) || !/<\/urlset>/.test(xml)) throw new Error('Expected a complete URL sitemap')
  const entries = {}
  for (const match of xml.matchAll(/<url(?:\s[^>]*)?>([\s\S]*?)<\/url>/g)) {
    const loc = match[1].match(/<loc>\s*([^<]+?)\s*<\/loc>/)?.[1]
    if (!loc) throw new Error('Missing sitemap loc')
    const url = new URL(loc.replace(/&amp;/g, '&'))
    if (url.origin !== origin || !/^\/(en|ar)(\/|$)/.test(url.pathname) || url.search || url.hash)
      throw new Error('Unexpected sitemap URL: ' + loc)
    entries[url.href] = match[1].match(/<lastmod>\s*([^<]+?)\s*<\/lastmod>/)?.[1] || ''
  }
  if (!entries[origin + '/en'] || Object.keys(entries).length < 2) {
    // Some sites emit a trailing slash; accept both representations.
    if (!(entries[origin + '/en'] !== undefined || entries[origin + '/en/'] !== undefined) || Object.keys(entries).length < 2)
      throw new Error('Sitemap missing English home or unexpectedly empty')
  }
  if (entries[origin + '/ar'] === undefined && entries[origin + '/ar/'] === undefined)
    throw new Error('Sitemap missing Arabic home')
  return entries
}

export function selectUrls(previous, current, event, changed = [], force = false) {
  const live = Object.keys(current)
  if (force || (!previous && event !== 'schedule')) return live
  if (!previous) return [] // Establish a baseline if a scheduled run's cache was evicted.
  const updated = live.filter(url => !(url in previous) || current[url] !== previous[url])
  const removed = Object.keys(previous).filter(url => !(url in current))
  if (event !== 'push') return [...new Set([...updated, ...removed])]
  const siteChanges = changed.filter(p => /^(app\/|components\/|lib\/|public\/|sanity\/|sanity\.config\.|next\.config\.|proxy\.ts$|package(-lock)?\.json$)/.test(p))
  // A local page route affects the matching locales; shared components, data or configuration can affect all pages.
  const routes = siteChanges.map(p => p.match(/^app\/\[lang\](?:\/(.+))?\/page\.tsx$/))
  const codeUrls = siteChanges.length === 0 ? [] : routes.every(Boolean)
    ? live.filter(url => routes.some(m => {
        const path = new URL(url).pathname.replace(/^\/(en|ar)/, '').replace(/\/$/, '')
        const route = m[1] || ''
        return route === 'cabins/[slug]' ? path.startsWith('/cabins/') : path === (route ? '/' + route : '')
      }))
    : live
  return [...new Set([...updated, ...removed, ...codeUrls])]
}

async function waitForProduction() {
  if (!process.env.GITHUB_TOKEN || !process.env.GITHUB_REPOSITORY || !process.env.GITHUB_SHA) throw new Error('Missing GitHub run context')
  const statusUrl = 'https://api.github.com/repos/' + process.env.GITHUB_REPOSITORY + '/commits/' + process.env.GITHUB_SHA + '/status'
  for (let i = 0; i < 36; i++) {
    const r = await fetch(statusUrl, { headers: { Authorization: 'Bearer ' + process.env.GITHUB_TOKEN, Accept: 'application/vnd.github+json' }, signal: AbortSignal.timeout(10000) })
    if (!r.ok) throw new Error('GitHub deployment status HTTP ' + r.status)
    const data = await r.json()
    const status = data.statuses?.find(s => s.context === 'Vercel')
    if (status?.state === 'success') return
    if (['failure', 'error'].includes(status?.state)) throw new Error('Vercel deployment failed; no URLs sent')
    await sleep(15000)
  }
  throw new Error('Production deployment not confirmed; no URLs sent')
}

async function liveSitemap() {
  for (let i = 0; i < 12; i++) {
    try {
      const [keyRes, mapRes] = await Promise.all([
        fetch(keyLocation, { cache: 'no-store', signal: AbortSignal.timeout(10000) }),
        fetch(origin + '/sitemap.xml', { cache: 'no-store', signal: AbortSignal.timeout(10000) })
      ])
      if (!keyRes.ok || keyRes.url !== keyLocation || (await keyRes.text()).trim() !== key)
        throw new Error('Verification file not live')
      if (!mapRes.ok || mapRes.url !== origin + '/sitemap.xml') throw new Error('Sitemap unavailable or redirected')
      return parseSitemap(await mapRes.text())
    } catch (error) { console.log('Waiting for production: ' + error.message) }
    await sleep(10000)
  }
  throw new Error('Production key or sitemap not ready; no URLs sent')
}

async function main() {
  const event = process.env.GITHUB_EVENT_NAME
  const force = process.env.INDEXNOW_FORCE === 'true'
  const current = await (async () => { await waitForProduction(); return liveSitemap() })()
  let previous = null
  try { previous = JSON.parse(await readFile(statePath, 'utf8')) } catch (err) { if (err.code !== 'ENOENT') throw err }
  if (previous && (!Object.keys(previous).length || Object.keys(previous).some(u => {
    const url = new URL(u)
    return url.origin !== origin || !/^\/(en|ar)(\/|$)/.test(url.pathname) || url.search || url.hash
  }))) throw new Error('Invalid prior sitemap state')
  let changed = []
  if (event === 'push') {
    const base = process.env.BASE_SHA
    const head = process.env.GITHUB_SHA
    if (base && !/^0+$/.test(base)) changed = git('diff', '--name-only', base, head).split('\n').filter(Boolean)
    else changed = ['app/']
  }
  const urlList = selectUrls(previous, current, event, changed, force)
  if (urlList.length) {
    const response = await fetch('https://api.indexnow.org/indexnow', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json; charset=utf-8' },
      body: JSON.stringify({ host: new URL(origin).host, key, keyLocation, urlList }),
      signal: AbortSignal.timeout(20000),
    })
    if (![200, 202].includes(response.status)) throw new Error('IndexNow HTTP ' + response.status + ': ' + (await response.text()).slice(0, 400))
    console.log('IndexNow accepted submission: HTTP ' + response.status + ', ' + urlList.length + ' URLs\n' + urlList.join('\n'))
  } else console.log('No changed sitemap URLs; no submission needed.')
  await mkdir('.indexnow-state', { recursive: true })
  await writeFile(statePath, JSON.stringify(current, null, 2))
}

if (process.argv[1] && import.meta.url === pathToFileURL(process.argv[1]).href) {
  main().catch(error => { console.error(error); process.exitCode = 1 })
}
