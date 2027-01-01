import { readdir, readFile, writeFile } from 'node:fs/promises';
import { extname, join } from 'node:path';

const root = 'dist';
const base = '/ctrldone-updated';
const textExtensions = new Set(['.html', '.css', '.js', '.json', '.webmanifest', '.xml', '.txt']);

function prefixRoute(route) {
  if (route === base.slice(1) || route.startsWith(base.slice(1) + '/')) return '/' + route;
  return base + '/' + route;
}

async function walk(folder) {
  for (const entry of await readdir(folder, { withFileTypes: true })) {
    const path = join(folder, entry.name);
    if (entry.isDirectory()) {
      await walk(path);
      continue;
    }
    if (!textExtensions.has(extname(entry.name))) continue;

    let text = await readFile(path, 'utf8');
    text = text.replace(/(["'`])\/(?!\/)([^"'`]*)\1/g, (_match, quote, route) => `${quote}${prefixRoute(route)}${quote}`);
    text = text.replace(/url\(\s*\/(?!\/)([^)\s]+)\)/g, (_match, route) => `url(${prefixRoute(route)})`);
    text = text.replace(/,(\s*)\/(?!\/)([^\s,"'`)]+)/g, (_match, space, route) => `,${space}${prefixRoute(route)}`);
    await writeFile(path, text);
  }
}

await walk(root);
console.log('Prefixed static links and assets for /ctrldone-updated/.');
