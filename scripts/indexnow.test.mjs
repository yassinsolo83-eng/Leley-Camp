import test from 'node:test'
import assert from 'node:assert/strict'
import { parseSitemap, selectUrls } from './indexnow.mjs'

const base = 'https://www.leleycamp.com'
const en = base + '/en', ar = base + '/ar', room = en + '/cabins/suite', offer = ar + '/offers'
const old = { [en]: '1', [ar]: '1', [room]: '1', [offer]: '1' }
const current = { [en]: '1', [ar]: '1', [room]: '2' }
const xml = entries => '<?xml version="1.0"?><urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9" xmlns:xhtml="http://www.w3.org/1999/xhtml">' +
Object.entries(entries).map(([url, mod]) => '<url><loc>' + url + '</loc><xhtml:link rel="alternate"/><lastmod>' + mod + '</lastmod></url>').join('') + '</urlset>'

test('parses bilingual canonical sitemap locations and lastmod', () => assert.deepEqual(parseSitemap(xml(old)), old))
test('rejects truncated sitemap, wrong host, missing locale and query', () => {
  for (const value of ['<urlset>', xml({[en]:'1'}), xml({...old,'https://example.com/en':'1'}), xml({...old,[room+'?x=1']:'1'})])
    assert.throws(() => parseSitemap(value))
})
test('initial push submits only current URL list, not inactive offers', () => assert.deepEqual(selectUrls(null,current,'push'), Object.keys(current)))
test('scheduled run submits changed and removed URLs only', () => assert.deepEqual(selectUrls(old,current,'schedule'), [room,offer]))
test('unchanged scheduled run does not submit', () => assert.deepEqual(selectUrls(current,current,'schedule'), []))
test('missing scheduled state seeds baseline without resubmitting', () => assert.deepEqual(selectUrls(null,current,'schedule'), []))
test('shared site update includes all current urls and any removals', () => assert.deepEqual(new Set(selectUrls(old,current,'push',['components/SiteFooter.tsx'])), new Set([...Object.keys(current),offer])))
test('page-specific code change only notifies localized pages', () => assert.deepEqual(selectUrls(current,current,'push',['app/[lang]/cabins/[slug]/page.tsx']),[room]))
