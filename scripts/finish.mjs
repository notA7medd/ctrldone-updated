import { readdir, mkdir, readFile, writeFile, rm } from 'node:fs/promises';
import { join, relative, sep } from 'node:path';
import { createHash } from 'node:crypto';
import { assistantApi, brand, origin } from '../src/config/domain.mjs';

const base = 'dist';
for (const file of ['motion-lab','manus-routes.json',
  'uploads/screenshot-2026-12-14-224357.png','uploads/screenshot-8-.png']) {
  await rm(join(base, file), {force:true,recursive:true});
}
await mkdir(join(base,'home'),{recursive:true});
await writeFile(join(base,'home/index.html'),
  '<!doctype html><html lang="en"><head><meta charset="utf-8"><meta name="robots" content="noindex, follow">' +
  '<meta http-equiv="refresh" content="0; url=/"><title>Home | ' + brand + '</title></head>' +
  '<body><a href="/">Go to ' + brand + '</a></body></html>');

// Build from the actual published, canonical pages. Drafts, errors, aliases
// and service-specific form query strings are never separate search results.
const urls = [];
async function walk(folder) {
  for (const file of await readdir(folder, { withFileTypes:true })) {
    const path = join(folder,file.name);
    if(file.isDirectory()){await walk(path); continue}
    if(file.name !== 'index.html')continue;
    const text = await readFile(path,'utf8');
    if (/<meta name="robots" content="[^"]*noindex/i.test(text)) continue;
    const url = text.match(/<link rel="canonical" href="([^"]+)"/)?.[1];
    const pathname = '/' + relative(base,path).split(sep).join('/').replace(/index\.html$/, '');
    if (url !== new URL(pathname, origin).href) throw Error('Missing or incorrect canonical in ' + path);
    urls.push(url);
  }
}
await walk(base);
if (!urls.includes(origin+'/')) throw Error('Home is missing from the sitemap');
const lines = urls.sort().map(u => '  <url><loc>' + u.replaceAll('&','&amp;') + '</loc></url>');
await writeFile(join(base,'sitemap.xml'), ['<?xml version="1.0" encoding="UTF-8"?>',
  '<urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9">',...lines,'</urlset>',''].join('\n'));
const robots = await readFile(join(base,'robots.txt'),'utf8');
await writeFile(join(base,'robots.txt'),robots.replace(/^Sitemap: .*$/m,'Sitemap: '+origin+'/sitemap.xml'));
console.log('SEO sitemap created with ' + urls.length + ' canonical pages.');

// Astro swaps documents without reloading. Allow both early scripts on every
// route, using the exact bytes Astro emitted, even when Home is reached second.
const index = await readFile(join(base, 'index.html'), 'utf8');
const hashes = [...index.matchAll(/<script data-bootstrap="(site|opening)">([\s\S]*?)<\/script>/g)]
  .map(([, , js]) => "'sha256-" + createHash('sha256').update(js.replace(/\r\n?/g, '\n')).digest('base64') + "'");
if (new Set(hashes).size !== 2) throw Error('Missing site or opening script for CSP');
const headers = (await readFile('public/_headers', 'utf8'))
  .replace('__BOOTSTRAP_HASHES__', hashes.join(' '))
  .replace('__ASSISTANT_API__', new URL(assistantApi).href);
if (headers.split('\n').some(line => line.length > 2000)) throw Error('Pages header line exceeds 2,000 characters');
await writeFile(join(base, '_headers'), headers);
