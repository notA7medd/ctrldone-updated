// Repeatable preflight on the final static files. No network access required.
import assert from 'node:assert/strict';
import { readFileSync as read, existsSync } from 'node:fs';
import { createHash } from 'node:crypto';
import { sequence, stories, servicePath } from '../src/data/stories.js';
import { alternateNames, assistantApi, brand, origin } from '../src/config/domain.mjs';
import { policies } from '../src/data/policies.js';

const file = path => 'dist' + path + (path.endsWith('/') ? 'index.html' : '');
const text = path => read(file(path), 'utf8');
const siteMap = text('/sitemap.xml');
assert.match(siteMap, /<urlset xmlns="http:\/\/www\.sitemaps\.org\/schemas\/sitemap\/0\.9">/);
assert(siteMap.trimEnd().endsWith('</urlset>'));
const pages = Array.from(siteMap.matchAll(/<loc>([^<]+)<\/loc>/g), match => match[1]);
const headers = text('/_headers');
const csp = headers.match(/^\s*Content-Security-Policy: (.+)$/m)?.[1];
assert(csp && !csp.includes('__') && csp.includes("frame-ancestors 'none'"));
assert(csp.includes("connect-src 'self' " + assistantApi + ";"));
const scriptPolicy = csp.match(/(?:^|; )script-src ([^;]+)/)?.[1];
assert(scriptPolicy && !/unsafe-|\*/.test(scriptPolicy));
assert.match(headers,/Strict-Transport-Security: max-age=[1-9]\d+/);
for (const path of ['/404.html', '/home/', ...pages.map(url=>new URL(url).pathname)]) {
  for (const [,attrs,code] of text(path).matchAll(/<script\b([^>]*)>([\s\S]*?)<\/script>/gi)) {
    if (attrs.includes('type="application/ld+json"')) continue;
    const src = attrs.match(/\bsrc="([^"]+)"/)?.[1];
    if (src) {
      assert.equal(new URL(src, origin).origin,origin);
      continue;
    }
    const hash = createHash('sha256').update(code.replace(/\r\n?/g,'\n')).digest('base64');
    assert(scriptPolicy.includes("'sha256-"+hash+"'"),'CSP would block a script on '+path);
  }
}
const titles = new Set(), descriptions = new Set(), assets = new Set();
const getTag = (html,key) => html.match(new RegExp('<meta (?:name|property)="' +key+ '" content="([^"]+)"'))?.[1];
const imgSize = path => {
  const fileData = read(file(path));
  if (path.endsWith('.jpg')) {
    assert.equal(fileData.readUInt16BE(0),0xffd8);
    // Skip JPEG metadata, then read the baseline or progressive frame size.
    for(let pos=2;pos+9<fileData.length;) {
      const marker=fileData.readUInt16BE(pos);
      if (marker===0xffc0 || marker===0xffc2)
        return [fileData.readUInt16BE(pos+7),fileData.readUInt16BE(pos+5)];
      if (marker===0xffda || marker===0xffd9) break;
      const size=fileData.readUInt16BE(pos+2);
      assert(size>=2);
      pos+=size+2;
    }
    assert.fail('Invalid JPEG frame in '+path);
  }
  assert.equal(fileData.toString('ascii',1,4),'PNG');
  return [fileData.readUInt32BE(16),fileData.readUInt32BE(20)];
};
assert.equal(pages.length,new Set(pages).size);
const policyPaths = ['/terms/', '/privacy/', '/cookies/', '/security/'];
for(const path of ['/','/about/','/work/','/contact/','/services/', ...policyPaths]) assert(pages.includes(origin+path));
// Keep unpublished material out of both the build and its discovery surfaces.
for (const draft of ['/refunds', '/refunds.html', '/.well-known/security.txt', '/security.txt', '/drafts']) {
  assert(!existsSync('dist' + draft), 'Unexpected public draft ' + draft);
  assert(!siteMap.includes(origin + draft), 'Draft in sitemap ' + draft);
}
assert(!text('/security/').includes('How the site protects visitors'));
assert(text('/contact/').includes('href="/privacy/#enquiries"'));
const robots = text('/robots.txt');
assert(robots.includes('Sitemap: ' + origin + '/sitemap.xml'));
assert(!/^Disallow:\s*\/\s*$/m.test(robots));
assert.match(text('/404.html'), /name="robots" content="noindex/);
assert.match(text('/home/'), /content="0; url=\/"/);
assert(!existsSync('dist/admin'));assert(!pages.includes(origin+'/admin/')&&!existsSync('dist/motion-lab'));
const manifest=JSON.parse(text('/site.webmanifest'));
assert.equal(manifest.name,brand);
for(const icon of manifest.icons) assert.equal(imgSize(icon.src).join('x'),icon.sizes);
assert.deepEqual(imgSize('/apple-touch-icon.png'),[180,180]);
assert.deepEqual(imgSize('/favicon-96.png'),[96,96]);
for(const url of pages) {
  const u = new URL(url), path = u.pathname, html = text(path);
  assert.equal(u.origin,origin);
  assert(!u.search && !u.hash && path.endsWith('/'));
  const head = html.split('</head>')[0], meta = key => getTag(head,key);
  const title = head.match(/<title>(.+?)<\/title>/)?.[1];
  assert(title && !titles.has(title),path);
  const service = stories.find(s => servicePath(s) === path);
  const mainPage = !!service || ['/', '/about/', '/contact/', '/services/', '/work/'].includes(path);
  assert(mainPage ? title.startsWith(brand+' | ') : title.endsWith(' | '+brand),path);
  if (mainPage) {
    assert(meta('og:title')?.startsWith(brand+' | '),path);
    assert.doesNotMatch(html, /\bCairo team\b/i, path);
  }
  assert(head.includes('rel="sitemap" type="application/xml" href="/sitemap.xml"'),path);
  assert(!meta('keywords') && !head.includes('hreflang='), 'Only English pages are published');
  if(path==='/') {
    assert.match(title,/Web Design.*Cybersecurity/);
    assert(html.includes('Digital studio in Cairo, Egypt'));
    assert(meta('description')?.includes('ControlDone'));
    assert(meta('description')?.includes('customer data'));
    for (const name of ['Ctrl Done','Control Done','ControlDone','كنترول دن']) assert(alternateNames.includes(name));
  }
  assert(meta('description') && !descriptions.has(meta('description')),path);
  titles.add(title);descriptions.add(meta('description'));
  assert.equal((head.match(/rel="canonical"/g)||[]).length,1);
  assert(head.includes('rel="canonical" href="'+url+'"'));
  assert.match(meta('robots'),/^index, follow/);
  assert.equal((html.match(/<h1[ >]/g)||[]).length,1);
  assert.equal(meta('og:url'),url);
  assert.equal(meta('og:site_name'),brand);
  assert.equal(meta('twitter:card'),'summary_large_image');
  for(const type of ['og:','twitter:']) {
    if(path==='/') {
      for(const label of ['Web Design','AI Automation','Marketing','Cybersecurity'])
        assert(meta(type+'title')?.includes(label),type+label);
      assert.equal(meta(type+'title'),meta('og:title'));
      assert.equal(meta(type+'description'),meta('og:description'));
      assert.match(meta(type+'description'),/analytics.*cloud/);
      const imagePath = new URL(meta(type+'image')).pathname;
      const version = createHash('sha256').update(read(file(imagePath))).digest('hex').slice(0,10);
      assert.equal(meta(type+'image'),origin+'/social/ctrldone-ctrl-'+version+'.jpg');
      assert.match(meta(type+'image:alt'),/CTRL key/);
    } else {
      assert.equal(meta(type+'title'),title);
      assert.equal(meta(type+'description'),meta('description'));
    }
    const card = new URL(meta(type+'image'));
    assert.equal(card.origin,origin);
    assert.equal(meta('og:image:type'),card.pathname.endsWith('.jpg')?'image/jpeg':'image/png');
    assert.equal(meta(type+'image'),meta('og:image'));
    assert.deepEqual(imgSize(card.pathname),[1200,630]);
    assert(meta(type+'image:alt'));
  }
  const data = JSON.parse(head.match(/<script type="application\/ld\+json">([\s\S]+?)<\/script>/)[1]);
  const graph = data['@graph'];
  assert.equal(data['@context'],'https://schema.org');
  for(const type of ['Organization','WebSite']){
    const entity = graph.find(x=>x['@type']===type);
    assert.equal(entity?.name,brand);
    assert.equal(entity.url,origin+'/');
    assert.deepEqual(entity.alternateName,alternateNames);
  }
  const page = graph.find(x=>x['@id']===url+'#webpage');
  assert.equal(page.url,url);
  if (path!=='/') assert.equal(graph.find(x=>x['@type']==='BreadcrumbList').itemListElement.at(-1).item,url);
  const orgID=origin+'/#organization';
  const org=graph.find(x=>x['@id']===orgID);
  assert.equal(org.address.addressLocality,'Cairo');
  assert.equal(org.address.addressCountry,'EG');
  assert.equal(page.publisher['@id'],orgID);
  assert.equal(page.isPartOf['@id'],origin+'/#website');
  assert.equal(page.inLanguage,'en');
  const body = html.split('<body')[1];
  assert(!/\/refunds\b|\/security\.txt\b|Refunds &amp; cancellations/i.test(body), 'Unpublished material on ' + path);
  const visible = body.replace(/<[^>]+>/g,' ').replaceAll('&amp;','&').replace(/\s+/g,' ');
  assert.match(body, /id="chat-root" data-nosnippet/);
  assert(!/<main[^>]*data-nosnippet/.test(body));
  if (['/','/about/','/contact/'].includes(path)) assert.equal(page.mainEntity['@id'],orgID);
  assert(!body.includes('href="/services/#'),path);
  if(service) {
    const nodes=graph.filter(x=>x['@type']==='Service');
    assert.equal(nodes.length,1);
    assert.equal(nodes[0].url,url);
    assert.equal(nodes[0].name,service.title);
    assert.equal(nodes[0].description,service.detail);
    assert.equal(page.mainEntity['@id'],nodes[0]['@id']);
    assert.equal(meta('description'),service.sub);
    const direct=body.split('<main')[1].split('</main>')[0].replace(/<template[^>]*>[\s\S]*?<\/template>/g,'');
    assert.equal((direct.match(/<article /g)||[]).length,1,path);
    assert(direct.includes('id="'+service.id+'"') && direct.includes(service.detail),path);
    assert(direct.includes('href="/contact/?service='+service.id+'"'),path);
  }
  if(path==='/' || path==='/services/') {
    const servicePage=path==='/services/';
    const nodes=graph.filter(x=>x['@type']==='Service');
    assert.equal(nodes.length,6);
    assert.equal(org.makesOffer.length,nodes.length);
    if(servicePage) assert.equal(page.mainEntity.itemListElement.length,nodes.length);
    for(const [index,s] of (servicePage?sequence:stories).entries()) {
      const target=origin+servicePath(s);
      assert(pages.includes(target),target);
      assert(body.includes('href="'+servicePath(s)+'"'),target);
      const node=nodes.find(x=>x['@id']===target);
      assert.equal(node?.url,target);
      assert.equal(node.name,s.title);
      assert.equal(node.provider['@id'],orgID);
      assert(org.makesOffer.some(o=>o.itemOffered['@id']===target));
      assert.equal(node.description,servicePage?s.detail:s.sub);
      assert(visible.includes(node.description), 'Missing visible service copy for '+s.id);
      assert(text('/services/').includes('id="'+s.id+'"'));
      for(const term of node.category) {
        assert.equal(term['@type'],'DefinedTerm');
        assert.match(term.sameAs,/^https:\/\/www\.wikidata\.org\/entity\/Q\d+$/);
        assert.equal(term.alternateName['@language'],'ar');
        assert.match(term.alternateName['@value'],/\p{Script=Arabic}/u);
      }
      if(servicePage) assert.equal(page.mainEntity.itemListElement[index].item['@id'],target);
    }
  }
  if(path==='/work/') {
    const list=page.mainEntity.itemListElement;
    assert.equal(list.length,page.mainEntity.numberOfItems);
    for(const example of list) {
      assert(example.url.startsWith(url+'#'));
      assert(body.includes('id="'+new URL(example.url).hash.slice(1)+'"'));
      assert(visible.includes(example.name),example.name);
    }
  }
  const hostname = new URL(origin).hostname;
  const support = 'support@' + hostname;
  const supportLink = '<a class="foot-support" href="mailto:' + support + '">' + support + '</a>';
  const footer = body.match(/<footer class="site-footer"[^>]*>([\s\S]*?)<\/footer>/)?.[1];
  assert(footer?.includes(supportLink), 'Missing support email in footer on ' + path);
  for(const policy of policyPaths) assert(footer.includes('href="' + policy + '"'), 'Missing ' + policy + ' in footer on ' + path);
  assert(body.includes('href="/privacy/#assistant"'), path);
  const doc = policies.find(entry => path === '/' + entry.slug + '/');
  let withoutEmail = body.replace(supportLink, '');
  if (doc) {
    const address = path === '/security/' ? 'security@' + hostname : support;
    const email = 'href="mailto:' + address + '?subject=' + encodeURIComponent(doc.subject) + '"';
    assert(body.includes(email), 'Missing contact link on ' + path);
    withoutEmail = withoutEmail.replace(email, '');
    if (path === '/security/') {
      assert(body.includes('>' + address + '</a>'), 'Missing visible security address');
      withoutEmail = withoutEmail.replace('>' + address + '</a>', '').replace(' at ' + address + '"', '');
    }
    for (const {id} of doc.sections) assert(body.includes('id="' + id + '"'), id);
  }
  if (path === '/contact/') {
    const enquiry = 'href="mailto:' + support + '?subject=' + encodeURIComponent('Project enquiry') + '"';
    assert(body.includes(enquiry), 'Missing enquiry email link on ' + path);
    withoutEmail = withoutEmail.replace(enquiry, '');
  }
  withoutEmail = withoutEmail.replaceAll('data-api="' + assistantApi + '"', '');
  assert(!withoutEmail.includes(hostname));
  for(const [tag] of html.matchAll(/<img\b[^>]+>/g))assert(/\salt=/.test(tag),tag);
  for(const [,ref] of html.matchAll(/\s(?:src|srcset|data-mobile|data-wide|href)="([^"]+)"/g)){
    const target = new URL(ref,url);
    if(target.origin!==origin)continue;
    assets.add(target.pathname);
    assert(existsSync(file(target.pathname)),'Missing '+target.pathname+' linked from '+path);
    if(target.hash && target.pathname.endsWith('/'))assert(text(target.pathname).includes('id="'+target.hash.slice(1)+'"'),ref);
  }
  console.log('OK',path,title.replaceAll('&amp;','&'));
}
console.log(pages.length+' pages, '+assets.size+' local routes and assets, all checks passed.');
